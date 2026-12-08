import { describe, expect, it } from 'vitest';
import { emptyProgress, isProgressV1, statusOf, type ProgressV1 } from './schema';

const sample: ProgressV1 = {
  version: 1,
  updatedAt: '2027-01-04T10:00:00.000Z',
  criteria: { 'KT1.count': true },
  problems: {
    'w01-01': {
      attempts: [
        { at: '2027-01-04T09:00:00.000Z', date: '2027-01-04', outcome: 'unsolved' },
        { at: '2027-01-04T10:00:00.000Z', date: '2027-01-04', outcome: 'hint' },
      ],
      reveal: { date: '2027-01-04', hints: 2, solution: false },
      note: 'забыл про has()',
    },
  },
};

describe('statusOf', () => {
  it('is the outcome of the last attempt', () => {
    expect(statusOf(sample, 'w01-01')).toBe('hint');
  });

  it('is todo without attempts', () => {
    expect(statusOf(sample, 'w01-02')).toBe('todo');
    expect(statusOf(emptyProgress(), 'w01-01')).toBe('todo');
  });
});

describe('isProgressV1', () => {
  it('accepts valid data and the empty state', () => {
    expect(isProgressV1(sample)).toBe(true);
    expect(isProgressV1(emptyProgress())).toBe(true);
  });

  it.each([
    ['null', null],
    ['array', []],
    ['wrong version', { ...sample, version: 2 }],
    ['bad outcome', { ...sample, problems: { x: { attempts: [{ at: 't', date: '2027-01-04', outcome: 'great' }], reveal: null } } }],
    ['bad date', { ...sample, problems: { x: { attempts: [{ at: 't', date: '4.01.2027', outcome: 'clean' }], reveal: null } } }],
    ['bad hints count', { ...sample, problems: { x: { attempts: [], reveal: { date: '2027-01-04', hints: 5, solution: false } } } }],
    ['non-boolean criterion', { ...sample, criteria: { 'KT1.count': 'yes' } }],
    ['missing updatedAt', { version: 1, problems: {}, criteria: {} }],
  ])('rejects %s', (_name, value) => {
    expect(isProgressV1(value)).toBe(false);
  });
});
