import { describe, expect, it } from 'vitest';
import { submitLine } from './submitLine';

const base = { at: 'x', passed: 11, total: 11 };

describe('submitLine', () => {
  it('says "сегодня" for today and shows a tick for a pass', () => {
    expect(submitLine({ ...base, date: '2027-01-04', verdict: 'accepted' }, '2027-01-04')).toBe('Submit сегодня: 11/11 ✓');
  });

  it('names the verdict of a failure', () => {
    expect(submitLine({ ...base, passed: 8, date: '2027-01-04', verdict: 'tle' }, '2027-01-04')).toBe('Submit сегодня: 8/11, превышено время');
  });

  it('shows the date for an older Submit', () => {
    expect(submitLine({ ...base, date: '2027-01-03', verdict: 'wrong' }, '2027-01-04')).toMatch(/^Submit .+: 11\/11, неверный ответ$/);
    expect(submitLine({ ...base, date: '2027-01-03', verdict: 'wrong' }, '2027-01-04')).not.toContain('сегодня');
  });
});
