// Date and number formatting in Russian. ISO plan dates are formatted in UTC so the day never shifts.
import type { ISODate } from '../content/types';

const asUtc = (iso: ISODate) => new Date(`${iso}T00:00:00Z`);
const dayFmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
const shortFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const stampFmt = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
});

/** "пн, 4 января" */
export const formatDay = (iso: ISODate) => dayFmt.format(asUtc(iso));
const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
/** "14.12.2026" */
export const formatDate = (iso: ISODate) => dateFmt.format(asUtc(iso));
/** "04.01" */
export const formatShort = (iso: ISODate) => shortFmt.format(asUtc(iso));
/** "04.01–08.01" */
export const formatRange = (from: ISODate, to: ISODate) => `${formatShort(from)}–${formatShort(to)}`;
/** Attempt timestamp in Warsaw time: "04.01, 10:00" */
export const formatStamp = (isoTimestamp: string) => stampFmt.format(new Date(isoTimestamp));

/** "~1 ч 50 мин", "~30 мин": a rough total, so always with a tilde. */
/** «~1 ч 30 мин» for an estimate; `exact` drops the tilde (a sum of fixed timers). */
export function formatMinutes(min: number, { exact = false }: { exact?: boolean } = {}): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${exact ? '' : '~'}${h ? `${h} ч` : ''}${h && m ? ' ' : ''}${m || !h ? `${m} мин` : ''}`;
}

/** plural(5, 'день', 'дня', 'дней') -> 'дней' */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
