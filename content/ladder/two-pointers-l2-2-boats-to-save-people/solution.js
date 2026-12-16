export function minKayaks(weights, limit) {
  const w = [...weights].sort((a, b) => a - b);
  let light = 0;
  let heavy = w.length - 1;
  let kayaks = 0;
  while (light <= heavy) {
    if (w[light] + w[heavy] <= limit) light++;
    heavy--;
    kayaks++;
  }
  return kayaks;
}
