/**
 * Count stickers, then spend them on the slogan. O(n + m) time, O(1) memory.
 * @param {string} slogan
 * @param {string} pack
 * @returns {boolean}
 */
export function canBuildSlogan(slogan, pack) {
  if (slogan.length > pack.length) return false;
  const counts = new Array(26).fill(0);
  const A = 'a'.charCodeAt(0);
  for (let i = 0; i < pack.length; i++) counts[pack.charCodeAt(i) - A]++;
  for (let i = 0; i < slogan.length; i++) {
    if (--counts[slogan.charCodeAt(i) - A] < 0) return false;
  }
  return true;
}
