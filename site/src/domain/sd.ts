// System design (TASK-006): pure selectors over the SD index. A separate scope: nothing here touches the plan.
import type { ISODate, SdIndexItem, SdLevel, SdTopicMeta, SdWeekRef, SiteRoadmap } from '../content/types';
import { positionOf } from './calendar';
import type { Status } from './types';
import { STATUSES } from './types';

/** The SD plan spans W0–W14; later roadmap weeks (re-solving only) and the time after open the extra pool. */
export const SD_LAST_WEEK = 14;
const sdWeekOf = (weekId: string): SdWeekRef => (Number(weekId.slice(1)) > SD_LAST_WEEK ? 'extra' : weekId as SdWeekRef);

/** The SD week to open on: the current one; before the start W0; in a break the next week; after W14 the extra pool. */
export function sdFocusWeek(roadmap: SiteRoadmap, today: ISODate): SdWeekRef {
  const pos = positionOf(roadmap, today);
  if (pos.kind === 'before') return pos.week.id;
  if (pos.kind === 'in') return sdWeekOf(pos.week.id);
  if (pos.kind === 'break') return sdWeekOf(pos.next.id);
  return 'extra';
}

/** Neighbours in plan order (j / k on the card). */
export function sdNeighbours(items: readonly SdIndexItem[], id: string) {
  const i = items.findIndex((x) => x.id === id);
  return { prev: i > 0 ? items[i - 1] : null, next: i >= 0 && i < items.length - 1 ? items[i + 1] : null };
}

export interface SdTally { mandatory: { done: number; total: number }; extra: { done: number; total: number } }

/** Done (any outcome) out of all, mandatory and extra apart. */
export function sdTally(items: readonly SdIndexItem[], statusOf: (id: string) => Status): SdTally {
  const t: SdTally = { mandatory: { done: 0, total: 0 }, extra: { done: 0, total: 0 } };
  for (const i of items) {
    const bucket = t[i.tier];
    bucket.total += 1;
    if (statusOf(i.id) !== 'todo') bucket.done += 1;
  }
  return t;
}

// ---------- list view filters, kept in the URL ----------

export const SD_LEVELS: readonly SdLevel[] = ['L0', 'L1', 'L2'];

/** No tier filter: week = extra is the extra pool, and every week holds only mandatory cards. */
export interface SdFilters { week: SdWeekRef | null; level: SdLevel | null; status: Status | null; q: string }
export const EMPTY_SD_FILTERS: SdFilters = { week: null, level: null, status: null, q: '' };

/** Unknown values are dropped (white lists), so a hand-edited URL cannot break the page. */
export function parseSdFilters(sp: URLSearchParams, weeks: readonly string[]): SdFilters {
  const pick = <T extends string>(key: string, allowed: readonly T[]): T | null => {
    const v = sp.get(key);
    return v !== null && (allowed as readonly string[]).includes(v) ? (v as T) : null;
  };
  return {
    week: pick<SdWeekRef>('week', [...weeks, 'extra'] as SdWeekRef[]),
    level: pick('level', SD_LEVELS),
    status: pick('status', STATUSES),
    q: (sp.get('q') ?? '').slice(0, 100),
  };
}

export function sdFiltersToParams(f: SdFilters): URLSearchParams {
  const sp = new URLSearchParams({ view: 'list' });
  if (f.week) sp.set('week', f.week);
  if (f.level) sp.set('level', f.level);
  if (f.status) sp.set('status', f.status);
  if (f.q.trim()) sp.set('q', f.q.trim());
  return sp;
}

export function filterSd(items: readonly SdIndexItem[], f: SdFilters, statusOf: (id: string) => Status): SdIndexItem[] {
  const q = f.q.trim().toLowerCase();
  return items.filter((i) =>
    (!f.week || i.week === f.week) &&
    (!f.level || i.level === f.level) &&
    (!f.status || statusOf(i.id) === f.status) &&
    (!q || i.id.includes(q) || i.title.toLowerCase().includes(q)));
}

/** "W3 очередь" or "интервалы W5" in a card's related algorithms -> the roadmap week it names, else null. */
export function algoWeekRef(text: string, weekIds: readonly string[]): string | null {
  const w = /(?:^|\s)(W\d{1,2})(?=\s|$)/.exec(text)?.[1];
  return w && weekIds.includes(w) ? w : null;
}

/** What a theory topic shows next to its title (TASK-007): no conspectus yet, a draft the owner has not read, or ready. */
export type SdTopicState = 'missing' | SdTopicMeta['status'];
export const sdTopicState = (meta: SdTopicMeta | undefined): SdTopicState => meta?.status ?? 'missing';
