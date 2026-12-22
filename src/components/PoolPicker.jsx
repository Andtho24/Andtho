import { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, ImageOff, Plus, RotateCcw, Search } from 'lucide-react';
import { reducedMotion } from './fx';
import Cover from './Cover';
import { Modal } from './ui';
import { buildHLPool, poolKey, titleKey } from '../lib/pool';

/**
 * «Hent fra spillpoolen»: velg et spill fra spillpoolen, så åpnes skjemaet
 * med tittel, utgivelsesår og bilde fylt ut. Resten fyller du inn selv.
 * Spill som allerede ligger i loggen, vises ikke.
 */
const CELL = 132; // kortbredde + mellomrom i spaken

/**
 * Spilleautomaten: en rekke cover suser forbi og bremser ned på et tilfeldig spill
 * fra poolen. Ingen lyd, bare visuell spenning. «Redusert bevegelse» viser svaret med en gang.
 */
function Roulette({ entries, onPick }) {
  const [reel, setReel] = useState(null); // { items, winner }
  const [phase, setPhase] = useState('idle'); // idle | spinning | done
  const [x, setX] = useState(0);
  const winRef = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const spin = () => {
    if (!entries.length || phase === 'spinning') return;
    const winner = entries[Math.floor(Math.random() * entries.length)];
    const items = Array.from({ length: 34 }, () => entries[Math.floor(Math.random() * entries.length)]);
    items[30] = winner;
    setReel({ items, winner });
    setX(0);
    if (reducedMotion()) {
      setX(-(30 * CELL));
      setPhase('done');
      return;
    }
    setPhase('spinning');
    // Neste bilde: start reisen. Litt tilfeldig landing innenfor kortet gjør det mer levende.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setX(-(30 * CELL) + Math.round((Math.random() - 0.5) * 60))),
    );
    timer.current = setTimeout(() => {
      setX(-(30 * CELL));
      setPhase('done');
    }, 3600);
  };

  return (
    <div className="border-b border-white/[0.06] px-5 py-6 sm:px-7">
      <div className="relative overflow-hidden rounded-2xl bg-black/40 py-4 ring-1 ring-inset ring-white/10 [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]">
        <div
          className="flex gap-3 will-change-transform"
          style={{
            paddingLeft: `calc(50% - ${(CELL - 12) / 2}px)`,
            transform: `translateX(${x}px)`,
            transition: phase === 'spinning' ? 'transform 3.4s cubic-bezier(0.12, 0.72, 0.1, 1)' : phase === 'done' ? 'transform .35s cubic-bezier(.2,1.6,.3,1)' : 'none',
          }}
          aria-hidden="true"
        >
          {(reel?.items ?? entries.slice(0, 12)).map((e, i) => (
            <span
              key={i}
              className={`w-[120px] shrink-0 overflow-hidden rounded-xl ring-1 transition duration-500 ${
                phase === 'done' && i === 30 ? 'scale-110 ring-2 ring-cyan-300 shadow-[0_0_40px_-4px_rgb(56_189_248)]' : 'ring-white/10'
              } ${phase === 'done' && i !== 30 ? 'opacity-30 blur-[1px]' : ''}`}
            >
              <Cover cover={e.cover} title={e.title} />
            </span>
          ))}
        </div>
        <span className={`pointer-events-none absolute inset-y-2 left-1/2 w-[2px] -translate-x-1/2 rounded bg-cyan-300 shadow-[0_0_14px_rgb(56_189_248)] transition-opacity duration-300 ${phase === 'done' ? 'opacity-0' : ''}`} aria-hidden="true" />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
        {phase === 'done' && reel ? (
          <p className="slide-in min-w-0">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.18em] text-cyan-300">The pool has chosen</span>
            <span className="block truncate font-display text-2xl font-extrabold text-white">{reel.winner.title}</span>
            <span className="font-mono text-[13px] text-slate-400">{reel.winner.year}</span>
          </p>
        ) : (
          <p className="text-[15px] text-slate-400">{phase === 'spinning' ? 'Spinning …' : 'Can’t decide? Let the pool pick for you.'}</p>
        )}
        <div className="flex gap-2">
          {phase === 'done' && reel && (
            <button type="button" ref={winRef} onClick={() => onPick(reel.winner)} className="btn-primary rounded-full px-5">
              <Plus size={18} /> Add this game
            </button>
          )}
          <button type="button" onClick={spin} disabled={!entries.length || phase === 'spinning'} className="btn-ghost rounded-full px-5">
            {phase === 'done' ? <RotateCcw size={17} /> : <Dices size={18} />}
            {phase === 'done' ? 'Spin again' : 'Spin'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PoolPicker({ games, pool, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [onlyCover, setOnlyCover] = useState(false);

  const entries = useMemo(() => {
    const inLog = new Set(games.filter((g) => !g.sample).map((g) => poolKey(g.title, g.releaseYear)));
    const inLogNoYear = new Set(games.filter((g) => !g.sample && !g.releaseYear).map((g) => titleKey(g.title)));
    return buildHLPool(games, pool)
      .filter((e) => e.source !== 'games' && !inLog.has(poolKey(e.title, e.year)) && !inLogNoYear.has(titleKey(e.title)))
      .sort((a, b) => a.title.localeCompare(b.title, 'en') || a.year - b.year);
  }, [games, pool]);

  const q = titleKey(query);
  const shown = entries.filter((e) => (!onlyCover || e.cover) && (!q || titleKey(e.title).includes(q) || String(e.year).includes(query.trim())));

  return (
    <Modal onClose={onClose} labelledBy="pick-title" maxWidth="max-w-4xl">
      <div className="border-b border-white/[0.06] px-5 py-5 pr-16 sm:px-7">
        <h2 id="pick-title" className="font-display text-2xl font-bold text-white">
          Pick from the game pool
        </h2>
        <p className="mt-1 text-[15px] text-slate-400">
          Choose a game and the title, release year and cover are filled in. You add the rest (status, hours, trophies, scores …) yourself before saving.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="relative min-w-[14rem] flex-1">
            <span className="sr-only">Search the game pool</span>
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or year"
              className="h-11 w-full rounded-xl bg-black/30 pl-10 pr-3 text-[15px] text-white ring-1 ring-inset ring-white/10 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={onlyCover} onChange={(e) => setOnlyCover(e.target.checked)} className="h-4 w-4 accent-cyan-400" />
            Only with cover
          </label>
          <span className="text-sm text-slate-500">
            {shown.length} of {entries.length}
          </span>
        </div>
      </div>

      <Roulette entries={entries} onPick={onPick} />

      <div className="px-5 py-5 sm:px-7">
        <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-500">Or pick one yourself</p>
        {shown.length ? (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {shown.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => onPick(e)}
                  className="group block w-full rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  aria-label={`Add ${e.title} (${e.year})`}
                >
                  <span className="relative block overflow-hidden rounded-xl ring-1 ring-white/10 transition group-hover:-translate-y-0.5 group-hover:ring-cyan-400/60">
                    <Cover cover={e.cover} title={e.title} />
                    {!e.cover && (
                      <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-slate-300" title="No cover">
                        <ImageOff size={13} />
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 line-clamp-2 block text-[13px] font-semibold leading-snug text-slate-200 group-hover:text-cyan-200">{e.title}</span>
                  <span className="block text-[12px] tabular-nums text-slate-500">{e.year}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-slate-400">
            {entries.length ? 'No games in the pool match the search.' : 'All the games in the pool are already in your log.'}
          </p>
        )}
      </div>
    </Modal>
  );
}
