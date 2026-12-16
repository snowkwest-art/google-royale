export function shiftCovered(shifts, left, right) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let need = left; // first hour not covered yet
  for (const [start, end] of sorted) {
    if (start > need) break;
    need = Math.max(need, end + 1);
    if (need > right) return true;
  }
  return need > right;
}
