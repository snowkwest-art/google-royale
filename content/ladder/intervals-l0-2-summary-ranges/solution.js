export function seatRanges(seats) {
  const out = [];
  let i = 0;
  while (i < seats.length) {
    const start = seats[i];
    while (i + 1 < seats.length && seats[i + 1] === seats[i] + 1) i++;
    out.push(start === seats[i] ? String(start) : `${start}->${seats[i]}`);
    i++;
  }
  return out;
}
