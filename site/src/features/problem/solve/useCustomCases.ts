import { useMemo, useState } from 'react';
import {
  MAX_CUSTOM_CASES, caseToFields, nextCustomName, parseCustomCase,
  type CaseFields, type CustomCase, type FieldError, type ParsedSignature,
} from '../../../domain/customCases';
import { codeActions, useProblemCode } from '../../../progress/codeStore';

const blank = (isClass: boolean, paramCount: number, name: string): CaseFields =>
  isClass
    ? { kind: 'class', name, ops: '', args: '', expected: '' }
    : { kind: 'function', name, args: Array.from({ length: paramCount }, () => ''), expected: '' };

/**
 * The form state of the user's own cases. A row is saved to gprep.code only while every row parses, so a half-typed
 * JSON never replaces a good saved case; Run stays disabled meanwhile (`invalid`).
 */
export function useCustomCases(id: string, starterHash: string, signature: ParsedSignature | null, isClass: boolean) {
  const saved = useProblemCode(id)?.custom;
  const [rows, setRows] = useState<CaseFields[]>(() => (saved ?? []).map(caseToFields));
  const paramCount = signature?.params.length ?? 0;
  const parsed = useMemo(() => rows.map((r) => parseCustomCase(r, paramCount)), [rows, paramCount]);
  const errors: FieldError[][] = parsed.map((p) => (p.ok ? [] : p.errors));
  const cases: CustomCase[] = parsed.flatMap((p) => (p.ok ? [p.value] : []));

  const commit = (next: CaseFields[]) => {
    setRows(next);
    const results = next.map((r) => parseCustomCase(r, paramCount));
    const ok = results.flatMap((r) => (r.ok ? [r.value] : []));
    if (ok.length === results.length) codeActions.setCustom(id, ok, starterHash);
  };

  return {
    rows, errors, cases,
    invalid: parsed.some((p) => !p.ok),
    canAdd: rows.length < MAX_CUSTOM_CASES,
    update: (i: number, fields: CaseFields) => commit(rows.map((r, j) => (j === i ? fields : r))),
    add: (fields?: CaseFields) => {
      if (rows.length >= MAX_CUSTOM_CASES) return;
      commit([...rows, fields ?? blank(isClass, paramCount, nextCustomName(rows.map((r) => r.name)))]);
    },
    remove: (i: number) => commit(rows.filter((_, j) => j !== i)),
    nextName: () => nextCustomName(rows.map((r) => r.name)),
  };
}

export type CustomCases = ReturnType<typeof useCustomCases>;
