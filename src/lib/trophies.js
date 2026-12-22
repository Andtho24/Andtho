/*
 * Siste trofeer fra PSN-synken (tabellen psn_trophies, se supabase/trophies-and-endless.sql).
 * Finnes ikke tabellen ennå, er lista tom og seksjonen vises ikke.
 */
const TYPES = ['bronze', 'silver', 'gold', 'platinum'];

export function normalizeTrophy(t) {
  const at = typeof t?.earnedAt === 'number' ? t.earnedAt : Date.parse(t?.earnedAt ?? t?.earned_at ?? '');
  const name = String(t?.name ?? '').trim();
  if (!name || !Number.isFinite(at)) return null;
  const rarity = Number(t.rarity);
  return {
    id: String(t.id),
    gameId: String(t.gameId ?? t.game_id ?? ''),
    name,
    detail: String(t.detail ?? '').trim(),
    type: TYPES.includes(t.type) ? t.type : 'bronze',
    rarity: t.rarity != null && Number.isFinite(rarity) ? rarity : null,
    hidden: !!t.hidden,
    earnedAt: at,
  };
}
export const normalizeTrophies = (list) =>
  (Array.isArray(list) ? list.map(normalizeTrophy).filter(Boolean) : []).sort((a, b) => b.earnedAt - a.earnedAt);
