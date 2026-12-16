export function doubleBooked(bookings) {
  const twice = [];
  for (let i = 0; i < bookings.length; i++) {
    const room = Math.abs(bookings[i]);
    if (bookings[room - 1] < 0) twice.push(room);
    else bookings[room - 1] = -bookings[room - 1];
  }
  return twice;
}
