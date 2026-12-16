export function insertPosition(prices, price) {
  let lo = 0;
  let hi = prices.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (prices[mid] < price) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
