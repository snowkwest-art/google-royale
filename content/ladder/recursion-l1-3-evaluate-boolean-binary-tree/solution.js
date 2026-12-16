export function evaluateCircuit(root) {
  if (root.left === null) return root.val === 1;
  const left = evaluateCircuit(root.left);
  const right = evaluateCircuit(root.right);
  return root.val === 2 ? left || right : left && right;
}
