import { describe, expect, it } from 'vitest';
import {
  MAX_CASE_CHARS, caseToFields, copyFromCard, nextCustomName, parseCustomCase, parseSignature, type CaseFields,
} from './customCases';

const fn = (args: string[], expected = '', name = 'Мой 1'): CaseFields => ({ kind: 'function', name, args, expected });

describe('parseSignature', () => {
  it('splits parameters and the return type', () => {
    expect(parseSignature('pairWithTargetSum(nums: number[], target: number): [number, number]')).toEqual({
      name: 'pairWithTargetSum', isClass: false, returns: '[number, number]',
      params: [{ name: 'nums', type: 'number[]' }, { name: 'target', type: 'number' }],
    });
  });

  it('keeps commas inside generics, tuples and callbacks together', () => {
    const p = parseSignature('f(m: Map<string, number>, cb: (x: number) => boolean, t: [number, number]): void')!;
    expect(p.params.map((x) => x.name)).toEqual(['m', 'cb', 't']);
    expect(p.params[1].type).toBe('(x: number) => boolean');
  });

  it('reads the constructor of a class signature', () => {
    expect(parseSignature('new LevelLedger(changes: number[])')).toMatchObject({ name: 'LevelLedger', isClass: true });
    expect(parseSignature('new LuckyDraw(); add(id: number): boolean; draw(): number')).toMatchObject({ name: 'LuckyDraw', isClass: true, params: [] });
  });

  it('returns null for text that is not a signature', () => {
    expect(parseSignature('hello')).toBeNull();
  });
});

describe('parseCustomCase: functions', () => {
  it('parses every argument as JSON; empty expected means "ask the reference"', () => {
    expect(parseCustomCase(fn(['[1, 2]', '3']), 2)).toEqual({ ok: true, value: { name: 'Мой 1', args: [[1, 2], 3] } });
  });

  it('keeps expected when given', () => {
    expect(parseCustomCase(fn(['[1]', '1'], '[0]'), 2)).toEqual({ ok: true, value: { name: 'Мой 1', args: [[1], 1], expected: [0] } });
  });

  it('reports broken JSON per field', () => {
    const r = parseCustomCase(fn(['[1,', ''], '{'), 2);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.map((e) => e.field)).toEqual(['expected', 'arg0', 'arg1']);
  });

  it('requires the argument count of the signature', () => {
    const r = parseCustomCase(fn(['[1]']), 2);
    expect(!r.ok && r.errors[0]).toEqual({ field: 'args', message: 'Нужно аргументов: 2.' });
  });

  it('requires a name', () => {
    const r = parseCustomCase(fn(['1'], '', '  '), 1);
    expect(!r.ok && r.errors[0].field).toBe('name');
  });

  it('rejects a case over the size limit', () => {
    const r = parseCustomCase(fn([JSON.stringify('x'.repeat(MAX_CASE_CHARS))]), 1);
    expect(!r.ok && r.errors[0].field).toBe('size');
  });
});

describe('parseCustomCase: classes', () => {
  const cls = (ops: string, args: string, expected = ''): CaseFields => ({ kind: 'class', name: 'c', ops, args, expected });

  it('parses ops, args and expected', () => {
    expect(parseCustomCase(cls('["A","get"]', '[[1],[2]]', '[null, 3]'), 0)).toEqual({
      ok: true, value: { name: 'c', ops: ['A', 'get'], args: [[1], [2]], expected: [null, 3] },
    });
  });

  it('requires one argument list per operation and an expected array of the same length', () => {
    expect(parseCustomCase(cls('["A","get"]', '[[1]]'), 0).ok).toBe(false);
    const r = parseCustomCase(cls('["A","get"]', '[[1],[2]]', '[null]'), 0);
    expect(!r.ok && r.errors[0].field).toBe('expected');
  });

  it('requires ops to be a non-empty array of strings', () => {
    expect(parseCustomCase(cls('[]', '[]'), 0).ok).toBe(false);
    expect(parseCustomCase(cls('[1]', '[[]]'), 0).ok).toBe(false);
  });
});

describe('fields <-> case', () => {
  it('round-trips a function case', () => {
    const fields = caseToFields({ name: 'a', args: [[1], 'x'], expected: 2 });
    expect(fields).toEqual({ kind: 'function', name: 'a', args: ['[1]', '"x"'], expected: '2' });
    expect(parseCustomCase(fields, 2)).toEqual({ ok: true, value: { name: 'a', args: [[1], 'x'], expected: 2 } });
  });

  it('copies a card example under a new name', () => {
    expect(copyFromCard({ name: 'example-basic', args: [[8, 3], 9], expected: [0, 1] }, 'Мой 2')).toEqual({
      kind: 'function', name: 'Мой 2', args: ['[8,3]', '9'], expected: '[0,1]',
    });
    expect(copyFromCard({ name: 'e', ops: ['A', 'f'], args: [[1], []], expected: [null, 2] }, 'Мой 1')).toMatchObject({ kind: 'class', ops: '["A","f"]' });
  });
});

describe('nextCustomName', () => {
  it('uses length + 1 and skips taken numbers', () => {
    expect(nextCustomName([])).toBe('Мой 1');
    expect(nextCustomName(['Мой 1'])).toBe('Мой 2');
    expect(nextCustomName(['Мой 1', 'Мой 3'])).toBe('Мой 4');
  });
});
