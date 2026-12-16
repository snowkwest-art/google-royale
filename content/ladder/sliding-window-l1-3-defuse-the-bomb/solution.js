export function circularCode(code, k) {
  const n = code.length;
  const out = new Array(n).fill(0);
  if (k === 0) return out;
  let start = k > 0 ? 1 : n + k; // window of position 0: [start, end]
  let end = k > 0 ? k : n - 1;
  let sum = 0;
  for (let j = start; j <= end; j++) sum += code[j % n];
  for (let i = 0; i < n; i++) {
    out[i] = sum;
    sum -= code[start % n];
    start++;
    end++;
    sum += code[end % n];
  }
  return out;
}
