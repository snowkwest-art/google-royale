// Pure state transitions over ProgressV1. Each returns a new object, or the same object when nothing changes.
import type { Format, ISODate } from '../content/types';
import type { Outcome } from '../domain/types';
import { NOTE_MAX, type ProblemProgress, type ProgressV1 } from './schema';

export class ProgressRuleError extends Error {}

export interface Clock { now: Date; today: ISODate }

const EMPTY: ProblemProgress = { attempts: [], reveal: null };

function updateProblem(p: ProgressV1, id: string, clock: Clock, fn: (cur: ProblemProgress) => ProblemProgress): ProgressV1 {
  const cur = p.problems[id] ?? EMPTY;
  const next = fn(cur);
  if (next === cur) return p;
  const problems = { ...p.problems };
  const empty = next.attempts.length === 0 && next.reveal === null && !next.note;
  if (empty) delete problems[id];
  else problems[id] = next;
  return { ...p, problems, updatedAt: clock.now.toISOString() };
}

/**
 * Record an outcome. Every change of status is a new attempt (FR-012); picking the current status again is a no-op.
 * BR-003: a group problem is capped at 'hint'.
 */
export function setOutcome(p: ProgressV1, id: string, outcome: Outcome, format: Format | null, clock: Clock): ProgressV1 {
  if (format === 'group' && outcome === 'clean') {
    throw new ProgressRuleError('Задачу формата «группа» нельзя отметить «чисто» (BR-003)');
  }
  return updateProblem(p, id, clock, (cur) => {
    if (cur.attempts[cur.attempts.length - 1]?.outcome === outcome) return cur;
    return { ...cur, attempts: [...cur.attempts, { at: clock.now.toISOString(), date: clock.today, outcome }] };
  });
}

/** Remove the last attempt (protection from a misclick). Removing all attempts makes the problem 'todo' again. */
export function undoLastAttempt(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) =>
    cur.attempts.length ? { ...cur, attempts: cur.attempts.slice(0, -1) } : cur,
  );
}

/** Open the next hint, strictly in order 1 -> 2 -> 3 (BR-004). */
export function openNextHint(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) => {
    const hints = cur.reveal?.hints ?? 0;
    if (hints >= 3) return cur;
    return { ...cur, reveal: { date: clock.today, hints: (hints + 1) as 1 | 2 | 3, solution: cur.reveal?.solution ?? false } };
  });
}

export function openSolution(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) =>
    cur.reveal?.solution ? cur : { ...cur, reveal: { date: clock.today, hints: cur.reveal?.hints ?? 0, solution: true } },
  );
}

/** "Hide again" before a re-solve. */
export function resetReveal(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) => (cur.reveal ? { ...cur, reveal: null } : cur));
}

export function setNote(p: ProgressV1, id: string, text: string, clock: Clock): ProgressV1 {
  const note = text.trim().slice(0, NOTE_MAX);
  return updateProblem(p, id, clock, (cur) => {
    if ((cur.note ?? '') === note) return cur;
    const { note: _old, ...rest } = cur;
    return note ? { ...rest, note } : rest;
  });
}

export function toggleCriterion(p: ProgressV1, key: string, clock: Clock): ProgressV1 {
  const criteria = { ...p.criteria };
  if (criteria[key]) delete criteria[key];
  else criteria[key] = true;
  return { ...p, criteria, updatedAt: clock.now.toISOString() };
}
