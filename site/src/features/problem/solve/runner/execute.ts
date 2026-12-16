// The pure core of a run: no Worker API, so the worker, the Node tests and the parity test run the same code.
import { MinHeap } from '../../../../../../content/lib/heap.js';
import { GraphNode, ListNode, TreeNode } from '../../../../../../content/lib/structures.js';
import { compareValues, evaluateCase, runCase, selectCases, type TestCase } from '../../../../../../tools/runner.js';
import type { TestsFile } from '../../../../content/types';
import type { CustomCase } from '../../../../domain/customCases';
import type { CaseEntry, PlannedCase, RunMode, RunRequest, WorkerMessage } from './protocol';

export interface ExecuteDeps {
  /** Turn module source into its exports. The worker uses a blob: URL, Node tests a data: URL. */
  importModule(source: string): Promise<Record<string, unknown>>;
  post(message: WorkerMessage): void;
}

const MAX_LOG_LINES = 200;
const MAX_LOG_CHARS = 16_000;

/** Reference solutions import the shared classes; in the worker they are globals instead (README). */
export function stripImports(source: string): string {
  return source.replace(/^[ \t]*import\s[^;]*?from\s*['"][^'"]+['"];?[ \t]*$/gm, '');
}

interface Job { planned: PlannedCase; testCase: TestCase }

function toTestCase(c: CustomCase): TestCase {
  const base = 'ops' in c ? { name: c.name, ops: c.ops, args: c.args } : { name: c.name, args: c.args };
  // `expected: undefined` would count as an expected value; the key must be absent for "ask the reference".
  return c.expected === undefined ? (base as TestCase) : ({ ...base, expected: c.expected } as TestCase);
}

function buildJobs(tests: TestsFile, mode: RunMode, custom: CustomCase[]): Job[] {
  const card = selectCases(tests.cases as TestCase[], mode === 'run' ? 'examples' : 'all').map((testCase): Job => ({
    planned: { name: testCase.name, source: 'card', perf: Boolean(testCase.perf), timeLimitMs: testCase.timeLimitMs ?? null },
    testCase,
  }));
  // D2: Submit runs the card's cases only; own cases are for Run.
  const own = mode === 'run'
    ? custom.map((c): Job => ({ planned: { name: c.name, source: 'custom', perf: false, timeLimitMs: null }, testCase: toTestCase(c) }))
    : [];
  return [...card, ...own];
}

/** The cases a run will execute, in order. The client uses it to label cases that never started. */
export const planCases = (tests: TestsFile, mode: RunMode, custom: CustomCase[]): PlannedCase[] =>
  buildJobs(tests, mode, custom).map((j) => j.planned);

const errorText = (err: unknown) => `${(err as Error)?.name ?? 'Error'}: ${(err as Error)?.message ?? err}`;
const round = (ms: number) => Math.round(ms * 100) / 100;

export function describeLoadError(err: unknown): { kind: 'syntax' | 'runtime'; message: string; line: number | null } {
  const e = err as { name?: string; message?: string; stack?: string; lineNumber?: number; line?: number } | null;
  const fromStack = e?.stack?.match(/(?:blob|data):\S*?:(\d+):\d+/)?.[1];
  const line = e?.lineNumber ?? e?.line ?? (fromStack ? Number(fromStack) : null);
  return {
    kind: e?.name === 'SyntaxError' ? 'syntax' : 'runtime',
    message: e?.message ? `${e.name}: ${e.message}` : String(err),
    line: typeof line === 'number' && line > 0 ? line : null,
  };
}

/** Friendlier text for the errors people hit most; the prefixes that verdicts rely on stay intact. */
export function explainError(error: string): string {
  const missing = error.match(/^Error: (Function|Class) (\S+) is not exported/);
  if (missing) {
    const what = missing[1] === 'Function' ? 'Функция' : 'Класс';
    return `${what} ${missing[2]} не экспортирована. Оставьте объявление с export, как в стартовом коде.`;
  }
  if (/Too many (array reads|calls|guess\(\) calls)/.test(error)) return `${error}. Решение перебирает данные линейно; нужен O(log n).`;
  return error;
}

function runAgainstReference(mod: Record<string, unknown>, ref: Record<string, unknown> | null, tests: TestsFile, testCase: TestCase): CaseEntry {
  const mode = testCase.compare ?? tests.compare ?? 'exact';
  const entry: CaseEntry = {
    name: testCase.name, source: 'custom', perf: false, ok: false, ms: 0, vsReference: true, logs: [], logsTruncated: false,
  };
  if (!ref) {
    entry.error = 'Error: эталон недоступен, добавьте поле «Ожидается»';
    return entry;
  }
  try {
    entry.expected = evaluateCase(ref, tests, testCase).got;
  } catch (err) {
    entry.error = `Эталон не ответил: ${errorText(err)}`;
    return entry;
  }
  try {
    const { got, ms } = evaluateCase(mod, tests, testCase);
    entry.ms = round(ms);
    entry.got = got;
    entry.ok = compareValues(got, entry.expected, mode);
    if (!entry.ok) entry.error = 'Wrong answer';
  } catch (err) {
    entry.error = errorText(err);
  }
  return entry;
}

function captureConsole() {
  const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;
  const target = console as unknown as Record<string, unknown>;
  const saved = methods.map((m) => [m, target[m]] as const);
  const lines: string[] = [];
  let chars = 0;
  let truncated = false;
  // Formatting user values can itself throw (null-prototype objects, throwing toString/toJSON, BigInt in JSON).
  const unprintable = '[нельзя напечатать]';
  const show = (v: unknown): string => {
    if (typeof v === 'string') return v;
    try {
      return JSON.stringify(v) ?? String(v);
    } catch {
      try {
        return String(v);
      } catch {
        return unprintable;
      }
    }
  };
  for (const m of methods) {
    target[m] = (...args: unknown[]) => {
      if (lines.length >= MAX_LOG_LINES || chars >= MAX_LOG_CHARS) {
        truncated = true;
        return;
      }
      let line: string;
      try {
        line = args.map(show).join(' ');
      } catch {
        line = unprintable;
      }
      // The total is a hard cap: one huge line is cut to what is left of the budget.
      if (line.length > MAX_LOG_CHARS - chars) {
        line = line.slice(0, MAX_LOG_CHARS - chars);
        truncated = true;
      }
      chars += line.length;
      lines.push(line);
    };
  }
  return {
    lines,
    isTruncated: () => truncated,
    restore() {
      for (const [m, fn] of saved) target[m] = fn;
    },
  };
}

/** postMessage cannot carry functions or cycles; one bad answer must not kill the whole run. */
function clonable(entry: CaseEntry): CaseEntry {
  try {
    structuredClone(entry);
    return entry;
  } catch {
    return { ...entry, ok: false, got: undefined, expected: undefined, error: 'Error: результат нельзя показать (функция или циклическая структура?)' };
  }
}

export async function execute(req: RunRequest, deps: ExecuteDeps): Promise<void> {
  deps.post({ type: 'start' });
  // README: the shared classes are globals, installed before the user's code is imported.
  Object.assign(globalThis, { ListNode, TreeNode, GraphNode, MinHeap });

  let mod: Record<string, unknown>;
  try {
    mod = await deps.importModule(req.code);
  } catch (err) {
    deps.post({ type: 'load-error', ...describeLoadError(err) });
    return;
  }

  const jobs = buildJobs(req.tests, req.mode, req.custom);
  let ref: Record<string, unknown> | null = null;
  const needsReference = jobs.some((j) => j.planned.source === 'custom' && !('expected' in j.testCase));
  if (needsReference && req.reference) {
    try {
      ref = await deps.importModule(stripImports(req.reference));
    } catch {
      ref = null;
    }
  }

  for (const [i, { planned, testCase }] of jobs.entries()) {
    deps.post({ type: 'case-start', i });
    const log = captureConsole();
    let entry: CaseEntry;
    try {
      entry = planned.source === 'custom' && !('expected' in testCase)
        ? runAgainstReference(mod, ref, req.tests, testCase)
        : { ...runCase(mod, req.tests, testCase), source: planned.source, logs: [], logsTruncated: false };
    } finally {
      log.restore();
    }
    entry.logs = log.lines;
    entry.logsTruncated = log.isTruncated();
    if (!planned.perf) entry.input = 'ops' in testCase ? { ops: testCase.ops, args: testCase.args } : testCase.args;
    if (entry.error) entry.error = explainError(entry.error);
    deps.post({ type: 'case', i, entry: clonable(entry) });
  }
  deps.post({ type: 'done' });
}
