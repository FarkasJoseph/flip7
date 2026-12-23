// A player's entry for one round is { nums, mods, bust, typed }:
//   nums   number cards, e.g. [12, 5, 0]
//   mods   modifier cards, e.g. [4, 'x2']
//   typed  a score entered directly, used instead of the cards when set

export const FLIP7 = 7;

export const isFlip7 = (e) => !!e && !e.bust && e.typed == null && e.nums.length === FLIP7;

// Rulebook order: add the number cards, double them for x2, then add +2 to +10, then the Flip 7 bonus.
export function points(e) {
  if (!e || e.bust) return 0;
  if (e.typed != null) return e.typed;
  const sum = e.nums.reduce((a, b) => a + b, 0);
  const plus = e.mods.filter((m) => m !== 'x2').reduce((a, b) => a + b, 0);
  return sum * (e.mods.includes('x2') ? 2 : 1) + plus + (isFlip7(e) ? 15 : 0);
}

export const total = (game, id) => game.rounds.reduce((sum, round) => sum + points(round[id]), 0);

// Highest total first. Tied players share a rank.
export function standings(game) {
  const rows = game.players.map((p) => ({ ...p, total: total(game, p.id) })).sort((a, b) => b.total - a.total);
  return rows.map((r) => ({ ...r, rank: 1 + rows.filter((o) => o.total > r.total).length }));
}

// The game ends at the end of a round in which someone has reached the target.
// continuedAt is the round count at which the players chose to play on after a tie.
export function isOver(game) {
  const [first, second] = standings(game);
  const breakingTie = game.rounds.length === game.continuedAt && second?.rank === 1;
  return first?.total >= game.target && !breakingTie;
}
