import { ArrowRight, Infinity as Endless } from 'lucide-react';
import { HoloThumb, usePointerLight } from './Holo';
import { fmtHours, trophyInfo, trophyShort } from '../lib/format';
import { platformInfo, verdictOf } from '../lib/constants';

function Card({ game, onOpen }) {
  const light = usePointerLight();
  const v = verdictOf(game);
  const t = trophyInfo(game);
  const meta = [platformInfo(game.platform).short, game.hours ? fmtHours(game.hours, true) : null, t ? `${trophyShort(t)} trophies` : null];
  return (
    <button type="button" onClick={() => onOpen(game.id)} {...light} className="glass spot group flex w-full items-center gap-4 p-3 text-left transition hover:-translate-y-0.5 sm:p-4">
      <HoloThumb game={game} className="w-20 rounded-xl ring-1 ring-white/10 sm:w-24" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-display text-lg font-bold leading-snug text-white transition-colors group-hover:text-cyan-200">{game.title}</span>
        {game.statusNote && <span className="mt-0.5 block text-[15px] text-slate-300">{game.statusNote}</span>}
        <span className="mt-0.5 block text-[13px] text-slate-400">{meta.filter(Boolean).join(' · ')}</span>
        {v && <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none ring-1 ring-inset ${v.tone}`}>{v.label}</span>}
      </span>
    </button>
  );
}

/** Forsiden: spill uten rulletekst (NHL, FC …). Vises bare når det finnes noen. */
export default function EndlessGames({ games, onOpen, onAll }) {
  const list = games.filter((g) => g.status === 'ongoing').sort((a, b) => b.updatedAt - a.updatedAt);
  if (!list.length) return null;
  return (
    <section className="wrap pb-14 lg:pb-20" aria-labelledby="endless-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="endless-title" className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-[-0.02em] text-white sm:text-3xl">
            <Endless size={26} className="text-emerald-300" /> Endless games
          </h2>
          <p className="mt-1 text-sm text-slate-400">No credits to reach, so no score. Just hours and a verdict.</p>
        </div>
        {list.length > 3 && (
          <button type="button" onClick={onAll} className="inline-flex h-10 items-center gap-1 rounded-lg px-2 text-sm font-medium text-cyan-300 hover:bg-white/5">
            See all <ArrowRight size={15} />
          </button>
        )}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(340px,1fr))]">
        {list.slice(0, 3).map((g) => (
          <Card key={g.id} game={g} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}
