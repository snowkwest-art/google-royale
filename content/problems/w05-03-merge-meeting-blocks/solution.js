/**
 * Sort by start, then merge each block into the last merged one. O(n log n) time, O(n) memory.
 * @param {[number, number][]} blocks
 * @returns {[number, number][]}
 */
export function mergeBlocks(blocks) {
  const sorted = [...blocks].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
