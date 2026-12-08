/** Result of one attempt at a problem. */
export type Outcome = 'clean' | 'hint' | 'unsolved';

/** Current status of a problem: the outcome of the last attempt, or 'todo' when there is none. */
export type Status = 'todo' | Outcome;

export const STATUSES: readonly Status[] = ['todo', 'clean', 'hint', 'unsolved'];
