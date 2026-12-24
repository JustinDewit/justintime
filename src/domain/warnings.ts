import { addDays, weekday } from './dates';
import { isActive, isHard, type ResolvedWorkout } from './resolve';
import type { ISODate, Weekday, Workout } from './types';

/** Non-blocking schedule nudges (hard-day stacking, leg days, double runs). */

export const WARN_BACK_TO_BACK = 'No recovery day between hard sessions';
export const WARN_LEG_DAY = 'Speed run stacked on a leg day';
export const WARN_DOUBLE = 'Two runs on the same day';

export function warningsFor(
  target: ResolvedWorkout,
  date: ISODate,
  all: ResolvedWorkout[],
  gymDays: Weekday[],
): string[] {
  if (!isActive(target)) return [];
  const others = all.filter((r) => r.workout.id !== target.workout.id && isActive(r));
  const out: string[] = [];
  if (isHard(target)) {
    const near = [addDays(date, -1), addDays(date, 1)];
    if (others.some((o) => isHard(o) && near.includes(o.workout.date))) out.push(WARN_BACK_TO_BACK);
  }
  const k = target.prescription.kind;
  if ((k === 'speed' || k === 'test') && gymDays.includes(weekday(date))) out.push(WARN_LEG_DAY);
  if (others.some((o) => o.workout.date === date)) out.push(WARN_DOUBLE);
  return out;
}

/** Warnings for every workout in its current position. */
export function scheduleWarnings(all: ResolvedWorkout[], gymDays: Weekday[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const r of all) {
    const w = warningsFor(r, r.workout.date, all, gymDays);
    if (w.length) m.set(r.workout.id, w);
  }
  return m;
}

/** Preview warnings if `id` were moved to `date` (used live during drag). */
export function previewMove(all: ResolvedWorkout[], id: string, date: ISODate, gymDays: Weekday[]): string[] {
  const t = all.find((r) => r.workout.id === id);
  if (!t) return [];
  const moved: ResolvedWorkout = { ...t, workout: { ...t.workout, date } as Workout };
  const next = all.map((r) => (r.workout.id === id ? moved : r));
  return warningsFor(moved, date, next, gymDays);
}
