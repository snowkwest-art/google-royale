/**
 * One-pass binary search: one half of [lo, hi] is always sorted. O(log n) time, O(1) memory.
 * @param {number[]} ids
 * @param {number} target
 * @returns {number}
 */
export function findInRotated(ids, target) {
  let lo = 0;
  let hi = ids.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    const midVal = ids[mid];
    if (midVal === target) return mid;
    const loVal = ids[lo];
    if (loVal <= midVal) {
      // left half [lo, mid] is sorted
      if (loVal <= target && target < midVal) hi = mid - 1;
      else lo = mid + 1;
    } else {
      // right half [mid, hi] is sorted
      const hiVal = ids[hi];
      if (midVal < target && target <= hiVal) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}
