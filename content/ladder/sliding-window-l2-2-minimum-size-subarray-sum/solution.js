export function shortestFundraiser(target, donations) {
  let left = 0;
  let sum = 0;
  let best = Infinity;
  for (let right = 0; right < donations.length; right++) {
    sum += donations[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= donations[left++];
    }
  }
  return best === Infinity ? 0 : best;
}
