import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudUpload, HardDriveUpload, LoaderCircle, TriangleAlert } from 'lucide-react';
import Header, { VIEW_HASH } from './components/Header';
import GameTheme from './components/GameTheme';
import { withTransition } from './components/fx';
import Wrapped, { WrappedBanner } from './components/Wrapped';
import { wrappedAvailable } from './lib/wrapped';
import NowPlaying from './components/NowPlaying';
import GameLibrary from './components/GameLibrary';
import GameDetail from './components/GameDetail';
import GameForm from './components/GameForm';
import BackupModal from './components/BackupModal';
import PoolPicker from './components/PoolPicker';
import Footer from './components/Footer';
import StatsDashboard from './components/StatsDashboard';
import RecentTrophies from './components/RecentTrophies';
import EndlessGames from './components/EndlessGames';
import HomePreview from './components/HomePreview';
import CompletionShow from './components/CompletionShow';
import TopList from './components/TopList';
import LoginModal from './components/LoginModal';
import { Toast } from './components/ui';
import { computeStats } from './lib/stats';
import { pickUpNext } from './lib/format';
import { SORTS } from './lib/constants';
import { SAMPLE_GAMES } from './lib/sampleGames';
import {
  cleanupCovers,
  clearLocalGames,
  clearLocalPool,
  dataUrlToBlob,
  deleteCover,
  exportBackup,
  getCover,
  loadGames,
  loadPool,
  loadUi,
  normalizeGame,
  normalizePool,
  putCover,
  saveGames,
  savePool,
  saveUi,
} from './lib/storage';
import {
  buildPage,
  clearStash,
  connectClaude,
  fetchGamesJson,
  isAdminBrowser,
  isPublishedPage,
  isReadOnlyError,
  publishErrorMessage,
  readEmbedded,
  setAdminBrowser,
  setStash,
  takeStash,
  uploadErrorMessage,
  waitForClaude,
} from './lib/backend';
import {
  checkAdmin,
  fetchAll,
  gameToRow,
  getSupabase,
  loadSupabaseConfig,
  poolToRow,
  removeImage,
  supabaseErrorMessage,
  syncTable,
  uploadImage,
} from './lib/supabase';

const DEFAULT_UI = { tab: 'all', sort: 'recent', platform: 'all', genre: 'all', platinumOnly: false };
const TAB_IDS = ['all', 'playing', 'completed', 'ongoing', 'planned', 'backlog'];
const readView = () => {
  const h = window.location.hash;
  if (h === '#games') return 'games';
  if (h === '#top') return 'top';
  if (/^#wrapped(-\d{4})?$/.test(h)) return 'wrapped';
  return 'home';
};

/* #admin: admin-modus (games.json) eller innlogging (Supabase) på egen hosting. */
const ADMIN_REQUESTED = window.location.hash === '#admin';
if (ADMIN_REQUESTED) window.location.hash = '#home';

const sampleList = () => SAMPLE_GAMES.map(normalizeGame);
const PUBLISHED = isPublishedPage();
const EMBEDDED = PUBLISHED ? readEmbedded() : null;
const STARTUP_STASH = PUBLISHED ? takeStash() : null;
const CLAUDE_AT_START = typeof window.claude?.use === 'function';

function initialUi() {
  const u = { ...DEFAULT_UI, ...(loadUi() || {}) };
  if (!TAB_IDS.includes(u.tab)) u.tab = 'all';
  if (!SORTS.some((s) => s.id === u.sort)) u.sort = 'recent';
  u.platinumOnly = Boolean(u.platinumOnly);
  return u;
}

const assetId = (cover) => (cover?.startsWith('asset:') ? cover.slice(6) : null);

export default function App() {
  /* mode: 'pending' | 'claude' (delt logg i Claude) | 'supabase' | 'static' (games.json) | 'local' (bare nettleseren) */
  const [backend, setBackend] = useState({ mode: 'pending', canEdit: false });
  const [remoteJson, setRemoteJson] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [games, setGames] = useState(() => EMBEDDED?.games ?? loadGames() ?? sampleList());
  const [pool, setPool] = useState(() => EMBEDDED?.pool ?? loadPool() ?? []);
  const [trophies, setTrophies] = useState(() => EMBEDDED?.trophies ?? []);
  const [storageOk, setStorageOk] = useState(true);
  const [ui, setUi] = useState(initialUi);
  const [viewerPreview, setViewerPreview] = useState(false);
  const [view, setView] = useState(() => (window.location.hash ? readView() : STARTUP_STASH?.view || 'home'));
  const skipScroll = useRef(false);
  const [detailId, setDetailId] = useState(null);
  const [form, setForm] = useState(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const [finishingId, setFinishingId] = useState(null);
  const [legacy, setLegacy] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const timerRef = useRef(null);
  const gamesRef = useRef(games);
  gamesRef.current = games;
  const poolRef = useRef(pool);
  poolRef.current = pool;

  const editMode = backend.canEdit && !viewerPreview;
  const modeRef = useRef(backend.mode);
  modeRef.current = backend.mode;
  const shared = backend.mode === 'claude';
  const sb = backend.sb;
  const booting = backend.mode === 'pending' && !CLAUDE_AT_START;

  /* ---------- Meldinger ---------- */
  const closeToast = useCallback((expired = true) => {
    clearTimeout(timerRef.current);
    const t = toastRef.current;
    toastRef.current = null;
    setToast(null);
    if (expired) t?.onExpire?.();
  }, []);

  const notify = useCallback(
    (message, opts = {}) => {
      if (toastRef.current) closeToast(true);
      const t = { id: Date.now(), message, ...opts };
      toastRef.current = t;
      setToast(t);
      timerRef.current = setTimeout(() => closeToast(true), opts.duration ?? 4000);
    },
    [closeToast],
  );

  const runToastAction = () => {
    const t = toastRef.current;
    closeToast(false);
    t?.action?.run();
  };

  /* ---------- Velg lagringsmåte ---------- */
  useEffect(() => {
    let alive = true;
    const startSupabase = async (cfg) => {
      const client = getSupabase(cfg);
      let data = null;
      try {
        data = await fetchAll(client);
      } catch (e) {
        if (alive) setLoadError(supabaseErrorMessage(e));
      }
      const { data: s } = await client.auth.getSession();
      const admin = s?.session ? await checkAdmin(client) : false;
      if (!alive) return;
      if (data) {
        setGames(data.games);
        setPool(data.pool);
        setTrophies(data.trophies);
      } else {
        setGames([]);
        setPool([]);
      }
      setBackend({ mode: 'supabase', canEdit: admin, sb: client, email: s?.session?.user?.email || '' });
      if (ADMIN_REQUESTED && !admin) setLoginOpen(true);
      client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') setBackend((b) => ({ ...b, canEdit: false, email: '' }));
      });
    };

    const startStatic = (remote) => {
      if (ADMIN_REQUESTED) setAdminBrowser(true);
      const admin = isAdminBrowser();
      setRemoteJson(JSON.stringify({ games: remote.games, pool: remote.pool }));
      setGames((admin && loadGames()) || remote.games);
      setPool((admin && loadPool()) || remote.pool);
      setBackend({ mode: 'static', canEdit: admin });
    };

    (async () => {
      // Forhåndsvisning av redesignet: eksempeldataene i siden, alt kan prøves, ingenting lagres i Supabase.
      if (import.meta.env.VITE_PREVIEW) {
        setBackend({ mode: 'local', canEdit: true });
        return;
      }
      if (!CLAUDE_AT_START) {
        // Egen hosting? Sjekk Supabase og games.json først, så slipper seerne å vente.
        const cfg = await loadSupabaseConfig();
        if (!alive) return;
        if (cfg) return startSupabase(cfg);
        const remote = await fetchGamesJson();
        if (!alive) return;
        if (remote) return startStatic(remote);
      }
      const claude = PUBLISHED ? await waitForClaude(CLAUDE_AT_START ? 3000 : 1500) : null;
      if (!alive) return;
      if (claude) {
        const b = await connectClaude(claude);
        if (alive) setBackend({ mode: 'claude', ...b });
        return;
      }
      if (PUBLISHED) {
        const local = loadGames();
        if (local) setGames(local);
        const localPool = loadPool();
        if (localPool) setPool(localPool);
      }
      // En publisert side uten Claude, Supabase eller games.json: bare redigering etter #admin.
      if (PUBLISHED && ADMIN_REQUESTED) setAdminBrowser(true);
      setBackend({ mode: 'local', canEdit: PUBLISHED ? isAdminBrowser() : true });
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- Visninger ---------- */
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#admin') {
        if (modeRef.current === 'static') {
          setAdminBrowser(true);
          window.location.hash = '#home';
          window.location.reload();
          return;
        }
        if (modeRef.current === 'supabase') setLoginOpen(true);
        window.location.hash = '#home';
        return;
      }
      setView(readView());
      if (skipScroll.current) skipScroll.current = false;
      else window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash && view !== 'home') {
      skipScroll.current = true;
      window.location.hash = VIEW_HASH[view];
    }
    return () => window.removeEventListener('hashchange', onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (target, patch) => {
    if (patch) setUi((u) => ({ ...u, platform: 'all', genre: 'all', platinumOnly: false, ...patch }));
    const hash = VIEW_HASH[target] || '#home';
    if (window.location.hash !== hash) window.location.hash = hash;
    else window.scrollTo({ top: 0, behavior: 'instant' });
  };

  /* ---------- Lokal lagring og utkast (games.json) ---------- */
  const dataJson = useMemo(() => JSON.stringify({ games, pool }), [games, pool]);
  const hasDraft = backend.mode === 'static' && backend.canEdit && remoteJson != null && dataJson !== remoteJson;
  useEffect(() => {
    if (backend.mode === 'local') setStorageOk(saveGames(games) && savePool(pool));
    else if (backend.mode === 'static' && backend.canEdit) {
      if (hasDraft) setStorageOk(saveGames(games) && savePool(pool));
      else {
        clearLocalGames();
        clearLocalPool();
      }
    }
  }, [games, pool, backend.mode, backend.canEdit, hasDraft]);
  useEffect(() => saveUi(ui), [ui]);

  const downloadGamesJson = async () => {
    const json = await exportBackup(gamesRef.current, poolRef.current);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'games.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const discardDraft = () => {
    if (remoteJson == null) return;
    const r = JSON.parse(remoteJson);
    setGames(r.games.map(normalizeGame).filter(Boolean));
    setPool(normalizePool(r.pool));
    clearLocalGames();
    clearLocalPool();
    notify('Local changes discarded');
  };

  /* Etter publisering lastes siden på nytt: hopp tilbake til samme sted. */
  useEffect(() => {
    if (STARTUP_STASH?.scrollY) requestAnimationFrame(() => window.scrollTo(0, STARTUP_STASH.scrollY));
  }, []);

  const storageWarned = useRef(false);
  useEffect(() => {
    if (!storageOk && !storageWarned.current) {
      storageWarned.current = true;
      notify('Could not save in this browser. Changes will be lost when you reload.', { tone: 'error', duration: 8000 });
    }
  }, [storageOk, notify]);

  /* ---------- Bilder ---------- */
  const usedCovers = (gs, ps) => new Set([...gs.map((g) => g.cover), ...ps.map((p) => p.cover)]);

  /** Sletter bilder som ikke lenger brukes av noe spill eller noe i spillpoolen. */
  const removeUnused = useCallback(
    (refs, stillGames, stillPool) => {
      const used = usedCovers(stillGames, stillPool);
      for (const ref of refs) {
        if (!ref || used.has(ref)) continue;
        const id = assetId(ref);
        if (id && backend.assets) backend.assets.delete(id).catch(() => {});
        else if (ref.startsWith('idb:')) deleteCover(ref.slice(4));
        else if (sb) removeImage(sb, ref);
      }
    },
    [backend.assets, sb],
  );

  /** Lagrer et behandlet bilde og returnerer cover-verdien som skal stå på spillet. */
  const storeCover = async ({ blob, dataUrl }, id, folder = 'games') => {
    if (shared) {
      if (!backend.assets) throw new Error('You do not have access to upload images here.');
      try {
        const r = await backend.assets.upload(blob, { type: blob.type || 'image/webp' });
        return `asset:${r.id}`;
      } catch (e) {
        throw new Error(uploadErrorMessage(e));
      }
    }
    if (backend.mode === 'supabase') {
      try {
        return await uploadImage(sb, blob, folder);
      } catch (e) {
        throw new Error(supabaseErrorMessage(e));
      }
    }
    const key = `${id}-${Date.now().toString(36)}`;
    try {
      await putCover(key, dataUrl);
      return `idb:${key}`;
    } catch {
      return dataUrl;
    }
  };
  const storeDataUrl = (dataUrl, id, folder) => storeCover({ dataUrl, blob: dataUrlToBlob(dataUrl) }, id, folder);

  /* ---------- Lagring ---------- */
  /**
   * Lagrer spillene og/eller spillpoolen.
   * Claude: publiserer siden på nytt (siden lastes inn igjen). Supabase: skriver endrede rader.
   * games.json/lokal: lagres i nettleseren.
   */
  const commitData = async (patch, { message, undoable = false, replaced = [], uploaded = [] } = {}) => {
    const prevG = gamesRef.current;
    const prevP = poolRef.current;
    const nextG = patch.games ?? prevG;
    const nextP = patch.pool ?? prevP;
    const undoPatch = { ...(patch.games ? { games: prevG } : {}), ...(patch.pool ? { pool: prevP } : {}) };

    if (shared) {
      const html = buildPage(nextG, nextP);
      if (!html) {
        const err = new Error('Could not find the page source, so the change cannot be saved here.');
        notify(err.message, { tone: 'error', duration: 8000 });
        throw err;
      }
      setSaving(true);
      setGames(nextG);
      setPool(nextP);
      notify('Saving and publishing …', { tone: 'busy', duration: 120000 });
      setStash({ at: Date.now(), message, undo: undoable ? undoPatch : null, replaced, scrollY: window.scrollY, view });
      try {
        await backend.artifact.publish(html);
        // Siden lastes nå inn på nytt med den nye versjonen.
      } catch (e) {
        clearStash();
        setGames(prevG);
        setPool(prevP);
        setSaving(false);
        removeUnused(uploaded, prevG, prevP);
        if (isReadOnlyError(e)) setBackend((b) => ({ ...b, canEdit: false }));
        const msg = publishErrorMessage(e);
        notify(msg, { tone: e?.code === 'conflict' ? 'busy' : 'error', duration: e?.code === 'conflict' ? 120000 : 8000 });
        throw new Error(msg);
      }
      return;
    }

    setGames(nextG);
    setPool(nextP);

    if (backend.mode === 'supabase') {
      setSaving(true);
      notify('Saving …', { tone: 'busy', duration: 60000 });
      try {
        if (patch.games) await syncTable(sb, 'games', prevG, nextG, gameToRow);
        if (patch.pool) await syncTable(sb, 'higher_lower_games', prevP, nextP, poolToRow);
      } catch (e) {
        setGames(prevG);
        setPool(prevP);
        removeUnused(uploaded, prevG, prevP);
        const msg = supabaseErrorMessage(e);
        notify(msg, { tone: 'error', duration: 9000 });
        setSaving(false);
        throw new Error(msg);
      }
      setSaving(false);
      removeUnused(replaced, nextG, nextP);
    } else {
      for (const ref of replaced) if (ref?.startsWith('idb:')) deleteCover(ref.slice(4));
    }

    notify(
      message,
      undoable
        ? {
            duration: 7000,
            action: { label: 'Undo', run: () => commitData(undoPatch, { message: 'Change undone' }).catch(() => {}) },
            onExpire: () => {
              if (backend.mode === 'supabase') removeUnused([...prevG, ...prevP].map((x) => x.cover), gamesRef.current, poolRef.current);
              else cleanupCovers([...prevG, ...prevP], [...gamesRef.current, ...poolRef.current]);
            },
          }
        : {},
    );
  };
  const commit = (nextGames, opts) => commitData({ games: nextGames }, opts);

  /* Etter en publisering i Claude: vis melding, tilby angre og rydd opp gamle bilder. */
  const stashHandled = useRef(false);
  useEffect(() => {
    if (backend.mode !== 'claude' || stashHandled.current) return;
    stashHandled.current = true;
    const s = STARTUP_STASH;
    if (!s?.message) return;
    if (s.replaced?.length) removeUnused(s.replaced, gamesRef.current, poolRef.current);
    if (s.undo && backend.canEdit) {
      const raw = Array.isArray(s.undo) ? { games: s.undo } : s.undo;
      const before = {
        ...(raw.games ? { games: raw.games.map(normalizeGame).filter(Boolean) } : {}),
        ...(raw.pool ? { pool: normalizePool(raw.pool) } : {}),
      };
      notify(s.message, {
        duration: 9000,
        action: { label: 'Undo', run: () => commitData(before, { message: 'Change undone' }).catch(() => {}) },
        onExpire: () =>
          removeUnused([...(before.games || []), ...(before.pool || [])].map((x) => x.cover), gamesRef.current, poolRef.current),
      });
    } else {
      notify(s.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend.mode]);

  /* Spill lagt inn i en tidlig versjon (bare i denne nettleseren) → tilby å flytte dem. */
  useEffect(() => {
    if (backend.mode !== 'claude' || !backend.canEdit) return;
    const local = loadGames();
    if (!local) return;
    const ids = new Set(gamesRef.current.map((g) => g.id));
    const extra = local.filter((g) => !g.sample && !ids.has(g.id));
    if (extra.length) setLegacy(extra);
    else clearLocalGames();
  }, [backend.mode, backend.canEdit]);

  const migrateLegacy = async () => {
    setSaving(true);
    try {
      const moved = [];
      const uploaded = [];
      for (const g of legacy) {
        let cover = g.cover;
        if (cover.startsWith('idb:')) {
          const data = await getCover(cover.slice(4));
          cover = data ? await storeDataUrl(data, g.id) : '';
        } else if (/^data:image\/(png|jpe?g|webp|gif)/.test(cover)) {
          cover = await storeDataUrl(cover, g.id);
        }
        if (cover.startsWith('asset:')) uploaded.push(cover);
        moved.push({ ...g, cover });
      }
      await commit([...moved, ...gamesRef.current], { message: `${moved.length} games moved into the shared log`, uploaded });
    } catch (e) {
      setSaving(false);
      notify(e.message || 'Could not move the games.', { tone: 'error', duration: 8000 });
    }
  };

  /* ---------- Supabase-innlogging ---------- */
  const login = async (email, password) => {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(/Invalid login/i.test(error.message) ? 'Wrong email or password.' : error.message);
    const admin = await checkAdmin(sb);
    if (!admin) {
      await sb.auth.signOut();
      throw new Error('Signed in, but this account is not an admin. Add it to the admins table (see supabase/oppsett.sql).');
    }
    setBackend((b) => ({ ...b, canEdit: true, email }));
    setLoginOpen(false);
    notify('You are signed in as admin');
  };
  const logout = async () => {
    await sb.auth.signOut();
    setBackend((b) => ({ ...b, canEdit: false, email: '' }));
    notify('You are signed out');
  };

  /* ---------- Avledede data ---------- */
  const nowPlaying = useMemo(
    () => games.filter((g) => g.status === 'playing').sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null,
    [games],
  );
  const stats = useMemo(() => computeStats(games), [games]);
  const upNext = useMemo(() => pickUpNext(games), [games]);
  const hasSamples = games.some((g) => g.sample);
  const onlySamples = hasSamples && games.every((g) => g.sample);
  const detail = detailId ? games.find((g) => g.id === detailId) ?? null : null;
  const finishing = finishingId ? games.find((g) => g.id === finishingId) ?? null : null;

  /* ---------- Handlinger ---------- */
  /** Bare ett spill kan være «Neste i køen». «Spiller nå» kan flytte tidligere spill til Kommende. */
  const applyFrontPage = (list, game, { demote = false } = {}) => {
    const now = Date.now();
    const demoted = [];
    const next = list.map((g) => {
      if (g.id === game.id) return game;
      let x = g;
      if (game.upNext && x.upNext) x = { ...x, upNext: false };
      if (game.status === 'playing' && demote && x.status === 'playing') {
        demoted.push(x.title);
        x = { ...x, status: 'planned', updatedAt: now };
      }
      return x;
    });
    return { next, demoted };
  };
  const movedText = (titles) => (titles.length ? ` “${titles.join('” and “')}” moved to Upcoming.` : '');

  const saveGame = async (game, { oldCover, newCover, demote } = {}) => {
    const list = gamesRef.current;
    const exists = list.some((g) => g.id === game.id);
    const { next, demoted } = applyFrontPage(exists ? list : [game, ...list], game, { demote });
    if (!exists) {
      const nextUi = { ...ui, tab: game.status === 'playing' ? 'all' : game.status, platform: 'all', genre: 'all', platinumOnly: false };
      setUi(nextUi);
      saveUi(nextUi);
    }
    await commit(next, {
      message: (exists ? 'Changes saved.' : `“${game.title}” added.`) + movedText(demoted),
      replaced: oldCover && oldCover !== game.cover ? [oldCover] : [],
      uploaded: newCover ? [newCover] : [],
    });
    setForm(null);
  };

  const playNow = (id) => {
    const g = gamesRef.current.find((x) => x.id === id);
    if (!g) return;
    const updated = normalizeGame({ ...g, status: 'playing', upNext: false, updatedAt: Date.now() });
    const { next, demoted } = applyFrontPage(gamesRef.current, updated, { demote: true });
    setDetailId(null);
    commit(next, { message: `“${g.title}” is now Now playing.${movedText(demoted)}`, undoable: true }).catch(() => {});
  };

  const queueNext = (id) => {
    const g = gamesRef.current.find((x) => x.id === id);
    if (!g) return;
    const updated = normalizeGame({ ...g, upNext: true, updatedAt: Date.now() });
    const { next } = applyFrontPage(gamesRef.current, updated);
    setDetailId(null);
    commit(next, { message: `“${g.title}” is next in line.`, undoable: true }).catch(() => {});
  };

  const finishGame = async (final, { rankText }) => {
    const next = gamesRef.current.map((g) => (g.id === final.id ? final : g));
    await commit(next, { message: `“${final.title}” is completed and landed at ${rankText}` });
    setFinishingId(null);
  };

  const deleteGame = (id) => {
    const g = gamesRef.current.find((x) => x.id === id);
    if (!g) return;
    setDetailId(null);
    commit(
      gamesRef.current.filter((x) => x.id !== id),
      { message: `“${g.title}” deleted`, undoable: true },
    ).catch(() => {});
  };

  const removeSamples = () =>
    commit(
      gamesRef.current.filter((g) => !g.sample),
      { message: 'Sample games removed', undoable: true },
    ).catch(() => {});

  const showPlanned = () => go('games', { tab: 'planned' });
  const openAdd = () => setForm({ game: null });

  return (
    <div id="top" className="min-h-screen bg-ink-900 text-slate-100">
      <GameTheme game={booting ? null : nowPlaying} />
      <Header
        view={view}
        editMode={editMode}
        canEdit={backend.canEdit}
        viewerPreview={viewerPreview}
        onTogglePreview={() => withTransition(() => setViewerPreview((v) => !v))}
        onAdd={openAdd}
      />

      {legacy && editMode && (
        <div className="border-b border-cyan-400/20 bg-cyan-400/[0.07]">
          <div className="wrap flex flex-wrap items-center gap-3 py-3">
            <HardDriveUpload size={20} className="shrink-0 text-cyan-300" />
            <p className="min-w-[14rem] flex-1 text-[15px] text-slate-200">
              Found {legacy.length} games you added in an early version. They only exist in this browser, so viewers can’t see them.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={migrateLegacy} disabled={saving} className="btn-primary h-10 px-3.5 text-sm">
                Add them to the shared log
              </button>
              <button
                type="button"
                onClick={() => {
                  clearLocalGames();
                  setLegacy(null);
                }}
                className="btn-ghost h-10 px-3.5 text-sm"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {hasDraft && editMode && (
        <div className="border-b border-cyan-400/20 bg-cyan-400/[0.07]">
          <div className="wrap flex flex-wrap items-center gap-3 py-3">
            <CloudUpload size={20} className="shrink-0 text-cyan-300" />
            <p className="min-w-[14rem] flex-1 text-[15px] text-slate-200">
              You have changes that only exist in this browser. Download games.json and upload it to your GitHub repo so viewers can see them.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={downloadGamesJson} className="btn-primary h-10 px-3.5 text-sm">
                Download games.json
              </button>
              <button type="button" onClick={discardDraft} className="btn-ghost h-10 px-3.5 text-sm">
                Discard changes
              </button>
            </div>
          </div>
        </div>
      )}

      {loadError && (
        <div className="border-b border-rose-400/20 bg-rose-500/[0.07]">
          <div className="wrap flex items-center gap-3 py-3 text-[15px] text-rose-100">
            <TriangleAlert size={20} className="shrink-0 text-rose-300" />
            <p>Could not load the games: {loadError}</p>
          </div>
        </div>
      )}

      <main>
        {booting ? (
          <div className="wrap flex min-h-[60vh] items-center justify-center gap-3 text-slate-400">
            <LoaderCircle size={22} className="animate-spin text-cyan-300" /> Loading games …
          </div>
        ) : view === 'home' || view === 'wrapped' ? (
          <>
            <NowPlaying
              game={nowPlaying}
              upNext={upNext}
              editMode={editMode}
              onFinish={setFinishingId}
              onStart={playNow}
              onShowAll={() => go('games', { tab: 'all' })}
              hasSamples={hasSamples}
              onlySamples={onlySamples}
              onOpen={setDetailId}
              onEdit={(g) => setForm({ game: g })}
              onAdd={openAdd}
              onShowPlanned={showPlanned}
              onRemoveSamples={removeSamples}
            />
            <RecentTrophies trophies={trophies} games={games} onOpen={setDetailId} />
            <WrappedBanner games={games} onOpen={() => go('wrapped')} />
            <StatsDashboard stats={stats} />
            <EndlessGames games={games} onOpen={setDetailId} onAll={() => go('games', { tab: 'ongoing' })} />
            <HomePreview games={games} onOpen={setDetailId} onGo={(patch) => go('games', patch)} />
          </>
        ) : view === 'top' ? (
          <TopList games={games} editMode={editMode} onOpen={setDetailId} />
        ) : (
          <GameLibrary games={games} upNextId={upNext?.id} ui={ui} setUi={setUi} editMode={editMode} onOpen={setDetailId} onAdd={openAdd} onPickPool={() => setPickOpen(true)} />
        )}
      </main>

      {view === 'wrapped' && !booting && wrappedAvailable(games) && (
        <Wrapped
          games={games}
          shareUrl={backend.mode === 'claude' ? '' : `${window.location.origin}${window.location.pathname}`}
          onClose={() => go('home')}
        />
      )}

      <Footer
        mode={backend.mode}
        editMode={editMode}
        canEdit={backend.canEdit}
        email={backend.email}
        storageOk={storageOk}
        onBackup={() => setBackupOpen(true)}
        onDownload={downloadGamesJson}
        onLogin={() => setLoginOpen(true)}
        onLogout={logout}
        onLeaveAdmin={() => {
          setAdminBrowser(false);
          window.location.reload();
        }}
        onReset={() => commit(sampleList(), { message: 'The log has been reset to sample data', undoable: true }).catch(() => {})}
      />

      {detail && (
        <GameDetail
          game={detail}
          trophies={trophies.filter((t) => t.gameId === detail.id)}
          editMode={editMode}
          isUpNext={upNext?.id === detail.id}
          onPlayNow={() => playNow(detail.id)}
          onQueue={() => queueNext(detail.id)}
          onClose={() => setDetailId(null)}
          onEdit={() => {
            setDetailId(null);
            setForm({ game: detail });
          }}
          onDelete={() => deleteGame(detail.id)}
          onFinish={() => {
            setDetailId(null);
            setFinishingId(detail.id);
          }}
        />
      )}
      {finishing && editMode && (
        <CompletionShow game={finishing} games={games} onClose={() => setFinishingId(null)} onSave={finishGame} />
      )}
      {form && (
        <GameForm
          initial={form.game}
          preset={form.preset}
          games={games}
          shared={shared}
          storeCover={storeCover}
          onCancel={() => setForm(null)}
          onSave={saveGame}
        />
      )}
      {pickOpen && editMode && (
        <PoolPicker
          games={games}
          pool={pool}
          onClose={() => setPickOpen(false)}
          onPick={(e) => {
            setPickOpen(false);
            setForm({ game: null, preset: { title: e.title, releaseYear: e.year, cover: e.cover || '' } });
          }}
        />
      )}
      {backupOpen && (
        <BackupModal
          games={games}
          pool={pool}
          shared={shared}
          storeImage={storeDataUrl}
          onClose={() => setBackupOpen(false)}
          onImport={async ({ games: g, pool: p, hasPool }) => {
            setBackupOpen(false);
            await commitData(hasPool ? { games: g, pool: p } : { games: g }, {
              message: `${g.length} games imported`,
              undoable: true,
            }).catch(() => {});
          }}
        />
      )}
      {loginOpen && backend.mode === 'supabase' && <LoginModal onClose={() => setLoginOpen(false)} onLogin={login} />}
      <Toast toast={toast} onAction={runToastAction} onClose={() => closeToast(true)} />
    </div>
  );
}
