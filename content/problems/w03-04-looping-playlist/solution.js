/**
 * Floyd's slow and fast pointers. O(n) time, O(1) memory.
 * @param {import('../../lib/structures.js').ListNode | null} head
 * @returns {boolean}
 */
export function playlistLoops(head) {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
