import type { ISODate } from '../../content/types';
import type { LastSubmit } from '../../progress/codeSchema';
import { formatShort } from '../../ui/format';
import { VERDICT_SHORT } from '../../ui/labels';

/** «Submit сегодня: 11/11 ✓» or «Submit: 8/11, превышено время». Shown next to the outcome buttons, never written to the journal. */
export function submitLine(s: LastSubmit, today: ISODate): string {
  const when = s.date === today ? 'Submit сегодня' : `Submit ${formatShort(s.date)}`;
  return s.verdict === 'accepted' ? `${when}: ${s.passed}/${s.total} ✓` : `${when}: ${s.passed}/${s.total}, ${VERDICT_SHORT[s.verdict]}`;
}
