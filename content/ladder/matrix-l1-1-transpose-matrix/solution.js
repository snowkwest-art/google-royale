export function transpose(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const out = Array.from({ length: n }, () => new Array(m));
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) out[c][r] = matrix[r][c];
  }
  return out;
}
