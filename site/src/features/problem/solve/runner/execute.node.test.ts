import { describe, expect, it } from 'vitest';
import type { TestsFile } from '../../../../content/types';
import { explainError, planCases, stripImports } from './execute';
import { run } from './testkit';

const tests: TestsFile = {
  function: 'double', compare: 'exact',
  cases: [
    { name: 'ex-1', example: true, args: [2], expected: 4 },
    { name: 'ex-2', example: true, args: [0], expected: 0 },
    { name: 'hidden', args: [5], expected: 10 },
    { name: 'perf', perf: true, timeLimitMs: 250, args: [7], expected: 14 },
  ],
};
const good = 'export function double(x) { return x * 2; }';

describe('which cases run', () => {
  it('Run: examples and own cases. Submit: every card case and no own cases (D2)', () => {
    const own = [{ name: 'Мой 1', args: [3] }];
    expect(planCases(tests, 'run', own).map((c) => c.name)).toEqual(['ex-1', 'ex-2', 'Мой 1']);
    expect(planCases(tests, 'submit', own).map((c) => c.name)).toEqual(['ex-1', 'ex-2', 'hidden', 'perf']);
    expect(planCases(tests, 'submit', own).at(-1)).toMatchObject({ perf: true, timeLimitMs: 250, source: 'card' });
  });
});

describe('console capture limits', () => {
  const total = (logs: string[]) => logs.reduce((n, l) => n + l.length, 0);

  it('cuts one huge line so the per-case total stays within 16 KB', async () => {
    const code = 'export function double(x) { console.log("x".repeat(5e6)); return x * 2; }';
    const { entries } = await run(code, tests, 'run');
    expect(total(entries[0].logs)).toBeLessThanOrEqual(16 * 1024);
    expect(entries[0].logsTruncated).toBe(true);
    expect(entries[0].ok).toBe(true);
  });

  it('holds the cap over many long lines', async () => {
    const code = 'export function double(x) { for (let i = 0; i < 50; i++) console.log("y".repeat(5000)); return x * 2; }';
    const { entries } = await run(code, tests, 'run');
    expect(total(entries[0].logs)).toBeLessThanOrEqual(16 * 1024);
    expect(entries[0].logsTruncated).toBe(true);
  });

  it('does not throw into the user code when an argument cannot be formatted', async () => {
    const code = `export function double(x) {
      const bare = Object.create(null);
      const bad = { toString() { throw new Error('no'); }, toJSON() { throw new Error('no'); } };
      console.log(bare, bad, 1n, Symbol('s'));
      return x * 2;
    }`;
    const { entries } = await run(code, tests, 'run');
    expect(entries[0].ok).toBe(true);
    expect(entries[0].logs).toHaveLength(1);
  });
});

describe('execute', () => {
  it('posts start, one case-start and case per case, then done', async () => {
    const { messages, entries } = await run(good, tests, 'submit');
    expect(messages.map((m) => m.type)).toEqual(['start', ...Array(4).fill(['case-start', 'case']).flat(), 'done']);
    expect(entries.map((e) => e.ok)).toEqual([true, true, true, true]);
    expect(entries[2].input).toEqual([5]);
    expect(entries[3].input).toBeUndefined(); // perf: generated, never echoed
  });

  it('reports a wrong answer with got and expected', async () => {
    const { entries } = await run('export function double(x) { return x + 1; }', tests, 'run');
    expect(entries[0]).toMatchObject({ ok: false, error: 'Wrong answer', got: 3, expected: 4 });
  });

  it('puts the shared classes in globals before importing the code (README contract)', async () => {
    const code = 'const probe = new ListNode(7);\nexport function double(x) { return probe.val * 0 + x * 2; }';
    const { entries, loadError } = await run(code, tests, 'run');
    expect(loadError).toBeNull();
    expect(entries.every((e) => e.ok)).toBe(true);
  });

  it('captures console output per case and cuts it at 200 lines', async () => {
    const code = 'export function double(x) { for (let i = 0; i < 300; i++) console.log("line", i); console.warn({ x }); return x * 2; }';
    const { entries } = await run(code, tests, 'run');
    expect(entries[0].logs).toHaveLength(200);
    expect(entries[0].logs[0]).toBe('line 0');
    expect(entries[0].logsTruncated).toBe(true);
    expect(entries[1].logs[0]).toBe('line 0'); // the buffer is per case
  });

  it('restores console after the run', async () => {
    const before = console.log;
    await run(good, tests, 'run');
    expect(console.log).toBe(before);
  });

  it('reports a syntax error as a load error and runs nothing', async () => {
    const { loadError, entries } = await run('export function double(x) { return ', tests, 'run');
    expect(loadError).toMatchObject({ kind: 'syntax' });
    expect(loadError?.message).toMatch(/SyntaxError/);
    expect(entries).toEqual([]);
  });

  it('reports a throw at the top level as a runtime load error', async () => {
    const { loadError } = await run('throw new Error("boom");', tests, 'run');
    expect(loadError).toMatchObject({ kind: 'runtime', message: 'Error: boom' });
  });

  it('explains a missing export', async () => {
    const { entries } = await run('function double(x) { return x * 2; }', tests, 'run');
    expect(entries[0].error).toBe('Функция double не экспортирована. Оставьте объявление с export, как в стартовом коде.');
    expect(entries[0].ok).toBe(false);
  });

  it('keeps going after an exception in one case', async () => {
    const code = 'export function double(x) { if (x === 2) throw new RangeError("deep"); return x * 2; }';
    const { entries } = await run(code, tests, 'run');
    expect(entries[0].error).toBe('RangeError: deep');
    expect(entries[1].ok).toBe(true);
  });

  it('turns an answer that cannot be sent into an error instead of killing the run', async () => {
    const { entries } = await run('export function double() { return () => 1; }', tests, 'run');
    expect(entries[0].ok).toBe(false);
    expect(entries[0].error).toMatch(/нельзя показать|Wrong answer/);
    expect(entries).toHaveLength(2);
  });
});

describe('own cases', () => {
  const reference = "import { ListNode } from '../../lib/structures.js';\nexport function double(x) { return x * 2; }";

  it('compare with expected when it is given', async () => {
    const { entries } = await run(good, tests, 'run', [{ name: 'Мой 1', args: [4], expected: 9 }]);
    expect(entries.at(-1)).toMatchObject({ source: 'custom', ok: false, error: 'Wrong answer', got: 8, expected: 9 });
  });

  it('ask the reference (imports stripped) when expected is empty', async () => {
    const { entries } = await run(good, tests, 'run', [{ name: 'Мой 1', args: [4] }], reference);
    expect(entries.at(-1)).toMatchObject({ source: 'custom', vsReference: true, ok: true, got: 8, expected: 8 });
    const wrong = await run('export function double(x) { return 0; }', tests, 'run', [{ name: 'Мой 1', args: [4] }], reference);
    expect(wrong.entries.at(-1)).toMatchObject({ vsReference: true, ok: false, error: 'Wrong answer', got: 0, expected: 8 });
  });

  it('say so when there is no reference', async () => {
    const { entries } = await run(good, tests, 'run', [{ name: 'Мой 1', args: [4] }]);
    expect(entries.at(-1)?.error).toMatch(/эталон недоступен/);
  });

  it('are not run by Submit', async () => {
    const { entries } = await run(good, tests, 'submit', [{ name: 'Мой 1', args: [4], expected: 999 }]);
    expect(entries.map((e) => e.name)).toEqual(['ex-1', 'ex-2', 'hidden', 'perf']);
  });

  it('work for class problems', async () => {
    const classTests: TestsFile = { class: 'Counter', compare: 'exact', cases: [{ name: 'e', example: true, ops: ['Counter', 'inc'], args: [[1], []], expected: [null, 2] }] };
    const code = 'export class Counter { constructor(n) { this.n = n; } inc() { return ++this.n; } }';
    const { entries } = await run(code, classTests, 'run', [{ name: 'Мой 1', ops: ['Counter', 'inc', 'inc'], args: [[5], [], []], expected: [null, 6, 7] }]);
    expect(entries.map((e) => e.ok)).toEqual([true, true]);
  });
});

describe('own cases with a shared tail (hidden argument)', () => {
  const merge: TestsFile = {
    function: 'mergePoint', compare: 'exact',
    io: { args: [{ withTail: 2 }, { withTail: 2 }, 'hidden'], result: { sharedNode: 2 } },
    cases: [{ name: 'ex', example: true, args: [[3, 7], [9], [2, 6]], expected: 2 }],
  };
  const code = 'export function mergePoint(a, b) { let p = a, q = b; while (p !== q) { p = p ? p.next : b; q = q ? q.next : a; } return p; }';

  it('a case with three arguments merges on the given tail and is compared with the expected value', async () => {
    const { entries } = await run(code, merge, 'run', [{ name: 'Мой 1', args: [[1], [4, 5], [8, 9]], expected: 8 }]);
    expect(entries.map((e) => e.ok)).toEqual([true, true]);
  });
});

describe('helpers', () => {
  it('stripImports removes single- and multi-line imports only', () => {
    const src = "import { A } from './a.js';\nimport {\n  B,\n  C,\n} from \"../b.js\"\nexport const x = 'import y from z';\n";
    expect(stripImports(src).trim()).toBe("export const x = 'import y from z';");
  });

  it('explainError keeps the prefixes that verdicts rely on', () => {
    expect(explainError('Wrong answer')).toBe('Wrong answer');
    expect(explainError('RangeError: Too many array reads: more than 100')).toMatch(/^RangeError: Too many array reads: more than 100\. .*O\(log n\)/);
    expect(explainError('RangeError: Too many guess() calls: more than 7')).toMatch(/^RangeError: Too many guess\(\) calls: more than 7\. .*O\(log n\)/);
  });
});
