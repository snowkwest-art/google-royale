// Filtering, sorting and navigation over the problem index. Pure functions (FR-007, FR-008).
import type { Difficulty, Format, ISODate, ProblemIndexItem } from '../content/types';
import { STATUSES, type Status } from './types';

export type Scope = 'plan' | 'pool-1' | 'pool-2' | 'pool-3' | 'ladder';
export type SortKey = 'date' | 'difficulty' | 'week' | 'id';

export interface ProblemFilters {
  q: string;
  phase: string[];
  week: string[];
  pattern: string[];
  format: Format[];
  difficulty: Difficulty[];
  status: Status[];
  scope: Scope[];
  grind75: boolean | null;
  card: boolean | null;
  sort: SortKey;
  desc: boolean;
}

export const DEFAULT_FILTERS: ProblemFilters = {
  q: '', phase: [], week: [], pattern: [], format: [], difficulty: [], status: [], scope: [],
  grind75: null, card: null, sort: 'date', desc: false,
};

export const FORMATS: readonly Format[] = ['solo', 'group', 'timed'];
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];
export const SCOPES: readonly Scope[] = ['plan', 'pool-1', 'pool-2', 'pool-3', 'ladder'];
const SORTS: readonly SortKey[] = ['date', 'difficulty', 'week', 'id'];
const LIST_KEYS = ['phase', 'week', 'pattern', 'format', 'difficulty', 'status', 'scope'] as const;

/** Read filters from the URL. Unknown values are dropped (whitelist), so a hand-edited URL cannot break the page. */
export function parseFilters(sp: URLSearchParams, known: { weeks: string[]; patterns: string[] }): ProblemFilters {
  const allowed: Record<(typeof LIST_KEYS)[number], readonly string[]> = {
    phase: ['1', '2', '3', '4'], week: known.weeks, pattern: known.patterns,
    format: FORMATS, difficulty: DIFFICULTIES, status: STATUSES, scope: SCOPES,
  };
  const list = (key: (typeof LIST_KEYS)[number]) =>
    (sp.get(key) ?? '').split(',').filter((v) => allowed[key].includes(v));
  const bool = (key: string) => (sp.get(key) === '1' ? true : sp.get(key) === '0' ? false : null);
  const sort = sp.get('sort') as SortKey;
  return {
    q: (sp.get('q') ?? '').slice(0, 100),
    phase: list('phase'),
    week: list('week'),
    pattern: list('pattern'),
    format: list('format') as Format[],
    difficulty: list('difficulty') as Difficulty[],
    status: list('status') as Status[],
    scope: list('scope') as Scope[],
    grind75: bool('grind75'),
    card: bool('card'),
    sort: SORTS.includes(sort) ? sort : 'date',
    desc: sp.get('desc') === '1',
  };
}

/** Filters back to URL params; defaults are omitted so a clean list has a clean URL. */
export function filtersToParams(f: ProblemFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.q) sp.set('q', f.q);
  for (const key of LIST_KEYS) if (f[key].length) sp.set(key, f[key].join(','));
  if (f.grind75 !== null) sp.set('grind75', f.grind75 ? '1' : '0');
  if (f.card !== null) sp.set('card', f.card ? '1' : '0');
  if (f.sort !== 'date') sp.set('sort', f.sort);
  if (f.desc) sp.set('desc', '1');
  return sp;
}

export const scopeOf = (p: ProblemIndexItem): Scope =>
  p.kind === 'pool' ? (`pool-${p.poolLevel}` as Scope) : p.kind;

export function filterProblems(
  items: ProblemIndexItem[],
  f: ProblemFilters,
  statusOf: (id: string) => Status,
): ProblemIndexItem[] {
  const q = f.q.trim().toLowerCase();
  const any = <T>(selected: T[], value: T) => selected.length === 0 || selected.includes(value);
  return items.filter((p) =>
    (!q || [p.id, p.title ?? '', p.source.title].some((s) => s.toLowerCase().includes(q))) &&
    any(f.phase, String(p.phase)) &&
    any(f.week, p.week ?? '') &&
    (f.pattern.length === 0 || p.patterns.some((x) => f.pattern.includes(x))) &&
    (f.format.length === 0 || (p.format !== null && f.format.includes(p.format))) &&
    any(f.difficulty, p.source.difficulty) &&
    any(f.status, statusOf(p.id)) &&
    any(f.scope, scopeOf(p)) &&
    (f.grind75 === null || p.grind75 === f.grind75) &&
    (f.card === null || p.hasCard === f.card),
  );
}

export const weekNumber = (weekId: string | null) => (weekId ? Number(weekId.slice(1)) : Number.POSITIVE_INFINITY);
const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

const KIND_RANK: Record<ProblemIndexItem['kind'], number> = { plan: 0, pool: 1, ladder: 2 };

/**
 * Plan problems by date and order of the day; pool problems after them, by level; ladder steps last.
 * Ladder steps keep index order (roadmap pattern order, level, order): the sort is stable.
 */
function byDate(a: ProblemIndexItem, b: ProblemIndexItem): number {
  if (a.kind !== b.kind) return KIND_RANK[a.kind] - KIND_RANK[b.kind];
  if (a.kind === 'plan') return (a.date ?? '').localeCompare(b.date ?? '') || (a.order ?? 0) - (b.order ?? 0);
  if (a.kind === 'ladder') return 0;
  return (a.poolLevel ?? 0) - (b.poolLevel ?? 0) || a.id.localeCompare(b.id);
}

const COMPARATORS: Record<SortKey, (a: ProblemIndexItem, b: ProblemIndexItem) => number> = {
  date: byDate,
  difficulty: (a, b) => DIFFICULTY_RANK[a.source.difficulty] - DIFFICULTY_RANK[b.source.difficulty] || byDate(a, b),
  week: (a, b) => weekNumber(a.week) - weekNumber(b.week) || byDate(a, b),
  id: (a, b) => a.id.localeCompare(b.id),
};

export function sortProblems(items: ProblemIndexItem[], sort: SortKey, desc = false): ProblemIndexItem[] {
  const sorted = [...items].sort(COMPARATORS[sort]);
  return desc ? sorted.reverse() : sorted;
}

/**
 * Previous and next problem in plan order (pool order for a pool problem; for a ladder step, the steps
 * of the same pattern across its levels): ‹ › buttons, j/k and the ladder's "Skip".
 */
export function neighbours(items: ProblemIndexItem[], id: string) {
  const current = items.find((p) => p.id === id);
  const sameGroup = (p: ProblemIndexItem) =>
    p.kind === current?.kind && (p.kind !== 'ladder' || p.patterns[0] === current.patterns[0]);
  const seq = sortProblems(items.filter(sameGroup), 'date');
  const i = seq.findIndex((p) => p.id === id);
  return { prev: i > 0 ? seq[i - 1] : null, next: i >= 0 && i < seq.length - 1 ? seq[i + 1] : null };
}

export function problemsOn(items: ProblemIndexItem[], date: ISODate): ProblemIndexItem[] {
  return sortProblems(items.filter((p) => p.kind === 'plan' && p.date === date), 'date');
}

export function problemsOfWeek(items: ProblemIndexItem[], weekId: string): ProblemIndexItem[] {
  return sortProblems(items.filter((p) => p.week === weekId), 'date');
}
