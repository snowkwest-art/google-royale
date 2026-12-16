export function alternatingStreak(nums, threshold) {
  let best = 0;
  let len = 0; // length of the streak ending at i
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    if (x > threshold) len = 0;
    else if (len > 0 && x % 2 !== nums[i - 1] % 2) len++;
    else len = x % 2 === 0 ? 1 : 0;
    best = Math.max(best, len);
  }
  return best;
}
