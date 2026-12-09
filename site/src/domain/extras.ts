// TASK-003: a suggested day for every optional ladder step, so the calendar can show them as "доп.".
// The day is derived, never stored: the index keeps date: null for ladder items (date drives the plan).
import type { ISODate, PatternId, ProblemIndexItem, SiteRoadmap, Week } from '../content/types';

export interface ExtrasSchedule {
  byDay: ReadonlyMap<ISODate, readonly ProblemIndexItem[]>;
  /** Steps of a pattern without a usable week (none on the current data; a test keeps it that way). */
  unscheduled: readonly ProblemIndexItem[];
}

/**
 * Rule: the pattern's week → its workdays (holidays already excluded); the anchor is the day of the
 * week's first plan problem of that pattern, else the first workday; level L goes L workdays after
 * the anchor, and what does not fit lands on the last workday.
 */
export function buildExtrasSchedule(
  roadmap: SiteRoadmap,
  plan: readonly ProblemIndexItem[],
  ladder: readonly ProblemIndexItem[],
): ExtrasSchedule {
  const weekById = new Map(roadmap.weeks.map((w) => [w.id, w]));
  const rank = new Map(roadmap.patterns.map((p, i) => [p.id, i]));
  const placement = new Map<PatternId, { days: ISODate[]; anchor: number } | null>();

  const placementOf = (pattern: PatternId) => {
    if (placement.has(pattern)) return placement.get(pattern)!;
    const node = roadmap.patterns.find((p) => p.id === pattern);
    const week = node ? weekById.get(node.week) : undefined;
    let result: { days: ISODate[]; anchor: number } | null = null;
    if (week && week.mode === 'new' && week.workdays.length) {
      const first = plan
        .filter((p) => p.week === week.id && p.patterns[0] === pattern && p.date !== null)
        .map((p) => p.date!)
        .sort()[0];
      result = { days: week.workdays, anchor: Math.max(0, first ? week.workdays.indexOf(first) : 0) };
    }
    placement.set(pattern, result);
    return result;
  };

  const byDay = new Map<ISODate, ProblemIndexItem[]>();
  const unscheduled: ProblemIndexItem[] = [];
  for (const step of ladder) {
    const where = placementOf(step.patterns[0]);
    if (!where || step.level === null) {
      unscheduled.push(step);
      continue;
    }
    const day = where.days[Math.min(where.anchor + step.level, where.days.length - 1)];
    byDay.set(day, [...(byDay.get(day) ?? []), step]);
  }
  for (const steps of byDay.values()) {
    steps.sort(
      (a, b) =>
        (rank.get(a.patterns[0]) ?? 0) - (rank.get(b.patterns[0]) ?? 0) ||
        (a.level ?? 0) - (b.level ?? 0) ||
        (a.order ?? 0) - (b.order ?? 0),
    );
  }
  return { byDay, unscheduled };
}

const NONE: readonly ProblemIndexItem[] = [];

export const extrasOn = (schedule: ExtrasSchedule, date: ISODate): readonly ProblemIndexItem[] =>
  schedule.byDay.get(date) ?? NONE;

export const extrasOfWeek = (schedule: ExtrasSchedule, week: Week): ProblemIndexItem[] =>
  week.workdays.flatMap((d) => extrasOn(schedule, d));

/** Sum of the ladder timers of a day, for "Дополнительно · 7 · ~1 ч 50 мин". */
export const totalMinutes = (items: readonly ProblemIndexItem[]): number =>
  items.reduce((sum, p) => sum + (p.timer_minutes ?? 0), 0);
