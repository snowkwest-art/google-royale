export function lengthAndSum(head) {
  let length = 0;
  let sum = 0;
  for (let node = head; node !== null; node = node.next) {
    length++;
    sum += node.val;
  }
  return [length, sum];
}
