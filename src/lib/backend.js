import { normalizeTrophies } from './trophies';
import { pageHtml } from './template';
import { normalizeGame, normalizePool } from './storage';

/*
 * To driftsmoduser:
 *  - 'claude': siden er publisert som Claude-artifact. Spillene ligger innebygd
 *    i HTML-en, og når eieren lagrer, publiserer siden en ny versjon av seg selv
 *    (artifact.publish). Alle besøkende ser samme logg; bare redaktører kan endre.
 *    Coverbilder lastes opp med assets-capabilityen og vises fra /_blob/<id>.
 *  - 'local': utvikling eller egen hosting. Alt lagres i nettleseren.
 */

export const isPublishedPage = () =>
  Boolean(document.getElementById('app-js') && document.getElementById('thorsno-data'));

/** Leser { games, pool } som ligger innebygd i den publiserte siden. */
export function readEmbedded() {
  try {
    const el = document.getElementById('thorsno-data');
    if (!el) return null;
    const data = JSON.parse(el.textContent);
    if (!Array.isArray(data?.games)) return null;
    return { games: data.games.map(normalizeGame).filter(Boolean), pool: normalizePool(data.pool), trophies: normalizeTrophies(data.trophies) };
  } catch {
    return null;
  }
}

/** Bygger hele sidens HTML på nytt med nye spilldata, fra sidens egen kode. */
export function buildPage(games, pool = []) {
  const css = document.getElementById('app-css')?.textContent;
  const js = document.getElementById('app-js')?.textContent;
  if (!css || !js) return null;
  return pageHtml({ css, js, games, pool });
}

export function waitForClaude(timeout = 3000) {
  return new Promise((resolve) => {
    const start = Date.now();
    (function check() {
      if (typeof window.claude?.use === 'function') resolve(window.claude);
      else if (Date.now() - start > timeout) resolve(null);
      else setTimeout(check, 100);
    })();
  });
}

const safe = (p) => Promise.resolve(p).catch(() => null);

export async function connectClaude(claude) {
  const [artifact, user] = await Promise.all([safe(claude.use('artifact')), safe(claude.use('user'))]);
  let canEdit = false;
  if (artifact && user) {
    try {
      canEdit = Boolean(await user.canEdit());
    } catch {
      canEdit = false;
    }
  }
  const assets = canEdit ? await safe(claude.use('assets')) : null;
  return { artifact, assets, canEdit };
}

/* ---------- Melding som overlever omlastingen etter publisering ---------- */
const STASH_KEY = 'thorsno.etterLagring';

export function setStash(value) {
  try {
    sessionStorage.setItem(STASH_KEY, JSON.stringify(value));
  } catch {
    /* ikke kritisk */
  }
}

export function clearStash() {
  try {
    sessionStorage.removeItem(STASH_KEY);
  } catch {
    /* ikke kritisk */
  }
}

export function takeStash() {
  try {
    const raw = sessionStorage.getItem(STASH_KEY);
    sessionStorage.removeItem(STASH_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return s && Date.now() - (s.at || 0) < 3 * 60 * 1000 ? s : null;
  } catch {
    return null;
  }
}

/* ---------- Feilmeldinger ---------- */
const READ_ONLY = ['not_writer', 'not_granted', 'consent_required', 'capability_disabled', 'capability_removed', 'not_declared'];

export function publishErrorMessage(e) {
  const code = e?.code;
  if (code === 'conflict') return 'The page was changed somewhere else. Loading the latest version …';
  if (READ_ONLY.includes(code)) return 'You only have read access here, so the change was not saved.';
  if (code === 'rate_limited') return 'Many saves in a short time. Wait a moment and try again.';
  if (code === 'too_large') return 'The log has become too large to save.';
  return e?.message && !code ? e.message : 'Could not save. Try again.';
}
export const isReadOnlyError = (e) => READ_ONLY.includes(e?.code);

export function uploadErrorMessage(e) {
  switch (e?.code) {
    case 'too_large':
      return 'The image is too large to upload.';
    case 'unsupported_type':
      return e.message || 'The image format is not supported.';
    case 'quota_or_state':
      return 'Image storage is full, or the page is not accepting images right now.';
    case 'rate_limited':
      return 'Many uploads in a short time. Wait a moment and try again.';
    case 'not_granted':
    case 'capability_disabled':
    case 'capability_removed':
      return 'You do not have access to upload images here.';
    default:
      return 'Could not upload the image. Try again.';
  }
}

/* ---------- Egen hosting (GitHub Pages / Vercel) ---------- */

/** Henter games.json som ligger ved siden av index.html: { games, pool }, eller null. */
export async function fetchGamesJson() {
  try {
    const res = await fetch('games.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.games;
    if (!Array.isArray(list)) return null;
    return { games: list.map(normalizeGame).filter(Boolean), pool: normalizePool(Array.isArray(data) ? [] : data?.pool) };
  } catch {
    return null;
  }
}

const ADMIN_KEY = 'thorphy.admin';

/** Admin-modus på egen hosting: slås på ved å åpne siden med #admin én gang i nettleseren din. */
export function isAdminBrowser() {
  if (import.meta.env.DEV) return true;
  try {
    return localStorage.getItem(ADMIN_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminBrowser(on) {
  try {
    if (on) localStorage.setItem(ADMIN_KEY, '1');
    else localStorage.removeItem(ADMIN_KEY);
  } catch {
    /* ikke kritisk */
  }
}
