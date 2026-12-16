export function pushZerosBack(slots) {
  let write = 0;
  for (let read = 0; read < slots.length; read++) {
    if (slots[read] !== 0) slots[write++] = slots[read];
  }
  while (write < slots.length) slots[write++] = 0;
}
