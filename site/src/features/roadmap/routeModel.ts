// Data for the Route (ui/Route.tsx) and the "day N of M" line: shared by Today, Roadmap and the sidebar.
import { extrasSchedule, planProblems, roadmap } from '../../content';
import type { ISODate } from '../../content/types';
import { daysBetween, positionOf } from '../../domain/calendar';
import { extrasOfWeek } from '../../domain/extras';
import { tally, tallyBy, type Tally } from '../../domain/metrics';
import type { Status } from '../../domain/types';
import type { RoutePhase, RoutePin, RouteStation } from '../../ui/Route';

const ALL_WORKDAYS = roadmap.weeks.flatMap((w) => w.workdays);

/** The week that counts as "now": the current one, the next after a break, the first before the start, the last after the end. */
export function focusWeekId(today: ISODate): string {
  const pos = positionOf(roadmap, today);
  if (pos.kind === 'in') return pos.week.id;
  if (pos.kind === 'break') return pos.next.id;
  if (pos.kind === 'before') return pos.week.id;
  return pos.last.id;
}

export function routeModel(today: ISODate, statusOf: (id: string) => Status) {
  const pos = positionOf(roadmap, today);
  const current = pos.kind === 'in' ? pos.week.id : null;
  const byWeek = tallyBy(planProblems, (p) => p.week, statusOf);
  // Numbered checkpoints only (KT1–KT3): the start check in W0 is a setup step, not a boss level.
  const cpWeeks = new Map(
    roadmap.checkpoints.filter((c) => c.week && /^KT\d$/.test(c.id)).map((c) => [c.week!, c.id.replace('KT', 'КТ')]),
  );

  const stations: RouteStation[] = roadmap.weeks.map((w) => {
    const t = byWeek.get(w.id) ?? { done: 0, total: 0 };
    const cp = cpWeeks.get(w.id);
    return {
      id: w.id,
      to: `/weeks/${w.id}`,
      phase: w.phase,
      done: t.done,
      total: t.total,
      note: w.mode === 'resolve-only' ? 'повтор' : cp,
      checkpoint: cp !== undefined,
      current: w.id === current,
      title: w.topic,
    };
  });

  const phases: RoutePhase[] = roadmap.phases.map((p) => ({
    id: p.id, title: p.title, span: p.weeks.length, current: current !== null && p.weeks.includes(current),
  }));

  let pin: RoutePin = null;
  if (pos.kind === 'in') {
    const i = roadmap.weeks.indexOf(pos.week);
    const days = pos.week.workdays;
    const passed = days.filter((d) => d <= today).length;
    pin = i + Math.min(0.85, Math.max(0.15, days.length ? (passed - 0.5) / days.length : 0.5));
  }
  // TASK-003: ladder steps per week, shown as "доп. n/m" in the roadmap table; the route stays plan-only.
  const extrasByWeek = new Map<string, Tally>();
  for (const w of roadmap.weeks) {
    const extras = extrasOfWeek(extrasSchedule, w);
    if (extras.length) extrasByWeek.set(w.id, tally(extras, statusOf));
  }
  return { stations, phases, pin, byWeek, extrasByWeek };
}

/** "день 7 из 74" inside the plan; a countdown before it; a closing line after it. */
export function dayLine(today: ISODate): string {
  const pos = positionOf(roadmap, today);
  if (pos.kind === 'before') return `до старта ${daysBetween(today, pos.week.start)} дн.`;
  if (pos.kind === 'after') return 'план пройден';
  const n = ALL_WORKDAYS.filter((d) => d <= today).length;
  return `день ${n} из ${ALL_WORKDAYS.length}`;
}
