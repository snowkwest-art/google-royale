/**
 * Classic binary search on [lo, hi]. O(log n) time, O(1) memory.
 * @param {number[]} stamps
 * @param {number} target
 * @returns {number}
 */
export function findTimestamp(stamps, target) {
  let lo = 0;
  let hi = stamps.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    const value = stamps[mid];
    if (value === target) return mid;
    if (value < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
