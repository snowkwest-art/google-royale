export function longestStreak(days) {
  const set = new Set(days);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue; // x is not the start of a streak
    let length = 1;
    while (set.has(x + length)) length++;
    if (length > best) best = length;
  }
  return best;
}
