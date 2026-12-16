export function highestPoint(gains) {
  let altitude = 0;
  let best = 0;
  for (const g of gains) {
    altitude += g;
    if (altitude > best) best = altitude;
  }
  return best;
}
