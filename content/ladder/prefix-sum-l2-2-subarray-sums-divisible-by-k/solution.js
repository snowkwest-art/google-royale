export function countDivisible(nums, k) {
  const seen = new Array(k).fill(0);
  seen[0] = 1; // empty prefix
  let sum = 0;
  let count = 0;
  for (const x of nums) {
    sum += x;
    const r = ((sum % k) + k) % k;
    count += seen[r];
    seen[r]++;
  }
  return count;
}
