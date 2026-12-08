/**
 * Binary search for the first true of a monotonic predicate. O(log n) calls, O(1) memory.
 * @param {number} n
 * @param {(build: number) => boolean} isBroken
 * @returns {number}
 */
export function firstBrokenBuild(n, isBroken) {
  let lo = 1;
  let hi = n;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (isBroken(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
