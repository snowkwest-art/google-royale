export function flipAndInvert(image) {
  for (const row of image) {
    let l = 0;
    let r = row.length - 1;
    while (l <= r) {
      const left = row[l] ^ 1;
      const right = row[r] ^ 1;
      row[l] = right;
      row[r] = left;
      l++;
      r--;
    }
  }
  return image;
}
