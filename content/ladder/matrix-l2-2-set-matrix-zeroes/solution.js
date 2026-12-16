export function zeroCrosses(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const zeroRow = new Array(m).fill(false);
  const zeroCol = new Array(n).fill(false);
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 0) {
        zeroRow[r] = true;
        zeroCol[c] = true;
      }
    }
  }
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (zeroRow[r] || zeroCol[c]) matrix[r][c] = 0;
    }
  }
}
