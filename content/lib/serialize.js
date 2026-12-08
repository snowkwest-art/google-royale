// Serialization between JSON (tests.json) and node structures.
//   list  <-> array of values                     [1, 2, 3]
//   tree  <-> level-order array with nulls        [3, 9, 20, null, null, 15, 7]
//   graph <-> adjacency list, node i+1 at index i [[2, 4], [1, 3], [2, 4], [1, 3]]

import { ListNode, TreeNode, GraphNode } from './structures.js';

/** [1,2,3] -> 1->2->3. pos >= 0 links the tail back to node #pos (cycle). */
export function arrayToList(values, pos = -1) {
  const dummy = new ListNode();
  let tail = dummy;
  let cycleTarget = null;
  values.forEach((val, i) => {
    tail.next = new ListNode(val);
    tail = tail.next;
    if (i === pos) cycleTarget = tail;
  });
  if (cycleTarget) tail.next = cycleTarget;
  return dummy.next;
}

/** 1->2->3 -> [1,2,3]. Throws on a cycle instead of looping forever. */
export function listToArray(head, limit = 1e6) {
  const out = [];
  for (let node = head; node; node = node.next) {
    if (out.length >= limit) throw new Error('listToArray: cycle or list too long');
    out.push(node.val);
  }
  return out;
}

/** Level-order array with nulls -> TreeNode root (LeetCode format). */
export function arrayToTree(values) {
  if (!values.length || values[0] === null) return null;
  const root = new TreeNode(values[0]);
  const queue = [root];
  let head = 0;
  let i = 1;
  while (i < values.length) {
    const node = queue[head++];
    for (const side of ['left', 'right']) {
      if (i < values.length && values[i] !== null) {
        node[side] = new TreeNode(values[i]);
        queue.push(node[side]);
      }
      i++;
    }
  }
  return root;
}

/** TreeNode root -> level-order array with nulls, trailing nulls trimmed. */
export function treeToArray(root) {
  const out = [];
  const queue = [root];
  let head = 0;
  while (head < queue.length) {
    const node = queue[head++];
    if (node) {
      out.push(node.val);
      queue.push(node.left, node.right);
    } else {
      out.push(null);
    }
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

/** First node with the given value (DFS). Used to pass node references, e.g. for LCA. */
export function findTreeNode(root, val) {
  const stack = root ? [root] : [];
  while (stack.length) {
    const node = stack.pop();
    if (node.val === val) return node;
    if (node.right) stack.push(node.right);
    if (node.left) stack.push(node.left);
  }
  return null;
}

/** Adjacency list (1-indexed values) -> node with val 1, or null for []. */
export function adjListToGraph(adj) {
  if (!adj.length) return null;
  const nodes = adj.map((_, i) => new GraphNode(i + 1));
  adj.forEach((neighbors, i) => {
    nodes[i].neighbors = neighbors.map((v) => nodes[v - 1]);
  });
  return nodes[0];
}

/** Node -> adjacency list ordered by val. Assumes vals are 1..n. */
export function graphToAdjList(start) {
  if (!start) return [];
  const seen = new Map([[start.val, start]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    for (const next of queue[head].neighbors) {
      if (!seen.has(next.val)) {
        seen.set(next.val, next);
        queue.push(next);
      }
    }
  }
  const adj = [];
  for (const [val, node] of seen) adj[val - 1] = node.neighbors.map((n) => n.val);
  return adj;
}
