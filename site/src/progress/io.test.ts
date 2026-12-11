import { describe, expect, it } from 'vitest';
import { setOutcome } from './actions';
import { exportProgress, migrate, parseImport } from './io';
import { DRAFT_MAX, emptyCode, type CodeV1 } from './codeSchema';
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

describe('code in the export file (TASK-005, D5)', () => {
  const NOW = new Date('2027-01-12T08:00:00.000Z');
  const mine = (draft: string | null = 'export function f() {}'): CodeV1 => ({
    ...emptyCode(NOW),
    problems: { 'w01-01': { draft, draftAt: NOW.toISOString(), starterHash: 'h', solutions: [], custom: [{ name: 'Мой 1', args: [1] }] } },
  });
  const known = new Set(['w01-01']);

  it('has no code field unless code is passed and not empty', () => {
    expect('code' in JSON.parse(exportProgress(emptyProgress(NOW), NOW).json)).toBe(false);
    expect('code' in JSON.parse(exportProgress(emptyProgress(NOW), NOW, emptyCode(NOW)).json)).toBe(false);
    expect(JSON.parse(exportProgress(emptyProgress(NOW), NOW, mine()).json).code.problems['w01-01'].draft).toBe('export function f() {}');
  });

  it('leaves out records that hold nothing of the user', () => {
    const code = { ...mine(null), problems: { a: { draft: null, draftAt: 'x', starterHash: 'h', solutions: [], custom: [] } } };
    expect('code' in JSON.parse(exportProgress(emptyProgress(NOW), NOW, code).json)).toBe(false);
  });

  it('imports code, dropping unknown ids', () => {
    const code = mine();
    code.problems.ghost = { ...code.problems['w01-01'] };
    const result = parseImport(exportProgress(emptyProgress(NOW), NOW, code).json, known);
    expect(result.ok && result.codeProblems).toBe(1);
    expect(result.ok && result.codeDropped).toEqual(['ghost']);
    expect(result.ok && Object.keys(result.code!.problems)).toEqual(['w01-01']);
  });

  const solved = (): CodeV1 => {
    const code = mine(null);
    code.problems['w01-01'].solutions = [
      { id: 'a', code: 'first', at: NOW.toISOString(), starterHash: 'h' },
      { id: 'b', code: 'second', at: NOW.toISOString(), starterHash: 'old' },
    ];
    return code;
  };

  it('exports every solution and imports them back unchanged (D6)', () => {
    const json = exportProgress(emptyProgress(NOW), NOW, solved()).json;
    expect(JSON.parse(json).code.problems['w01-01'].solutions.map((s: { id: string }) => s.id)).toEqual(['a', 'b']);
    const result = parseImport(json, known);
    expect(result.ok && result.code!.problems['w01-01'].solutions).toEqual(solved().problems['w01-01'].solutions);
  });

  it('exports a problem that has only solutions (no draft, no cases)', () => {
    const code = solved();
    code.problems['w01-01'] = { ...code.problems['w01-01'], custom: [] };
    expect(JSON.parse(exportProgress(emptyProgress(NOW), NOW, code).json).code.problems['w01-01'].solutions).toHaveLength(2);
  });

  it('leaves an oversized solution out of the export, keeping the others', () => {
    const code = solved();
    code.problems['w01-01'].solutions.push({ id: 'big', code: 'x'.repeat(DRAFT_MAX + 1), at: NOW.toISOString(), starterHash: 'h' });
    const json = exportProgress(emptyProgress(NOW), NOW, code).json;
    expect(JSON.parse(json).code.problems['w01-01'].solutions.map((s: { id: string }) => s.id)).toEqual(['a', 'b']);
    expect(parseImport(json, known).ok).toBe(true);
  });

  it('refuses a file whose solution list breaks the guard, and still imports the progress', () => {
    const file = JSON.parse(exportProgress(emptyProgress(NOW), NOW, solved()).json);
    file.code.problems['w01-01'].solutions[1].id = 'a'; // duplicate id
    const result = parseImport(JSON.stringify(file), known);
    expect(result.ok && result.codeInvalid).toBe(true);
  });

  it('imports a file without code exactly as before', () => {
    const result = parseImport(exportProgress(emptyProgress(NOW), NOW).json, known);
    expect(result.ok && 'code' in result).toBe(false);
  });

  it('skips code that fails the guard but keeps the progress', () => {
    const file = JSON.parse(exportProgress(emptyProgress(NOW), NOW).json);
    file.code = { version: 1, updatedAt: 'x', problems: { a: { draft: 5 } } };
    const result = parseImport(JSON.stringify(file), known);
    expect(result.ok && result.codeInvalid).toBe(true);
    expect(result.ok && result.code).toBeUndefined();
  });
});
