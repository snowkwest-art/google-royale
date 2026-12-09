import { describe, expect, it } from 'vitest';
import { item } from './fixtures';
import {
  DEFAULT_FILTERS, filterProblems, filtersToParams, neighbours, parseFilters,
  problemsOn, scopeOf, sortProblems, type ProblemFilters,
} from './selectors';
import type { PatternId } from '../content/types';
import type { Status } from './types';

const items = [
  item({ id: 'w01-02', date: '2027-01-05', title: 'Tile Rearrangement Check' }),
  item({ id: 'w01-01', date: '2027-01-04', title: 'Pair With Target Sum', hasCard: true,
    source: { site: 'LeetCode', title: 'Two Sum', url: 'u', difficulty: 'easy' } }),
  item({ id: 'w10-01', week: 'W10', phase: 2, date: '2027-03-08', format: 'group', patterns: ['dp'],
    source: { site: 'LeetCode', title: 'House Robber', url: 'u', difficulty: 'medium' }, grind75: false }),
  item({ id: 'w02-01', week: 'W2', date: '2027-01-11', order: 2, patterns: ['two-pointers', 'hash-map'] }),
  item({ id: 'w02-02', week: 'W2', date: '2027-01-11', order: 1, format: 'timed' }),
  item({ id: 'pool-02', kind: 'pool', week: null, phase: null, date: null, order: null, format: null, poolLevel: 2,
    source: { site: 'LeetCode', title: 'Hard One', url: 'u', difficulty: 'hard' } }),
  item({ id: 'pool-01', kind: 'pool', week: null, phase: null, date: null, order: null, format: null, poolLevel: 1 }),
];
const statuses: Record<string, Status> = { 'w01-01': 'clean', 'w02-01': 'hint' };
const statusOf = (id: string) => statuses[id] ?? 'todo';
const ids = (list: { id: string }[]) => list.map((p) => p.id);
const filters = (patch: Partial<ProblemFilters>) => ({ ...DEFAULT_FILTERS, ...patch });
const known = { weeks: ['W1', 'W2', 'W10'], patterns: ['hash-map', 'dp', 'two-pointers'] };

describe('parseFilters / filtersToParams', () => {
  it('round-trips non-default filters', () => {
    const f = filters({ q: 'sum', week: ['W1', 'W2'], status: ['todo'], grind75: true, card: false, sort: 'difficulty', desc: true });
    const sp = filtersToParams(f);
    expect(sp.toString()).toBe('q=sum&week=W1%2CW2&status=todo&grind75=1&card=0&sort=difficulty&desc=1');
    expect(parseFilters(sp, known)).toEqual(f);
  });

  it('drops unknown values and falls back to defaults', () => {
    const sp = new URLSearchParams('week=W1,W99&format=solo,bogus&sort=evil&grind75=maybe');
    expect(parseFilters(sp, known)).toEqual(filters({ week: ['W1'], format: ['solo'] }));
  });

  it('gives an empty query string for default filters', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('');
  });
});

describe('filterProblems', () => {
  const run = (patch: Partial<ProblemFilters>) => ids(filterProblems(items, filters(patch), statusOf));

  it('returns everything with default filters', () => {
    expect(run({})).toHaveLength(items.length);
  });

  it('searches our title, the original title and the id', () => {
    expect(run({ q: 'two sum' })).toEqual(['w01-01']);
    expect(run({ q: 'TILE' })).toEqual(['w01-02']);
    expect(run({ q: 'w10' })).toEqual(['w10-01']);
  });

  it('combines filters as an intersection', () => {
    expect(run({ week: ['W2'], format: ['timed'] })).toEqual(['w02-02']);
    expect(run({ pattern: ['hash-map'], status: ['hint'] })).toEqual(['w02-01']);
  });

  it('filters by status, scope, Grind 75 and card', () => {
    expect(run({ status: ['clean', 'hint'] })).toEqual(['w01-01', 'w02-01']);
    expect(run({ scope: ['pool-2'] })).toEqual(['pool-02']);
    expect(run({ grind75: false })).toEqual(['w10-01']);
    expect(run({ card: true })).toEqual(['w01-01']);
  });

  it('never matches a pool problem on format', () => {
    expect(run({ format: ['solo', 'group', 'timed'] })).not.toContain('pool-01');
  });
});

describe('sortProblems', () => {
  it('sorts plan problems by date and order, then the pool by level', () => {
    expect(ids(sortProblems(items, 'date'))).toEqual(['w01-01', 'w01-02', 'w02-02', 'w02-01', 'w10-01', 'pool-01', 'pool-02']);
  });

  it('sorts weeks numerically (W10 after W2)', () => {
    expect(ids(sortProblems(items, 'week')).slice(0, 5)).toEqual(['w01-01', 'w01-02', 'w02-02', 'w02-01', 'w10-01']);
  });

  it('sorts by difficulty and can reverse', () => {
    expect(ids(sortProblems(items, 'difficulty', true)).slice(0, 2)).toEqual(['pool-02', 'w10-01']);
  });
});

describe('navigation helpers', () => {
  it('finds neighbours within the plan, not across into the pool', () => {
    expect(neighbours(items, 'w01-02')).toMatchObject({ prev: { id: 'w01-01' }, next: { id: 'w02-02' } });
    expect(neighbours(items, 'w10-01').next).toBeNull();
    expect(neighbours(items, 'pool-01')).toMatchObject({ prev: null, next: { id: 'pool-02' } });
  });

  it('lists the problems of a day in order', () => {
    expect(ids(problemsOn(items, '2027-01-11'))).toEqual(['w02-02', 'w02-01']);
  });
});

describe('ladder steps', () => {
  const step = (id: string, pattern: PatternId, level: 0 | 1 | 2, order: number) =>
    item({ id, kind: 'ladder', week: null, phase: null, date: null, order, format: null, timer_minutes: 10,
      patterns: [pattern], grind75: false, level });
  // Index order, as buildIndex emits it: roadmap pattern order, then level, then order.
  const ladder = [
    step('hash-map-l0-1', 'hash-map', 0, 1),
    step('hash-map-l0-2', 'hash-map', 0, 2),
    step('hash-map-l1-1', 'hash-map', 1, 1),
    step('stack-l0-1', 'stack', 0, 1),
  ];
  const all = [...ladder, ...items];

  it('come after plan and pool, in index order', () => {
    expect(ids(sortProblems(all, 'date')).slice(-4)).toEqual(['hash-map-l0-1', 'hash-map-l0-2', 'hash-map-l1-1', 'stack-l0-1']);
  });

  it('have their own scope', () => {
    expect(scopeOf(ladder[0])).toBe('ladder');
    expect(ids(filterProblems(all, { ...DEFAULT_FILTERS, scope: ['ladder'], pattern: ['hash-map'] }, () => 'todo')))
      .toEqual(['hash-map-l0-1', 'hash-map-l0-2', 'hash-map-l1-1']);
    expect(parseFilters(new URLSearchParams('scope=ladder'), { weeks: [], patterns: [] }).scope).toEqual(['ladder']);
  });

  it('navigate within the pattern ladder across levels, never into another pattern or the plan', () => {
    expect(neighbours(all, 'hash-map-l0-2')).toMatchObject({ prev: { id: 'hash-map-l0-1' }, next: { id: 'hash-map-l1-1' } });
    expect(neighbours(all, 'hash-map-l1-1').next).toBeNull();
    expect(neighbours(all, 'stack-l0-1')).toEqual({ prev: null, next: null });
    expect(neighbours(all, 'w10-01').next).toBeNull();
  });
});
