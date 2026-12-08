/**
 * Prefix products into the answer, then a running suffix product. O(n) time, O(1) extra memory.
 * @param {number[]} rates
 * @returns {number[]}
 */
export function productOfOthers(rates) {
  const n = rates.length;
  const out = new Array(n);
  let prefix = 1;
  for (let i = 0; i < n; i++) {
    out[i] = prefix;
    prefix *= rates[i];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] *= suffix;
    suffix *= rates[i];
  }
  return out;
}
