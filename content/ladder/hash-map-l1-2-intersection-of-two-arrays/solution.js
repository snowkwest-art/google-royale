export function commonTags(a, b) {
  const inA = new Set(a);
  const out = [];
  for (const x of b) {
    if (inA.has(x)) {
      out.push(x);
      inA.delete(x);
    }
  }
  return out;
}
