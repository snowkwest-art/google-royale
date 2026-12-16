export function minStartFuel(changes) {
  let sum = 0;
  let low = 0;
  for (const c of changes) {
    sum += c;
    if (sum < low) low = sum;
  }
  return 1 - low;
}
