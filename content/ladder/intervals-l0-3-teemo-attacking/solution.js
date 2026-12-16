export function poisonClock(hits, duration) {
  let total = 0;
  for (let i = 0; i < hits.length; i++) {
    const next = i + 1 < hits.length ? hits[i + 1] - hits[i] : Infinity;
    total += Math.min(duration, next);
  }
  return total;
}
