import { planWeekOf } from './dates';
import { PLAN_WEEKS } from './plan';
import type { ResolvedWorkout } from './resolve';
import type { ISODate } from './types';

export interface WeekStat {
  week: number;
  targetKm: number;
  doneKm: number;
  planned: number;
  completed: number;
  skipped: number;
  paused: number;
}

export interface Stats {
  streak: number;
  totalKm: number;
  completed: number;
  skipped: number;
  paused: number;
  weeks: WeekStat[];
}

export function actualKm(r: ResolvedWorkout): number {
  const c = r.workout.completion;
  if (c?.distanceKm && c.distanceKm > 0) return c.distanceKm;
  return r.prescription.totalDistanceM / 1000;
}

/**
 * Streak: consecutive completed sessions counting back from the most recent
 * due one. Holiday "Full break" pauses are transparent (never break a streak);
 * skipped or missed (past + planned) sessions end it. Future sessions ignored.
 */
export function computeStreak(rs: ResolvedWorkout[], today: ISODate): number {
  const due = rs
    .filter((r) => r.workout.date <= today || r.effectiveStatus === 'completed')
    .sort((a, b) => (a.workout.date < b.workout.date ? 1 : -1));
  let streak = 0;
  for (const r of due) {
    if (r.effectiveStatus === 'paused') continue;
    if (r.effectiveStatus === 'completed') streak++;
    else if (r.workout.date === today && r.effectiveStatus === 'planned') continue; // today still open
    else break;
  }
  return streak;
}

export function computeStats(rs: ResolvedWorkout[], today: ISODate, start: ISODate, totalWeeks = PLAN_WEEKS): Stats {
  const count = Math.max(1, totalWeeks);
  const weeks: WeekStat[] = Array.from({ length: count }, (_, i) => ({
    week: i + 1,
    targetKm: 0,
    doneKm: 0,
    planned: 0,
    completed: 0,
    skipped: 0,
    paused: 0,
  }));
  let totalKm = 0;
  for (const r of rs) {
    const wk = Math.min(Math.max(planWeekOf(start, r.workout.date), 1), count);
    const ws = weeks[wk - 1];
    ws.planned++;
    if (r.effectiveStatus !== 'paused' && r.effectiveStatus !== 'skipped') ws.targetKm += r.prescription.totalDistanceM / 1000;
    if (r.effectiveStatus === 'completed') {
      const km = actualKm(r);
      ws.completed++;
      ws.doneKm += km;
      totalKm += km;
    }
    if (r.effectiveStatus === 'skipped') ws.skipped++;
    if (r.effectiveStatus === 'paused') ws.paused++;
  }
  for (const w of weeks) {
    w.targetKm = Math.round(w.targetKm * 10) / 10;
    w.doneKm = Math.round(w.doneKm * 10) / 10;
  }
  return {
    streak: computeStreak(rs, today),
    totalKm: Math.round(totalKm * 10) / 10,
    completed: weeks.reduce((s, w) => s + w.completed, 0),
    skipped: weeks.reduce((s, w) => s + w.skipped, 0),
    paused: weeks.reduce((s, w) => s + w.paused, 0),
    weeks,
  };
}
