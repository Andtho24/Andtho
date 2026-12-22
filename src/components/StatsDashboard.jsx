import { CircleCheck, Clock, Monitor, Star, Tag } from 'lucide-react';
import { fmtHours, fmtInt, fmtScore } from '../lib/format';
import { genreLabel } from '../lib/constants';

const genreSub = (g) =>
  [`${g.count} ${g.count === 1 ? 'game' : 'games'} played`, `${fmtInt(g.hours)} h`, g.avg != null ? `average ${fmtScore(g.avg)}` : null].filter(Boolean).join(' · ');
import { PlatinumIcon } from './Platinum';
import { usePointerLight } from './Holo';
import { CountUp, LiquidBar } from './fx';

function Tile({ icon: Icon, iconNode, label, num, decimals = 0, unit, accent, children }) {
  const light = usePointerLight();
  return (
    <div {...light} className="glass spot flex flex-col p-4 sm:p-5">
      <p className="flex items-center gap-2 text-sm text-slate-400">
        {iconNode ?? <Icon size={16} className={accent ? 'text-cyan-300' : 'text-slate-500'} />}
        {label}
      </p>
      <p className={`mt-3 font-mono text-[34px] font-bold leading-none sm:text-[42px] ${accent ? 'text-cyan-300 [text-shadow:0_0_24px_rgb(56_189_248/0.5)]' : 'text-white'}`}>
        {num == null ? '–' : <CountUp value={num} decimals={decimals} />}
        {unit && <span className="ml-1 text-lg font-semibold text-slate-500">{unit}</span>}
      </p>
      <div className="mt-auto pt-4">{children}</div>
    </div>
  );
}

function Meter({ value, label, tone }) {
  return (
    <div>
      <LiquidBar pct={Math.max(0, Math.min(100, value))} tone={tone} className="!h-2" />
      <p className="mt-2 text-[13px] text-slate-400">{label}</p>
    </div>
  );
}

/** Liggende søyler: lederen glødende, resten dempet, verdien i monospace. */
function BarPanel({ icon: Icon, title, lead, leadSub, rows, empty }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const light = usePointerLight();
  return (
    <div {...light} className="glass spot p-5 sm:p-6">
      <p className="flex items-center gap-2 text-sm text-slate-400">
        <Icon size={16} className="text-cyan-300" />
        {title}
      </p>
      {rows.length ? (
        <>
          <p className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-white">{lead}</p>
          <p className="mt-1 text-[13px] text-slate-400">{leadSub}</p>
          <ul className="mt-5 space-y-3.5">
            {rows.slice(0, 5).map((r, i) => (
              <li key={r.name} title={r.tip}>
                <div className="flex items-baseline justify-between gap-3 text-[15px]">
                  <span className={`truncate ${i === 0 ? 'font-semibold text-white' : 'text-slate-300'}`}>{r.name}</span>
                  <span className="shrink-0 font-mono text-[13px] text-slate-400">{r.display}</span>
                </div>
                {i === 0 ? (
                  <LiquidBar pct={Math.max(3, (r.value / max) * 100)} className="mt-1.5 !h-2" />
                ) : (
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full rounded-full bg-cyan-400/40 transition-[width] duration-1000" style={{ width: `${Math.max(3, (r.value / max) * 100)}%` }} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-slate-400">{empty}</p>
      )}
    </div>
  );
}

export default function StatsDashboard({ stats }) {
  const platRate = stats.completed ? Math.round((stats.platinum / stats.completed) * 100) : 0;
  const topPlat = stats.platforms[0];
  const topGenre = stats.genres[0];

  return (
    <section className="wrap py-14 lg:py-20" aria-labelledby="stats-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="stats-title" className="font-display text-3xl font-extrabold tracking-[-0.02em] text-white sm:text-[2.6rem]">
          Stats
        </h2>
        <p className="text-sm text-slate-400">Calculated automatically from the games in the log</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile icon={CircleCheck} label="Games completed" num={stats.completed}>
          <p className="text-[13px] text-slate-400">of {fmtInt(stats.started)} {stats.started === 1 ? 'game' : 'games'} started</p>
        </Tile>
        <Tile iconNode={<PlatinumIcon className="h-5" glow={false} />} label="Platinum" num={stats.platinum} accent>
          <Meter tone="platinum" value={platRate} label={stats.completed ? `${platRate}% of completed games` : 'No completed games yet'} />
        </Tile>
        <Tile icon={Clock} label="Hours played" num={stats.hours} unit="h">
          <p className="text-[13px] text-slate-400">
            {stats.hoursPerGame != null ? `About ${fmtInt(stats.hoursPerGame)} h per game` : 'Includes the game being played now'}
          </p>
        </Tile>
        <Tile icon={Star} label="Average score" num={stats.avg} decimals={1} unit="/10">
          <Meter
            value={(stats.avg ?? 0) * 10}
            label={stats.best ? `Highest: ${stats.best.title} (${fmtScore(stats.best.score)})` : 'No scores yet'}
          />
        </Tile>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Med bare én plattform sier plattformpanelet ingenting – vis hvor timene har gått i stedet. */}
        {stats.platforms.length === 1 && stats.topGames.length > 1 ? (
          <BarPanel
            icon={Clock}
            title="Most played game"
            lead={stats.topGames[0].title}
            leadSub={`${Math.round((stats.topGames[0].hours / stats.hours) * 100)}% of all hours on ${topPlat.name}`}
            rows={stats.topGames.map((g) => ({
              name: g.title,
              value: g.hours,
              display: fmtHours(g.hours, true),
              tip: `${g.title}: ${fmtHours(g.hours, true)}`,
            }))}
          />
        ) : (
          <BarPanel
            icon={Monitor}
            title="Most played platform"
            lead={topPlat?.name}
            leadSub={topPlat ? `${fmtInt(topPlat.hours)} hours across ${topPlat.count} games` : ''}
            rows={stats.platforms.map((p) => ({
              name: p.name,
              value: p.hours,
              display: `${fmtInt(p.hours)} h`,
              tip: `${p.name}: ${fmtInt(p.hours)} hours, ${p.count} games`,
            }))}
            empty="No hours logged yet."
          />
        )}
        <BarPanel
          icon={Tag}
          title="Favourite genre"
          lead={topGenre && genreLabel(topGenre.name)}
          leadSub={topGenre ? genreSub(topGenre) : ''}
          rows={stats.genres.map((g) => ({
            name: genreLabel(g.name),
            value: g.count,
            display: `${g.count} ${g.count === 1 ? 'game' : 'games'} · ${fmtInt(g.hours)} h`,
            tip: `${genreLabel(g.name)}: ${genreSub(g)}`,
          }))}
          empty="No played games with a genre yet."
        />
      </div>
    </section>
  );
}
