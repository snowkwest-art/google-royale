export function countMatchingPairs(colors) {
  const seen = new Map();
  let pairs = 0;
  for (const c of colors) {
    const k = seen.get(c) ?? 0;
    pairs += k;
    seen.set(c, k + 1);
  }
  return pairs;
}
