/**
 * Sliding window of width k kept as a Set. O(n) time, O(min(n, k)) memory.
 * @param {number[]} plates
 * @param {number} k
 * @returns {boolean}
 */
export function repeatWithinReach(plates, k) {
  const window = new Set();
  for (let i = 0; i < plates.length; i++) {
    if (window.has(plates[i])) return true;
    window.add(plates[i]);
    if (window.size > k) window.delete(plates[i - k]);
  }
  return false;
}
