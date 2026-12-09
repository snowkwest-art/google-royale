export function bronzeScore(scores) {
  let first = -Infinity;
  let second = -Infinity;
  let third = -Infinity;
  for (const x of scores) {
    if (x === first || x === second || x === third) continue;
    if (x > first) {
      [first, second, third] = [x, first, second];
    } else if (x > second) {
      [second, third] = [x, second];
    } else if (x > third) {
      third = x;
    }
  }
  return third === -Infinity ? first : third;
}
