// Test runner for tests.json. Pure ES module with no Node APIs:
// the site can run it inside a Web Worker (terminate the worker on timeout —
// a synchronous O(n^2) loop cannot be interrupted from inside).
//
//   import { runTests } from './runner.js';
//   const report = runTests(userModule, testsJson, { only: 'all' | 'examples' | 'perf' });
//   // -> { passed, total, cases: [{ name, ok, ms, perf, error?, got?, expected? }] }
//   const entry = runCase(userModule, testsJson, testsJson.cases[0]);  // one case at a time (the site watches each one)

import { resolve } from './testgen.js';
import {
  arrayToList, listToArray, arrayToTree, treeToArray,
  findTreeNode, adjListToGraph, graphToAdjList,
} from '../content/lib/serialize.js';

const now = () => (globalThis.performance ? performance.now() : Date.now());

// ---------- io: JSON <-> structures ----------

// Read-counting array: a linear scan fails deterministically, regardless of machine speed.
function countedArray(arr, maxReads) {
  let reads = 0;
  return new Proxy(arr, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop) && ++reads > maxReads) {
        throw new RangeError(`Too many array reads: more than ${maxReads}`);
      }
      return Reflect.get(target, prop, receiver);
    },
  });
}

// threshold t -> isBad(x) = x >= t, with an optional call limit.
function atLeastPredicate(threshold, maxCalls = Infinity) {
  let calls = 0;
  return (x) => {
    if (++calls > maxCalls) throw new RangeError(`Too many calls: more than ${maxCalls}`);
    return x >= threshold;
  };
}

// secret n -> guess(x): -1 if the secret is lower than x, 1 if higher, 0 if equal; optional call limit.
function guessApi(secret, maxCalls = Infinity) {
  let calls = 0;
  return (x) => {
    if (++calls > maxCalls) throw new RangeError(`Too many guess() calls: more than ${maxCalls}`);
    return x > secret ? -1 : x < secret ? 1 : 0;
  };
}

// Chain whose last node links to `tail` (a decoded list, possibly null): two lists that merge.
function listWithTail(values, tail) {
  const head = arrayToList(values);
  if (head === null) return tail;
  let last = head;
  while (last.next !== null) last = last.next;
  last.next = tail;
  return head;
}

function decodeArgs(rawArgs, ioArgs = [], limits = {}) {
  const args = rawArgs.map((value, i) => decodeOne(value, ioArgs[i], limits));
  // Second pass: references into already decoded arguments.
  ioArgs.forEach((type, i) => {
    if (type && typeof type === 'object' && 'treeNode' in type) { // { "treeNode": 0 }: node of tree #0 with this val
      args[i] = rawArgs[i] === null ? null : findTreeNode(args[type.treeNode], rawArgs[i]);
    } else if (type && typeof type === 'object' && 'withTail' in type) { // { "withTail": 2 }: list ending in list #2
      args[i] = listWithTail(rawArgs[i], args[type.withTail] ?? null);
    }
  });
  return args;
}

/** Arguments the function actually receives: 'hidden' ones only feed other arguments or the result check. */
const visibleArgs = (args, ioArgs = []) => args.filter((_, i) => ioArgs[i] !== 'hidden');

function decodeOne(value, type = 'json', limits = {}) {
  if (typeof type === 'object') return value; // resolved in second pass
  switch (type) {
    case 'json': return value;
    case 'countedArray': return limits.reads ? countedArray(value, limits.reads) : value;
    case 'atLeastPredicate': return atLeastPredicate(value, limits.calls);
    case 'guessApi': return guessApi(value, limits.calls);
    case 'hidden': return arrayToList(value ?? []); // a list that is not passed (the shared tail of two lists)
    case 'list': return arrayToList(value);
    case 'cycleList': return arrayToList(value[0], value[1]);
    case 'tree': return arrayToTree(value);
    case 'graph': return adjListToGraph(value);
    default: throw new Error(`Unknown io type: ${type}`);
  }
}

// Nodes of a list as [node, val, next], to tell after the call what the function did to them.
function nodesOf(head) {
  const out = [];
  for (let n = head, seen = new Set(); n && !seen.has(n); n = n.next) { seen.add(n); out.push([n, n.val, n.next]); }
  return out;
}

// Before the call: for `sameNodes` the nodes of list #k; for `sharedNode` every list argument (they must stay intact).
function snapshotNodes(type, args, ioArgs = []) {
  if (!type || typeof type !== 'object') return null;
  if ('sameNodes' in type) return nodesOf(args[type.sameNodes]);
  if ('sharedNode' in type) {
    return args.flatMap((a, i) => (ioArgs[i] === 'list' || ioArgs[i] === 'hidden' || (ioArgs[i] && typeof ioArgs[i] === 'object' && 'withTail' in ioArgs[i]) ? nodesOf(a) : []));
  }
  return null;
}

function encodeResult(result, type = 'json', args, ioArgs = [], snapshot = null) {
  if (type && typeof type === 'object' && 'mutatedArg' in type) {
    const k = type.mutatedArg;
    return encodeResult(args[k], ioArgs[k] ?? 'json');
  }
  if (type && typeof type === 'object' && 'countWithPrefixOf' in type) { // "return k, first k elements in place"
    const prefix = args[type.countWithPrefixOf];
    return [result, Number.isInteger(result) && result >= 0 ? prefix.slice(0, result) : null];
  }
  if (type && typeof type === 'object' && 'sharedNode' in type) { // must be the head of the shared tail (arg #k) or null
    if (snapshot.some(([n, v, next]) => n.val !== v || n.next !== next)) return 'the input lists were changed';
    if (result === null || result === undefined) return null;
    const tail = args[type.sharedNode];
    return result === tail ? tail.val : 'not the first shared node';
  }
  if (type && typeof type === 'object' && 'sameNodes' in type) { // list result; nodes must be rearranged, not rewritten
    if (snapshot.some(([n, v]) => n.val !== v)) return 'values were changed';
    // identity: the result is made of exactly the original node objects (no new ListNode with a copied value)
    const original = new Set(snapshot.map(([n]) => n));
    const seen = new Set();
    for (let n = result; n; n = n.next) {
      if (!original.has(n)) return 'new nodes were created';
      if (seen.has(n)) return 'the result has a cycle';
      seen.add(n);
    }
    if (seen.size !== original.size) return 'nodes were lost';
    return listToArray(result);
  }
  switch (type) {
    case 'json': return result === undefined ? null : result;
    case 'list': return listToArray(result);
    case 'tree': return treeToArray(result);
    case 'graph': return graphToAdjList(result);
    case 'nodeVal': return result ? result.val : null;
    default: throw new Error(`Unknown io result type: ${type}`);
  }
}

// ---------- comparison ----------

const canon = (v) => JSON.stringify(v);

function deepSort(v) {
  if (!Array.isArray(v)) return v;
  return v.map(deepSort).sort((a, b) => (canon(a) < canon(b) ? -1 : canon(a) > canon(b) ? 1 : 0));
}

function floatEqual(a, b, eps = 1e-5) {
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => floatEqual(x, b[i], eps));
  }
  return canon(a) === canon(b);
}

// 'pattern': `expected` is an array of results (a class case); an element {"oneOf": [...]} accepts any of its values,
// any other element must be equal. {"oneOf": [...], "distinct": n} on some elements also requires at least n different
// values over all oneOf positions together (catches a "random" method that always returns the same element).
function matchesPattern(got, expected) {
  if (!Array.isArray(got) || !Array.isArray(expected) || got.length !== expected.length) return false;
  const seen = new Set();
  let distinct = 0;
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i];
    if (e && typeof e === 'object' && Array.isArray(e.oneOf)) {
      if (!e.oneOf.some((v) => canon(v) === canon(got[i]))) return false;
      seen.add(canon(got[i]));
      distinct = Math.max(distinct, e.distinct ?? 0);
    } else if (canon(got[i]) !== canon(e)) return false;
  }
  return seen.size >= distinct;
}

export function compareValues(got, expected, mode = 'exact') {
  switch (mode) {
    case 'exact': return canon(got) === canon(expected);
    case 'unordered': // top-level order does not matter, elements compared exactly
      return Array.isArray(got) && Array.isArray(expected) &&
        canon(got.map(canon).sort()) === canon(expected.map(canon).sort());
    case 'unordered-deep': // order does not matter at any nesting level
      return canon(deepSort(got)) === canon(deepSort(expected));
    case 'float': return floatEqual(got, expected);
    case 'pattern': return matchesPattern(got, expected);
    default: throw new Error(`Unknown compare mode: ${mode}`);
  }
}

function matches(got, testCase, mode) {
  const options = 'expectedAnyOf' in testCase ? testCase.expectedAnyOf : [testCase.expected];
  return options.some((exp) => compareValues(got, resolve(exp), mode));
}

// ---------- running ----------

export function selectCases(cases, only) {
  if (only === 'perf') return cases.filter((c) => c.perf);
  if (only === 'examples') return cases.filter((c) => c.example);
  return cases;
}

function runFunctionCase(mod, tests, testCase) {
  const fn = mod[tests.function];
  if (typeof fn !== 'function') throw new Error(`Function ${tests.function} is not exported`);
  const io = tests.io ?? {};
  const args = decodeArgs(structuredClone(resolve(testCase.args)), io.args, testCase.limits);
  const snapshot = snapshotNodes(io.result, args, io.args);
  const t0 = now();
  const result = fn(...visibleArgs(args, io.args));
  const ms = now() - t0;
  return { got: encodeResult(result, io.result, args, io.args, snapshot), ms };
}

function runClassCase(mod, tests, testCase) {
  const Cls = mod[tests.class];
  if (typeof Cls !== 'function') throw new Error(`Class ${tests.class} is not exported`);
  const ops = resolve(testCase.ops);
  const allArgs = structuredClone(resolve(testCase.args));
  const out = [];
  let instance = null;
  const t0 = now();
  ops.forEach((op, i) => {
    if (i === 0) {
      instance = new Cls(...allArgs[0]);
      out.push(null);
    } else {
      const value = instance[op](...allArgs[i]);
      out.push(value === undefined ? null : value);
    }
  });
  return { got: out, ms: now() - t0 };
}

/** Run one case and return the encoded answer { got, ms }, without comparing. Throws on a runtime error. */
export function evaluateCase(mod, tests, testCase) {
  return tests.class ? runClassCase(mod, tests, testCase) : runFunctionCase(mod, tests, testCase);
}

/** Run one case against `expected` / `expectedAnyOf`. Never throws: an exception becomes entry.error. */
export function runCase(mod, tests, testCase) {
  const mode = testCase.compare ?? tests.compare ?? 'exact';
  const entry = { name: testCase.name, perf: Boolean(testCase.perf), ok: false, ms: 0 };
  try {
    const { got, ms } = evaluateCase(mod, tests, testCase);
    entry.ms = Math.round(ms * 100) / 100;
    const limit = testCase.timeLimitMs;
    if (!matches(got, testCase, mode)) {
      entry.error = 'Wrong answer';
      if (!testCase.perf) {
        entry.got = got;
        entry.expected = testCase.expectedAnyOf ?? testCase.expected;
      }
    } else if (limit && ms > limit) {
      entry.error = `Time limit exceeded: ${entry.ms} ms > ${limit} ms`;
    } else {
      entry.ok = true;
    }
  } catch (err) {
    entry.error = `${err?.name ?? 'Error'}: ${err?.message ?? err}`;
  }
  return entry;
}

export function runTests(mod, tests, { only = 'all' } = {}) {
  const cases = selectCases(tests.cases, only);
  const report = { passed: 0, total: cases.length, cases: [] };
  for (const testCase of cases) {
    const entry = runCase(mod, tests, testCase);
    if (entry.ok) report.passed++;
    report.cases.push(entry);
  }
  return report;
}
