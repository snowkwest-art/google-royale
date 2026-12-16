export function oddWindowsTotal(arr) {
  const n = arr.length;
  const prefix = [0];
  for (const x of arr) prefix.push(prefix[prefix.length - 1] + x);
  let total = 0;
  for (let l = 0; l < n; l++) {
    for (let r = l; r < n; r += 2) total += prefix[r + 1] - prefix[l];
  }
  return total;
}
