export function digitWindows(num, k) {
  const digits = String(num);
  let count = 0;
  for (let i = 0; i + k <= digits.length; i++) {
    const value = Number(digits.slice(i, i + k));
    if (value !== 0 && num % value === 0) count++;
  }
  return count;
}
