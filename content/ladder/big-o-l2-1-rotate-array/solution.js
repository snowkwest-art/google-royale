export function rotateCarousel(items, k) {
  const n = items.length;
  k %= n;
  reverse(items, 0, n - 1);
  reverse(items, 0, k - 1);
  reverse(items, k, n - 1);
}

function reverse(arr, left, right) {
  while (left < right) {
    [arr[left], arr[right]] = [arr[right], arr[left]];
    left++;
    right--;
  }
}
