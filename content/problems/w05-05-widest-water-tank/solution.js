/**
 * Two pointers from both ends; always drop the lower board. O(n) time, O(1) memory.
 * @param {number[]} heights
 * @returns {number}
 */
export function maxWater(heights) {
  let left = 0;
  let right = heights.length - 1;
  let best = 0;
  while (left < right) {
    best = Math.max(best, Math.min(heights[left], heights[right]) * (right - left));
    if (heights[left] < heights[right]) left++;
    else right--;
  }
  return best;
}
