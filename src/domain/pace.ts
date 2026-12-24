import type { Calibration, HrRange, PaceRange } from './types';

/**
 * Pace / speed math (metric). Paces are seconds per km.
 * Intensity model: Jack Daniels' oxygen-cost + %VO2max-at-race-duration equations.
 */

/** VO2 cost (ml/kg/min) of running at v metres/minute. */
export function vo2Cost(vMetersPerMin: number): number {
  return -4.6 + 0.182258 * vMetersPerMin + 0.000104 * vMetersPerMin ** 2;
}

/** Inverse of vo2Cost: velocity (m/min) for a given VO2. */
export function velocityForVo2(vo2: number): number {
  const a = 0.000104;
  const b = 0.182258;
  const c = -4.6 - vo2;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

/** Fraction of VO2max sustainable for a race of t minutes. */
export function pctMaxForDuration(tMin: number): number {
  return 0.8 + 0.1894393 * Math.exp(-0.012778 * tMin) + 0.2989558 * Math.exp(-0.1932605 * tMin);
}

/** VDOT from a race result. */
export function vdotFromRace(distanceM: number, timeSec: number): number {
  const tMin = timeSec / 60;
  return vo2Cost(distanceM / tMin) / pctMaxForDuration(tMin);
}

/** Estimate VDOT from a conversational easy pace (≈ 66% VO2max), clamped 25..85. */
export function vdotFromEasyPace(secPerKm: number): number {
  const vMetersPerMin = 60_000 / secPerKm;
  const vdot = vo2Cost(vMetersPerMin) / 0.66;
  return Math.max(25, Math.min(85, Math.round(vdot * 10) / 10));
}

/** Effective fitness index used for pacing. Respects the chosen calibration anchor. */
export function effectiveVdot(cal: Calibration): number {
  if (cal.anchor === 'easy' && cal.easyPaceSec && cal.easyPaceSec > 180 && cal.easyPaceSec <= 720) {
    return vdotFromEasyPace(cal.easyPaceSec);
  }
  if (cal.anchor === 'vo2') {
    return cal.vo2max;
  }
  if (cal.raceDistanceM && cal.raceTimeSec && cal.raceTimeSec > 300 && cal.raceTimeSec < 36_000) {
    return vdotFromRace(cal.raceDistanceM, cal.raceTimeSec);
  }
  if (cal.fiveKSec && cal.fiveKSec > 600 && cal.fiveKSec < 3600) {
    return vdotFromRace(5000, cal.fiveKSec);
  }
  return cal.vo2max;
}

/** Pace (sec/km) when running at `intensity` × VDOT. */
export function paceAtIntensity(vdot: number, intensity: number): number {
  const v = velocityForVo2(vdot * intensity);
  return 60_000 / v; // (1000 m / v m/min) * 60
}

export function paceRange(vdot: number, fastIntensity: number, slowIntensity: number): PaceRange {
  return {
    fast: Math.round(paceAtIntensity(vdot, fastIntensity)),
    slow: Math.round(paceAtIntensity(vdot, slowIntensity)),
  };
}

/** Easy band: Daniels E ≈ 62–70 % VDOT, optionally recentred on a known easy pace. */
export function easyRange(cal: Calibration): PaceRange {
  if (cal.easyPaceSec && cal.easyPaceSec > 180 && cal.easyPaceSec <= 720) {
    return { fast: Math.round(cal.easyPaceSec - 12), slow: Math.round(cal.easyPaceSec + 18) };
  }
  return paceRange(effectiveVdot(cal), 0.7, 0.62);
}

/** Lactate threshold / cruise tempo band (≈ 86.5–88.5% VDOT). */
export function thresholdRange(vdot: number): PaceRange {
  return paceRange(vdot, 0.885, 0.865);
}

/** Half-marathon effort band (≈ 83.5–85.5% VDOT). */
export function halfMarathonRange(vdot: number): PaceRange {
  return paceRange(vdot, 0.855, 0.835);
}

/** Marathon pace band (≈ 78.5–81% VDOT). */
export function marathonRange(vdot: number): PaceRange {
  return paceRange(vdot, 0.81, 0.785);
}

/** Tanaka formula estimate for max HR from age. */
export function maxHrFromAge(age: number): number {
  return Math.round(208 - 0.7 * age);
}

/** Classic aerobic Zone 2 estimate (65–75% of max HR). */
export function estimateZ2FromMaxHr(maxHr: number): HrRange {
  return {
    low: Math.round(maxHr * 0.65),
    high: Math.round(maxHr * 0.75),
  };
}

/** sec/km → km/h */
export function paceToKmh(secPerKm: number): number {
  return 3600 / secPerKm;
}

/** km/h → sec/km */
export function kmhToPace(kmh: number): number {
  return 3600 / kmh;
}

/** sec/km → m/s */
export function paceToMps(secPerKm: number): number {
  return 1000 / secPerKm;
}

/** 245 → "4:05" */
export function formatPace(secPerKm: number): string {
  const s = Math.round(secPerKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 4000 → "1:06:40", 1500 → "25:00" */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

/** "4:05–4:12 /km" */
export function formatPaceRange(r: PaceRange): string {
  return r.fast === r.slow ? `${formatPace(r.fast)} /km` : `${formatPace(r.fast)}–${formatPace(r.slow)} /km`;
}

/** Treadmill readout "14.7–15.0 km/h" (slow pace → lower speed first). */
export function formatKmhRange(r: PaceRange): string {
  const lo = paceToKmh(r.slow).toFixed(1);
  const hi = paceToKmh(r.fast).toFixed(1);
  return lo === hi ? `${hi} km/h` : `${lo}–${hi} km/h`;
}

/** 1500 → "25:00", 4000 → "1:06:40" */
export function formatDuration(sec: number): string {
  return formatClock(sec);
}

/** "mm:ss" or "h:mm:ss" → seconds; returns undefined on bad input. */
export function parseClock(text: string): number | undefined {
  const t = text.trim();
  if (!t) return undefined;
  const p = t.split(':').map(Number);
  if (p.some((n) => !Number.isFinite(n) || n < 0)) return undefined;
  if (p.length === 2) return p[0] * 60 + p[1];
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  return undefined;
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  const km = m / 1000;
  return `${Number.isInteger(km) ? km.toFixed(0) : km.toFixed(1)} km`;
}

export function shiftRange(r: PaceRange, sec: number): PaceRange {
  return { fast: r.fast + sec, slow: r.slow + sec };
}

export function scaleRange(r: PaceRange, factor: number): PaceRange {
  return { fast: Math.round(r.fast * factor), slow: Math.round(r.slow * factor) };
}

export function midPace(r: PaceRange): number {
  return (r.fast + r.slow) / 2;
}
