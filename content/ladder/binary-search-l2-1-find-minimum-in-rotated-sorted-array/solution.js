export function rotatedMin(readings) {
  let lo = 0;
  let hi = readings.length - 1;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (readings[mid] > readings[hi]) lo = mid + 1;
    else hi = mid;
  }
  return readings[lo];
}
