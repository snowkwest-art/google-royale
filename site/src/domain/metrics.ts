// Progress numbers and checkpoint criteria (FR-003, FR-014).
// Only problemsAttempted is computed in the MVP; other auto metrics wait for progress-model.md (FR-103).
import type { Criterion, ProblemIndexItem } from '../content/types';
import { weekNumber } from './selectors';
import type { Status } from './types';

export interface Tally { done: number; total: number }

export function tally(items: ProblemIndexItem[], statusOf: (id: string) => Status): Tally {
  return { done: items.filter((p) => statusOf(p.id) !== 'todo').length, total: items.length };
}

/** Plan problems grouped by a key (week id or phase), with how many have at least one attempt. */
export function tallyBy(
  items: ProblemIndexItem[],
  key: (p: ProblemIndexItem) => string | number | null,
  statusOf: (id: string) => Status,
): Map<string, Tally> {
  const out = new Map<string, Tally>();
  for (const p of items) {
    const k = key(p);
    if (k === null) continue;
    const t = out.get(String(k)) ?? { done: 0, total: 0 };
    t.total++;
    if (statusOf(p.id) !== 'todo') t.done++;
    out.set(String(k), t);
  }
  return out;
}

export type CriterionResult =
  | { state: 'pass'; value?: number }
  | { state: 'below'; value: number }     // auto metric under the threshold (so far)
  | { state: 'open' }                     // manual, not ticked yet
  | { state: 'pending' };                 // auto metric not computed in the MVP

export function evaluateCriterion(
  c: Criterion,
  ctx: { checkpointWeek: string | null; planItems: ProblemIndexItem[]; statusOf: (id: string) => Status; ticked: boolean },
): CriterionResult {
  if (c.source === 'manual') return ctx.ticked ? { state: 'pass' } : { state: 'open' };
  if (c.metric !== 'problemsAttempted' || c.value === undefined) return { state: 'pending' };
  const upTo = weekNumber(ctx.checkpointWeek);
  const value = tally(ctx.planItems.filter((p) => weekNumber(p.week) <= upTo), ctx.statusOf).done;
  const ok = c.op === '<=' ? value <= c.value : value >= c.value;
  return ok ? { state: 'pass', value } : { state: 'below', value };
}
