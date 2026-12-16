export function rangeTotal(root, low, high) {
  if (root === null) return 0;
  if (root.val < low) return rangeTotal(root.right, low, high);
  if (root.val > high) return rangeTotal(root.left, low, high);
  return root.val + rangeTotal(root.left, low, high) + rangeTotal(root.right, low, high);
}
