export function isSquareNumber(tiles) {
  let lo = 1;
  let hi = tiles;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const square = mid * mid;
    if (square === tiles) return true;
    if (square < tiles) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
