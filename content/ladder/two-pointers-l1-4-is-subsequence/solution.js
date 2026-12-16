export function isHidden(code, message) {
  let i = 0;
  for (let j = 0; j < message.length && i < code.length; j++) {
    if (message[j] === code[i]) i++;
  }
  return i === code.length;
}
