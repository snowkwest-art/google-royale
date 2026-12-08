/**
 * One pass with a running minimum. O(n) time, O(1) memory.
 * @param {number[]} prices
 * @returns {number}
 */
export function bestSingleFlip(prices) {
  let minSoFar = Infinity;
  let best = 0;
  for (const price of prices) {
    best = Math.max(best, price - minSoFar);
    minSoFar = Math.min(minSoFar, price);
  }
  return best;
}
