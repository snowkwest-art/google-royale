export function sameAfterTyping(a, b) {
  return typed(a) === typed(b);
}

function typed(keys) {
  const stack = [];
  for (const ch of keys) {
    if (ch === '#') stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}
