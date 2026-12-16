export function runStack(commands) {
  const stack = [];
  const out = [];
  for (const command of commands) {
    const [op, value] = command.split(' ');
    if (op === 'push') {
      stack.push(Number(value));
    } else if (stack.length === 0) {
      out.push(null);
    } else if (op === 'pop') {
      out.push(stack.pop());
    } else {
      out.push(stack[stack.length - 1]);
    }
  }
  return out;
}
