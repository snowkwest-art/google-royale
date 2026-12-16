export function bitsToNumber(head) {
  let value = 0;
  for (let node = head; node !== null; node = node.next) {
    value = value * 2 + node.val;
  }
  return value;
}
