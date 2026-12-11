import { describe, expect, it } from 'vitest';
import { solutionPreview } from './solutionPreview';

describe('solutionPreview', () => {
  it('skips comments, blanks and the export header', () => {
    const code = '/**\n * Doc\n */\n\nexport function f(a: number[]): number[] {\n  // note\n  const indexOf = new Map(); // value -> index\n}';
    expect(solutionPreview(code)).toBe('const indexOf = new Map(); // value -> index');
  });

  it('skips a class header and a multi-line signature start', () => {
    expect(solutionPreview('export class Cache {\n  private map = new Map();\n}')).toBe('private map = new Map();');
    expect(solutionPreview('export function f(\n  a: number,\n) {\n  return a;\n}')).toBe('a: number,');
  });

  it('skips a block comment that does not start a line with a star', () => {
    expect(solutionPreview('/* one\n   two */\nlet x = 1;')).toBe('let x = 1;');
  });

  it('keeps a code line that starts with a star, such as a generator method', () => {
    expect(solutionPreview('export class Bag {\n  *[Symbol.iterator]() {\n    yield 1;\n  }\n}')).toBe('*[Symbol.iterator]() {');
    expect(solutionPreview('/**\n * Doc\n */\n*gen() {}')).toBe('*gen() {}');
  });

  it('truncates with an ellipsis', () => {
    const p = solutionPreview(`const ${'a'.repeat(200)} = 1;`);
    expect(p.length).toBeLessThanOrEqual(81);
    expect(p.endsWith('…')).toBe(true);
  });

  it('falls back to the first non-blank line when everything is a comment or header', () => {
    expect(solutionPreview('// only a comment')).toBe('// only a comment');
    expect(solutionPreview('')).toBe('');
  });
});
