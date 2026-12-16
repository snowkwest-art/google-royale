import { ListNode } from '../../lib/structures.js';

export function dropFromEnd(head, k) {
  const dummy = new ListNode(0, head);
  let front = dummy;
  let back = dummy;
  for (let i = 0; i < k; i++) front = front.next;
  while (front.next !== null) {
    front = front.next;
    back = back.next;
  }
  back.next = back.next.next;
  return dummy.next;
}
