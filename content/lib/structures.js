// Node classes shared by every problem. Same shape as on LeetCode,
// so a solution written here can be pasted there without changes.

export class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

export class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

// Graph node for "copy/clone a graph" problems (LeetCode calls it Node).
export class GraphNode {
  constructor(val = 0, neighbors = []) {
    this.val = val;
    this.neighbors = neighbors;
  }
}
