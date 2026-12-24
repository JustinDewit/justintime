import type { ISODate, Weekday } from './types';

/**
 * Timezone-safe calendar helpers. All arithmetic happens on UTC-midnight
 * Date objects built from Y/M/D parts, so DST and travel never shift a day.
 * Only `todayISO()` reads the device clock (in *local* time, intentionally).
 */

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isISODate(s: unknown): s is ISODate {
  if (typeof s !== 'string') return false;
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function parts(iso: ISODate): [number, number, number] {
  const m = ISO_RE.exec(iso);
  if (!m) throw new Error(`Invalid ISODate: ${iso}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function utc(iso: ISODate): Date {
  const [y, m, d] = parts(iso);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(dt: Date): ISODate {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local "today" from the device clock. */
export function todayISO(now: Date = new Date()): ISODate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: ISODate, n: number): ISODate {
  const dt = utc(iso);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUtc(dt);
}

/** b − a in whole days. */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((utc(b).getTime() - utc(a).getTime()) / 86_400_000);
}

export function weekday(iso: ISODate): Weekday {
  const js = utc(iso).getUTCDay(); // 0 = Sun
  return (js === 0 ? 7 : js) as Weekday;
}

/** Monday on/before `iso`. */
export function mondayOf(iso: ISODate): ISODate {
  return addDays(iso, 1 - weekday(iso));
}

/** Next Monday strictly after `iso` (or `iso` itself if `inclusive` and Monday). */
export function nextMonday(iso: ISODate, inclusive = false): ISODate {
  const wd = weekday(iso);
  if (wd === 1 && inclusive) return iso;
  return addDays(iso, wd === 1 ? 7 : 8 - wd);
}

export function compareISO(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0; // lexical order == chronological for YYYY-MM-DD
}

export function inRange(iso: ISODate, start: ISODate, end: ISODate): boolean {
  return iso >= start && iso <= end;
}

export const WEEKDAY_SHORT = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WEEKDAY_LONG = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Thu 24 Dec" */
export function formatShort(iso: ISODate): string {
  const [, m, d] = parts(iso);
  return `${WEEKDAY_SHORT[weekday(iso)]} ${d} ${MONTH_SHORT[m - 1]}`;
}

/** "24 Dec" */
export function formatDayMonth(iso: ISODate): string {
  const [, m, d] = parts(iso);
  return `${d} ${MONTH_SHORT[m - 1]}`;
}

export function dayOfMonth(iso: ISODate): number {
  return parts(iso)[2];
}

/** Compact `YYYYMMDD` for iCalendar DATE values. */
export function toBasic(iso: ISODate): string {
  return iso.replace(/-/g, '');
}

/** Week index (1-based) of `iso` within a plan that starts on `start`. */
export function planWeekOf(start: ISODate, iso: ISODate): number {
  return Math.floor(diffDays(start, iso) / 7) + 1;
}

/** Dates of a plan week (7 consecutive days starting at start + 7(w−1)). */
export function planWeekDates(start: ISODate, week: number): ISODate[] {
  const first = addDays(start, 7 * (week - 1));
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}
