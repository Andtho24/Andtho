import { CalendarClock, ChevronRight, Clock, Flag, Gamepad2, Info, ListPlus, Pencil, Play, Plus, Trophy, Twitch } from 'lucide-react';
import { CountUp, LiquidBar } from './fx';
import Cover, { coverVars, useCoverColor, useCoverSrc } from './Cover';
import { usePointerLight } from './Holo';
import { Chip, LiveDot, PlatformBadge } from './ui';
import { CHANNEL, genreLabel, platformInfo } from '../lib/constants';
import { fmtHours, fmtMonth, trophyInfo, trophyLong } from '../lib/format';

/** Bakgrunnen: coveret uskarpt som tekstur, og nordlys i spillets farger (fra GameTheme). */
function Backdrop({ game }) {
  const src = useCoverSrc(game.cover, game.title);
  return (
    <>
      <div className="pointer-events-none absolute inset-0 -z-20" aria-hidden="true">
        {src && <img src={src} alt="" className="h-full w-full scale-125 object-cover opacity-20 blur-3xl saturate-150" />}
      </div>
      <div className="aurora" aria-hidden="true">
        <span className="aurora-1" />
        <span className="aurora-2" />
        <span className="aurora-3" />
        <span className="aurora-band" />
        <span className="aurora-fade" />
      </div>
    </>
  );
}

/** Coveret i «Spiller nå»: glød i spillets farger, og det vipper mot musa. */
function HeroCover({ game, onOpen }) {
  const light = usePointerLight();
  return (
    <button
      type="button"
      onClick={() => onOpen(game.id)}
      {...light}
      className="tilt group relative mx-auto block w-full max-w-[240px] rounded-3xl sm:max-w-none"
      aria-label={`Show details for ${game.title}`}
    >
      <span className="game-glow" aria-hidden="true" />
      <span className="tilt-inner relative block rounded-3xl">
        <Cover cover={game.cover} title={game.title} eager className="game-ring relative rounded-3xl" />
        <span className="tilt-sheen" aria-hidden="true" />
      </span>
    </button>
  );
}

/** Kompakt kort under «Spiller nå»: mindre bilde gir tydelig hierarki. */
function UpNextCard({ game, editMode, onOpen, onStart, onShowAll }) {
  if (!game) {
    if (!editMode) return null;
    return (
      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-white/15 px-4 py-4 text-[15px] text-slate-400">
        <ListPlus size={20} className="shrink-0 text-slate-500" />
        <span className="flex-1">No game in the queue. Choose “Set as next up” on a game.</span>
        <button type="button" onClick={onShowAll} className="btn-ghost h-10 px-3.5 text-sm">
          Choose from All games
        </button>
      </div>
    );
  }
  return <UpNextInner game={game} editMode={editMode} onOpen={onOpen} onStart={onStart} />;
}

function UpNextInner({ game, editMode, onOpen, onStart }) {
  const info = platformInfo(game.platform);
  const meta = [info.short, genreLabel(game.genre), game.releaseYear].filter(Boolean).join(' · ');
  const { rgb, ready } = useCoverColor(game.cover, game.title);
  const light = usePointerLight();
  return (
    <div
      style={coverVars(rgb)}
      {...light}
      className="glass spot mt-8 flex flex-wrap items-center gap-4 sm:flex-nowrap rounded-[1.4rem] p-3 sm:gap-5 sm:p-4"
    >
      <button
        type="button"
        onClick={() => onOpen(game.id)}
        className="group flex min-w-0 flex-[1_1_100%] items-center gap-4 text-left sm:flex-1 sm:gap-5"
        aria-label={`Next up: ${game.title}. Show details`}
      >
        <span className="relative w-20 shrink-0 sm:w-24">
          <span className={`cover-glow cover-glow-sm ${ready ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
          <Cover cover={game.cover} title={game.title} className="relative rounded-xl ring-1 ring-white/10" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
            <ListPlus size={16} /> Next up
          </span>
          <span className="mt-1 line-clamp-2 font-display text-xl leading-snug font-bold text-white transition-colors group-hover:text-cyan-200 sm:text-2xl">
            {game.title}
          </span>
          <span className="mt-0.5 block text-[13px] text-slate-400">
            {meta}
            {game.plannedFor ? ` · planned for ${fmtMonth(game.plannedFor)}` : ''}
          </span>
        </span>
        {!editMode && <ChevronRight size={20} className="shrink-0 text-slate-500 transition group-hover:text-cyan-300" />}
      </button>
      {editMode && (
        <button type="button" onClick={() => onStart(game.id)} className="btn-ghost admin-fade relative z-[3] w-full rounded-full px-4 sm:w-auto">
          <Play size={16} /> Start as Now playing
        </button>
      )}
    </div>
  );
}

export default function NowPlaying({
  game,
  upNext,
  editMode,
  onFinish,
  onStart,
  hasSamples,
  onlySamples,
  onOpen,
  onEdit,
  onAdd,
  onShowPlanned,
  onShowAll,
  onRemoveSamples,
}) {
  const trophy = game ? trophyInfo(game) : null;
  return (
    <section
      id="spiller-na"
      className="relative isolate overflow-hidden border-b border-white/[0.06]"
      aria-labelledby="np-title"
    >
      {game && <Backdrop game={game} />}
      <div className="wrap pb-10 pt-8 sm:pt-10 lg:pb-12 lg:pt-12">
        {game ? (
          <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-10">
            <HeroCover game={game} onOpen={onOpen} />

            <div>
              <p className="game-text flex items-center gap-2.5 text-[15px] font-semibold">
                <LiveDot game /> Now playing
              </p>
              <h1
                id="np-title"
                className="mt-2 font-display text-[clamp(2.3rem,5vw,3.9rem)] font-extrabold leading-[1.02] tracking-[-0.025em] text-white [text-shadow:0_4px_40px_rgb(var(--cover)/0.35)]"
              >
                {game.title}
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                <PlatformBadge platform={game.platform} full />
                {game.genre && <Chip>{genreLabel(game.genre)}</Chip>}
                {game.releaseYear && <Chip>{game.releaseYear}</Chip>}
              </div>

              {game.statusNote && (
                <p className="mt-4 flex items-center gap-2 text-[15px] font-medium text-slate-200">
                  <Trophy size={17} className="game-text shrink-0" />
                  {game.statusNote}
                </p>
              )}
              {/* Ett panel: tallene side om side, trofélinja under i full bredde. */}
              <div className={`glass mt-5 rounded-2xl px-5 py-4 ${trophy ? 'max-w-xl' : 'w-fit'}`}>
                <div className="flex items-end gap-5 sm:gap-7">
                  <div>
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      <Clock size={13} /> Played
                    </p>
                    <p className="mt-2 font-mono text-[28px] font-bold leading-none text-white">
                      <CountUp value={game.hours || 0} decimals={Number.isInteger(game.hours || 0) ? 0 : 1} />
                      <span className="ml-1 text-[15px] text-slate-400">h</span>
                    </p>
                  </div>
                  {trophy && (
                    <>
                      <span className="w-px self-stretch bg-white/10" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                          <Trophy size={13} /> Trophies
                        </p>
                        <p className="mt-2 font-mono text-[28px] font-bold leading-none text-white">
                          {trophy.total ? (
                            <>
                              <CountUp value={trophy.earned} />
                              <span className="text-[15px] text-slate-400"> / {trophy.total}</span>
                            </>
                          ) : (
                            <>
                              <CountUp value={trophy.pct} />
                              <span className="text-[15px] text-slate-400">%</span>
                            </>
                          )}
                        </p>
                      </div>
                      {trophy.total ? (
                        <p className="font-mono text-[17px] font-bold leading-none text-cyan-300">
                          <CountUp value={trophy.pct} />%
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
                {trophy && <LiquidBar pct={trophy.pct} className="mt-4" label="Trophy progress" />}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                <a href={CHANNEL.twitch} target="_blank" rel="noopener noreferrer" className="col-span-2 btn rounded-full bg-[#9146ff] px-5 text-white shadow-[0_10px_30px_-10px_#9146ff] hover:bg-[#a970ff]">
                  <Twitch size={18} /> Watch on Twitch
                </a>
                {editMode && (
                  <button type="button" onClick={() => onFinish(game.id)} className="btn-ghost admin-fade col-span-2 rounded-full px-5 text-cyan-200 ring-cyan-400/50 hover:bg-cyan-400/10">
                    <Flag size={17} /> Mark as completed
                  </button>
                )}
                <button type="button" onClick={() => onOpen(game.id)} className={`btn-ghost rounded-full px-5 ${editMode ? '' : 'col-span-2'}`}>
                  <Info size={18} /> Details
                </button>
                {editMode && (
                  <button type="button" onClick={() => onEdit(game)} className="btn-ghost admin-fade rounded-full px-5">
                    <Pencil size={16} /> Edit
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-10">
            <div className="mx-auto grid aspect-square w-full max-w-[240px] place-items-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] sm:max-w-none">
              <Gamepad2 size={56} className="text-slate-600" />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-slate-400">Now playing</p>
              <h1 id="np-title" className="mt-2 font-display text-[clamp(2rem,4.2vw,3rem)] font-bold leading-[1.05] tracking-tight text-white">
                Nothing being played right now
              </h1>
              <p className="mt-3 max-w-md text-slate-400">
                {editMode
                  ? 'Set a game as “Now playing” and it shows up here with its cover and trophy progress.'
                  : 'The next playthrough hasn’t been picked yet. See what’s planned.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {editMode && (
                  <button type="button" onClick={onAdd} className="btn-primary">
                    <Plus size={18} /> Add game
                  </button>
                )}
                <button type="button" onClick={onShowPlanned} className="btn-ghost">
                  <CalendarClock size={18} /> See upcoming games
                </button>
              </div>
            </div>
          </div>
        )}

        <UpNextCard game={upNext} editMode={editMode} onOpen={onOpen} onStart={onStart} onShowAll={onShowAll} />

        {hasSamples && (
          <p className="mt-8 text-[13px] text-slate-400">
            {onlySamples ? 'The games shown now are sample data.' : 'The log still contains some sample games.'}{' '}
            {editMode && (
              <button type="button" onClick={onRemoveSamples} className="font-medium text-cyan-300 underline-offset-2 hover:underline">
                Remove the sample games
              </button>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
