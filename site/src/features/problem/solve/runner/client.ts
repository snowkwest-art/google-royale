// Runs the user's code in a fresh module worker and watches it from outside: a synchronous loop cannot be
// interrupted from within, so the page calls terminate().
import type { Verdict } from '../../../../domain/types';
import { planCases } from './execute';
import type { CaseEntry, PlannedCase, RunMode, RunReport, RunRequest, WorkerMessage } from './protocol';
import { verdictOf } from './verdict';

export interface WorkerLike {
  postMessage(message: RunRequest): void;
  terminate(): void;
  onmessage: ((event: { data: WorkerMessage }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

export interface Watchdog {
  /** From postMessage until the worker says anything: a worker that never starts means "unavailable". */
  bootMs: number;
  /** Importing the user's code (a top-level infinite loop shows up here). */
  loadMs: number;
  /** One non-perf case. */
  caseMs: number;
  /** A perf case may take timeLimitMs x perfFactor, as in tools/verify.mjs. */
  perfFactor: number;
  /** The whole run. */
  totalMs: number;
}

export const WATCHDOG: Watchdog = { bootMs: 10_000, loadMs: 2_000, caseMs: 2_000, perfFactor: 4, totalMs: 20_000 };

export interface RunHandle {
  result: Promise<RunReport>;
  /** Stop and forget: the result never settles. Used when the user leaves the page. */
  cancel(): void;
}

export interface StartOptions {
  createWorker?: () => WorkerLike;
  watchdog?: Partial<Watchdog>;
  now?: () => Date;
}

// The literal `new Worker(new URL(...), { type: 'module' })` is what Vite recognises and bundles.
// Not `?worker&inline`: an inline worker is a blob: script, which `script-src 'self'` blocks.
const createModuleWorker = (): WorkerLike =>
  new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike;

type LoadError = NonNullable<RunReport['loadError']>;

export function buildReport(input: {
  mode: RunMode; planned: PlannedCase[]; entries: (CaseEntry | null)[]; loadError: LoadError | null; ms: number; at: string;
}): RunReport {
  const { loadError, entries } = input;
  const verdict: Verdict = loadError
    ? ({ syntax: 'compile', runtime: 'runtime', timeout: 'tle' } as const)[loadError.kind]
    : verdictOf(entries);
  return {
    status: 'done', mode: input.mode, verdict, loadError, planned: input.planned, entries,
    passed: entries.filter((e) => e?.ok).length, total: input.planned.length, ms: input.ms, at: input.at,
  };
}

export function startRun(req: RunRequest, options: StartOptions = {}): RunHandle {
  const dog = { ...WATCHDOG, ...options.watchdog };
  const now = options.now ?? (() => new Date());
  const planned = planCases(req.tests, req.mode, req.custom);
  const entries: (CaseEntry | null)[] = planned.map(() => null);
  const started = performance.now();
  let loadError: LoadError | null = null;
  let current: number | null = null;
  let finished = false;
  let heard = false;
  let loaded = false;
  let worker: WorkerLike | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settle!: (report: RunReport) => void;
  const result = new Promise<RunReport>((resolve) => {
    settle = resolve;
  });

  const report = (extra: Partial<RunReport> = {}): RunReport => ({
    ...buildReport({ mode: req.mode, planned, entries, loadError, ms: Math.round(performance.now() - started), at: now().toISOString() }),
    ...extra,
  });
  const stop = () => {
    finished = true;
    clearTimeout(timer);
    clearTimeout(totalTimer);
    worker?.terminate();
  };
  const finish = (extra?: Partial<RunReport>) => {
    if (finished) return;
    stop();
    settle(report(extra));
  };
  const arm = (ms: number, onFire: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(onFire, ms);
  };
  const abort = (why: string) => {
    if (current !== null) {
      const p = planned[current];
      entries[current] = {
        name: p.name, source: p.source, perf: p.perf, ok: false, ms: 0, tle: true, logs: [], logsTruncated: false,
        error: `Time limit exceeded: выполнение прервано (${why})`,
      };
    } else if (loaded) {
      // Between two cases: the code did load, the run as a whole ran out of time. The first case that did not run carries it.
      const i = entries.findIndex((e) => e === null);
      const p = planned[i];
      if (i >= 0) {
        entries[i] = {
          name: p.name, source: p.source, perf: p.perf, ok: false, ms: 0, tle: true, logs: [], logsTruncated: false,
          error: `Time limit exceeded: выполнение прервано (${why})`,
        };
      }
    } else {
      loadError = { kind: 'timeout', message: `Код не загрузился: выполнение прервано (${why})`, line: null };
    }
    finish();
  };
  const caseLimit = (p: PlannedCase) => (p.perf ? (p.timeLimitMs ?? 1000) * dog.perfFactor : dog.caseMs);

  try {
    worker = (options.createWorker ?? createModuleWorker)();
  } catch (err) {
    finished = true;
    settle(report({ status: 'unavailable', message: String(err) }));
    return { result, cancel: () => undefined };
  }

  worker.onmessage = ({ data }) => {
    if (finished) return;
    heard = true;
    switch (data.type) {
      case 'start':
        arm(dog.loadMs, () => abort(`загрузка кода дольше ${dog.loadMs} мс`));
        break;
      case 'load-error':
        loadError = { kind: data.kind, message: data.message, line: data.line };
        finish();
        break;
      case 'case-start': {
        loaded = true;
        current = data.i;
        const limit = caseLimit(planned[data.i]);
        arm(limit, () => abort(`дольше ${limit} мс`));
        break;
      }
      case 'case':
        entries[data.i] = data.entry;
        current = null;
        clearTimeout(timer);
        break;
      case 'done':
        finish();
        break;
    }
  };
  worker.onerror = (event) => {
    // Before the first message the script itself failed to start (blocked, not found). Later errors are the user's.
    if (!heard) finish({ status: 'unavailable', message: event.message ?? 'worker error' });
  };
  arm(dog.bootMs, () => finish({ status: 'unavailable', message: 'воркер не ответил' }));
  const totalTimer = setTimeout(() => abort(`весь прогон дольше ${dog.totalMs} мс`), dog.totalMs);
  worker.postMessage(req);
  return { result, cancel: stop };
}
