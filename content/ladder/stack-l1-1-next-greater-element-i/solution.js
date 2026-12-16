export function nextTaller(queries, heights) {
  const next = new Map();
  const stack = [];
  for (const h of heights) {
    while (stack.length > 0 && stack[stack.length - 1] < h) next.set(stack.pop(), h);
    stack.push(h);
  }
  return queries.map((q) => next.get(q) ?? -1);
}
