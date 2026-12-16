import { ListNode } from '../../lib/structures.js';

export function removeStops(head, closed) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null) {
    if (prev.next.val === closed) prev.next = prev.next.next;
    else prev = prev.next;
  }
  return dummy.next;
}
