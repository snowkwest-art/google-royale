import { describe, expect, it } from 'vitest';
import { extrasSchedule, ladderProblems, planProblems, roadmap } from '../content';
import type { SiteRoadmap, Week } from '../content/types';
import { buildExtrasSchedule, extrasOfWeek, extrasOn, totalMinutes } from './extras';
import { item } from './fixtures';
import { tallyBy } from './metrics';
import { formatMinutes } from '../ui/format';

const week = (id: string, workdays: string[], mode: Week['mode'] = 'new') => ({ id, workdays, mode }) as Week;
const fixture = (weeks: Week[], patterns: { id: string; week: string }[]) => ({ weeks, patterns }) as unknown as SiteRoadmap;
const step = (id: string, pattern: string, level: 0 | 1 | 2, order = 1) =>
  item({ id, kind: 'ladder', week: null, date: null, order, patterns: [pattern] as never, level, timer_minutes: [10, 20, 35][level] });

describe('buildExtrasSchedule (fixture)', () => {
  const days = ['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-08'];

  it('puts level L on the L-th workday after the first plan problem of the pattern', () => {
    const r = fixture([week('W1', days)], [{ id: 'hash-map', week: 'W1' }]);
    const plan = [item({ id: 'p1', week: 'W1', date: '2027-01-05', patterns: ['hash-map'] })];
    const s = buildExtrasSchedule(r, plan, [step('a', 'hash-map', 0), step('b', 'hash-map', 1), step('c', 'hash-map', 2)]);
    expect(extrasOn(s, '2027-01-05').map((p) => p.id)).toEqual(['a']);
    expect(extrasOn(s, '2027-01-07').map((p) => p.id)).toEqual(['b']); // 06.01 is not a workday
    expect(extrasOn(s, '2027-01-08').map((p) => p.id)).toEqual(['c']);
  });

  it('anchors on the first workday without plan problems, and piles the overflow on the last day', () => {
    const r = fixture([week('W1', days.slice(2))], [{ id: 'stack', week: 'W1' }]);
    const s = buildExtrasSchedule(r, [], [step('a', 'stack', 0), step('b', 'stack', 1), step('c', 'stack', 2)]);
    expect(extrasOn(s, '2027-01-07').map((p) => p.id)).toEqual(['a']);
    expect(extrasOn(s, '2027-01-08').map((p) => p.id)).toEqual(['b', 'c']);
  });

  it('leaves steps of a resolve-only week unscheduled', () => {
    const r = fixture([week('W15', days, 'resolve-only')], [{ id: 'dp', week: 'W15' }]);
    const s = buildExtrasSchedule(r, [], [step('a', 'dp', 0)]);
    expect(s.byDay.size).toBe(0);
    expect(s.unscheduled.map((p) => p.id)).toEqual(['a']);
  });

  it('sums the timers of a day', () => {
    expect(totalMinutes([step('a', 'x', 0), step('b', 'x', 1), step('c', 'x', 2)])).toBe(65);
    expect(formatMinutes(110)).toBe('~1 ч 50 мин');
    expect(formatMinutes(30)).toBe('~30 мин');
    expect(formatMinutes(120)).toBe('~2 ч');
  });
});

describe('extrasSchedule (real content)', () => {
  const placed = [...extrasSchedule.byDay.values()].flat();

  it('places every ladder step exactly once, on a workday of its pattern week', () => {
    expect(extrasSchedule.unscheduled).toEqual([]);
    expect(placed).toHaveLength(ladderProblems.length);
    expect(new Set(placed.map((p) => p.id)).size).toBe(ladderProblems.length);
    for (const [day, steps] of extrasSchedule.byDay) {
      for (const s of steps) {
        const node = roadmap.patterns.find((p) => p.id === s.patterns[0])!;
        expect(roadmap.weeks.find((w) => w.id === node.week)!.workdays).toContain(day);
      }
    }
  });

  it('never suggests more than 8 steps on one day (TASK-004)', () => {
    for (const [day, steps] of extrasSchedule.byDay) expect(steps.length, day).toBeLessThanOrEqual(8);
  });

  it('keeps the distribution of the design (TASK-003, TASK-004)', () => {
    const shape = Object.fromEntries(
      [...extrasSchedule.byDay].map(([day, steps]) => {
        const counts: Record<string, number> = {};
        for (const s of steps) counts[`${s.patterns[0]}/L${s.level}`] = (counts[`${s.patterns[0]}/L${s.level}`] ?? 0) + 1;
        return [day, counts];
      }),
    );
    expect(shape).toMatchInlineSnapshot(`
      {
        "2026-12-14": {
          "matrix/L0": 3,
        },
        "2026-12-15": {
          "big-o/L0": 3,
          "matrix/L1": 3,
        },
        "2026-12-16": {
          "big-o/L1": 4,
          "matrix/L2": 3,
        },
        "2026-12-17": {
          "big-o/L2": 3,
        },
        "2027-01-04": {
          "hash-map/L0": 3,
        },
        "2027-01-05": {
          "hash-map/L1": 4,
        },
        "2027-01-07": {
          "hash-map/L2": 3,
        },
        "2027-01-11": {
          "two-pointers/L0": 3,
        },
        "2027-01-12": {
          "prefix-sum/L0": 3,
          "two-pointers/L1": 4,
        },
        "2027-01-13": {
          "prefix-sum/L1": 4,
          "two-pointers/L2": 3,
        },
        "2027-01-14": {
          "prefix-sum/L2": 3,
        },
        "2027-01-18": {
          "stack/L0": 3,
        },
        "2027-01-19": {
          "linked-list/L0": 3,
          "stack/L1": 4,
        },
        "2027-01-20": {
          "linked-list/L1": 3,
          "stack/L2": 4,
        },
        "2027-01-21": {
          "linked-list/L2": 4,
        },
        "2027-01-25": {
          "binary-search/L0": 3,
        },
        "2027-01-26": {
          "binary-search/L1": 4,
        },
        "2027-01-27": {
          "binary-search/L2": 3,
        },
        "2027-01-28": {
          "recursion/L0": 3,
        },
        "2027-01-29": {
          "recursion/L1": 4,
          "recursion/L2": 4,
        },
        "2027-02-01": {
          "sliding-window/L0": 3,
        },
        "2027-02-02": {
          "intervals/L0": 3,
          "sliding-window/L1": 4,
        },
        "2027-02-03": {
          "intervals/L1": 3,
          "sliding-window/L2": 3,
        },
        "2027-02-04": {
          "intervals/L2": 3,
        },
      }
    `);
  });

  it('does not touch the plan: still 62 problems, weeks count only plan problems', () => {
    expect(planProblems).toHaveLength(62);
    const byWeek = tallyBy(planProblems, (p) => p.week, () => 'todo');
    expect([...byWeek.values()].reduce((n, t) => n + t.total, 0)).toBe(62);
    expect(extrasOfWeek(extrasSchedule, roadmap.weeks.find((w) => w.id === 'W2')!)).toHaveLength(20);
    expect(extrasOfWeek(extrasSchedule, roadmap.weeks.find((w) => w.id === 'W8')!)).toHaveLength(0);
  });
});
