export function completeRows(blocks) {
  let lo = 0;
  let hi = blocks;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if ((mid * (mid + 1)) / 2 <= blocks) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
