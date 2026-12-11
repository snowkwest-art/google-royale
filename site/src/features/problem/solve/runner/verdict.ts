import type { Verdict } from '../../../../domain/types';
import type { CaseEntry } from './protocol';

/** Why one case failed; null when it passed. */
export function verdictOfEntry(entry: CaseEntry): Verdict | null {
  if (entry.ok) return null;
  if (entry.tle || entry.error?.startsWith('Time limit exceeded')) return 'tle';
  if (entry.error === 'Wrong answer') return 'wrong';
  return 'runtime';
}

/** The verdict of a whole run: the first failing case decides, like on LeetCode. */
export function verdictOf(entries: (CaseEntry | null)[]): Verdict {
  for (const entry of entries) {
    if (entry === null) return 'tle'; // a case that never started means the run was aborted
    const v = verdictOfEntry(entry);
    if (v) return v;
  }
  return 'accepted';
}
