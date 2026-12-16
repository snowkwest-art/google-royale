export function isTwoPower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 2 !== 0) return false;
  return isTwoPower(n / 2);
}
