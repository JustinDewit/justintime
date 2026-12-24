import { scaleRange } from './pace';
import type { HeatInput, PaceRange, Prescription } from './types';

/**
 * Heat & humidity pace adjuster — transparent, offline, no weather API.
 *
 *   heatPct  = max(0, feelsLikeC − 20) × 0.6 %          (≈ +6 % at 30 °C)
 *   humidPct = feelsLikeC ≥ 15 ? max(0, RH − 60) × 0.1 % : 0   (≈ +3 % at 90 % RH)
 *   slowdown = min(heatPct + humidPct, 15 %)
 *   newPace  = pace × (1 + slowdown)        → treadmill km/h drops accordingly
 *
 * When slowdown ≥ 3 % (or feels-like ≥ 24 °C) primary cues switch from exact
 * pace to Zone 2 / RPE effort, because pace targets stop being meaningful.
 */

export const HEAT_THRESHOLD_C = 20;
export const MAX_SLOWDOWN = 0.15;

export interface HeatAdjustment {
  slowdown: number; // 0..0.15
  effortMode: boolean;
  label: string;
}

export function heatSlowdown({ tempC, humidity }: HeatInput): HeatAdjustment {
  const heatPct = Math.max(0, tempC - HEAT_THRESHOLD_C) * 0.006;
  const humidPct = tempC >= 15 ? Math.max(0, humidity - 60) * 0.001 : 0;
  const slowdown = Math.min(heatPct + humidPct, MAX_SLOWDOWN);
  const effortMode = slowdown >= 0.03 || tempC >= 24;
  const pct = Math.round(slowdown * 1000) / 10;
  const label =
    slowdown === 0 ? 'No heat adjustment' : `+${pct}% slower${effortMode ? ' · run by effort' : ''}`;
  return { slowdown, effortMode, label };
}

export function adjustPace(r: PaceRange, adj: HeatAdjustment): PaceRange {
  return adj.slowdown === 0 ? r : scaleRange(r, 1 + adj.slowdown);
}

/** Returns a new prescription with every pace softened. */
export function applyHeat(p: Prescription, heat: HeatInput): Prescription {
  const adj = heatSlowdown(heat);
  if (adj.slowdown === 0) return p;
  return {
    ...p,
    primaryPace: adjustPace(p.primaryPace, adj),
    effort: adj.effortMode ? `Heat: run by effort — ${p.effort}` : p.effort,
    blocks: p.blocks.map((b) => ({
      ...b,
      steps: b.steps.map((s) => (s.pace ? { ...s, pace: adjustPace(s.pace, adj) } : s)),
    })),
  };
}

/**
 * Whether heat adjustment applies by default (before a per-workout toggle in
 * Workout Detail): the global Settings switch. Single rule shared by Today,
 * Detail and the Live HUD so all three show identical targets.
 */
export function heatDefaultOn(prefs: { heatGlobal: boolean }): boolean {
  return prefs.heatGlobal;
}
