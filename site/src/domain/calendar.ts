// Plan dates are 'YYYY-MM-DD' strings in Europe/Warsaw (BR-001, ADR-009).
// Arithmetic goes through UTC midnight of those strings, so the browser time zone never matters.
import type { ISODate, SiteRoadmap, Week } from '../content/types';

const warsaw = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Calendar date in Warsaw at the given instant. */
export function todayISO(now: number | Date = Date.now()): ISODate {
  const p = Object.fromEntries(warsaw.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

const DAY_MS = 86_400_000;
const utc = (d: ISODate) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));

export const addDays = (d: ISODate, n: number): ISODate => new Date(utc(d) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: ISODate, to: ISODate): number => Math.round((utc(to) - utc(from)) / DAY_MS);
/** 0 = Sunday … 6 = Saturday. */
export const weekday = (d: ISODate): number => new Date(utc(d)).getUTCDay();

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
const DAY_KEYS = [null, 'mon', 'tue', 'wed', 'thu', 'fri', null] as const;
export const dayKey = (d: ISODate): DayKey | null => DAY_KEYS[weekday(d)];

export const isHoliday = (r: SiteRoadmap, d: ISODate) => r.holidays.includes(d);
export const isWorkday = (r: SiteRoadmap, d: ISODate) => r.weeks.some((w) => w.workdays.includes(d));

export type Position =
  | { kind: 'before'; week: Week; daysLeft: number }
  | { kind: 'in'; week: Week }
  | { kind: 'break'; next: Week }
  | { kind: 'after'; last: Week };

/** Where a date falls in the plan. The weekend right after a week that ends on Friday still belongs to it. */
export function positionOf(r: SiteRoadmap, d: ISODate): Position {
  const first = r.weeks[0];
  const last = r.weeks[r.weeks.length - 1];
  if (d < first.start) return { kind: 'before', week: first, daysLeft: daysBetween(d, first.start) };
  const week = r.weeks.find(
    (w) => w.start <= d && (d <= w.end || (weekday(w.end) === 5 && d <= addDays(w.end, 2))),
  );
  if (week) return { kind: 'in', week };
  if (d > last.end) return { kind: 'after', last };
  return { kind: 'break', next: r.weeks.find((w) => w.start > d)! };
}

/** First plan workday strictly after d, or null after the plan. */
export function nextWorkday(r: SiteRoadmap, d: ISODate): ISODate | null {
  return r.weeks.flatMap((w) => w.workdays).find((x) => x > d) ?? null;
}

export interface WeekDay { date: ISODate; workday: boolean; holiday: boolean }

/** Mon–Fri dates of a week, with workday and holiday flags (BR-002). */
export function weekDays(r: SiteRoadmap, week: Week): WeekDay[] {
  const days: WeekDay[] = [];
  for (let d = week.start; d <= week.end; d = addDays(d, 1)) {
    if (weekday(d) === 0 || weekday(d) === 6) continue;
    days.push({ date: d, workday: week.workdays.includes(d), holiday: isHoliday(r, d) });
  }
  return days;
}
