export function runningBalance(changes) {
  const out = [];
  let balance = 0;
  for (const change of changes) {
    balance += change;
    out.push(balance);
  }
  return out;
}
