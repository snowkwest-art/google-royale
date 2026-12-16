export function bothBusy(first, second) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < first.length && j < second.length) {
    const start = Math.max(first[i][0], second[j][0]);
    const end = Math.min(first[i][1], second[j][1]);
    if (start <= end) out.push([start, end]);
    if (first[i][1] < second[j][1]) i++;
    else j++;
  }
  return out;
}
