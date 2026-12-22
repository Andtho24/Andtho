import { useMemo, useState } from 'react';
import { CalendarDays, Crown, ListOrdered, Monitor, Trophy } from 'lucide-react';
import { withTransition } from './fx';
import Cover from './Cover';
import { PlatinumIcon } from './Platinum';
import { HoloLayers, HoloThumb, metalFor, usePointerLight } from './Holo';
import { SelectBox } from './ui';
import { platformInfo } from '../lib/constants';
import { fmtHours, fmtMonth, fmtScore, scoreLabel } from '../lib/format';
import { rankGames, rankOf } from '../lib/stats';

const PEDESTAL = ['h-32', 'h-24', 'h-16'];
const vtName = (id) => `rank-${String(id).replace(/[^a-zA-Z0-9_-]/g, '')}`;
/* Gull, sølv og bronse etter plassering (delt plass gir samme metall). */
const METAL = {
  gold: { text: 'text-amber-200', ring: 'ring-amber-300/45', pedestal: 'metal-gold text-amber-950' },
  silver: { text: 'text-slate-100', ring: 'ring-slate-200/35', pedestal: 'metal-silver text-slate-800' },
  bronze: { text: 'text-orange-200', ring: 'ring-orange-300/35', pedestal: 'metal-bronze text-orange-950' },
};
const ORDER = ['sm:order-2', 'sm:order-1', 'sm:order-3'];

const metaOf = (g) =>
  [platformInfo(g.platform).short, fmtMonth(g.completedDate, true), g.hours ? fmtHours(g.hours, true) : null]
    .filter(Boolean)
    .join(' · ');

const ord = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const placeText = (e) => (e.tied ? `Tied ${ord(e.rank)} place` : `${ord(e.rank)} place`);

function PodiumCard({ e, place, onOpen }) {
  const metal = metalFor(e.rank) || 'bronze';
  const m = METAL[metal];
  const light = usePointerLight();
  return (
    <div className={`podium-col flex flex-col ${ORDER[place]}`} style={{ viewTransitionName: vtName(e.g.id) }}>
      {e.rank === 1 && (
        <Crown size={34} className="crown mx-auto mb-2 hidden text-amber-300 sm:block" aria-hidden="true" />
      )}
      <button
        type="button"
        onClick={() => onOpen(e.g.id)}
        {...light}
        className={`holo spot group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl bg-ink-850/80 p-3 text-left ring-1 ring-inset backdrop-blur transition duration-300 hover:-translate-y-2 hover:shadow-[0_30px_60px_-24px_rgb(0_0_0/0.9)] sm:flex-col sm:items-stretch sm:rounded-b-none sm:p-4 ${m.ring} ${e.rank === 1 ? 'shadow-[0_0_60px_-18px_rgb(252_211_77/0.7)]' : ''}`}
      >
        <HoloLayers variant={metal} metal seed={`${e.g.id}-${metal}`} />
        <span className="relative block w-20 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10 sm:w-full">
          <Cover cover={e.g.cover} title={e.g.title} />
          {e.g.platinum && <HoloLayers seed={e.g.id} />}
          {e.g.platinum && <PlatinumIcon className="absolute right-1.5 top-1.5 h-7 sm:right-2 sm:top-2 sm:h-11" alt="Platinum" />}
        </span>
        <span className="relative block min-w-0 flex-1">
          <span className={`block font-display text-sm font-semibold ${m.text}`}>{placeText(e)}</span>
          <span className="line-clamp-2 font-display text-[17px] font-bold leading-snug text-white transition-colors group-hover:text-cyan-200 sm:min-h-[3.5rem] sm:text-xl">
            {e.g.title}
          </span>
          <span className="block truncate text-[13px] text-slate-400">{metaOf(e.g)}</span>
        </span>
        <span className="relative flex shrink-0 flex-col items-end sm:flex-row sm:items-baseline sm:justify-between">
          <span className="font-mono text-3xl font-bold text-white sm:text-4xl">{fmtScore(e.s)}</span>
          <span className="text-[13px] text-slate-400 sm:text-sm">{scoreLabel(e.s)}</span>
        </span>
      </button>
      <div
        className={`pedestal-block hidden place-items-center rounded-b-2xl font-display text-5xl font-extrabold sm:grid ${m.pedestal} ${PEDESTAL[place]}`}
        aria-hidden="true"
      >
        {e.rank}
      </div>
    </div>
  );
}

/* Ledig plass på pallen, så scenen er hel også med ett eller to spill. */
function OpenSpot({ place }) {
  const m = METAL[['gold', 'silver', 'bronze'][place]];
  return (
    <div className={`podium-col hidden flex-col sm:flex ${ORDER[place]}`}>
      <div className="flex flex-col rounded-t-2xl border border-b-0 border-dashed border-white/15 bg-white/[0.02] p-4">
        <span className="grid aspect-square w-full place-items-center rounded-xl bg-white/[0.025]">
          <Trophy size={44} strokeWidth={1.4} className="text-slate-600" aria-hidden="true" />
        </span>
        <span className={`mt-4 font-display text-sm font-semibold ${m.text}`}>{ord(place + 1)} place</span>
        <span className="min-h-[3.5rem] font-display text-xl font-bold leading-snug text-slate-300">Open spot</span>
        <span className="text-[13px] text-slate-400">Waiting for the next completed game</span>
      </div>
      <div
        className={`pedestal-block grid place-items-center rounded-b-2xl font-display text-5xl font-extrabold opacity-40 ${m.pedestal} ${PEDESTAL[place]}`}
        aria-hidden="true"
      >
        {place + 1}
      </div>
    </div>
  );
}

export default function TopList({ games, editMode, onOpen }) {
  const [platform, setPlatform] = useState('all');
  const [year, setYear] = useState('all');
  const [platOnly, setPlatOnly] = useState(false);

  const all = useMemo(() => rankGames(games), [games]);
  const platforms = useMemo(() => [...new Set(all.map((x) => x.g.platform))].sort((a, b) => a.localeCompare(b, 'en')), [all]);
  const years = useMemo(
    () => [...new Set(all.map((x) => x.g.completedDate.slice(0, 4)).filter(Boolean))].sort().reverse(),
    [all],
  );

  const ranked = useMemo(() => {
    const list = all.filter(
      (x) =>
        (platform === 'all' || x.g.platform === platform) &&
        (year === 'all' || x.g.completedDate.startsWith(year)) &&
        (!platOnly || x.g.platinum),
    );
    const scores = list.map((x) => x.s);
    return list.map((x) => ({ ...x, rank: rankOf(x.s, scores), tied: scores.filter((s) => s === x.s).length > 1 }));
  }, [all, platform, year, platOnly]);

  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const filtered = platform !== 'all' || year !== 'all' || platOnly;

  return (
    <section className="wrap pb-16 pt-10 lg:pb-20 lg:pt-14" aria-labelledby="top-title">
      <div className="mx-auto max-w-4xl">
      <h1 id="top-title" className="font-display text-[clamp(2rem,4.6vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-white">
        Top list
      </h1>
      <p className="mt-3 max-w-xl text-[17px] text-slate-400">
        All completed games ranked by total score. Equal scores share a place.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <SelectBox id="top-platform" label="Platform" icon={Monitor} value={platform} onChange={(v) => withTransition(() => setPlatform(v))} className="sm:w-52">
          <option value="all">Platform</option>
          {platforms.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </SelectBox>
        <SelectBox id="top-year" label="Year completed" icon={CalendarDays} value={year} onChange={(v) => withTransition(() => setYear(v))} className="sm:w-44">
          <option value="all">Year</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </SelectBox>
        <button
          type="button"
          aria-pressed={platOnly}
          onClick={() => withTransition(() => setPlatOnly((v) => !v))}
          className={`col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl px-3.5 text-[15px] font-semibold ring-1 ring-inset transition sm:col-span-1 ${
            platOnly ? 'bg-cyan-400 text-ink-950 ring-cyan-400' : 'bg-ink-950/70 text-slate-300 ring-white/10 hover:text-white hover:ring-white/20'
          }`}
        >
          <PlatinumIcon className="h-6" glow={false} /> Platinum only
        </button>
      </div>

      {ranked.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center">
          <ListOrdered size={40} className="text-slate-600" />
          <p className="mt-4 font-display text-xl font-semibold text-white">
            {filtered ? 'No games match the filters' : 'The top list is empty so far'}
          </p>
          <p className="mt-1 max-w-sm text-slate-400">
            {filtered
              ? 'Try another platform or year.'
              : editMode
                ? 'Mark the game you’re playing as completed and it lands here with its score.'
                : 'Games show up here once they’re completed and scored.'}
          </p>
        </div>
      ) : (
        <>
          <div className="stage relative mt-10 grid gap-3 sm:grid-cols-3 sm:items-end sm:gap-5 sm:pt-16">
            <span className="stage-light" aria-hidden="true" />
            {podium.map((e, i) => (
              <PodiumCard key={e.g.id} e={e} place={i} onOpen={onOpen} />
            ))}
            {!filtered && [0, 1, 2].slice(podium.length).map((i) => <OpenSpot key={i} place={i} />)}
          </div>

          {rest.length > 0 && (
            <ol className="mt-8 space-y-2" aria-label="Rest of the list">
              {rest.map((e) => (
                <li key={e.g.id} style={{ viewTransitionName: vtName(e.g.id) }}>
                  <button
                    type="button"
                    onClick={() => onOpen(e.g.id)}
                    className="glass spot group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:-translate-y-0.5 sm:gap-4"
                  >
                    <span className="flex w-10 shrink-0 flex-col items-center sm:w-12">
                      <span className="font-mono text-2xl font-bold text-slate-300">{e.rank}</span>
                      {e.tied && <span className="text-[13px] leading-none text-slate-500">tied</span>}
                    </span>
                    <HoloThumb game={e.g} className="w-14 rounded-lg ring-1 ring-white/10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-semibold text-white transition-colors group-hover:text-cyan-300">
                        {e.g.title}
                      </span>
                      <span className="block truncate text-[13px] text-slate-400">{metaOf(e.g)}</span>
                    </span>
                    {e.g.platinum && <PlatinumIcon className="h-9" alt="Platinum" />}
                    <span className="w-14 shrink-0 text-right font-mono text-2xl font-bold text-white">{fmtScore(e.s)}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      </div>
    </section>
  );
}
