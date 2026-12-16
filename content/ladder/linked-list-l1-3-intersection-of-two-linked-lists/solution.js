export function mergePoint(headA, headB) {
  let p = headA;
  let q = headB;
  while (p !== q) {
    p = p === null ? headB : p.next;
    q = q === null ? headA : q.next;
  }
  return p;
}
