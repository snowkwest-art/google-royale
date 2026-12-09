export function playTwice(tracks) {
  const n = tracks.length;
  const out = new Array(2 * n);
  for (let i = 0; i < n; i++) {
    out[i] = tracks[i];
    out[i + n] = tracks[i];
  }
  return out;
}
