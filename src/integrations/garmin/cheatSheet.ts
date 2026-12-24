import { formatDistance, formatDuration, formatPaceRange } from '../../domain/pace';
import type { Prescription, WorkoutStep } from '../../domain/types';

/**
 * Watch Entry Cheat Sheet — formatted to mirror Garmin Connect's workout
 * builder (Warm Up / Repeat N× [Run, Recover] / Cool Down) for fast manual entry.
 */

const GARMIN_NAME: Record<WorkoutStep['kind'], string> = {
  warmup: 'Warm Up',
  run: 'Run',
  steady: 'Run',
  recover: 'Recover',
  cooldown: 'Cool Down',
};

function duration(s: WorkoutStep): string {
  if (s.distanceM) return formatDistance(s.distanceM);
  if (s.durationSec) return `${formatDuration(s.durationSec)} time`;
  return 'Lap button';
}

function target(s: WorkoutStep): string {
  if (s.hr && s.kind === 'steady') return `HR ${s.hr.low}–${s.hr.high} bpm`;
  if (s.pace && (s.kind === 'run' || s.kind === 'steady')) return `Pace ${formatPaceRange(s.pace)}`;
  return 'No target';
}

function line(s: WorkoutStep, indent = ''): string {
  return `${indent}${GARMIN_NAME[s.kind]} · ${duration(s)} · ${target(s)}`;
}

export function cheatSheet(p: Prescription, dateLabel?: string): string {
  const out: string[] = [`${p.title}${dateLabel ? ` — ${dateLabel}` : ''}`, `Garmin Connect › Workouts › Create › Running`, ''];
  for (const b of p.blocks) {
    if (b.repeat > 1) {
      out.push(`Repeat ${b.repeat}×`);
      for (const s of b.steps) out.push(line(s, '  • '));
    } else {
      for (const s of b.steps) out.push(line(s));
    }
  }
  out.push('', `Effort: ${p.effort}`);
  return out.join('\n');
}
