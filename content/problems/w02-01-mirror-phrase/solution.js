/**
 * Two pointers moving inwards, skipping non-alphanumerics. O(n) time, O(1) memory.
 * @param {string} text
 * @returns {boolean}
 */
export function isMirrorPhrase(text) {
  let left = 0;
  let right = text.length - 1;
  while (left < right) {
    while (left < right && !isAlnum(text.charCodeAt(left))) left++;
    while (left < right && !isAlnum(text.charCodeAt(right))) right--;
    if (lower(text.charCodeAt(left)) !== lower(text.charCodeAt(right))) return false;
    left++;
    right--;
  }
  return true;
}

function isAlnum(code) {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function lower(code) {
  return code >= 65 && code <= 90 ? code + 32 : code;
}
