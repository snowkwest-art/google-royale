export function minRepaints(fence, k) {
  let white = 0;
  for (let i = 0; i < k; i++) if (fence[i] === 'W') white++;
  let best = white;
  for (let right = k; right < fence.length; right++) {
    if (fence[right] === 'W') white++;
    if (fence[right - k] === 'W') white--;
    best = Math.min(best, white);
  }
  return best;
}
