import type { TestsFile } from '../../../../content/types';
import type { CustomCase } from '../../../../domain/customCases';
import type { Verdict } from '../../../../domain/types';

export type RunMode = 'run' | 'submit';

/** What the page sends to the worker. `reference` is the solution.js source, only for custom cases without `expected`. */
export interface RunRequest {
  code: string;
  reference?: string;
  tests: TestsFile;
  mode: RunMode;
  custom: CustomCase[];
}

export interface PlannedCase {
  name: string;
  source: 'card' | 'custom';
  perf: boolean;
  timeLimitMs: number | null;
}

export interface CaseEntry {
  name: string;
  source: 'card' | 'custom';
  perf: boolean;
  ok: boolean;
  ms: number;
  error?: string;
  got?: unknown;
  expected?: unknown;
  /** Arguments as written in tests.json (not for perf cases: they are generated and huge). */
  input?: unknown;
  /** A custom case without `expected`: `expected` holds the reference answer. */
  vsReference?: boolean;
  /** The watchdog aborted the run on this case. */
  tle?: boolean;
  logs: string[];
  logsTruncated: boolean;
}

export type WorkerMessage =
  | { type: 'start' }
  | { type: 'load-error'; kind: 'syntax' | 'runtime'; message: string; line: number | null }
  | { type: 'case-start'; i: number }
  | { type: 'case'; i: number; entry: CaseEntry }
  | { type: 'done' };

export interface RunReport {
  status: 'done' | 'unavailable';
  mode: RunMode;
  verdict: Verdict | null;
  loadError: { kind: 'syntax' | 'runtime' | 'timeout'; message: string; line: number | null } | null;
  planned: PlannedCase[];
  /** One slot per planned case; null = never started (an earlier case hung, or the code did not load). */
  entries: (CaseEntry | null)[];
  passed: number;
  total: number;
  ms: number;
  at: string;
  message?: string;
}
