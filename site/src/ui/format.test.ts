import { describe, expect, it } from 'vitest';
import { formatDate, formatDay, formatMinutes, formatRange, formatStamp, plural } from './format';

describe('format', () => {
  it('formats plan dates without shifting the day', () => {
    expect(formatDay('2027-01-04')).toBe('пн, 4 января');
    expect(formatRange('2027-01-04', '2027-01-08')).toBe('04.01–08.01');
    expect(formatDate('2026-12-14')).toBe('14.12.2026');
  });

  it('formats minutes as an estimate, or exactly for a sum of fixed timers', () => {
    expect(formatMinutes(870)).toBe('~14 ч 30 мин');
    expect(formatMinutes(870, { exact: true })).toBe('14 ч 30 мин');
    expect(formatMinutes(120, { exact: true })).toBe('2 ч');
  });

  it('formats attempt timestamps in Warsaw time', () => {
    expect(formatStamp('2027-01-04T09:00:00.000Z')).toBe('04.01, 10:00');
  });

  it.each([[1, 'день'], [3, 'дня'], [5, 'дней'], [11, 'дней'], [22, 'дня'], [25, 'дней']])('plural(%i)', (n, word) => {
    expect(plural(n, 'день', 'дня', 'дней')).toBe(word);
  });
});
