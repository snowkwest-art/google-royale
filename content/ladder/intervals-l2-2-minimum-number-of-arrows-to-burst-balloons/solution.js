export function fewestSweeps(spans) {
  const sorted = [...spans].sort((a, b) => a[1] - b[1]);
  let stops = 0;
  let stop = -Infinity;
  for (const [start, end] of sorted) {
    if (start > stop) {
      stops++;
      stop = end;
    }
  }
  return stops;
}
