export function guessPrice(n, guess) {
  let lo = 1;
  let hi = n;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const answer = guess(mid);
    if (answer === 0) return mid;
    if (answer < 0) hi = mid - 1;
    else lo = mid + 1;
  }
  return -1; // unreachable when pick is in [1, n]
}
