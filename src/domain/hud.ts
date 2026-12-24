import { midPace } from './pace';
import type { PaceRange, Prescription, StepKind } from './types';

/**
 * Live HUD timeline + drift-free timer math.
 * Timers are derived from wall-clock deltas (`Date.now()`), never from
 * decrementing counters, so backgrounding / screen dimming can't drift them.
 */

export interface HudStep {
  kind: StepKind;
  label: string;
  /** e.g. "Rep 3/6" */
  repLabel?: string;
  /** Countdown length. Distance steps are converted at mid target pace. */
  durationSec: number;
  distanceM?: number;
  pace?: PaceRange;
  zone?: string;
  cue: string;
}

export function flattenSteps(p: Prescription): HudStep[] {
  const out: HudStep[] = [];
  for (const b of p.blocks) {
    for (let i = 0; i < b.repeat; i++) {
      for (const s of b.steps) {
        const est = s.distanceM && s.pace ? Math.round((s.distanceM / 1000) * midPace(s.pace)) : 0;
        out.push({
          kind: s.kind,
          label: s.label,
          repLabel: b.repeat > 1 ? `Rep ${i + 1}/${b.repeat}` : undefined,
          durationSec: s.durationSec ?? est,
          distanceM: s.distanceM,
          pace: s.pace,
          zone: s.zone,
          cue: s.cue,
        });
      }
    }
  }
  return out;
}

export interface TimerState {
  index: number;
  /** Wall-clock ms when the current step started (adjusted for pauses). */
  startedAt: number;
  /** Wall-clock ms when paused, or null when running. */
  pausedAt: number | null;
}

export function startTimer(now: number, index = 0): TimerState {
  return { index, startedAt: now, pausedAt: null };
}

export function elapsedMs(t: TimerState, now: number): number {
  return (t.pausedAt ?? now) - t.startedAt;
}

export function remainingSec(t: TimerState, step: HudStep, now: number): number {
  return Math.max(0, step.durationSec - elapsedMs(t, now) / 1000);
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  return t.pausedAt === null ? { ...t, pausedAt: now } : t;
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  return t.pausedAt === null ? t : { ...t, startedAt: t.startedAt + (now - t.pausedAt), pausedAt: null };
}

export function gotoStep(t: TimerState, index: number, now: number): TimerState {
  return { index, startedAt: now, pausedAt: t.pausedAt === null ? null : now };
}

/**
 * Auto-advance through any steps whose time has fully elapsed (handles the
 * phone being locked across several steps). Returns the caught-up state.
 */
export function catchUp(t: TimerState, steps: HudStep[], now: number): TimerState {
  if (t.pausedAt !== null) return t;
  let s = t;
  while (s.index < steps.length - 1) {
    const dur = steps[s.index].durationSec * 1000;
    if (dur <= 0 || now - s.startedAt < dur) break;
    s = { index: s.index + 1, startedAt: s.startedAt + dur, pausedAt: null };
  }
  return s;
}

export function totalRemainingSec(t: TimerState, steps: HudStep[], now: number): number {
  let sum = steps[t.index] ? remainingSec(t, steps[t.index], now) : 0;
  for (let i = t.index + 1; i < steps.length; i++) sum += steps[i].durationSec;
  return sum;
}
