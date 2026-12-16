export function inSeatMap(seats, ticket) {
  const m = seats.length;
  const n = seats[0].length;
  let lo = 0;
  let hi = m * n - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = seats[Math.floor(mid / n)][mid % n];
    if (value === ticket) return true;
    if (value < ticket) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
