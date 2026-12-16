export function uniqueReadings(readings) {
  let write = 1;
  for (let read = 1; read < readings.length; read++) {
    if (readings[read] !== readings[write - 1]) readings[write++] = readings[read];
  }
  return write;
}
