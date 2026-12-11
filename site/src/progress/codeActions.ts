// Pure state transitions of gprep.code, like progress/actions.ts. Nothing here touches the clock or storage.
import { isStarterText, normalizeEol } from '../domain/starterHash';
import { MAX_CUSTOM_CASES, type CustomCase } from '../domain/customCases';
import { MAX_SOLUTIONS, isEmptyRecord, type CodeV1, type LastSubmit, type ProblemCode, type Solution } from './codeSchema';

function put(code: CodeV1, id: string, record: ProblemCode, now: Date): CodeV1 {
  const problems = { ...code.problems };
  if (isEmptyRecord(record)) delete problems[id];
  else problems[id] = record;
  return { ...code, problems, updatedAt: now.toISOString() };
}

const blank = (starterHash: string, now: Date): ProblemCode =>
  ({ draft: null, draftAt: now.toISOString(), starterHash, solutions: [], custom: [] });

/**
 * One edit. The starter hash is remembered only when the draft starts (first edit, or the first one after a reset):
 * later edits keep it, otherwise the "starter changed" notice could never show.
 * A text equal to `starter` is not the user's code (D5): the draft is deleted instead of stored.
 */
export function setDraft(code: CodeV1, id: string, text: string, starterHash: string, now: Date, starter?: string): CodeV1 {
  const prev = code.problems[id];
  if (starter !== undefined && isStarterText(text, starter)) return clearDraft(code, id, now);
  const record: ProblemCode = {
    ...(prev ?? blank(starterHash, now)),
    draft: text,
    draftAt: now.toISOString(),
    starterHash: prev && prev.draft !== null ? prev.starterHash : starterHash,
  };
  return put(code, id, record, now);
}

/** "Reset to the starter": the draft goes, the solutions and own cases stay. */
export function clearDraft(code: CodeV1, id: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  return prev ? put(code, id, { ...prev, draft: null }, now) : code;
}

/** Undo of a reset. */
export function restoreDraft(code: CodeV1, id: string, prev: { draft: string; starterHash: string }, now: Date): CodeV1 {
  const record = code.problems[id] ?? blank(prev.starterHash, now);
  return put(code, id, { ...record, draft: prev.draft, starterHash: prev.starterHash, draftAt: now.toISOString() }, now);
}

/** "Hide" on the starter-changed notice. */
export function acknowledgeStarter(code: CodeV1, id: string, starterHash: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  return prev ? put(code, id, { ...prev, starterHash }, now) : code;
}

export function setCustom(code: CodeV1, id: string, cases: CustomCase[], starterHash: string, now: Date): CodeV1 {
  const record = { ...(code.problems[id] ?? blank(starterHash, now)), custom: cases.slice(0, MAX_CUSTOM_CASES) };
  return put(code, id, record, now);
}

export type SolutionOutcome = 'added' | 'duplicate' | 'full';

/** What a fully accepted Submit of `text` does to the list (D6). Identical code (EOL aside) is never added twice. */
export function classifySolution(existing: readonly Solution[], text: string): SolutionOutcome {
  const norm = normalizeEol(text);
  if (existing.some((s) => normalizeEol(s.code) === norm)) return 'duplicate';
  return existing.length >= MAX_SOLUTIONS ? 'full' : 'added';
}

/**
 * ADR-010: the result of a Submit lives here, not in the attempt journal. `solution` is given only for a fully
 * accepted Submit of the user's own code (D6): it joins the list unless it is a duplicate or the list is full.
 */
export function recordSubmit(
  code: CodeV1, id: string, submit: LastSubmit, solution: Omit<Solution, 'id'> | null, solutionId: string, now: Date,
): CodeV1 {
  const record = { ...(code.problems[id] ?? blank(solution?.starterHash ?? '', now)), lastSubmit: submit };
  if (solution && classifySolution(record.solutions, solution.code) === 'added') {
    record.solutions = [...record.solutions, { id: solutionId, ...solution }];
  }
  return put(code, id, record, now);
}

export function deleteSolution(code: CodeV1, id: string, solutionId: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  if (!prev?.solutions.some((s) => s.id === solutionId)) return code;
  return put(code, id, { ...prev, solutions: prev.solutions.filter((s) => s.id !== solutionId) }, now);
}

/** "Apply": the solution's code becomes the draft (replacing the current one); the list is untouched. */
export function applySolution(code: CodeV1, id: string, solutionId: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  const solution = prev?.solutions.find((s) => s.id === solutionId);
  if (!prev || !solution) return code;
  return put(code, id, { ...prev, draft: solution.code, draftAt: now.toISOString(), starterHash: solution.starterHash }, now);
}
