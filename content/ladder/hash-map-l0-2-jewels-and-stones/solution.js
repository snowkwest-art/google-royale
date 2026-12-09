export function countPrecious(precious, pebbles) {
  const valuable = new Set(precious);
  let count = 0;
  for (const ch of pebbles) {
    if (valuable.has(ch)) count++;
  }
  return count;
}
