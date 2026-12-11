// Own test cases for the solve mode (TASK-005): turning what the user typed into a case.
// Pure functions. The shape is the same as a case in tests.json, so one runner handles both.

export const MAX_CUSTOM_CASES = 20;
export const MAX_CASE_CHARS = 20_000;

export interface FunctionCustomCase { name: string; args: unknown[]; expected?: unknown }
export interface ClassCustomCase { name: string; ops: string[]; args: unknown[][]; expected?: unknown[] }
export type CustomCase = FunctionCustomCase | ClassCustomCase;

export interface Param { name: string; type: string }
export interface ParsedSignature { name: string; params: Param[]; returns: string | null; isClass: boolean }

/** What the form holds: one JSON string per field. */
export type CaseFields =
  | { kind: 'function'; name: string; args: string[]; expected: string }
  | { kind: 'class'; name: string; ops: string; args: string; expected: string };

export interface FieldError { field: string; message: string }
export type Parsed = { ok: true; value: CustomCase } | { ok: false; errors: FieldError[] };

/** Split on commas that are not inside (), [], {} or <>. `=>` does not close an angle bracket. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('([{<'.includes(ch)) depth++;
    else if (')]}>'.includes(ch) && !(ch === '>' && text[i - 1] === '=')) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const toParam = (p: string): Param => {
  const colon = p.indexOf(':');
  return colon < 0 ? { name: p.trim(), type: '' } : { name: p.slice(0, colon).trim(), type: p.slice(colon + 1).trim() };
};

/**
 * `pairWithTargetSum(nums: number[], target: number): [number, number]` (a function),
 * `new LevelLedger(changes: number[])` or `new LuckyDraw(); add(id: number): boolean` (a class: constructor only).
 */
export function parseSignature(signature: string): ParsedSignature | null {
  const cls = signature.trim().match(/^new\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/);
  if (cls) return { name: cls[1], params: splitTopLevel(cls[2]).map(toParam), returns: null, isClass: true };
  const fn = signature.trim().match(/^([A-Za-z_$][\w$]*)\s*\((.*)\)\s*(?::\s*(.+))?$/s);
  if (!fn) return null;
  return { name: fn[1], params: splitTopLevel(fn[2]).map(toParam), returns: fn[3]?.trim() ?? null, isClass: false };
}

export const nextCustomName = (existing: string[]): string => {
  let n = existing.length + 1;
  while (existing.includes(`Мой ${n}`)) n++;
  return `Мой ${n}`;
};

type Json = { ok: true; value: unknown } | { ok: false; message: string };
function readJson(text: string): Json {
  if (text.trim() === '') return { ok: false, message: 'Пусто. Введите значение в формате JSON.' };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, message: 'Не JSON. Строки в двойных кавычках, массивы в квадратных скобках.' };
  }
}

const sizeOf = (f: CaseFields) =>
  f.name.length + f.expected.length + (f.kind === 'function' ? f.args.reduce((n, a) => n + a.length, 0) : f.ops.length + f.args.length);

/** `paramCount` is the number of arguments of the function (from its signature); ignored for classes. */
export function parseCustomCase(fields: CaseFields, paramCount: number): Parsed {
  const errors: FieldError[] = [];
  const name = fields.name.trim();
  if (!name) errors.push({ field: 'name', message: 'Дайте кейсу имя.' });
  if (sizeOf(fields) > MAX_CASE_CHARS) errors.push({ field: 'size', message: `Кейс больше ${MAX_CASE_CHARS / 1000} KB.` });
  if (errors.length) return { ok: false, errors };

  let expected: unknown;
  if (fields.expected.trim() !== '') {
    const e = readJson(fields.expected);
    if (e.ok) expected = e.value;
    else errors.push({ field: 'expected', message: e.message });
  }

  if (fields.kind === 'function') {
    if (fields.args.length !== paramCount) {
      return { ok: false, errors: [{ field: 'args', message: `Нужно аргументов: ${paramCount}.` }] };
    }
    const args = fields.args.map((text, i) => {
      const a = readJson(text);
      if (!a.ok) errors.push({ field: `arg${i}`, message: a.message });
      return a.ok ? a.value : null;
    });
    if (errors.length) return { ok: false, errors };
    return { ok: true, value: expected === undefined ? { name, args } : { name, args, expected } };
  }

  const ops = readJson(fields.ops);
  const args = readJson(fields.args);
  if (!ops.ok) errors.push({ field: 'ops', message: ops.message });
  else if (!Array.isArray(ops.value) || ops.value.length === 0 || !ops.value.every((o) => typeof o === 'string')) {
    errors.push({ field: 'ops', message: 'Нужен непустой массив строк: конструктор и вызовы методов.' });
  }
  if (!args.ok) errors.push({ field: 'args', message: args.message });
  else if (!Array.isArray(args.value) || !args.value.every(Array.isArray)) {
    errors.push({ field: 'args', message: 'Нужен массив массивов: по одному на каждую операцию.' });
  }
  if (errors.length) return { ok: false, errors };
  const opList = (ops as { value: string[] }).value;
  const argList = (args as { value: unknown[][] }).value;
  if (opList.length !== argList.length) {
    return { ok: false, errors: [{ field: 'args', message: `Операций ${opList.length}, а списков аргументов ${argList.length}.` }] };
  }
  if (expected !== undefined && (!Array.isArray(expected) || expected.length !== opList.length)) {
    return { ok: false, errors: [{ field: 'expected', message: `Нужен массив длиной ${opList.length}: ответ на каждую операцию (null для конструктора).` }] };
  }
  return {
    ok: true,
    value: expected === undefined ? { name, ops: opList, args: argList } : { name, ops: opList, args: argList, expected: expected as unknown[] },
  };
}

/** The inverse of parseCustomCase: how a saved case is shown in the form. */
export function caseToFields(c: CustomCase): CaseFields {
  const expected = c.expected === undefined ? '' : JSON.stringify(c.expected);
  if ('ops' in c) return { kind: 'class', name: c.name, ops: JSON.stringify(c.ops), args: JSON.stringify(c.args), expected };
  return { kind: 'function', name: c.name, args: c.args.map((a) => JSON.stringify(a)), expected };
}

/** A card case (tests.json) as form fields: "copy an example into my cases". */
export function copyFromCard(c: { name: string; args: unknown[]; ops?: string[]; expected?: unknown }, newName: string): CaseFields {
  return caseToFields(
    c.ops
      ? { name: newName, ops: c.ops, args: c.args as unknown[][], expected: c.expected as unknown[] | undefined }
      : { name: newName, args: c.args, expected: c.expected },
  );
}
