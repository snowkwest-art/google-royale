export function expandTemplate(s) {
  const stack = [];
  let current = '';
  let num = 0;
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') {
      num = num * 10 + Number(ch);
    } else if (ch === '[') {
      stack.push([current, num]);
      current = '';
      num = 0;
    } else if (ch === ']') {
      const [before, times] = stack.pop();
      current = before + current.repeat(times);
    } else {
      current += ch;
    }
  }
  return current;
}
