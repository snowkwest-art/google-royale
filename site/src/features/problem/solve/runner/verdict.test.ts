import { describe, expect, it } from 'vitest';
import type { CaseEntry } from './protocol';
import { verdictOf, verdictOfEntry } from './verdict';

const entry = (patch: Partial<CaseEntry> = {}): CaseEntry =>
  ({ name: 'c', source: 'card', perf: false, ok: true, ms: 1, logs: [], logsTruncated: false, ...patch });

describe('verdictOfEntry', () => {
  it.each([
    [{}, null],
    [{ ok: false, error: 'Wrong answer' }, 'wrong'],
    [{ ok: false, error: 'Time limit exceeded: 300 ms > 250 ms' }, 'tle'],
    [{ ok: false, tle: true, error: 'x' }, 'tle'],
    [{ ok: false, error: 'TypeError: x is not a function' }, 'runtime'],
  ])('%j -> %s', (patch, expected) => {
    expect(verdictOfEntry(entry(patch as Partial<CaseEntry>))).toBe(expected);
  });
});

describe('verdictOf', () => {
  it('is accepted when every case passed', () => {
    expect(verdictOf([entry(), entry()])).toBe('accepted');
  });

  it('is decided by the first failing case', () => {
    expect(verdictOf([entry(), entry({ ok: false, error: 'Wrong answer' }), entry({ ok: false, tle: true })])).toBe('wrong');
  });

  it('treats a case that never started as an aborted run', () => {
    expect(verdictOf([entry(), null])).toBe('tle');
  });
});
