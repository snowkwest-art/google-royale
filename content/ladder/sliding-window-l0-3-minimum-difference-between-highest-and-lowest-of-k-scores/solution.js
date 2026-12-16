export function fairestTeam(scores, k) {
  const sorted = [...scores].sort((a, b) => a - b);
  let best = Infinity;
  for (let i = 0; i + k - 1 < sorted.length; i++) {
    best = Math.min(best, sorted[i + k - 1] - sorted[i]);
  }
  return best;
}
