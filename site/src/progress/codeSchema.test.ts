import { describe, expect, it } from 'vitest';
import { DRAFT_MAX, MAX_SOLUTIONS, emptyCode, isCodeV1, isEmptyRecord, persistable, recoverCodeV1, type CodeV1, type ProblemCode, type Solution } from './codeSchema';

const NOW = new Date('2027-01-04T09:00:00.000Z');
const record = (patch: Partial<ProblemCode> = {}): ProblemCode => ({
  draft: 'export function f() {}', draftAt: NOW.toISOString(), starterHash: 'abcd1234', solutions: [], custom: [], ...patch,
});
const sol = (id: string, text = id, patch: Partial<Solution> = {}): Solution => ({ id, code: text, at: NOW.toISOString(), starterHash: 'abcd1234', ...patch });
const code = (problems: Record<string, ProblemCode>): CodeV1 => ({ version: 1, problems, updatedAt: NOW.toISOString() });

describe('isCodeV1', () => {
  it('accepts an empty file and a full record', () => {
    expect(isCodeV1(emptyCode(NOW))).toBe(true);
    expect(isCodeV1(code({
      'w01-01': record({
        solutions: [sol('s1', 'x'), sol('s2', 'y')],
        custom: [{ name: 'Мой 1', args: [[1], 2], expected: 3 }, { name: 'c', ops: ['A'], args: [[]], expected: [null] }],
        lastSubmit: { at: NOW.toISOString(), date: '2027-01-04', passed: 3, total: 10, verdict: 'wrong' },
      }),
    }))).toBe(true);
  });

  it('accepts draft: null (reset to the starter keeps the rest)', () => {
    expect(isCodeV1(code({ 'w01-01': record({ draft: null }) }))).toBe(true);
  });

  it.each([
    ['not an object', 5],
    ['wrong version', { ...emptyCode(NOW), version: 2 }],
    ['draft is a number', code({ a: record({ draft: 5 as unknown as string }) })],
    ['draft too long', code({ a: record({ draft: 'x'.repeat(DRAFT_MAX + 1) }) })],
    ['unknown verdict', code({ a: record({ lastSubmit: { at: 'x', date: '2027-01-04', passed: 1, total: 2, verdict: 'ok' as never } }) })],
    ['a solution with a broken timestamp', code({ a: record({ solutions: [sol('s1', 'x', { at: 'yesterday' })] }) })],
    ['an oversized solution', code({ a: record({ solutions: [sol('s1', 'x'.repeat(DRAFT_MAX + 1))] }) })],
    ['a solution without an id', code({ a: record({ solutions: [sol('', 'x')] }) })],
    ['duplicate solution ids', code({ a: record({ solutions: [sol('s1', 'x'), sol('s1', 'y')] }) })],
    ['more than the cap of solutions', code({ a: record({ solutions: Array.from({ length: MAX_SOLUTIONS + 1 }, (_, i) => sol(`s${i}`, `c${i}`)) }) })],
    ['solutions is not a list', code({ a: record({ solutions: 5 as never }) })],
    ['bad date', code({ a: record({ lastSubmit: { at: 'x', date: 'today', passed: 1, total: 2, verdict: 'wrong' } }) })],
    ['more than 20 custom cases', code({ a: record({ custom: Array.from({ length: 21 }, (_, i) => ({ name: `c${i}`, args: [] })) }) })],
    ['custom case without args', code({ a: record({ custom: [{ name: 'x' } as never] }) })],
    ['class case with non-string ops', code({ a: record({ custom: [{ name: 'x', ops: [1], args: [[]] } as never] }) })],
  ])('rejects %s', (_name, value) => {
    expect(isCodeV1(value)).toBe(false);
  });
});

describe('isEmptyRecord', () => {
  it('is true only when nothing of the user is left', () => {
    expect(isEmptyRecord(record({ draft: null }))).toBe(true);
    expect(isEmptyRecord(record())).toBe(false);
    expect(isEmptyRecord(record({ draft: null, solutions: [sol('s1')] }))).toBe(false);
    expect(isEmptyRecord(record({ draft: null, custom: [{ name: 'a', args: [] }] }))).toBe(false);
  });
});

describe('recoverCodeV1 (one bad entry does not take the rest down)', () => {
  it('keeps valid entries and counts the dropped ones', () => {
    const raw = { ...code({ ok: record() }), problems: { ok: record(), big: record({ draft: 'x'.repeat(DRAFT_MAX + 1) }), junk: 5 } };
    const r = recoverCodeV1(raw);
    expect(Object.keys(r!.code.problems)).toEqual(['ok']);
    expect(r!.dropped).toBe(2);
  });

  it('drops only the bad solution, not the record, and counts it', () => {
    const raw = code({ a: record({ solutions: [sol('s1', 'good'), sol('s2', 'x'.repeat(DRAFT_MAX + 1)), sol('s3', 'ok', { at: 'nope' }), sol('s4', 'fine')] }) });
    const r = recoverCodeV1(raw)!;
    expect(r.code.problems.a.solutions.map((x) => x.id)).toEqual(['s1', 's4']);
    expect(r.code.problems.a.draft).toBe('export function f() {}');
    expect(r.dropped).toBe(2);
    expect(isCodeV1(r.code)).toBe(true);
  });

  it('drops a duplicate id and anything over the cap, keeping the rest', () => {
    const many = Array.from({ length: MAX_SOLUTIONS + 2 }, (_, i) => sol(`s${i}`, `c${i}`));
    const r = recoverCodeV1(code({ a: record({ solutions: [sol('d', 'one'), sol('d', 'two'), ...many] }) }))!;
    expect(r.code.problems.a.solutions).toHaveLength(MAX_SOLUTIONS);
    expect(r.code.problems.a.solutions[0].code).toBe('one');
    expect(r.dropped).toBe(4); // one repeated id, three over the cap
    expect(isCodeV1(r.code)).toBe(true);
  });

  it('turns an old single `accepted` into solutions: [accepted] without counting a loss', () => {
    const { solutions: _s, ...old } = record();
    const raw = code({ a: { ...old, accepted: { code: 'old', at: NOW.toISOString(), starterHash: 'h' } } as never });
    const r = recoverCodeV1(raw)!;
    expect(r.dropped).toBe(0);
    expect(r.code.problems.a.solutions).toMatchObject([{ code: 'old', starterHash: 'h' }]);
    expect('accepted' in r.code.problems.a).toBe(false);
    expect(isCodeV1(r.code)).toBe(true);
  });

  it('reads a record with no list, and loses only a malformed old accepted, never the record', () => {
    const { solutions: _s, ...old } = record();
    const r = recoverCodeV1(code({ ok: record(), noList: old as never, bad: { ...old, accepted: 5 } as never }))!;
    expect(Object.keys(r.code.problems)).toEqual(['ok', 'noList', 'bad']);
    expect(r.code.problems.noList.solutions).toEqual([]);
    expect(r.code.problems.bad.solutions).toEqual([]);
    expect(r.dropped).toBe(1);
  });

  it('refuses what is not a code document at all', () => {
    expect(recoverCodeV1(null)).toBeNull();
    expect(recoverCodeV1({ ...code({}), version: 2 })).toBeNull();
    expect(recoverCodeV1({ version: 1, updatedAt: 'x', problems: [] })).toBeNull();
  });
});

describe('persistable (the write limit equals the read limit)', () => {
  it('never lets an oversized draft or solution reach storage, and the result passes the guard', () => {
    const big = 'x'.repeat(DRAFT_MAX + 1);
    const c = code({
      a: record({ draft: big }),
      b: record({ draft: big, solutions: [sol('s1', big), sol('s2', 'small')], custom: [{ name: 'n', args: [1] }] }),
      c: record(),
    });
    const out = persistable(c);
    expect(Object.keys(out.problems)).toEqual(['b', 'c']);
    expect(out.problems.b).toMatchObject({ draft: null, custom: [{ name: 'n', args: [1] }] });
    expect(out.problems.b.solutions.map((x) => x.id)).toEqual(['s2']);
    expect(isCodeV1(out)).toBe(true);
  });
});
