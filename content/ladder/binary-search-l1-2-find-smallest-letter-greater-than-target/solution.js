export function nextLetter(gates, current) {
  let lo = 0;
  let hi = gates.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (gates[mid] <= current) lo = mid + 1;
    else hi = mid;
  }
  return lo === gates.length ? gates[0] : gates[lo];
}
