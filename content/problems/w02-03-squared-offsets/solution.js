/**
 * Two pointers from both ends, filling the answer from the back. O(n) time.
 * @param {number[]} offsets
 * @returns {number[]}
 */
export function squaredOffsets(offsets) {
  const n = offsets.length;
  const out = new Array(n);
  let left = 0;
  let right = n - 1;
  for (let write = n - 1; write >= 0; write--) {
    const l = offsets[left] * offsets[left];
    const r = offsets[right] * offsets[right];
    if (l > r) {
      out[write] = l;
      left++;
    } else {
      out[write] = r;
      right--;
    }
  }
  return out;
}
