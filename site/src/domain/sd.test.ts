import { describe, expect, it } from 'vitest';
import { roadmap } from '../content';
import type { SdIndexItem } from '../content/types';
import {
  algoWeekRef, EMPTY_SD_FILTERS, filterSd, parseSdFilters, sdFiltersToParams, sdFocusWeek, sdNeighbours, sdTally, sdTopicState,
} from './sd';
import type { Status } from './types';

const item = (id: string, week: SdIndexItem['week'], tier: SdIndexItem['tier'], title = id, level: SdIndexItem['level'] = 'L1'): SdIndexItem => ({
  id, title, week, tier, level, timer: level === 'L0' ? 30 : 45, evidence: 'B', evidenceNote: '', theory: [], algorithms: [], js: [], order: 0,
});
const ITEMS = [
  item('w00-d1', 'W0', 'mandatory', 'Modal Dialog', 'L0'), item('w00-d2', 'W0', 'mandatory', 'Dropdown Menu', 'L0'),
  item('w04-d1', 'W4', 'mandatory', 'Search Autocomplete'), item('ex-01', 'extra', 'extra', 'Restaurant Website'),
  item('ex-20', 'extra', 'extra', 'Proximity Search', 'L2'),
];
const statuses: Record<string, Status> = { 'w00-d1': 'clean', 'ex-20': 'unsolved' };
const status = (id: string): Status => statuses[id] ?? 'todo';

describe('sdFocusWeek', () => {
  it.each([
    ['2026-12-11', 'W0'],   // before the start
    ['2026-12-30', 'W1'],   // the winter break: the next week
    ['2027-02-10', 'W6'],
    ['2027-04-07', 'W14'],
    ['2027-04-14', 'extra'], // W15: re-solving only, outside the SD plan
    ['2027-06-01', 'extra'], // after the plan
  ])('%s → %s', (day, week) => {
    expect(sdFocusWeek(roadmap, day)).toBe(week);
  });
});

describe('sdNeighbours and sdTally', () => {
  it('walks the plan order and stops at the ends', () => {
    expect(sdNeighbours(ITEMS, 'w00-d2')).toEqual({ prev: ITEMS[0], next: ITEMS[2] });
    expect(sdNeighbours(ITEMS, 'w00-d1').prev).toBeNull();
    expect(sdNeighbours(ITEMS, 'ex-20').next).toBeNull();
  });

  it('counts any outcome as done, mandatory and extra apart', () => {
    expect(sdTally(ITEMS, status)).toEqual({ mandatory: { done: 1, total: 3 }, extra: { done: 1, total: 2 } });
  });
});

describe('list filters', () => {
  const weeks = ['W0', 'W4'];

  it('reads the URL through white lists and writes it back', () => {
    const f = parseSdFilters(new URLSearchParams('view=list&week=extra&tier=extra&level=L9&status=clean&q=chat'), weeks);
    expect(f).toEqual({ week: 'extra', level: null, status: 'clean', q: 'chat' }); // tier is gone: week=extra says it
    expect(sdFiltersToParams(f).toString()).toBe('view=list&week=extra&status=clean&q=chat');
    expect(parseSdFilters(new URLSearchParams('week=W99'), weeks).week).toBeNull();
  });

  it('combines week, level, status and search by title or id', () => {
    const ids = (f: Partial<typeof EMPTY_SD_FILTERS>) => filterSd(ITEMS, { ...EMPTY_SD_FILTERS, ...f }, status).map((i) => i.id);
    expect(ids({})).toHaveLength(5);
    expect(ids({ week: 'W0', level: 'L0' })).toEqual(['w00-d1', 'w00-d2']);
    expect(ids({ week: 'extra' })).toEqual(['ex-01', 'ex-20']);
    expect(ids({ level: 'L2' })).toEqual(['ex-20']);
    expect(ids({ status: 'todo' })).toEqual(['w00-d2', 'w04-d1', 'ex-01']);
    expect(ids({ q: 'AUTO' })).toEqual(['w04-d1']);
    expect(ids({ q: 'ex-' })).toEqual(['ex-01', 'ex-20']);
  });
});

describe('algoWeekRef', () => {
  const weeks = roadmap.weeks.map((w) => w.id);
  it('finds the roadmap week at the start or the end of the text', () => {
    expect(algoWeekRef('W3 очередь', weeks)).toBe('W3');
    expect(algoWeekRef('интервалы W5', weeks)).toBe('W5');
    expect(algoWeekRef('W99 нет такой', weeks)).toBeNull();
    expect(algoWeekRef('куча', weeks)).toBeNull();
  });
});

describe('sdTopicState', () => {
  it('is missing without a conspectus, else its status', () => {
    expect(sdTopicState(undefined)).toBe('missing');
    expect(sdTopicState({ status: 'draft', checked: '2026-12-14' })).toBe('draft');
    expect(sdTopicState({ status: 'ready', checked: '2026-12-14' })).toBe('ready');
  });
});
