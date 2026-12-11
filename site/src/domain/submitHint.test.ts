import { describe, expect, it } from 'vitest';
import { suggestClean } from './submitHint';

const ok = {
  submit: { date: '2027-01-04', verdict: 'accepted' as const },
  today: '2027-01-04', revealedToday: false, format: 'solo' as const, status: 'todo' as const,
};

describe('suggestClean (D1: all four conditions)', () => {
  it('suggests after an accepted Submit today with nothing opened', () => {
    expect(suggestClean(ok)).toBe(true);
  });

  it.each([
    ['no submit', { submit: undefined }],
    ['submit from another day', { submit: { date: '2027-01-03', verdict: 'accepted' as const } }],
    ['submit not accepted', { submit: { date: '2027-01-04', verdict: 'wrong' as const } }],
    ['a hint or the solution was opened today', { revealedToday: true }],
    ['a group problem (BR-003)', { format: 'group' as const }],
    ['already clean', { status: 'clean' as const }],
  ])('does not suggest: %s', (_name, patch) => {
    expect(suggestClean({ ...ok, ...patch })).toBe(false);
  });

  it('still suggests a ladder step (no format) and a problem marked with a hint', () => {
    expect(suggestClean({ ...ok, format: null, status: 'hint' })).toBe(true);
  });
});
