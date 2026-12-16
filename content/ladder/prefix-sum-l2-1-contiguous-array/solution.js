export function longestBalanced(flips) {
  const firstSeen = new Map([[0, -1]]);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < flips.length; i++) {
    sum += flips[i] === 1 ? 1 : -1;
    if (firstSeen.has(sum)) best = Math.max(best, i - firstSeen.get(sum));
    else firstSeen.set(sum, i);
  }
  return best;
}
