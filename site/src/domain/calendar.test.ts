import { describe, expect, it } from 'vitest';
import roadmapJson from '../../../content/roadmap.json';
import type { SiteRoadmap } from '../content/types';
import {
  addDays, dayKey, daysBetween, isWorkday, nextWorkday, positionOf, todayISO, weekDays,
} from './calendar';

const roadmap = roadmapJson as unknown as SiteRoadmap;

describe('todayISO', () => {
  it('uses the Warsaw date, not UTC or the browser zone', () => {
    expect(todayISO(Date.parse('2026-12-31T23:30:00Z'))).toBe('2027-01-01'); // 00:30 in Warsaw
    expect(todayISO(Date.parse('2027-01-04T22:59:00Z'))).toBe('2027-01-04'); // 23:59 in Warsaw
  });

  it('handles the switch to summer time', () => {
    expect(todayISO(Date.parse('2027-03-27T23:30:00Z'))).toBe('2027-03-28'); // 00:30 CET
    expect(todayISO(Date.parse('2027-03-28T22:30:00Z'))).toBe('2027-03-29'); // 00:30 CEST
  });
});

describe('date arithmetic', () => {
  it('adds days across month, year and DST boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
    expect(daysBetween('2026-12-10', '2026-12-14')).toBe(4);
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });

  it('maps weekdays to day keys', () => {
    expect(dayKey('2027-01-04')).toBe('mon');
    expect(dayKey('2027-01-08')).toBe('fri');
    expect(dayKey('2027-01-09')).toBeNull();
  });
});

describe('positionOf', () => {
  it.each([
    ['2026-12-10', { kind: 'before', daysLeft: 4 }, 'W0'],
    ['2026-12-16', { kind: 'in' }, 'W0'],
    ['2027-01-06', { kind: 'in' }, 'W1'],   // holiday inside W1
    ['2027-01-09', { kind: 'in' }, 'W1'],   // Saturday after W1
    ['2027-04-24', { kind: 'in' }, 'W16'],  // Saturday after the last week
  ])('%s', (date, shape, weekId) => {
    const pos = positionOf(roadmap, date);
    expect(pos).toMatchObject(shape);
    expect('week' in pos && pos.week.id).toBe(weekId);
  });

  it('reports the winter break before W1', () => {
    const pos = positionOf(roadmap, '2026-12-24'); // W0 ends on Wednesday 23.12
    expect(pos.kind).toBe('break');
    expect(pos.kind === 'break' && pos.next.id).toBe('W1');
  });

  it('reports the end of the plan', () => {
    expect(positionOf(roadmap, '2027-04-26').kind).toBe('after');
  });
});

describe('workdays', () => {
  it('skips holidays and weekends', () => {
    expect(isWorkday(roadmap, '2027-01-06')).toBe(false);
    expect(nextWorkday(roadmap, '2027-01-05')).toBe('2027-01-07');
    expect(nextWorkday(roadmap, '2026-12-23')).toBe('2027-01-04');
    expect(nextWorkday(roadmap, '2027-04-23')).toBeNull();
  });

  it('lists Mon–Fri of a week with flags', () => {
    const w1 = roadmap.weeks.find((w) => w.id === 'W1')!;
    expect(weekDays(roadmap, w1)).toEqual([
      { date: '2027-01-04', workday: true, holiday: false },
      { date: '2027-01-05', workday: true, holiday: false },
      { date: '2027-01-06', workday: false, holiday: true },
      { date: '2027-01-07', workday: true, holiday: false },
      { date: '2027-01-08', workday: true, holiday: false },
    ]);
  });
});
