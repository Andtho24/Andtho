import { useMemo, useState } from 'react';
import { withTransition } from './fx';
import { ArrowUpDown, Bookmark, CalendarClock, CircleCheck, Gamepad2, Dices, Infinity as Endless, LayoutGrid, Library, Monitor, Plus, Radio, Search, Tag, Trophy, X } from 'lucide-react';
import GameCard from './GameCard';
import { SelectBox } from './ui';
import { PlatinumIcon } from './Platinum';
import { SORTS, genreLabel } from '../lib/constants';
import { scoreOf } from '../lib/format';

const TABS = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'playing', label: 'Now playing', icon: Radio },
  { id: 'completed', label: 'Completed', icon: CircleCheck },
  { id: 'ongoing', label: 'Endless', icon: Endless },
  { id: 'planned', label: 'Upcoming', icon: CalendarClock },
  { id: 'backlog', label: 'Wishlist', icon: Bookmark },
];
const RANK = { playing: 0, completed: 1, ongoing: 2, planned: 3, backlog: 4 };

function sortGames(list, sort) {
  const byTitle = (a, b) => a.title.localeCompare(b.title, 'en');
  const recent = (a, b) => {
    const r = RANK[a.status] - RANK[b.status];
    if (r) return r;
    if (a.status === 'completed') return (b.completedDate || '').localeCompare(a.completedDate || '') || b.updatedAt - a.updatedAt;
    if (a.status === 'planned') return (a.plannedFor || '9999').localeCompare(b.plannedFor || '9999') || byTitle(a, b);
    return b.updatedAt - a.updatedAt;
  };
  const cmp = {
    recent,
    score: (a, b) => (scoreOf(b) ?? -1) - (scoreOf(a) ?? -1) || recent(a, b),
    hours: (a, b) => (b.hours || 0) - (a.hours || 0) || byTitle(a, b),
    release: (a, b) => (b.releaseYear || 0) - (a.releaseYear || 0) || byTitle(a, b),
    title: byTitle,
  }[sort] ?? recent;
  return [...list].sort(cmp);
}

export default function GameLibrary({ games, upNextId, ui, setUi, editMode, onOpen, onAdd, onPickPool }) {
  const [query, setQuery] = useState('');
  // Filter- og fanebytter glir på plass (View Transitions), se fx.jsx.
  const set = (patch) => withTransition(() => setUi((u) => ({ ...u, ...patch })));

  const counts = useMemo(() => {
    const c = { all: games.length, playing: 0, completed: 0, ongoing: 0, planned: 0, backlog: 0 };
    for (const g of games) if (g.status in c) c[g.status] += 1;
    return c;
  }, [games]);

  const platforms = useMemo(() => {
    const s = new Set(games.map((g) => g.platform));
    if (ui.platform !== 'all') s.add(ui.platform);
    return [...s].sort((a, b) => a.localeCompare(b, 'en'));
  }, [games, ui.platform]);

  const genres = useMemo(() => {
    const s = new Set(games.map((g) => g.genre).filter(Boolean));
    if (ui.genre !== 'all') s.add(ui.genre);
    return [...s].sort((a, b) => a.localeCompare(b, 'en'));
  }, [games, ui.genre]);

  const showPlatinum = ui.tab === 'all' || ui.tab === 'completed';

  const list = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('en');
    let l = games.filter((g) => ui.tab === 'all' || g.status === ui.tab);
    if (ui.platform !== 'all') l = l.filter((g) => g.platform === ui.platform);
    if (ui.genre !== 'all') l = l.filter((g) => g.genre === ui.genre);
    if (ui.platinumOnly && showPlatinum) l = l.filter((g) => g.platinum);
    if (needle) l = l.filter((g) => `${g.title} ${g.genre} ${genreLabel(g.genre)} ${g.platform}`.toLocaleLowerCase('en').includes(needle));
    return sortGames(l, ui.sort);
  }, [games, ui, query, showPlatinum]);

  const filtersActive = Boolean(query.trim()) || ui.platform !== 'all' || ui.genre !== 'all' || (ui.platinumOnly && showPlatinum);
  const clearFilters = () => {
    setQuery('');
    set({ platform: 'all', genre: 'all', platinumOnly: false });
  };

  return (
    <section id="spillogg" className="wrap pb-14 pt-10 lg:pb-20 lg:pt-14" aria-labelledby="lib-title">
      <h1 id="lib-title" className="font-display text-[clamp(2rem,4.6vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-white">
        All games
      </h1>
      <p className="mt-3 max-w-xl text-[17px] text-slate-400">
        Everything Andtho has played through, is playing now, plans to stream and has on the wishlist.
      </p>
      {editMode && (
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button type="button" onClick={onAdd} className="btn-primary admin-fade rounded-full px-5 shadow-[0_8px_24px_-10px_rgb(56_189_248)]">
            <Plus size={18} /> Add game
          </button>
          {onPickPool && (
            <button type="button" onClick={onPickPool} className="btn-ghost admin-fade rounded-full px-5">
              <Dices size={18} /> Pick from the game pool
            </button>
          )}
        </div>
      )}

      <div role="tablist" aria-label="Status" className="no-scrollbar glass mt-7 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1.5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = ui.tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(e) => {
                e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' });
                set({ tab: id });
              }}
              style={active ? { viewTransitionName: 'lib-tab' } : undefined}
              className={`relative flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors ${
                active
                  ? 'bg-cyan-400/15 text-cyan-200 shadow-[inset_0_0_0_1px_rgb(56_189_248/0.55),0_0_24px_-6px_rgb(56_189_248/0.6)]'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={16} />
              {label}
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[12px] leading-none ${
                  active ? 'bg-cyan-400/20 text-cyan-200' : 'bg-white/[0.06] text-slate-400'
                }`}
              >
                {counts[id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-72 lg:flex-none xl:w-80">
          <label htmlFor="lib-search" className="sr-only">
            Search
          </label>
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            id="lib-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or genre"
            className="field pl-10"
            autoComplete="off"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex lg:flex-1 lg:justify-end">
          <SelectBox id="lib-platform" label="Platform" icon={Monitor} value={ui.platform} onChange={(v) => set({ platform: v })} className="lg:w-48">
            <option value="all">Platform</option>
            {platforms.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </SelectBox>
          <SelectBox id="lib-genre" label="Genre" icon={Tag} value={ui.genre} onChange={(v) => set({ genre: v })} className="lg:w-48">
            <option value="all">Genre</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {genreLabel(g)}
              </option>
            ))}
          </SelectBox>
          <SelectBox id="lib-sort" label="Sort" icon={ArrowUpDown} value={ui.sort} onChange={(v) => set({ sort: v })} className="lg:w-48">
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </SelectBox>
          <button
            type="button"
            aria-pressed={ui.platinumOnly && showPlatinum}
            disabled={!showPlatinum}
            onClick={() => set({ platinumOnly: !ui.platinumOnly })}
            className={`flex h-11 items-center justify-center gap-2 rounded-xl px-3.5 text-[15px] font-semibold ring-1 ring-inset transition disabled:cursor-not-allowed disabled:opacity-40 ${
              ui.platinumOnly && showPlatinum
                ? 'bg-cyan-400 text-ink-950 ring-cyan-400'
                : 'bg-ink-950/70 text-slate-300 ring-white/10 hover:text-white hover:ring-white/20'
            }`}
          >
            <PlatinumIcon className="h-6" glow={false} /> Platinum only
          </button>
        </div>
      </div>

      {list.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 items-start gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((g) => (
            <GameCard key={g.id} game={g} upNextId={upNextId} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center">
          <Gamepad2 size={40} className="text-slate-600" />
          <p className="mt-4 font-display text-xl font-semibold text-white">
            {filtersActive ? 'No games match the filters' : 'No games here yet'}
          </p>
          <p className="mt-1 max-w-sm text-slate-400">
            {filtersActive
              ? 'Try another search or reset the filters.'
              : editMode
                ? 'Add a game and it will show up here.'
                : 'Check back later, or look at the other tabs.'}
          </p>
          <div className="mt-6">
            {filtersActive ? (
              <button type="button" onClick={clearFilters} className="btn-ghost">
                <X size={16} /> Reset filters
              </button>
            ) : (
              editMode && (
                <button type="button" onClick={onAdd} className="btn-primary">
                  <Plus size={18} /> Add game
                </button>
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
}
