const OPENER = { ')': '(', ']': '[', '}': '{' };

/**
 * Stack of unmatched opening brackets. O(n) time, O(n) memory.
 * @param {string} s
 * @returns {boolean}
 */
export function isWellNested(s) {
  if (s.length % 2 === 1) return false;
  const stack = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (stack.pop() !== OPENER[ch]) {
      return false;
    }
  }
  return stack.length === 0;
}
