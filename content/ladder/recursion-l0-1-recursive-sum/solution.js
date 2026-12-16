export function recursiveSum(nums, i = 0) {
  if (i === nums.length) return 0;
  return nums[i] + recursiveSum(nums, i + 1);
}
