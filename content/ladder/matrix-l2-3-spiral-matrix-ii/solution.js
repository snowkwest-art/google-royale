export function spiralFill(n) {
  const out = Array.from({ length: n }, () => new Array(n).fill(0));
  let top = 0;
  let bottom = n - 1;
  let left = 0;
  let right = n - 1;
  let next = 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) out[top][c] = next++;
    top++;
    for (let r = top; r <= bottom; r++) out[r][right] = next++;
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) out[bottom][c] = next++;
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) out[r][left] = next++;
      left++;
    }
  }
  return out;
}
