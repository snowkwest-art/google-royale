export function mergeIntoBuffer(a, m, b, n) {
  let i = m - 1;
  let j = n - 1;
  for (let write = m + n - 1; j >= 0; write--) {
    if (i >= 0 && a[i] > b[j]) a[write] = a[i--];
    else a[write] = b[j--];
  }
}
