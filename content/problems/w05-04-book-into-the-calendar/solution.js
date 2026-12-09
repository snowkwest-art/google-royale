/**
 * Three phases over the sorted list: left of the booking, overlapping (absorbed), right. O(n) time.
 * @param {[number, number][]} bookings
 * @param {[number, number]} booking
 * @returns {[number, number][]}
 */
export function insertBooking(bookings, booking) {
  const out = [];
  let i = 0;
  while (i < bookings.length && bookings[i][1] < booking[0]) out.push([...bookings[i++]]);
  let [start, end] = booking;
  while (i < bookings.length && bookings[i][0] <= end) {
    start = Math.min(start, bookings[i][0]);
    end = Math.max(end, bookings[i][1]);
    i++;
  }
  out.push([start, end]);
  while (i < bookings.length) out.push([...bookings[i++]]);
  return out;
}
