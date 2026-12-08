/**
 * Letter frequencies in a 26-slot array. O(n) time, O(1) memory.
 * @param {string} rack
 * @param {string} word
 * @returns {boolean}
 */
export function isRearrangement(rack, word) {
  if (rack.length !== word.length) return false;
  const counts = new Array(26).fill(0);
  const A = 'a'.charCodeAt(0);
  for (let i = 0; i < rack.length; i++) {
    counts[rack.charCodeAt(i) - A]++;
    counts[word.charCodeAt(i) - A]--;
  }
  return counts.every((c) => c === 0);
}
