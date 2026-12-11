import { describe, expect, it } from 'vitest';
import {
  acknowledgeStarter, applySolution, classifySolution, clearDraft, deleteSolution, recordSubmit, restoreDraft, setCustom, setDraft,
} from './codeActions';
import { MAX_SOLUTIONS, emptyCode, persistable, type LastSubmit } from './codeSchema';

const T0 = new Date('2027-01-04T09:00:00.000Z');
const T1 = new Date('2027-01-04T09:05:00.000Z');
const submit = (verdict: LastSubmit['verdict'], passed = 10): LastSubmit =>
  ({ at: T1.toISOString(), date: '2027-01-04', passed, total: 10, verdict });
const fresh = (code: string, at = T1) => ({ code, at: at.toISOString(), starterHash: 'h' });
let n = 0;
const accept = (c: ReturnType<typeof emptyCode>, text: string, at = T1) =>
  recordSubmit(c, 'w01-01', submit('accepted'), fresh(text, at), `id${n++}`, at);
const solutions = (c: ReturnType<typeof emptyCode>) => c.problems['w01-01']?.solutions ?? [];

describe('setDraft', () => {
  it('creates the record on the first edit with the hash of the starter it started from', () => {
    const next = setDraft(emptyCode(T0), 'w01-01', 'code 1', 'hash-a', T0);
    expect(next.problems['w01-01']).toEqual({ draft: 'code 1', draftAt: T0.toISOString(), starterHash: 'hash-a', solutions: [], custom: [] });
  });

  it('keeps the original starter hash while editing, so a changed starter stays detectable', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'code 1', 'hash-a', T0);
    c = setDraft(c, 'w01-01', 'code 2', 'hash-b', T1);
    expect(c.problems['w01-01']).toMatchObject({ draft: 'code 2', starterHash: 'hash-a', draftAt: T1.toISOString() });
  });

  it('takes the current hash when starting again after a reset', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'code 1', 'hash-a', T0);
    c = clearDraft(c, 'w01-01', T1);
    c = setDraft(c, 'w01-01', 'fresh', 'hash-b', T1);
    expect(c.problems['w01-01'].starterHash).toBe('hash-b');
  });
});

describe('clearDraft / restoreDraft', () => {
  it('reset removes the draft but keeps the solutions and custom cases', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'mine', 'h', T0);
    c = setCustom(c, 'w01-01', [{ name: 'Мой 1', args: [1] }], 'h', T0);
    c = accept(c, 'mine');
    const cleared = clearDraft(c, 'w01-01', T1);
    expect(cleared.problems['w01-01']).toMatchObject({ draft: null, custom: [{ name: 'Мой 1', args: [1] }], solutions: [{ code: 'mine' }] });
  });

  it('drops the record when nothing is left', () => {
    const c = clearDraft(setDraft(emptyCode(T0), 'w01-01', 'mine', 'h', T0), 'w01-01', T1);
    expect(c.problems['w01-01']).toBeUndefined();
  });

  it('undo puts the draft back, even into a record that was dropped', () => {
    const before = setDraft(emptyCode(T0), 'w01-01', 'mine', 'h', T0);
    const cleared = clearDraft(before, 'w01-01', T1);
    const restored = restoreDraft(cleared, 'w01-01', { draft: 'mine', starterHash: 'h' }, T1);
    expect(restored.problems['w01-01']).toMatchObject({ draft: 'mine', starterHash: 'h' });
  });
});

describe('acknowledgeStarter', () => {
  it('stores the new hash so the banner stops showing', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'mine', 'old', T0);
    c = acknowledgeStarter(c, 'w01-01', 'new', T1);
    expect(c.problems['w01-01'].starterHash).toBe('new');
    expect(c.problems['w01-01'].draft).toBe('mine');
  });
});

describe('setCustom', () => {
  it('creates a record with no draft, and removes it again when the cases are deleted', () => {
    let c = setCustom(emptyCode(T0), 'w01-01', [{ name: 'Мой 1', args: [1] }], 'h', T0);
    expect(c.problems['w01-01']).toMatchObject({ draft: null, custom: [{ name: 'Мой 1', args: [1] }] });
    c = setCustom(c, 'w01-01', [], 'h', T1);
    expect(c.problems['w01-01']).toBeUndefined();
  });

  it('keeps at most 20 cases', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ name: `c${i}`, args: [] as unknown[] }));
    expect(setCustom(emptyCode(T0), 'a', many, 'h', T0).problems.a.custom).toHaveLength(20);
  });
});

describe('recordSubmit', () => {
  it('stores the last submit; only an accepted one adds a solution (D6)', () => {
    let c = accept(emptyCode(T0), 'v1', T0);
    expect(solutions(c).map((x) => x.code)).toEqual(['v1']);
    expect(solutions(c)[0]).toMatchObject({ at: T0.toISOString(), starterHash: 'h' });
    c = recordSubmit(c, 'w01-01', submit('wrong', 3), null, 'x', T1);
    expect(c.problems['w01-01'].lastSubmit).toMatchObject({ verdict: 'wrong', passed: 3 });
    expect(solutions(c).map((x) => x.code)).toEqual(['v1']);
  });

  it('adds a solution to a problem that has no record yet', () => {
    expect(solutions(accept(emptyCode(T0), 'v1'))).toHaveLength(1);
  });

  it('does not add an identical code twice; EOL is normalised, any other difference is a new solution', () => {
    let c = accept(emptyCode(T0), 'a\nb');
    c = accept(c, 'a\nb');
    c = accept(c, 'a\r\nb');
    expect(solutions(c)).toHaveLength(1);
    c = accept(c, 'a\nb ');
    c = accept(c, 'a\nB');
    expect(solutions(c)).toHaveLength(3);
  });

  it('still records lastSubmit when the code is a duplicate', () => {
    let c = accept(emptyCode(T0), 'v1');
    c = recordSubmit(c, 'w01-01', submit('accepted', 10), fresh('v1'), 'zz', T1);
    expect(c.problems['w01-01'].lastSubmit).toMatchObject({ verdict: 'accepted' });
    expect(solutions(c)).toHaveLength(1);
  });

  it('blocks the 21st solution instead of evicting, and still records lastSubmit', () => {
    let c = emptyCode(T0);
    for (let i = 0; i < MAX_SOLUTIONS; i++) c = accept(c, `code ${i}`);
    const full = accept(c, 'one more');
    expect(solutions(full)).toHaveLength(MAX_SOLUTIONS);
    expect(solutions(full).map((x) => x.code)).toEqual(solutions(c).map((x) => x.code));
    expect(full.problems['w01-01'].lastSubmit?.verdict).toBe('accepted');
  });

  it('keeps solutions of other problems apart', () => {
    let c = accept(emptyCode(T0), 'same');
    c = recordSubmit(c, 'other', submit('accepted'), fresh('same'), 'o1', T1);
    expect(c.problems.other.solutions).toHaveLength(1);
  });
});

describe('classifySolution', () => {
  const list = Array.from({ length: MAX_SOLUTIONS }, (_, i) => ({ id: `s${i}`, code: `c${i}`, at: T0.toISOString(), starterHash: 'h' }));
  it('says added, duplicate or full', () => {
    expect(classifySolution([], 'x')).toBe('added');
    expect(classifySolution(list.slice(0, 2), 'c1')).toBe('duplicate');
    expect(classifySolution(list, 'new')).toBe('full');
    expect(classifySolution(list, 'c3')).toBe('duplicate'); // a duplicate is not a full-list problem
  });
});

describe('deleteSolution', () => {
  it('removes exactly one solution and keeps the rest of the record', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'draft', 'h', T0);
    c = accept(accept(c, 'one'), 'two');
    const id = solutions(c)[0].id;
    const next = deleteSolution(c, 'w01-01', id, T1);
    expect(solutions(next).map((x) => x.code)).toEqual(['two']);
    expect(next.problems['w01-01'].draft).toBe('draft');
  });

  it('drops the record when the solution was all that was left, and ignores an unknown id', () => {
    const c = accept(emptyCode(T0), 'one');
    expect(deleteSolution(c, 'w01-01', 'nope', T1)).toBe(c);
    c.problems['w01-01'] = { ...c.problems['w01-01'], lastSubmit: undefined };
    expect(deleteSolution(c, 'w01-01', solutions(c)[0].id, T1).problems['w01-01']).toBeUndefined();
  });

  it('frees a place in a full list', () => {
    let c = emptyCode(T0);
    for (let i = 0; i < MAX_SOLUTIONS; i++) c = accept(c, `code ${i}`);
    c = deleteSolution(c, 'w01-01', solutions(c)[5].id, T1);
    c = accept(c, 'new one');
    expect(solutions(c)).toHaveLength(MAX_SOLUTIONS);
    expect(solutions(c).at(-1)?.code).toBe('new one');
  });
});

describe('applySolution', () => {
  it('replaces the draft with the solution code and its starter hash, and leaves solutions alone', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'my draft', 'h2', T0);
    c = accept(c, 'solved');
    const before = solutions(c);
    const next = applySolution(c, 'w01-01', before[0].id, T1);
    expect(next.problems['w01-01']).toMatchObject({ draft: 'solved', draftAt: T1.toISOString(), starterHash: 'h' });
    expect(solutions(next)).toEqual(before);
  });

  it('works when there was no draft and ignores an unknown id', () => {
    const c = accept(emptyCode(T0), 'solved');
    expect(applySolution(c, 'w01-01', 'nope', T1)).toBe(c);
    expect(applySolution(c, 'w01-01', solutions(c)[0].id, T1).problems['w01-01'].draft).toBe('solved');
  });

  it('opening a solution and submitting it unchanged adds nothing and keeps the original date', () => {
    let c = accept(emptyCode(T0), 'solved');
    const [orig] = solutions(c);
    c = applySolution(c, 'w01-01', orig.id, T1);
    c = accept(c, 'solved');
    expect(solutions(c)).toEqual([orig]);
  });

  it('a later accepted Submit of edited code becomes a new solution', () => {
    let c = accept(emptyCode(T0), 'solved');
    c = applySolution(c, 'w01-01', solutions(c)[0].id, T1);
    c = setDraft(c, 'w01-01', 'solved!', 'h', T1);
    c = accept(c, 'solved!');
    expect(solutions(c).map((x) => x.code)).toEqual(['solved', 'solved!']);
  });
});

describe('the cap and persistable', () => {
  it('a full list survives persistable untouched', () => {
    let c = emptyCode(T0);
    for (let i = 0; i < MAX_SOLUTIONS; i++) c = accept(c, `code ${i}`);
    expect(solutions(persistable(c))).toHaveLength(MAX_SOLUTIONS);
  });
});

describe('a draft equal to the starter is not stored (D5)', () => {
  it('deletes the draft when an edit brings the text back to the starter', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'x', 'h', T0, 'x');
    expect(c.problems['w01-01']).toBeUndefined();
    c = setDraft(emptyCode(T0), 'w01-01', 'starter+1', 'h', T0, 'starter');
    c = setDraft(c, 'w01-01', 'starter', 'h', T1, 'starter');
    expect(c.problems['w01-01']).toBeUndefined();
  });

  it('compares after EOL normalisation and keeps solutions and own cases', () => {
    let c = setCustom(emptyCode(T0), 'w01-01', [{ name: 'Мой 1', args: [1] }], 'h', T0);
    c = setDraft(c, 'w01-01', 'a\r\nb\r\n', 'h', T0, 'a\nb\n');
    expect(c.problems['w01-01']).toMatchObject({ draft: null, custom: [{ name: 'Мой 1', args: [1] }] });
  });
});
