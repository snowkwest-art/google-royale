import { describe, expect, it } from 'vitest';
import { setOutcome } from './actions';
import { exportProgress, migrate, parseImport } from './io';
import { emptyProgress } from './schema';

const clock = { now: new Date('2027-01-04T09:00:00.000Z'), today: '2027-01-04' };
const progress = setOutcome(emptyProgress(clock.now), 'w01-01', 'hint', 'solo', clock);
const known = new Set(['w01-01', 'w01-02']);

describe('exportProgress', () => {
  it('names the file by date and wraps progress with app and version', () => {
    const { filename, json } = exportProgress(progress, new Date('2027-01-12T08:00:00.000Z'));
    expect(filename).toBe('gprep-progress-2027-01-12.json');
    expect(JSON.parse(json)).toEqual({ app: 'gprep', version: 1, exportedAt: '2027-01-12T08:00:00.000Z', progress });
  });

  it('dates the file by the Warsaw calendar, like the rest of the site', () => {
    // 00:30 in Warsaw on 13 January is still 12 January in UTC.
    expect(exportProgress(progress, new Date('2027-01-12T23:30:00.000Z')).filename).toBe('gprep-progress-2027-01-13.json');
  });
});

describe('parseImport', () => {
  it('round-trips an export', () => {
    const result = parseImport(exportProgress(progress).json, known);
    expect(result).toEqual({ ok: true, progress, dropped: [], problems: 1, updatedAt: progress.updatedAt });
  });

  it('drops unknown problem ids and reports them', () => {
    const withGhost = setOutcome(progress, 'w99-01', 'clean', 'solo', clock);
    const result = parseImport(exportProgress(withGhost).json, known);
    expect(result.ok && result.dropped).toEqual(['w99-01']);
    expect(result.ok && Object.keys(result.progress.problems)).toEqual(['w01-01']);
  });

  it.each([
    ['not JSON', 'oops', 'Это не JSON-файл.'],
    ['another app', JSON.stringify({ app: 'other', version: 1, progress }), 'Это не файл прогресса gprep.'],
    ['newer version', JSON.stringify({ app: 'gprep', version: 9, progress }), 'Файл из более новой версии сайта (v9). Обновите страницу.'],
    ['broken data', JSON.stringify({ app: 'gprep', version: 1, progress: { version: 1 } }), 'Файл повреждён: данные не прошли проверку.'],
  ])('rejects %s', (_name, text, error) => {
    expect(parseImport(text, known)).toEqual({ ok: false, error });
  });
});

describe('migrate', () => {
  it('passes current data through and rejects garbage or future versions', () => {
    expect(migrate(progress)).toBe(progress);
    expect(migrate('x')).toBeNull();
    expect(migrate({ ...progress, version: 2 })).toBeNull();
    expect(migrate({ ...progress, version: 0 })).toBeNull(); // no migration from v0
  });
});
