import { useState } from 'react';
import { Eye, Trophy } from 'lucide-react';
import { PlatinumIcon } from './Platinum';
import { fmtAgo } from '../lib/format';

const METAL = {
  bronze: { label: 'Bronze', icon: 'text-orange-300', bg: 'bg-orange-400/10 ring-orange-300/25' },
  silver: { label: 'Silver', icon: 'text-slate-200', bg: 'bg-slate-200/10 ring-slate-200/25' },
  gold: { label: 'Gold', icon: 'text-amber-300', bg: 'bg-amber-300/10 ring-amber-300/30' },
  platinum: { label: 'Platinum', icon: '', bg: 'bg-sky-300/10 ring-sky-200/40' },
};

/** Ett trofé. Skjulte trofeer (ofte historien) viser navnet, men beskrivelsen først når noen ber om det. */
export function TrophyRow({ t, gameTitle, onOpen }) {
  const [shown, setShown] = useState(!t.hidden);
  const m = METAL[t.type];
  return (
    <li className="flex items-center gap-3.5 rounded-xl p-2">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${m.bg}`} title={m.label}>
        {t.type === 'platinum' ? <PlatinumIcon className="h-9" alt="Platinum" /> : <Trophy size={22} className={m.icon} aria-label={m.label} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug text-white">{t.name}</p>
        {t.detail &&
          (shown ? (
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-slate-400">{t.detail}</p>
          ) : (
            <button type="button" onClick={() => setShown(true)} aria-label={`Show how to get ${t.name} (may contain spoilers)`} className="-mb-1 inline-flex items-center gap-1.5 py-1 text-left text-[13px] leading-snug text-slate-400 hover:text-white">
              <Eye size={14} className="shrink-0" /> Possible spoiler, show
            </button>
          ))}
        <p className="mt-0.5 text-[13px] text-slate-400">
          {gameTitle && (
            <button type="button" onClick={onOpen} className="py-0.5 font-medium text-cyan-300 hover:text-cyan-200 hover:underline">
              {gameTitle}
            </button>
          )}
          {gameTitle && ' · '}
          {fmtAgo(t.earnedAt)}
        </p>
      </div>
      {t.rarity != null && (
        <p className="shrink-0 text-right font-mono text-[13px] font-bold text-slate-200" title={`${t.rarity}% of players have this trophy`}>
          {t.rarity}%<span className="block font-sans text-[12px] font-normal text-slate-400">of players</span>
        </p>
      )}
    </li>
  );
}

/** Forsiden: de siste trofeene fra PSN, med hvor sjeldne de er. */
export default function RecentTrophies({ trophies, games, onOpen }) {
  const byId = new Map(games.map((g) => [g.id, g]));
  const list = trophies.filter((t) => byId.has(t.gameId)).slice(0, 6);
  if (!list.length) return null;
  const week = trophies.filter((t) => byId.has(t.gameId) && Date.now() - t.earnedAt < 7 * 864e5).length;
  return (
    <section className="wrap pt-14 lg:pt-20" aria-labelledby="trophies-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="trophies-title" className="font-display text-3xl font-extrabold tracking-[-0.02em] text-white sm:text-[2.6rem]">
          Recent trophies
        </h2>
        {week > 0 && <p className="text-sm text-slate-400">{week} in the last 7 days</p>}
      </div>
      <ul className="glass mt-6 grid gap-x-8 gap-y-1 p-3 sm:p-4 lg:grid-cols-2">
        {list.map((t) => (
          <TrophyRow key={t.id} t={t} gameTitle={byId.get(t.gameId).title} onOpen={() => onOpen(t.gameId)} />
        ))}
      </ul>
    </section>
  );
}
