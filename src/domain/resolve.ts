import { inRange } from './dates';
import { applyHeat } from './heat';
import { shiftRange } from './pace';
import { easyPrescription } from './plan';
import type {
  Calibration,
  HeatInput,
  HolidayMode,
  HolidayRange,
  ISODate,
  Mood,
  Prescription,
  Workout,
} from './types';

/**
 * View-time transforms. The stored `Workout.prescription` is never mutated by
 * Holiday Mode, heat or adaptation offsets — they are layered here, so turning
 * a holiday range off (or heat to 20 °C) restores the original instantly.
 */

export type EffectiveStatus = 'planned' | 'completed' | 'skipped' | 'paused';

export interface ResolvedWorkout {
  workout: Workout;
  prescription: Prescription;
  holiday?: HolidayMode;
  effectiveStatus: EffectiveStatus;
  mood: Mood;
}

/** Active holiday range covering `date` (latest-updated wins on overlap). */
export function holidayFor(date: ISODate, holidays: HolidayRange[]): HolidayRange | undefined {
  return holidays
    .filter((h) => h.active && h.mode !== 'all' && inRange(date, h.start, h.end))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0];
}

/** Holiday transform: Easy-only converts hard sessions into short Z2 runs. */
export function applyHoliday(p: Prescription, week: number, mode: HolidayMode, cal: Calibration): Prescription {
  if (mode !== 'easy' || p.kind === 'easy') return p;
  const minutes = p.kind === 'long' ? 45 : 35;
  const easy = easyPrescription(week, cal, minutes);
  return { ...easy, title: 'Easy Run · Holiday', why: 'Holiday mode: keep the aerobic engine ticking with zero stress.' };
}

/** Adaptation offset: shifts rep paces only (easy/long stay HR-led). */
export function applyOffset(p: Prescription, offsetSec: number): Prescription {
  if (!offsetSec || (p.kind !== 'speed' && p.kind !== 'test')) return p;
  return {
    ...p,
    primaryPace: shiftRange(p.primaryPace, offsetSec),
    blocks: p.blocks.map((b) => ({
      ...b,
      steps: b.steps.map((s) => (s.kind === 'run' && s.pace ? { ...s, pace: shiftRange(s.pace, offsetSec) } : s)),
    })),
  };
}

export function moodFor(kind: Prescription['kind'] | 'rest'): Mood {
  if (kind === 'test') return 'speed';
  return kind;
}

export interface ResolveContext {
  holidays: HolidayRange[];
  calibration: Calibration;
  /** When set, paces are heat-adjusted. */
  heat?: HeatInput;
}

export function resolveWorkout(w: Workout, ctx: ResolveContext): ResolvedWorkout {
  const h = holidayFor(w.date, ctx.holidays);
  let p = applyOffset(w.prescription, w.paceOffsetSec);
  if (h) p = applyHoliday(p, w.week, h.mode, ctx.calibration);
  if (ctx.heat) p = applyHeat(p, ctx.heat);
  let effectiveStatus: EffectiveStatus = w.status;
  if (h?.mode === 'break' && w.status === 'planned') effectiveStatus = 'paused';
  const mood: Mood = effectiveStatus === 'paused' ? 'rest' : moodFor(p.kind);
  return { workout: w, prescription: p, holiday: h?.mode, effectiveStatus, mood };
}

export function resolveAll(ws: Workout[], ctx: ResolveContext): ResolvedWorkout[] {
  return ws.map((w) => resolveWorkout(w, ctx));
}

export function isHard(r: ResolvedWorkout): boolean {
  return r.prescription.kind !== 'easy';
}

export function isActive(r: ResolvedWorkout): boolean {
  return r.effectiveStatus === 'planned' || r.effectiveStatus === 'completed';
}
