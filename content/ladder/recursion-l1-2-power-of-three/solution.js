export function isThreePower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 3 !== 0) return false;
  return isThreePower(n / 3);
}
