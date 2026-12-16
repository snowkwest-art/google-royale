export function nthFibonacci(n, memo = new Map()) {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const value = nthFibonacci(n - 1, memo) + nthFibonacci(n - 2, memo);
  memo.set(n, value);
  return value;
}
