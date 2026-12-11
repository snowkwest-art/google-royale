import type { Format, ISODate } from '../content/types';
import type { Status, Verdict } from './types';

/**
 * D1: Submit never sets a status; at most it points at "Чисто". The person still presses the button, so the
 * honesty of "clean" after hints (and BR-003 for group problems) is not bypassed.
 */
export function suggestClean(a: {
  submit: { date: ISODate; verdict: Verdict } | undefined;
  today: ISODate;
  revealedToday: boolean;
  format: Format | null;
  status: Status;
}): boolean {
  return a.submit?.date === a.today && a.submit.verdict === 'accepted' &&
    !a.revealedToday && a.format !== 'group' && a.status !== 'clean';
}
