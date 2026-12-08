import { describe, expect, it } from 'vitest';
import {
  openNextHint, openSolution, ProgressRuleError, resetReveal, setNote, setOutcome,
  toggleCriterion, undoLastAttempt, type Clock,
} from './actions';
import { emptyProgress, statusOf } from './schema';

const clock = (iso: string): Clock => ({ now: new Date(iso), today: iso.slice(0, 10) });
const t1 = clock('2027-01-04T09:00:00.000Z');
const t2 = clock('2027-01-04T10:00:00.000Z');
const t3 = clock('2027-01-11T10:00:00.000Z');
const start = emptyProgress(new Date('2027-01-01T00:00:00.000Z'));

describe('setOutcome', () => {
  it('appends an attempt with time and Warsaw date and updates updatedAt', () => {
    const p = setOutcome(start, 'w01-01', 'unsolved', 'solo', t1);
    expect(p.problems['w01-01'].attempts).toEqual([{ at: '2027-01-04T09:00:00.000Z', date: '2027-01-04', outcome: 'unsolved' }]);
    expect(p.updatedAt).toBe('2027-01-04T09:00:00.000Z');
    expect(start.problems).toEqual({}); // input untouched
  });

  it('records every change of status, even on the same day', () => {
    let p = setOutcome(start, 'w01-01', 'unsolved', 'solo', t1);
    p = setOutcome(p, 'w01-01', 'hint', 'solo', t2);
    p = setOutcome(p, 'w01-01', 'clean', 'solo', t3);
    expect(p.problems['w01-01'].attempts.map((a) => a.outcome)).toEqual(['unsolved', 'hint', 'clean']);
    expect(statusOf(p, 'w01-01')).toBe('clean');
  });

  it('does nothing when the status does not change', () => {
    const p = setOutcome(start, 'w01-01', 'hint', 'solo', t1);
    expect(setOutcome(p, 'w01-01', 'hint', 'solo', t2)).toBe(p);
  });

  it('caps group problems at hint (BR-003)', () => {
    expect(() => setOutcome(start, 'w01-03', 'clean', 'group', t1)).toThrow(ProgressRuleError);
    expect(statusOf(setOutcome(start, 'w01-03', 'hint', 'group', t1), 'w01-03')).toBe('hint');
  });
});

describe('undoLastAttempt', () => {
  it('removes the last attempt; removing all returns to todo and drops the entry', () => {
    let p = setOutcome(start, 'w01-01', 'unsolved', 'solo', t1);
    p = setOutcome(p, 'w01-01', 'clean', 'solo', t2);
    p = undoLastAttempt(p, 'w01-01', t3);
    expect(statusOf(p, 'w01-01')).toBe('unsolved');
    p = undoLastAttempt(p, 'w01-01', t3);
    expect(statusOf(p, 'w01-01')).toBe('todo');
    expect(p.problems).toEqual({});
  });

  it('does nothing without attempts', () => {
    expect(undoLastAttempt(start, 'w01-01', t1)).toBe(start);
  });
});

describe('reveal', () => {
  it('opens hints one by one up to three', () => {
    let p = start;
    for (let i = 0; i < 4; i++) p = openNextHint(p, 'w01-01', t1);
    expect(p.problems['w01-01'].reveal).toEqual({ date: '2027-01-04', hints: 3, solution: false });
  });

  it('opens the solution and keeps the hint count; reset hides everything', () => {
    let p = openNextHint(start, 'w01-01', t1);
    p = openSolution(p, 'w01-01', t3);
    expect(p.problems['w01-01'].reveal).toEqual({ date: '2027-01-11', hints: 1, solution: true });
    expect(openSolution(p, 'w01-01', t3)).toBe(p);
    p = resetReveal(p, 'w01-01', t3);
    expect(p.problems).toEqual({});
  });
});

describe('setNote', () => {
  it('trims, limits to 500 characters and deletes an empty note', () => {
    let p = setNote(start, 'w01-01', `  ${'x'.repeat(600)}  `, t1);
    expect(p.problems['w01-01'].note).toHaveLength(500);
    p = setNote(p, 'w01-01', '   ', t2);
    expect(p.problems).toEqual({});
  });
});

describe('toggleCriterion', () => {
  it('ticks and unticks a manual criterion', () => {
    const p = toggleCriterion(start, 'KT2.mock', t1);
    expect(p.criteria).toEqual({ 'KT2.mock': true });
    expect(toggleCriterion(p, 'KT2.mock', t2).criteria).toEqual({});
  });
});
