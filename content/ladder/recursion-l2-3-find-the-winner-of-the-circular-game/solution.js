export function lastPlayer(n, k) {
  return josephus(n, k) + 1;
}

function josephus(n, k) {
  if (n === 1) return 0;
  return (josephus(n - 1, k) + k) % n;
}
