#!/usr/bin/env node
// Self-tests for content/lib and tools/testgen + runner compare modes.
import assert from 'node:assert/strict';
import { MinHeap } from '../content/lib/heap.js';
import { ListNode, TreeNode } from '../content/lib/structures.js';
import {
  arrayToList, listToArray, arrayToTree, treeToArray,
  findTreeNode, adjListToGraph, graphToAdjList,
} from '../content/lib/serialize.js';
import { resolve } from './testgen.js';
import { compareValues, runTests } from './runner.js';
import { parseProblemMd } from './verify.mjs';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`✓ ${name}`); };

test('MinHeap pops in sorted order (random 10k)', () => {
  const values = resolve({ $gen: 'randomInts', n: 10000, min: -1e6, max: 1e6, seed: 9 });
  const h = new MinHeap();
  values.forEach((v) => h.push(v));
  const out = [];
  while (!h.isEmpty()) out.push(h.pop());
  assert.deepEqual(out, values.slice().sort((a, b) => a - b));
});

test('MinHeap.from heapifies in O(n) and keeps order', () => {
  const values = resolve({ $gen: 'randomInts', n: 5000, min: 0, max: 100, seed: 4 });
  const h = MinHeap.from(values);
  const out = [];
  while (h.size) out.push(h.pop());
  assert.deepEqual(out, values.slice().sort((a, b) => a - b));
});

test('MinHeap as max-heap via comparator; peek/pop on empty', () => {
  const h = new MinHeap((a, b) => b - a);
  [3, 9, 1, 9, 4].forEach((v) => h.push(v));
  assert.equal(h.peek(), 9);
  assert.deepEqual([h.pop(), h.pop(), h.pop()], [9, 9, 4]);
  const empty = new MinHeap();
  assert.equal(empty.peek(), undefined);
  assert.equal(empty.pop(), undefined);
});

test('MinHeap.pushPop keeps k largest', () => {
  const h = MinHeap.from([5, 1, 8]);
  assert.equal(h.pushPop(0), 0); // smaller than min -> returned immediately
  assert.equal(h.pushPop(6), 1);
  assert.deepEqual(h.toArray().sort((a, b) => a - b), [5, 6, 8]);
});

test('MinHeap with tuples [dist, node]', () => {
  const h = new MinHeap((a, b) => a[0] - b[0]);
  h.push([5, 'a']); h.push([1, 'b']); h.push([3, 'c']);
  assert.deepEqual(h.pop(), [1, 'b']);
});

test('list round trip, empty list, cycle', () => {
  assert.deepEqual(listToArray(arrayToList([1, 2, 3])), [1, 2, 3]);
  assert.equal(arrayToList([]), null);
  const cyc = arrayToList([3, 2, 0, -4], 1);
  assert.equal(cyc.next.next.next.next, cyc.next);
  assert.throws(() => listToArray(cyc, 100));
  assert.ok(arrayToList([1]) instanceof ListNode);
});

test('tree round trip with nulls; trailing nulls trimmed', () => {
  const arr = [3, 9, 20, null, null, 15, 7];
  assert.deepEqual(treeToArray(arrayToTree(arr)), arr);
  assert.deepEqual(treeToArray(arrayToTree([1, null, 2, null, null])), [1, null, 2]);
  assert.equal(arrayToTree([]), null);
  assert.deepEqual(treeToArray(null), []);
  assert.ok(arrayToTree([1]) instanceof TreeNode);
  assert.equal(findTreeNode(arrayToTree(arr), 15).val, 15);
  assert.equal(findTreeNode(arrayToTree(arr), 99), null);
});

test('graph round trip', () => {
  const adj = [[2, 4], [1, 3], [2, 4], [1, 3]];
  assert.deepEqual(graphToAdjList(adjListToGraph(adj)), adj);
  assert.deepEqual(graphToAdjList(adjListToGraph([[]])), [[]]);
  assert.equal(adjListToGraph([]), null);
});

test('generators are deterministic and correct', () => {
  assert.deepEqual(resolve({ $gen: 'range', start: 0, end: 5 }), [0, 1, 2, 3, 4]);
  assert.equal(resolve({ $gen: 'repeat', value: 'ab', count: 3 }), 'ababab');
  assert.deepEqual(resolve({ $gen: 'repeat', value: 7, count: 2 }), [7, 7]);
  const a = resolve({ $gen: 'randomString', n: 50, seed: 3 });
  assert.equal(a, resolve({ $gen: 'randomString', n: 50, seed: 3 }));
  assert.equal(resolve({ $gen: 'reverse', of: { $gen: 'randomString', n: 50, seed: 3 } }), [...a].reverse().join(''));
  const s = resolve({ $gen: 'shuffle', of: { $gen: 'range', end: 100 }, seed: 1 });
  assert.deepEqual(s.slice().sort((x, y) => x - y), resolve({ $gen: 'range', end: 100 }));
  assert.deepEqual(resolve({ $gen: 'concat', parts: [[1], { $gen: 'range', start: 2, end: 4 }] }), [1, 2, 3]);
  assert.equal(resolve({ $gen: 'concat', parts: ['a', { $gen: 'repeat', value: 'b', count: 2 }] }), 'abb');
  const ints = resolve({ $gen: 'randomInts', n: 1000, min: -3, max: 3, seed: 2 });
  assert.ok(ints.every((x) => x >= -3 && x <= 3) && new Set(ints).size === 7);
});

test('zip pairs values position by position (intervals, edges)', () => {
  assert.deepEqual(resolve({ $gen: 'zip', of: [{ $gen: 'range', start: 0, end: 6, step: 2 }, { $gen: 'range', start: 1, end: 7, step: 2 }] }), [[0, 1], [2, 3], [4, 5]]);
  assert.deepEqual(resolve({ $gen: 'zip', of: [[1, 2, 3], ['a', 'b']] }), [[1, 'a'], [2, 'b']]);
  assert.deepEqual(resolve({ $gen: 'zip', of: [[], [1]] }), []);
});

test('repeat as array, cycle', () => {
  assert.deepEqual(resolve({ $gen: 'repeat', value: 'op', count: 3, as: 'array' }), ['op', 'op', 'op']);
  assert.deepEqual(resolve({ $gen: 'cycle', values: [1, -1], n: 5 }), [1, -1, 1, -1, 1]);
});

test('countedArray limits reads; atLeastPredicate limits calls', () => {
  const linear = { find: (a, t) => a.indexOf(t) };
  const binary = { find: (a, t) => { let lo = 0, hi = a.length - 1; while (lo <= hi) { const m = (lo + hi) >>> 1; const v = a[m]; if (v === t) return m; if (v < t) lo = m + 1; else hi = m - 1; } return -1; } };
  const tests = { function: 'find', compare: 'exact', io: { args: ['countedArray', 'json'] },
    cases: [{ name: 'big', args: [{ $gen: 'range', end: 100000 }, 99999], expected: 99999, limits: { reads: 40 } }] };
  assert.equal(runTests(binary, tests).passed, 1);
  const lin = runTests(linear, tests);
  assert.equal(lin.passed, 0);
  assert.match(lin.cases[0].error, /Too many array reads/);
  const fb = { first: (n, bad) => { let lo = 1, hi = n; while (lo < hi) { const m = lo + Math.floor((hi - lo) / 2); if (bad(m)) hi = m; else lo = m + 1; } return lo; } };
  const scan = { first: (n, bad) => { for (let i = 1; i <= n; i++) if (bad(i)) return i; return -1; } };
  const ptests = { function: 'first', compare: 'exact', io: { args: ['json', 'atLeastPredicate'] },
    cases: [{ name: 'max', args: [2147483647, 2147483647], expected: 2147483647, limits: { calls: 40 } }] };
  assert.equal(runTests(fb, ptests).passed, 1);
  assert.match(runTests(scan, ptests).cases[0].error, /Too many calls/);
});

test('compare modes', () => {
  assert.ok(compareValues([1, 0], [0, 1], 'unordered'));
  assert.ok(!compareValues([1, 1], [1, 0], 'unordered'));
  assert.ok(compareValues([[2, 1], [3]], [[3], [1, 2]], 'unordered-deep'));
  assert.ok(!compareValues([[2, 1], [3]], [[3], [1, 2]], 'unordered'));
  assert.ok(compareValues(0.1 + 0.2, 0.3, 'float'));
  assert.ok(!compareValues(0.1 + 0.2, 0.3, 'exact'));
});

test('parseProblemMd accepts CRLF line endings', () => {
  const lf = '---\nid: w01-01\n---\n# T\n\n## Условие\n\nText\n';
  const crlf = parseProblemMd(lf.replace(/\n/g, '\r\n'));
  assert.equal(crlf.fm.id, 'w01-01');
  assert.deepEqual(crlf.sections, parseProblemMd(lf).sections);
});

console.log(`\n${n} lib tests passed`);
