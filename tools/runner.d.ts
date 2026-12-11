import type { CompareMode, TestsFile } from '../content/schema';

/** A case of tests.json, function or class flavour. */
export interface TestCase {
  name: string;
  example?: boolean;
  perf?: boolean;
  timeLimitMs?: number;
  compare?: CompareMode;
  limits?: { reads?: number; calls?: number };
  args: unknown[];
  ops?: string[];
  expected?: unknown;
  expectedAnyOf?: unknown[];
}

export interface CaseResult {
  name: string;
  perf: boolean;
  ok: boolean;
  ms: number;
  error?: string;
  got?: unknown;
  expected?: unknown;
}

export interface Report { passed: number; total: number; cases: CaseResult[] }
export type CaseFilter = 'all' | 'examples' | 'perf';

export function compareValues(got: unknown, expected: unknown, mode?: CompareMode): boolean;
export function selectCases<T extends TestCase>(cases: T[], only: CaseFilter): T[];
/** The encoded answer of one case, without comparing. Throws on a runtime error. */
export function evaluateCase(mod: Record<string, unknown>, tests: TestsFile, testCase: TestCase): { got: unknown; ms: number };
/** One case against its expected value. Never throws. */
export function runCase(mod: Record<string, unknown>, tests: TestsFile, testCase: TestCase): CaseResult;
export function runTests(mod: Record<string, unknown>, tests: TestsFile, options?: { only?: CaseFilter }): Report;
