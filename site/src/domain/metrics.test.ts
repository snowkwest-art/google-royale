import { describe, expect, it } from 'vitest';
import type { Criterion } from '../content/types';
import { item } from './fixtures';
import { evaluateCriterion, tally, tallyBy } from './metrics';
import type { Status } from './types';

const items = [
  item({ id: 'w01-01', week: 'W1' }),
  item({ id: 'w01-02', week: 'W1' }),
  item({ id: 'w04-01', week: 'W4' }),
  item({ id: 'w05-01', week: 'W5', phase: 2 }),
];
const done: Record<string, Status> = { 'w01-01': 'clean', 'w04-01': 'unsolved', 'w05-01': 'hint' };
const statusOf = (id: string) => done[id] ?? 'todo';

describe('tally', () => {
  it('counts problems with at least one attempt', () => {
    expect(tally(items, statusOf)).toEqual({ done: 3, total: 4 });
  });

  it('groups by week', () => {
    expect(Object.fromEntries(tallyBy(items, (p) => p.week, statusOf))).toEqual({
      W1: { done: 1, total: 2 }, W4: { done: 1, total: 1 }, W5: { done: 1, total: 1 },
    });
  });
});

describe('evaluateCriterion', () => {
  const count: Criterion = { id: 'count', text: '≥2 задач', source: 'auto', metric: 'problemsAttempted', op: '>=', value: 2, target: 3 };
  const ctx = { checkpointWeek: 'W4', planItems: items, statusOf, ticked: false };

  it('counts attempted problems up to the checkpoint week only', () => {
    expect(evaluateCriterion(count, ctx)).toEqual({ state: 'pass', value: 2 }); // W5 is not counted
    expect(evaluateCriterion({ ...count, value: 3 }, ctx)).toEqual({ state: 'below', value: 2 });
  });

  it('uses the tick for manual criteria', () => {
    const manual: Criterion = { id: 'm', text: 'mock пройден', source: 'manual' };
    expect(evaluateCriterion(manual, ctx)).toEqual({ state: 'open' });
    expect(evaluateCriterion(manual, { ...ctx, ticked: true })).toEqual({ state: 'pass' });
  });

  it('leaves other auto metrics pending', () => {
    expect(evaluateCriterion({ ...count, metric: 'bossClean' }, ctx)).toEqual({ state: 'pending' });
  });
});
