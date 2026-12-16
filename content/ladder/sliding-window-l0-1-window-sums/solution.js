export function windowSums(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  const out = [sum];
  for (let right = k; right < nums.length; right++) {
    sum += nums[right] - nums[right - k];
    out.push(sum);
  }
  return out;
}
