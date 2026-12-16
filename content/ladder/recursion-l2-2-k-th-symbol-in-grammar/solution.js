export function kthSignal(n, k) {
  if (n === 1) return 0;
  const half = 2 ** (n - 2);
  if (k <= half) return kthSignal(n - 1, k);
  return 1 - kthSignal(n - 1, k - half);
}
