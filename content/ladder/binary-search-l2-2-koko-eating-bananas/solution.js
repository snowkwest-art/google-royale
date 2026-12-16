export function minReadingSpeed(chapters, hours) {
  let lo = 1;
  let hi = Math.max(...chapters);
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (hoursNeeded(chapters, mid) <= hours) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function hoursNeeded(chapters, speed) {
  let total = 0;
  for (const pages of chapters) total += Math.ceil(pages / speed);
  return total;
}
