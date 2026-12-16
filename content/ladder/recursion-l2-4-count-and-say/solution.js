export function lookAndSay(n) {
  if (n === 1) return '1';
  return describe(lookAndSay(n - 1));
}

function describe(s) {
  const parts = [];
  let count = 1;
  for (let i = 1; i <= s.length; i++) {
    if (i < s.length && s[i] === s[i - 1]) {
      count++;
    } else {
      parts.push(count, s[i - 1]);
      count = 1;
    }
  }
  return parts.join('');
}
