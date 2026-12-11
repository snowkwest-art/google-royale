/** Result of one attempt at a problem. */
export type Outcome = 'clean' | 'hint' | 'unsolved';

/** Current status of a problem: the outcome of the last attempt, or 'todo' when there is none. */
export type Status = 'todo' | Outcome;

export const STATUSES: readonly Status[] = ['todo', 'clean', 'hint', 'unsolved'];

/** Result of a Submit or a Run (TASK-005). Kept next to the code, never in the attempt journal (ADR-010). */
export type Verdict = 'accepted' | 'wrong' | 'tle' | 'runtime' | 'compile';
export const VERDICTS: readonly Verdict[] = ['accepted', 'wrong', 'tle', 'runtime', 'compile'];
