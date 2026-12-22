import { CalendarCheck, CalendarClock, Clock, Flag, Gamepad2, ListPlus, Monitor, Pencil, Play, Quote, Tag, Trash2, Trophy } from 'lucide-react';
import { PlatinumIcon } from './Platinum';
import Cover, { coverVars, useCoverColor } from './Cover';
import { LiveDot, Modal } from './ui';
import { LiquidBar } from './fx';
import { TrophyRow } from './RecentTrophies';
import { CRITERIA, STATUS, genreLabel, verdictOf } from '../lib/constants';
import { fmtHours, fmtMonth, fmtScore, scoreLabel, totalScore, trophyInfo, trophyLong } from '../lib/format';

function ScoreRing({ value, color = '#22d3ee' }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[84px] w-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="7" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${(value / 10) * c} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-2xl font-bold tabular-nums text-white">
        {fmtScore(value)}
      </span>
    </div>
  );
}

function Fact({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[13px] text-slate-400">
        <Icon size={14} className="text-slate-500" />
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-white">{value}</dd>
    </div>
  );
}

export default function GameDetail({ game, trophies = [], editMode, isUpNext, onClose, onEdit, onDelete, onFinish, onPlayNow, onQueue }) {
  const total = game.status === 'completed' ? totalScore(game.ratings) : null;
  const trophy = trophyInfo(game);
  const verdict = verdictOf(game);
  const { rgb, ready } = useCoverColor(game.cover, game.title);

  return (
    <Modal onClose={onClose} labelledBy="detail-title" maxWidth="sm:max-w-[640px]" drawer>
      <div style={coverVars(rgb)} className="relative isolate">
        <span
          className={`pointer-events-none absolute -left-24 -top-24 -z-10 h-[26rem] w-[26rem] rounded-full bg-[rgb(var(--cover)/0.22)] blur-[90px] transition-opacity duration-700 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 top-0 h-64 overflow-hidden [mask-image:linear-gradient(#000_55%,transparent)] sm:h-72" aria-hidden="true">
          <Cover cover={game.cover} title={game.title} className="absolute inset-0 h-full w-full scale-125 opacity-60 blur-2xl saturate-150" />
          <span className="absolute inset-0 bg-gradient-to-b from-black/10 via-[#0d121a]/40 to-[#0d121a]" />
          <span className="absolute inset-0 bg-[radial-gradient(60%_80%_at_30%_30%,rgb(var(--cover)/0.35),transparent_70%)]" />
        </div>
        <div className="relative flex items-end gap-5 px-5 pt-16 sm:px-7 sm:pt-20">
          <div className="relative w-36 shrink-0 sm:w-44">
            <span className={`cover-glow ${ready ? 'opacity-70' : 'opacity-0'}`} aria-hidden="true" />
            <Cover cover={game.cover} title={game.title} alt={`Cover for ${game.title}`} eager className="cover-ring relative rounded-2xl" />
          </div>
          {game.platinum && (
            <div className="glass foil mb-2 flex items-center gap-2.5 rounded-2xl p-2.5 pr-4">
              <PlatinumIcon className="h-12" />
              <div>
                <p className="font-display font-bold text-cyan-100">Platinum</p>
                <p className="font-mono text-[12px] text-slate-400">{trophy?.total ? `${trophy.total}/${trophy.total}` : '100%'}</p>
              </div>
            </div>
          )}
        </div>

        <div className="relative p-5 sm:p-7">
          <p className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
            {game.status === 'playing' && <LiveDot small />}
            {STATUS[game.status].label}
            {(game.status === 'playing' || game.status === 'ongoing') && game.statusNote ? ` · ${game.statusNote}` : ''}
          </p>
          <h2 id="detail-title" className="mt-2 pr-12 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.02em] text-white sm:text-[2.4rem]">
            {game.title}
          </h2>

          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
            <Fact icon={Monitor} label="Platform" value={game.platform} />
            <Fact icon={Tag} label="Genre" value={genreLabel(game.genre)} />
            <Fact icon={Gamepad2} label="Released" value={game.releaseYear} />
            {game.status === 'completed' && (
              <Fact icon={CalendarCheck} label="Completed" value={fmtMonth(game.completedDate)} />
            )}
            {game.status === 'planned' && (
              <Fact icon={CalendarClock} label="Planned start" value={fmtMonth(game.plannedFor) || 'Not set'} />
            )}
            {['completed', 'playing', 'ongoing'].includes(game.status) && game.hours > 0 && (
              <Fact icon={Clock} label="Hours played" value={fmtHours(game.hours)} />
            )}
            {trophy?.total && !game.platinum ? <Fact icon={Trophy} label="Trophies" value={trophyLong(trophy)} /> : null}
          </dl>

          {trophy && !game.platinum && (
            <div className="mt-6">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-slate-400">Trophy progress</span>
                <span className="font-mono font-bold text-white">{trophy.pct}%</span>
              </div>
              <LiquidBar pct={trophy.pct} className="mt-2" label="Trophy progress" />
            </div>
          )}

          {verdict && (
            <div className="glass mt-6 p-4 sm:p-5">
              <p className="text-sm text-slate-400">Verdict</p>
              <p className={`mt-0.5 font-display text-2xl font-extrabold ${verdict.tone.split(' ')[0]}`}>{verdict.label}</p>
              <p className="mt-1 text-[13px] text-slate-400">An endless game, so it isn’t scored or ranked against story games.</p>
            </div>
          )}

          {total != null && (
            <div className="glass mt-6 p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <ScoreRing value={total} color={`rgb(${rgb})`} />
                <div>
                  <p className="text-sm text-slate-400">Total score</p>
                  <p className="font-display text-xl font-semibold text-white">{scoreLabel(total)}</p>
                  <p className="text-[13px] text-slate-500">Average of five categories</p>
                </div>
              </div>
              <ul className="mt-5 space-y-3.5">
                {CRITERIA.map(({ key, label, icon: Icon }) => {
                  const v = game.ratings[key];
                  return (
                    <li key={key}>
                      <div className="flex items-center justify-between gap-3 text-[15px]">
                        <span className="flex items-center gap-2 text-slate-300">
                          <Icon size={15} className="shrink-0 text-slate-500" />
                          {label}
                        </span>
                        <span className="font-mono font-bold text-white">{fmtScore(v)}</span>
                      </div>
                      <LiquidBar pct={v * 10} className="mt-1.5 !h-1.5" />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {game.notes && (
            <figure className="mt-6 flex gap-3">
              <Quote size={20} className="mt-0.5 shrink-0 text-cyan-300/70" />
              <blockquote className="text-[16px] leading-relaxed text-slate-300">{game.notes}</blockquote>
            </figure>
          )}

          {trophies.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm text-slate-400">Latest trophies</h3>
              <ul className="-mx-2 mt-1">
                {trophies.slice(0, 5).map((t) => (
                  <TrophyRow key={t.id} t={t} />
                ))}
              </ul>
            </div>
          )}

          {editMode && game.status !== 'completed' && game.status !== 'ongoing' && (
            <div className="glass admin-fade mt-8 p-3.5">
              <p className="text-sm text-slate-400">Front page</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {game.status === 'playing' ? (
                  <span className="inline-flex h-10 items-center gap-2 px-1 text-[15px] text-cyan-200">
                    <LiveDot small /> Shown as Now playing
                  </span>
                ) : (
                  <>
                    <button type="button" onClick={onPlayNow} className="btn-ghost h-10 px-3.5 text-sm">
                      <Play size={15} /> Set as Now playing
                    </button>
                    {isUpNext ? (
                      <span className="inline-flex h-10 items-center gap-2 px-1 text-sm text-cyan-200">
                        <ListPlus size={16} /> Next up
                      </span>
                    ) : (
                      <button type="button" onClick={onQueue} className="btn-ghost h-10 px-3.5 text-sm">
                        <ListPlus size={16} /> Set as next up
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {editMode && (
          <div className="admin-fade mt-6 flex flex-wrap gap-3">
            {game.status !== 'completed' && game.status !== 'ongoing' && (
              <button type="button" onClick={onFinish} className="btn-primary">
                <Flag size={16} /> Mark as completed
              </button>
            )}
            <button type="button" onClick={onEdit} className={['completed', 'ongoing'].includes(game.status) ? 'btn-primary' : 'btn-ghost'}>
              <Pencil size={16} /> Edit
            </button>
            <button type="button" onClick={onDelete} className="btn-ghost text-rose-200 hover:text-rose-100">
              <Trash2 size={16} /> Delete
            </button>
          </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
