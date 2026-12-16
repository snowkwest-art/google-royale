export function missingSeats(tickets) {
  const n = tickets.length;
  const seen = new Array(n + 1).fill(false);
  for (const seat of tickets) seen[seat] = true;
  const missing = [];
  for (let seat = 1; seat <= n; seat++) {
    if (!seen[seat]) missing.push(seat);
  }
  return missing;
}
