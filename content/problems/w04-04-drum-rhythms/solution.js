/**
 * Bottom-up recurrence f(n) = f(n-1) + f(n-2) with two variables. O(n) time, O(1) memory.
 * @param {number} beats
 * @returns {number}
 */
export function countRhythms(beats) {
  if (beats <= 2) return beats;
  let prev = 1; // f(1)
  let curr = 2; // f(2)
  for (let i = 3; i <= beats; i++) {
    const next = prev + curr;
    prev = curr;
    curr = next;
  }
  return curr;
}
