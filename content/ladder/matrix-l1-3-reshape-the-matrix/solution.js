export function reshape(mat, r, c) {
  const m = mat.length;
  const n = mat[0].length;
  if (m * n !== r * c) return mat;
  const out = Array.from({ length: r }, () => new Array(c));
  let k = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      out[Math.floor(k / c)][k % c] = mat[i][j];
      k++;
    }
  }
  return out;
}
