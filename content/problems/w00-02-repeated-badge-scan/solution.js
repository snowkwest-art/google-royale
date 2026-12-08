/**
 * Set of seen IDs with early exit. O(n) time, O(n) memory.
 * @param {number[]} scans
 * @returns {boolean}
 */
export function hasRepeatedBadge(scans) {
  const seen = new Set();
  for (const id of scans) {
    if (seen.has(id)) return true;
    seen.add(id);
  }
  return false;
}
