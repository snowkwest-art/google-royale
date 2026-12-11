// What the user wrote (TASK-005, D5): drafts, the accepted solutions, own test cases, the last Submit.
// Key gprep.code, separate from the progress journal (ADR-012). The starter code is never stored here.
import type { ISODate } from '../content/types';
import { MAX_CUSTOM_CASES, type CustomCase } from '../domain/customCases';
import { VERDICTS, type Verdict } from '../domain/types';

export const CODE_VERSION = 1;
export const DRAFT_MAX = 100_000;
/** Accepted solutions kept per problem (D6). A full list blocks adding; nothing is evicted silently. */
export const MAX_SOLUTIONS = 20;

/** A fully accepted Submit (D6). `code` obeys DRAFT_MAX like the draft. */
export interface Solution { id: string; code: string; at: string; starterHash: string }
export interface LastSubmit { at: string; date: ISODate; passed: number; total: number; verdict: Verdict }

export interface ProblemCode {
  /** The user's code; null = none (a reset to the starter, or only own cases so far). The editor then shows the starter. */
  draft: string | null;
  draftAt: string;
  /** Hash of the starter the draft was started from; a different hash today means the starter changed. */
  starterHash: string;
  /** Accepted solutions, oldest first, at most MAX_SOLUTIONS, no two with the same code (D6). */
  solutions: Solution[];
  custom: CustomCase[];
  lastSubmit?: LastSubmit;
}

export interface CodeV1 { version: 1; problems: Record<string, ProblemCode>; updatedAt: string }

export const emptyCode = (now: Date = new Date()): CodeV1 => ({ version: 1, problems: {}, updatedAt: now.toISOString() });

export const isEmptyRecord = (p: ProblemCode): boolean =>
  p.draft === null && p.solutions.length === 0 && p.custom.length === 0 && !p.lastSubmit;

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isCount = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= 0;
/** A timestamp the page will format: a garbage string would crash the formatter, so the guard refuses it. */
const isIso = (x: unknown) => typeof x === 'string' && !Number.isNaN(Date.parse(x));

function isCustomCase(x: unknown): x is CustomCase {
  if (!isObject(x) || typeof x.name !== 'string' || !Array.isArray(x.args)) return false;
  if ('ops' in x) {
    return Array.isArray(x.ops) && x.ops.every((o) => typeof o === 'string') &&
      x.args.every(Array.isArray) && (x.expected === undefined || Array.isArray(x.expected));
  }
  return true;
}

function isSolution(x: unknown): x is Solution {
  return isObject(x) && typeof x.id === 'string' && x.id !== '' && typeof x.code === 'string' && x.code.length <= DRAFT_MAX &&
    isIso(x.at) && typeof x.starterHash === 'string';
}

const hasUniqueIds = (list: Solution[]) => new Set(list.map((x) => x.id)).size === list.length;

function isLastSubmit(x: unknown): x is LastSubmit {
  return isObject(x) && isIso(x.at) && isDate(x.date) && isCount(x.passed) && isCount(x.total) &&
    VERDICTS.includes(x.verdict as Verdict);
}

function isProblemCode(x: unknown): x is ProblemCode {
  return isObject(x) &&
    (x.draft === null || (typeof x.draft === 'string' && x.draft.length <= DRAFT_MAX)) &&
    typeof x.draftAt === 'string' && typeof x.starterHash === 'string' &&
    Array.isArray(x.solutions) && x.solutions.length <= MAX_SOLUTIONS && x.solutions.every(isSolution) && hasUniqueIds(x.solutions) &&
    Array.isArray(x.custom) && x.custom.length <= MAX_CUSTOM_CASES && x.custom.every(isCustomCase) &&
    (x.lastSubmit === undefined || isLastSubmit(x.lastSubmit));
}

const hasShape = (x: unknown): x is { problems: Record<string, unknown>; updatedAt: string } =>
  isObject(x) && x.version === CODE_VERSION && typeof x.updatedAt === 'string' && isObject(x.problems);

/**
 * One stored record, read leniently (M2): a bad solution is dropped alone, the record survives. An old single
 * `accepted` (an earlier shape of this unreleased version) becomes `solutions: [accepted]`.
 * `lost` counts what was dropped; null = the record itself is unusable.
 */
function recoverRecord(raw: unknown): { record: ProblemCode; lost: number } | null {
  if (!isObject(raw)) return null;
  const { accepted, solutions, ...rest } = raw;
  let list: unknown[];
  if (solutions !== undefined) {
    if (!Array.isArray(solutions)) return null;
    list = solutions;
  } else if (accepted === undefined) {
    list = [];
  } else {
    list = [isObject(accepted) ? { id: 'accepted-1', ...accepted } : accepted];
  }
  const ids = new Set<string>();
  const kept: Solution[] = [];
  for (const entry of list) {
    if (!isSolution(entry) || ids.has(entry.id) || kept.length >= MAX_SOLUTIONS) continue;
    ids.add(entry.id);
    kept.push(entry);
  }
  const record = { ...rest, solutions: kept };
  return isProblemCode(record) ? { record, lost: list.length - kept.length } : null;
}

/**
 * Reads a stored document entry by entry: a bad record (a future verdict, an oversized draft) is dropped,
 * the valid ones survive, and inside a record a bad solution is dropped alone. null = not a code document at all
 * (broken JSON, another version).
 */
export function recoverCodeV1(x: unknown): { code: CodeV1; dropped: number } | null {
  if (!hasShape(x)) return null;
  const problems: Record<string, ProblemCode> = {};
  let dropped = 0;
  for (const [id, raw] of Object.entries(x.problems)) {
    const r = recoverRecord(raw);
    if (r) {
      problems[id] = r.record;
      dropped += r.lost;
    } else {
      dropped += 1;
    }
  }
  return { code: { version: 1, updatedAt: x.updatedAt, problems }, dropped };
}

/**
 * What may be written to storage or exported: the write limit equals the read limit (DRAFT_MAX), otherwise the
 * guard would refuse the data on the next load. An oversized draft or solution stays in memory only.
 */
export function persistable(code: CodeV1): CodeV1 {
  const problems: Record<string, ProblemCode> = {};
  for (const [id, r] of Object.entries(code.problems)) {
    const next: ProblemCode = { ...r, draft: r.draft !== null && r.draft.length > DRAFT_MAX ? null : r.draft };
    next.solutions = r.solutions.filter((x) => x.code.length <= DRAFT_MAX);
    if (!isEmptyRecord(next)) problems[id] = next;
  }
  return { ...code, problems };
}

export const exceedsDraftLimit = (text: string | null | undefined): boolean => text != null && text.length > DRAFT_MAX;

/** Hand-written guard, like isProgressV1: the schema is small (ADR-004). */
export function isCodeV1(x: unknown): x is CodeV1 {
  return isObject(x) && x.version === CODE_VERSION && typeof x.updatedAt === 'string' &&
    isObject(x.problems) && Object.values(x.problems).every(isProblemCode);
}
