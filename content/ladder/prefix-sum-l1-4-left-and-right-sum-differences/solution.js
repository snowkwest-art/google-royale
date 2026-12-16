export function leftRightGaps(nums) {
  let total = 0;
  for (const x of nums) total += x;
  const out = [];
  let left = 0;
  for (const x of nums) {
    const right = total - left - x;
    out.push(Math.abs(left - right));
    left += x;
  }
  return out;
}
