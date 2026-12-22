import { scoreOf } from './format';

/** Regner ut alle tallene til stats-dashboardet fra spillene. */
export function computeStats(games) {
  const done = games.filter((g) => g.status === 'completed');
  const played = games.filter((g) => ['completed', 'playing', 'ongoing'].includes(g.status));
  // Endeløse spill teller i timene, men ikke i snittet per spill (900 timer NHL sier ikke noe om lengden på et spill).
  const story = played.filter((g) => g.status !== 'ongoing' && g.hours > 0);
  const scored = done.map((g) => ({ g, s: scoreOf(g) })).filter((x) => x.s != null);
  const hours = played.reduce((sum, g) => sum + (Number(g.hours) || 0), 0);

  const best = scored.sort((a, b) => b.s - a.s || (b.g.completedDate || '').localeCompare(a.g.completedDate || ''))[0] ?? null;

  // Plattform: flest timer (spill fullført eller i gang)
  const pMap = new Map();
  for (const g of played) {
    const p = pMap.get(g.platform) ?? { name: g.platform, hours: 0, count: 0 };
    p.hours += Number(g.hours) || 0;
    p.count += 1;
    pMap.set(g.platform, p);
  }
  const platforms = [...pMap.values()].sort((a, b) => b.hours - a.hours || b.count - a.count);

  // Sjanger: alle spill du har spilt (fullført, eller med timer registrert – f.eks. det du spiller nå).
  // Flest spill først; likt antall avgjøres av timer og så snittscore (bare spill med karakter teller i snittet).
  const gMap = new Map();
  for (const g of games) {
    if (!g.genre || !(g.status === 'completed' || Number(g.hours) > 0)) continue;
    const e = gMap.get(g.genre) ?? { name: g.genre, count: 0, hours: 0, sum: 0, rated: 0 };
    e.count += 1;
    e.hours += Number(g.hours) || 0;
    const sc = g.status === 'completed' ? scoreOf(g) : null;
    if (sc != null) { e.sum += sc; e.rated += 1; }
    gMap.set(g.genre, e);
  }
  const genres = [...gMap.values()]
    .map((e) => ({ ...e, hours: Math.round(e.hours * 10) / 10, avg: e.rated ? Math.round((e.sum / e.rated) * 10) / 10 : null }))
    .sort((a, b) => b.count - a.count || b.hours - a.hours || (b.avg ?? 0) - (a.avg ?? 0));

  const avg = scored.length ? Math.round((scored.reduce((a, x) => a + x.s, 0) / scored.length) * 10) / 10 : null;

  return {
    total: games.filter((g) => g.status !== 'ongoing').length,
    completed: done.length,
    platinum: games.filter((g) => g.platinum).length,
    platinumDone: done.filter((g) => g.platinum).length,
    hours: Math.round(hours * 10) / 10,
    hoursPerGame: story.length ? Math.round(story.reduce((n, g) => n + Number(g.hours), 0) / story.length) : null,
    avg,
    best: best ? { title: best.g.title, score: best.s, id: best.g.id } : null,
    platforms,
    genres,
    topGames: played
      .filter((g) => Number(g.hours) > 0)
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 5)
      .map((g) => ({ id: g.id, title: g.title, hours: Number(g.hours) })),
  };
}

/**
 * Fullførte spill med karakter, sortert etter totalscore (høyest først).
 * Lik score gir delt plass (1, 2, 2, 4 …).
 */
export function rankGames(games, excludeId = null) {
  const list = games
    .filter((g) => g.status === 'completed' && g.id !== excludeId)
    .map((g) => ({ g, s: scoreOf(g) }))
    .filter((x) => x.s != null)
    .sort(
      (a, b) =>
        b.s - a.s ||
        (b.g.completedDate || '').localeCompare(a.g.completedDate || '') ||
        a.g.title.localeCompare(b.g.title, 'en'),
    );
  return list;
}

export const rankOf = (score, scores) => 1 + scores.filter((x) => x > score).length;
