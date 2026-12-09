export function numberPyramid(rows) {
  const out = [[1]];
  for (let r = 1; r < rows; r++) {
    const prev = out[r - 1];
    const row = new Array(r + 1).fill(1);
    for (let j = 1; j < r; j++) row[j] = prev[j - 1] + prev[j];
    out.push(row);
  }
  return out;
}
