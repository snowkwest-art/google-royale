import { describe, expect, it } from 'vitest';
import { starterHash } from './starterHash';

describe('starterHash', () => {
  it('is FNV-1a 32 bit in hex (reference vectors)', () => {
    expect(starterHash('')).toBe('811c9dc5');
    expect(starterHash('a')).toBe('e40c292c');
    expect(starterHash('foobar')).toBe('bf9cf968');
  });

  it('gives CRLF, lone CR and LF the same value (ADR-006)', () => {
    expect(starterHash('a\r\nb\rc')).toBe(starterHash('a\nb\nc'));
  });

  it('changes when the code changes', () => {
    expect(starterHash('export function f(a) {}')).not.toBe(starterHash('export function f(a, b) {}'));
  });
});
