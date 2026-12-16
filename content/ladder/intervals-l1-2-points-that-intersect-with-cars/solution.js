export function parkingCoverage(cars) {
  const sorted = [...cars].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let curStart = -Infinity;
  let curEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start <= curEnd) {
      curEnd = Math.max(curEnd, end);
    } else {
      if (curEnd !== -Infinity) total += curEnd - curStart + 1;
      curStart = start;
      curEnd = end;
    }
  }
  return total + (curEnd - curStart + 1);
}
