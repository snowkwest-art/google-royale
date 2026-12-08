/**
 * Iterative pointer reversal. O(n) time, O(1) memory.
 * @param {import('../../lib/structures.js').ListNode | null} head
 * @returns {import('../../lib/structures.js').ListNode | null}
 */
export function reverseHistory(head) {
  let prev = null;
  let curr = head;
  while (curr) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}
