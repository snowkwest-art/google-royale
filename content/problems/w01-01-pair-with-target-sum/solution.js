/**
 * One pass with a value -> index map. O(n) time, O(n) memory.
 * @param {number[]} nums
 * @param {number} target
 * @returns {[number, number]}
 */
export function pairWithTargetSum(nums, target) {
  const indexOf = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (indexOf.has(need)) return [indexOf.get(need), i];
    indexOf.set(nums[i], i);
  }
  return [-1, -1]; // unreachable: exactly one pair is guaranteed
}
