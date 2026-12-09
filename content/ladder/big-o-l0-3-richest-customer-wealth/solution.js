export function maxWealth(accounts) {
  let best = 0;
  for (const row of accounts) {
    let wealth = 0;
    for (const money of row) wealth += money;
    if (wealth > best) best = wealth;
  }
  return best;
}
