export function rowColSums(m, n, cells) {
  const grid = Array.from({ length: m }, () => new Array(n).fill(0));
  for (const [r, c, v] of cells) grid[r][c] += v;
  const rowSums = new Array(m).fill(0);
  const colSums = new Array(n).fill(0);
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      rowSums[r] += grid[r][c];
      colSums[c] += grid[r][c];
    }
  }
  return [rowSums, colSums];
}
