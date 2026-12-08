import { ListNode } from '../../lib/structures.js';

/**
 * Iterative merge with a dummy head. O(n + m) time, O(1) memory.
 * @param {ListNode | null} a
 * @param {ListNode | null} b
 * @returns {ListNode | null}
 */
export function mergeRoutes(a, b) {
  const dummy = new ListNode();
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a ?? b;
  return dummy.next;
}
