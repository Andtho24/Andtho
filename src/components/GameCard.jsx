import { Bookmark, CalendarCheck, CalendarClock, Clock, Infinity as Endless, ListPlus, Trophy } from 'lucide-react';
import Cover from './Cover';
import { HoloLayers, usePointerLight } from './Holo';
import { LiveDot, PlatformBadge, PlatinumMark, ScorePill } from './ui';
import { fmtHours, fmtMonth, scoreOf, trophyInfo, trophyShort } from '../lib/format';
import { genreLabel, verdictOf } from '../lib/constants';

function StatusChip({ status, upNext }) {
  const base =
    'inline-flex items-center gap-1.5 rounded-md bg-ink-950/80 px-2 py-1 text-[13px] font-semibold leading-none ring-1 ring-inset backdrop-blur-md';
  if (status === 'playing')
    return (
      <span className={`${base} text-cyan-300 ring-cyan-400/40`}>
        <LiveDot small /> Now playing
      </span>
    );
  if (upNext)
    return (
      <span className={`${base} text-cyan-200 ring-cyan-400/40`}>
        <ListPlus size={13} /> Next up
      </span>
    );
  if (status === 'planned')
    return (
      <span className={`${base} text-slate-100 ring-white/15`}>
        <CalendarClock size={13} /> Upcoming
      </span>
    );
  if (status === 'ongoing')
    return (
      <span className={`${base} text-emerald-200 ring-emerald-300/35`}>
        <Endless size={14} /> Endless
      </span>
    );
  if (status === 'backlog')
    return (
      <span className={`${base} text-slate-100 ring-white/15`}>
        <Bookmark size={13} /> Wishlist
      </span>
    );
  return <span />;
}

function Meta({ game }) {
  const items = [];
  const t = trophyInfo(game);
  if (game.status === 'completed') {
    if (game.hours) items.push([Clock, fmtHours(game.hours, true)]);
    if (game.completedDate) items.push([CalendarCheck, fmtMonth(game.completedDate, true)]);
    if (t?.total && !game.platinum) items.push([Trophy, trophyShort(t)]);
  } else if (game.status === 'playing' || game.status === 'ongoing') {
    if (game.hours) items.push([Clock, fmtHours(game.hours, true)]);
    if (t) items.push([Trophy, t.total ? `${trophyShort(t)} · ${t.pct}%` : trophyShort(t)]);
  } else if (game.status === 'planned') {
    items.push([CalendarClock, game.plannedFor ? fmtMonth(game.plannedFor, true) : 'Date not set']);
  } else {
    items.push([Bookmark, 'Considering']);
  }
  return (
    <span className="mt-1.5 flex min-h-[20px] flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12.5px] text-slate-400">
      {items.map(([Icon, text]) => (
        <span key={text} className="inline-flex items-center gap-1">
          <Icon size={13} className="text-slate-500" />
          {text}
        </span>
      ))}
    </span>
  );
}

export default function GameCard({ game, upNextId, onOpen }) {
  const score = scoreOf(game);
  const light = usePointerLight();
  const plat = game.platinum;
  return (
    <button
      type="button"
      onClick={() => onOpen(game.id)}
      {...light}
      style={{ viewTransitionName: `card-${String(game.id).replace(/[^a-zA-Z0-9_-]/g, '')}` }}
      className="group block w-full rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-4 focus-visible:ring-offset-ink-900"
    >
      <span
        className={`spot tilt3d relative block overflow-hidden rounded-[1.25rem] ring-1 transition-shadow duration-300 ${
          plat
            ? 'holo foil ring-sky-200/30 group-hover:shadow-[0_24px_60px_-16px_rgba(147,197,253,.65)] group-hover:ring-sky-200/70'
            : 'ring-white/10 group-hover:shadow-[0_24px_60px_-18px_rgba(56,189,248,.5)] group-hover:ring-cyan-400/50'
        }`}
      >
        <Cover
          cover={game.cover}
          title={game.title}
          imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {plat && <HoloLayers seed={game.id} />}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <span className="absolute left-2.5 top-2.5">
          <PlatformBadge platform={game.platform} />
        </span>
        {game.platinum && <PlatinumMark className="absolute right-2 top-2" />}
        <span className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
          <StatusChip status={game.status} upNext={upNextId === game.id} />
          {score != null && <ScorePill value={score} />}
        </span>
      </span>
      <span className="mt-3 block px-0.5">
        <span className="line-clamp-2 font-display font-bold leading-snug text-white transition-colors group-hover:text-cyan-300">
          {game.title}
        </span>
        <span className="block truncate text-sm text-slate-400">
          {[genreLabel(game.genre), game.releaseYear].filter(Boolean).join(' · ')}
        </span>
        <Meta game={game} />
        {verdictOf(game) && <span className={`mt-1 block text-[13px] font-semibold ${verdictOf(game).tone.split(' ')[0]}`}>{verdictOf(game).label}</span>}
      </span>
    </button>
  );
}
