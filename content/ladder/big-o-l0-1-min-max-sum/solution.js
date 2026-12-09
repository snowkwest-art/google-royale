export function minMaxSum(nums) {
  let min = nums[0];
  let max = nums[0];
  let sum = 0;
  for (const x of nums) {
    if (x < min) min = x;
    if (x > max) max = x;
    sum += x;
  }
  return [min, max, sum];
}
