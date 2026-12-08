// Progress data, version 1 (ADR-004). The status of a problem is derived from its attempts, never stored.
import type { ISODate } from '../content/types';
import type { Outcome, Status } from '../domain/types';

export interface Attempt {
  at: string;       // ISO timestamp
  date: ISODate;    // Warsaw calendar day of the attempt
  outcome: Outcome;
}

export interface Reveal {
  date: ISODate;    // last day something was opened
  hints: 0 | 1 | 2 | 3;
  solution: boolean;
}

export interface ProblemProgress {
  attempts: Attempt[];  // ascending by `at`; every change of status is a new attempt (FR-012)
  reveal: Reveal | null;
  note?: string;        // at most NOTE_MAX characters
}

export interface ProgressV1 {
  version: 1;
  problems: Record<string, ProblemProgress>;
  criteria: Record<string, boolean>; // `${checkpointId}.${criterionId}` -> ticked (manual criteria)
  updatedAt: string;
}

export const CURRENT_VERSION = 1;
export const NOTE_MAX = 500;

export const emptyProgress = (now: Date = new Date()): ProgressV1 => ({
  version: 1, problems: {}, criteria: {}, updatedAt: now.toISOString(),
});

export function statusOf(p: ProgressV1, id: string): Status {
  const attempts = p.problems[id]?.attempts;
  return attempts?.length ? attempts[attempts.length - 1].outcome : 'todo';
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const OUTCOMES: readonly unknown[] = ['clean', 'hint', 'unsolved'];

function isAttempt(x: unknown): x is Attempt {
  return isObject(x) && typeof x.at === 'string' && isDate(x.date) && OUTCOMES.includes(x.outcome);
}

function isReveal(x: unknown): x is Reveal {
  return isObject(x) && isDate(x.date) && [0, 1, 2, 3].includes(x.hints as number) && typeof x.solution === 'boolean';
}

function isProblemProgress(x: unknown): x is ProblemProgress {
  return isObject(x) &&
    Array.isArray(x.attempts) && x.attempts.every(isAttempt) &&
    (x.reveal === null || isReveal(x.reveal)) &&
    (x.note === undefined || typeof x.note === 'string');
}

/** Hand-written guard: the schema is small, so no zod (ADR-004). */
export function isProgressV1(x: unknown): x is ProgressV1 {
  return isObject(x) &&
    x.version === 1 &&
    typeof x.updatedAt === 'string' &&
    isObject(x.problems) && Object.values(x.problems).every(isProblemProgress) &&
    isObject(x.criteria) && Object.values(x.criteria).every((v) => typeof v === 'boolean');
}
