export function twoBaskets(trees) {
  const count = new Map(); // kind -> how many in the window
  let left = 0;
  let best = 0;
  for (let right = 0; right < trees.length; right++) {
    count.set(trees[right], (count.get(trees[right]) ?? 0) + 1);
    while (count.size > 2) {
      const kind = trees[left++];
      const c = count.get(kind) - 1;
      if (c === 0) count.delete(kind);
      else count.set(kind, c);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
