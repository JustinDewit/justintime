import { addDays, diffDays, planWeekDates, weekday } from './dates';
import { easyRange, effectiveVdot, halfMarathonRange, marathonRange, midPace, paceRange, thresholdRange } from './pace';
import type {
  Calibration,
  ISODate,
  PaceRange,
  PlanGoal,
  PlanPhase,
  PlanSettings,
  Prescription,
  Slot,
  StepBlock,
  Workout,
  WorkoutStep,
} from './types';
import { newId, nowIso } from './ids';

/**
 * Deterministic multi-goal training plan generator.
 *
 * Goals supported:
 *  - `vo2max`: sharp 6–12 wk (default 8) VO2 max intervals + 5K TT.
 *  - `half`: 8–52 wk (default 12) Half Marathon (21.1 km) with Base → Build → Peak → Taper → Race.
 *  - `marathon`: 12–52 wk (default 16) Full Marathon (42.2 km) with 2–3 wk Taper → Race.
 *  - `maintain`: 4–24 wk (default 8) sustainable repeating 4-wk waves (no race test).
 */

export const PLAN_WEEKS = 8;
export const DELOAD_WEEK = 4;

export interface GoalMeta {
  label: string;
  short: string;
  defaultWeeks: number;
  minWeeks: number;
  maxWeeks: number;
  raceDistanceM?: number;
  tagline: string;
  recommendedDays: 3 | 4;
}

export const PLAN_GOAL_META: Record<PlanGoal, GoalMeta> = {
  vo2max: {
    label: 'VO2 Max Boost',
    short: 'VO2 Max',
    defaultWeeks: 8,
    minWeeks: 6,
    maxWeeks: 12,
    raceDistanceM: 5000,
    tagline: 'Sharp intervals & 5K test',
    recommendedDays: 3,
  },
  half: {
    label: 'Half Marathon',
    short: 'Half',
    defaultWeeks: 12,
    minWeeks: 8,
    maxWeeks: 52,
    raceDistanceM: 21097,
    tagline: '21.1 km · Build to race day',
    recommendedDays: 3,
  },
  marathon: {
    label: 'Full Marathon',
    short: 'Marathon',
    defaultWeeks: 16,
    minWeeks: 12,
    maxWeeks: 52,
    raceDistanceM: 42195,
    tagline: '42.2 km · Base, peak & taper',
    recommendedDays: 4,
  },
  maintain: {
    label: 'Maintain & Fit',
    short: 'Maintain',
    defaultWeeks: 8,
    minWeeks: 4,
    maxWeeks: 24,
    tagline: 'Sustainable feel-good rhythm',
    recommendedDays: 3,
  },
};

export const PHASE_LABEL: Record<PlanPhase, string> = {
  base: 'Base',
  build: 'Build',
  peak: 'Peak',
  deload: 'Deload',
  taper: 'Taper',
  race: 'Race Week',
  maintain: 'Maintain',
};

interface SpeedSpec {
  reps: number;
  repM: number;
  intensity: number;
  restSec: number;
}

/** VO2 max 8-week speed session progression table. */
export const SPEED_TABLE: SpeedSpec[] = [
  { reps: 5, repM: 800, intensity: 0.965, restSec: 120 }, // W1 intro
  { reps: 6, repM: 800, intensity: 0.97, restSec: 120 }, // W2 +rep
  { reps: 5, repM: 1000, intensity: 0.975, restSec: 150 }, // W3 longer reps
  { reps: 6, repM: 400, intensity: 0.98, restSec: 90 }, // W4 deload: short + snappy
  { reps: 6, repM: 1000, intensity: 0.98, restSec: 120 }, // W5 +rep, shorter rest
  { reps: 5, repM: 1200, intensity: 0.985, restSec: 150 }, // W6 longer reps
  { reps: 4, repM: 1600, intensity: 0.99, restSec: 180 }, // W7 peak
  { reps: 4, repM: 600, intensity: 0.99, restSec: 120 }, // W8 sharpener
];

export const EASY_MIN = [35, 40, 40, 30, 45, 45, 50, 30];
export const LONG_KM = [10, 11, 12.5, 9, 13.5, 15, 16, 5];

const WARMUP_SEC = 15 * 60;
const COOLDOWN_SEC = 10 * 60;

/** Raw whole-week span from startDate to raceDate (may exceed 52). */
export function rawWeeksUntil(startDate: ISODate, raceDate: ISODate): number {
  return Math.floor(diffDays(startDate, raceDate) / 7) + 1;
}

/** Clamped plan length in weeks (4..52) for a target race date. */
export function weeksBetween(startDate: ISODate, raceDate: ISODate): number {
  return Math.max(4, Math.min(52, rawWeeksUntil(startDate, raceDate)));
}

/** Macrocycle phase for any (goal, week, totalWeeks). */
export function planPhase(goal: PlanGoal, week: number, totalWeeks: number): PlanPhase {
  if (goal === 'maintain') {
    return week % 4 === 0 ? 'deload' : 'maintain';
  }
  if (goal === 'vo2max') {
    if (week === totalWeeks) return 'race';
    if (week === Math.max(2, Math.floor(totalWeeks / 2))) return 'deload';
    if (week === totalWeeks - 1) return 'peak';
    return 'build';
  }
  // half / marathon
  if (week === totalWeeks) return 'race';
  const taperWeeks = goal === 'marathon' ? (totalWeeks >= 16 ? 2 : 1) : 1;
  if (week >= totalWeeks - taperWeeks) return 'taper';
  if (week === totalWeeks - taperWeeks - 1) return 'peak';
  const specificLen = goal === 'marathon' ? 14 : 10;
  const baseEnd = Math.max(0, totalWeeks - specificLen);
  if (week % 4 === 0 && week < totalWeeks - taperWeeks - 1) return 'deload';
  if (week <= baseEnd) return 'base';
  return 'build';
}

export function isDeloadWeek(goal: PlanGoal, week: number, totalWeeks: number): boolean {
  return planPhase(goal, week, totalWeeks) === 'deload';
}

export function isRaceWeek(goal: PlanGoal, week: number, totalWeeks: number): boolean {
  return planPhase(goal, week, totalWeeks) === 'race';
}

function roundHalf(n: number): number {
  return Math.round(n * 2) / 2;
}

function warmup(easy: PaceRange, cal: Calibration, sec = WARMUP_SEC): WorkoutStep {
  return {
    kind: 'warmup',
    label: 'Warm-up',
    durationSec: sec,
    pace: easy,
    zone: 'Z1–2',
    hr: { low: cal.z2Low - 15, high: cal.z2High },
    cue: 'Easy jog, finish with 4 × 15 s relaxed strides',
  };
}

function cooldown(easy: PaceRange, sec = COOLDOWN_SEC): WorkoutStep {
  return {
    kind: 'cooldown',
    label: 'Cool-down',
    durationSec: sec,
    pace: { fast: easy.slow, slow: easy.slow + 30 },
    zone: 'Z1',
    cue: 'Very easy jog, let HR settle',
  };
}

function totals(blocks: StepBlock[]): { distanceM: number; durationSec: number } {
  let distanceM = 0;
  let durationSec = 0;
  for (const b of blocks) {
    for (const s of b.steps) {
      const pace = s.pace ? midPace(s.pace) : 360;
      let d = 0;
      let t = 0;
      if (s.distanceM) {
        d = s.distanceM;
        t = (s.distanceM / 1000) * pace;
      } else if (s.durationSec) {
        t = s.durationSec;
        d = s.kind === 'recover' && !s.pace ? (t / 480) * 1000 : (t / pace) * 1000;
      }
      distanceM += d * b.repeat;
      durationSec += t * b.repeat;
    }
  }
  return { distanceM: Math.round(distanceM), durationSec: Math.round(durationSec) };
}

/** Map week 1..totalWeeks onto table index 0..len-1 (exact identity when totalWeeks === len). */
function scaledIndex(week: number, totalWeeks: number, len: number): number {
  if (totalWeeks === len) return week - 1;
  if (week === 1) return 0;
  if (week === totalWeeks) return len - 1;
  return Math.min(len - 2, Math.max(1, Math.round(((week - 1) / (totalWeeks - 1)) * (len - 1))));
}

/** Safe base long-run distance derived from current weekly volume. */
function baseLongKm(cal: Calibration, floor: number, ceil: number): number {
  const wk = cal.weeklyKm && cal.weeklyKm > 0 ? cal.weeklyKm : 25;
  return roundHalf(Math.max(floor, Math.min(ceil, wk * 0.38)));
}

/* ───────────────────────── VO2 Max builders ───────────────────────── */

export function speedPrescription(week: number, cal: Calibration, totalWeeks = PLAN_WEEKS): Prescription {
  const idx = scaledIndex(week, totalWeeks, SPEED_TABLE.length);
  const spec = totalWeeks === PLAN_WEEKS ? SPEED_TABLE[week - 1] : isDeloadWeek('vo2max', week, totalWeeks) ? SPEED_TABLE[3] : SPEED_TABLE[idx];
  const vdot = effectiveVdot(cal);
  const easy = easyRange(cal);
  const rep = paceRange(vdot, spec.intensity + 0.01, spec.intensity - 0.01);
  const jog: PaceRange = { fast: easy.slow, slow: easy.slow + 60 };
  const blocks: StepBlock[] = [
    { repeat: 1, steps: [warmup(easy, cal)] },
    {
      repeat: spec.reps,
      steps: [
        {
          kind: 'run',
          label: `${spec.repM} m`,
          distanceM: spec.repM,
          pace: rep,
          zone: 'Z4–5',
          cue: 'RPE 8 — hard but even; last rep as fast as the first',
        },
        {
          kind: 'recover',
          label: 'Recovery jog',
          durationSec: spec.restSec,
          pace: jog,
          zone: 'Z1–2',
          cue: 'Slow jog or walk — breathe it down',
        },
      ],
    },
    { repeat: 1, steps: [cooldown(easy)] },
  ];
  const t = totals(blocks);
  const deload = isDeloadWeek('vo2max', week, totalWeeks);
  const race = week === totalWeeks;
  return {
    kind: 'speed',
    title: deload ? 'Speed Run · Deload' : race ? 'Speed Run · Sharpener' : 'Speed Run',
    headline: `${spec.reps} × ${spec.repM >= 1000 ? `${spec.repM / 1000} km` : `${spec.repM} m`}`,
    blocks,
    why: deload
      ? 'Short, snappy reps keep VO2 max stimulus while fatigue drains away.'
      : 'Minutes spent near vVO2max force the heart to max out stroke volume — the core VO2 max driver.',
    effort: 'RPE 8/10 on reps · conversational on jogs',
    primaryPace: rep,
    zone: 'Z4–5',
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

export function easyPrescription(week: number, cal: Calibration, minutesOverride?: number, label = 'Easy Run'): Prescription {
  const easy = easyRange(cal);
  const min = minutesOverride ?? EASY_MIN[(week - 1) % EASY_MIN.length];
  const hr = { low: cal.z2Low, high: cal.z2High };
  const blocks: StepBlock[] = [
    {
      repeat: 1,
      steps: [
        {
          kind: 'steady',
          label: 'Zone 2 run',
          durationSec: min * 60,
          pace: easy,
          hr,
          zone: 'Z2',
          cue: `Cap HR at ${cal.z2High} bpm — slow down on hills, walking is fine`,
        },
      ],
    },
  ];
  const t = totals(blocks);
  return {
    kind: 'easy',
    title: label,
    headline: `${min} min`,
    blocks,
    why: 'Zone 2 volume grows mitochondria and capillaries so you can absorb harder workouts.',
    effort: 'RPE 3–4/10 · full sentences',
    primaryPace: easy,
    zone: 'Z2',
    hr,
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

export function longPrescription(week: number, cal: Calibration, kmOverride?: number, titleOverride?: string): Prescription {
  if (kmOverride === undefined && week === PLAN_WEEKS) return testPrescription(cal);
  const easy = easyRange(cal);
  const km = kmOverride ?? LONG_KM[week - 1];
  const hr = { low: cal.z2Low, high: cal.z2High };
  const longPace: PaceRange = { fast: easy.fast + 5, slow: easy.slow + 10 };
  const blocks: StepBlock[] = [
    {
      repeat: 1,
      steps: [
        {
          kind: 'steady',
          label: 'Long aerobic run',
          distanceM: Math.round(km * 1000),
          pace: longPace,
          hr,
          zone: 'Z2',
          cue: km >= 15 ? 'Even effort; take water/gel every 35–40 min' : 'Even effort; fuel every 40 min if over 75 min',
        },
      ],
    },
  ];
  const t = totals(blocks);
  return {
    kind: 'long',
    title: titleOverride ?? (week === DELOAD_WEEK ? 'Long Run · Deload' : 'Long Run'),
    headline: `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`,
    blocks,
    why: 'Time on feet expands blood volume, fat oxidation and endurance — the foundation for race day.',
    effort: 'RPE 4/10 · conversational throughout',
    primaryPace: longPace,
    zone: 'Z2',
    hr,
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

export function testPrescription(cal: Calibration): Prescription {
  const vdot = effectiveVdot(cal);
  const easy = easyRange(cal);
  const race = paceRange(vdot, 0.955, 0.935);
  const blocks: StepBlock[] = [
    { repeat: 1, steps: [warmup(easy, cal)] },
    {
      repeat: 1,
      steps: [
        {
          kind: 'run',
          label: '5K time trial',
          distanceM: 5000,
          pace: race,
          zone: 'Z4–5',
          cue: 'Start controlled, build each km, empty the tank in the last 1K',
        },
      ],
    },
    { repeat: 1, steps: [cooldown(easy)] },
  ];
  const t = totals(blocks);
  return {
    kind: 'test',
    title: 'VO2 Test · 5K Time Trial',
    headline: '5 km TT',
    blocks,
    why: 'A fresh all-out 5K is the cleanest field read of your new VO2 max.',
    effort: 'RPE 9–10/10 · race effort',
    primaryPace: race,
    zone: 'Z4–5',
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

/* ───────────────────────── Race & Endurance builders ───────────────────────── */

function racePrescription(goal: 'half' | 'marathon', cal: Calibration): Prescription {
  const vdot = effectiveVdot(cal);
  const isFull = goal === 'marathon';
  const distanceM = isFull ? 42195 : 21097;
  const pace = isFull ? marathonRange(vdot) : halfMarathonRange(vdot);
  const blocks: StepBlock[] = [
    {
      repeat: 1,
      steps: [
        {
          kind: 'run',
          label: isFull ? 'Full Marathon' : 'Half Marathon',
          distanceM,
          pace,
          zone: isFull ? 'Z3' : 'Z3–4',
          cue: isFull
            ? 'Start relaxed for the first 10 km, fuel every 30 min, finish strong!'
            : 'Lock into rhythm early, stay smooth through 15 km, kick the final 3 km!',
        },
      ],
    },
  ];
  const t = totals(blocks);
  return {
    kind: 'test',
    title: isFull ? 'Race Day · Full Marathon' : 'Race Day · Half Marathon',
    headline: isFull ? '42.2 km' : '21.1 km',
    blocks,
    why: 'All those months of patience, fueling, and easy miles culminate right here — enjoy it!',
    effort: isFull ? 'RPE 7–8/10 · steady race rhythm' : 'RPE 8/10 · controlled & strong',
    primaryPace: pace,
    zone: isFull ? 'Z3' : 'Z3–4',
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

function tempoWorkout(title: string, headline: string, block: StepBlock, pace: PaceRange, zone: string, why: string, cal: Calibration): Prescription {
  const easy = easyRange(cal);
  const blocks: StepBlock[] = [{ repeat: 1, steps: [warmup(easy, cal, 12 * 60)] }, block, { repeat: 1, steps: [cooldown(easy, 10 * 60)] }];
  const t = totals(blocks);
  return {
    kind: 'speed',
    title,
    headline,
    blocks,
    why,
    effort: 'RPE 7–8/10 · comfortably hard & controlled',
    primaryPace: pace,
    zone,
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

function halfQuality(week: number, totalWeeks: number, cal: Calibration): Prescription {
  const vdot = effectiveVdot(cal);
  const easy = easyRange(cal);
  const lt = thresholdRange(vdot);
  const hm = halfMarathonRange(vdot);
  const jog: PaceRange = { fast: easy.slow, slow: easy.slow + 50 };
  const phase = planPhase('half', week, totalWeeks);

  if (phase === 'race') {
    return easyPrescription(week, cal, 20, 'Shakeout + Strides');
  }
  if (phase === 'taper') {
    return tempoWorkout(
      'HM Pace Tune-Up',
      '3 × 1.6 km',
      {
        repeat: 3,
        steps: [
          { kind: 'run', label: 'HM pace cruise', distanceM: 1600, pace: hm, zone: 'Z3–4', cue: 'Smooth race rhythm, stay loose' },
          { kind: 'recover', label: 'Easy jog', durationSec: 120, pace: jog, zone: 'Z1–2', cue: 'Recover completely' },
        ],
      },
      hm,
      'Z3–4',
      'Keeps leg turnover sharp while glycogen stores fill up for race day.',
      cal,
    );
  }
  if (phase === 'deload') {
    return tempoWorkout(
      'Fartlek · Deload',
      '5 × 2 min',
      {
        repeat: 5,
        steps: [
          { kind: 'run', label: 'Brisk surge', durationSec: 120, pace: lt, zone: 'Z3–4', cue: 'Quick and playful — never all-out' },
          { kind: 'recover', label: 'Easy float', durationSec: 120, pace: jog, zone: 'Z1–2', cue: 'Easy recovery' },
        ],
      },
      lt,
      'Z3–4',
      'Light speed keeps you snappy while your body absorbs the previous build weeks.',
      cal,
    );
  }
  if (phase === 'base') {
    const reps = 4 + (week % 3);
    return tempoWorkout(
      'Base Strides & Tempo',
      `${reps} × 3 min`,
      {
        repeat: reps,
        steps: [
          { kind: 'run', label: 'Steady tempo', durationSec: 180, pace: hm, zone: 'Z3–4', cue: 'Controlled, smooth breathing' },
          { kind: 'recover', label: 'Easy jog', durationSec: 90, pace: jog, zone: 'Z1–2', cue: 'Relaxed reset' },
        ],
      },
      hm,
      'Z3–4',
      'Builds aerobic efficiency early without draining you months before race day.',
      cal,
    );
  }
  // Build / Peak
  const cycle = week % 3;
  if (cycle === 1) {
    const reps = phase === 'peak' ? 4 : 3;
    return tempoWorkout(
      'Threshold Cruise',
      `${reps} × 2 km`,
      {
        repeat: reps,
        steps: [
          { kind: 'run', label: 'LT cruise', distanceM: 2000, pace: lt, zone: 'Z4', cue: 'Comfortably hard — hold even splits' },
          { kind: 'recover', label: 'Easy jog', durationSec: 90, pace: jog, zone: 'Z1–2', cue: 'Short float jog' },
        ],
      },
      lt,
      'Z4',
      'Raises your lactate threshold so half-marathon pace feels relaxed for longer.',
      cal,
    );
  }
  if (cycle === 2) {
    const mins = phase === 'peak' ? 35 : Math.min(32, 20 + Math.floor((week / totalWeeks) * 12));
    return tempoWorkout(
      'HM Pace Tempo',
      `${mins} min @ HM`,
      {
        repeat: 1,
        steps: [{ kind: 'run', label: 'Goal HM rhythm', durationSec: mins * 60, pace: hm, zone: 'Z3–4', cue: 'Lock in breathing and cadence' }],
      },
      hm,
      'Z3–4',
      'Teaches your body the exact fuel burn and rhythm of 21.1 km race day.',
      cal,
    );
  }
  return tempoWorkout(
    'Cruise Intervals',
    '4 × 1.6 km',
    {
      repeat: 4,
      steps: [
        { kind: 'run', label: 'Threshold mile', distanceM: 1600, pace: lt, zone: 'Z4', cue: 'Steady strong effort — don’t sprint rep 1' },
        { kind: 'recover', label: 'Easy jog', durationSec: 90, pace: jog, zone: 'Z1–2', cue: 'Stay relaxed' },
      ],
    },
    lt,
    'Z4',
    'Classic threshold volume that pushes half-marathon endurance forward.',
    cal,
  );
}

function marathonQuality(week: number, totalWeeks: number, cal: Calibration): Prescription {
  const vdot = effectiveVdot(cal);
  const easy = easyRange(cal);
  const mp = marathonRange(vdot);
  const lt = thresholdRange(vdot);
  const jog: PaceRange = { fast: easy.slow, slow: easy.slow + 50 };
  const phase = planPhase('marathon', week, totalWeeks);

  if (phase === 'race') {
    return easyPrescription(week, cal, 20, 'Race Shakeout');
  }
  if (phase === 'taper') {
    const reps = week === totalWeeks - 1 ? 2 : 3;
    return tempoWorkout(
      'Marathon Pace Touch',
      `${reps} × 2 km`,
      {
        repeat: reps,
        steps: [
          { kind: 'run', label: 'Marathon pace', distanceM: 2000, pace: mp, zone: 'Z3', cue: 'Easy, dialed-in rhythm — save the energy!' },
          { kind: 'recover', label: 'Easy jog', durationSec: 120, pace: jog, zone: 'Z1–2', cue: 'Stay loose' },
        ],
      },
      mp,
      'Z3',
      'Maintains neuromuscular sharpness as fatigue clears before 42.2 km.',
      cal,
    );
  }
  if (phase === 'deload') {
    return tempoWorkout(
      'Steady Flow · Deload',
      '4 × 3 min',
      {
        repeat: 4,
        steps: [
          { kind: 'run', label: 'Controlled tempo', durationSec: 180, pace: lt, zone: 'Z3–4', cue: 'Smooth rhythm, finish feeling fresh' },
          { kind: 'recover', label: 'Easy jog', durationSec: 120, pace: jog, zone: 'Z1–2', cue: 'Breathe it down' },
        ],
      },
      lt,
      'Z3–4',
      'Recovery week absorbs endurance gains so peak weeks feel strong.',
      cal,
    );
  }
  if (phase === 'base') {
    return tempoWorkout(
      'Aerobic Tempo',
      '20 min @ MP',
      {
        repeat: 1,
        steps: [{ kind: 'run', label: 'Marathon effort', durationSec: 20 * 60, pace: mp, zone: 'Z3', cue: 'Relaxed, sustainable groove' }],
      },
      mp,
      'Z3',
      'Early marathon-pace familiarity builds tendon resilience and running economy.',
      cal,
    );
  }
  // Build / Peak
  if (week % 2 === 1) {
    const km = phase === 'peak' ? 14 : Math.min(12, 6 + Math.floor((week / totalWeeks) * 8));
    return tempoWorkout(
      'Marathon Pace Block',
      `${km} km @ MP`,
      {
        repeat: 1,
        steps: [{ kind: 'run', label: 'Goal marathon pace', distanceM: km * 1000, pace: mp, zone: 'Z3', cue: 'Practice race fueling & even pacing' }],
      },
      mp,
      'Z3',
      'Sustained marathon-pace running teaches muscles to burn fat efficiently at race speed.',
      cal,
    );
  }
  return tempoWorkout(
    'LT Cruise',
    '3 × 3 km',
    {
      repeat: 3,
      steps: [
        { kind: 'run', label: 'Threshold 3K', distanceM: 3000, pace: lt, zone: 'Z4', cue: 'Strong, steady rhythm' },
        { kind: 'recover', label: 'Easy jog', durationSec: 120, pace: jog, zone: 'Z1–2', cue: 'Controlled recovery' },
      ],
    },
    lt,
    'Z4',
    'Lifts your threshold ceiling so marathon pace feels easier over 42.2 km.',
    cal,
  );
}

function maintainQuality(week: number, cal: Calibration): Prescription {
  const vdot = effectiveVdot(cal);
  const easy = easyRange(cal);
  const lt = thresholdRange(vdot);
  const fast = paceRange(vdot, 0.96, 0.93);
  const jog: PaceRange = { fast: easy.slow, slow: easy.slow + 60 };
  const wave = ((week - 1) % 4) + 1;

  if (wave === 1) {
    return tempoWorkout(
      'Island Fartlek',
      '6 × 2 min',
      {
        repeat: 6,
        steps: [
          { kind: 'run', label: 'Fun surge', durationSec: 120, pace: lt, zone: 'Z3–4', cue: 'Playful speed play — smile through it' },
          { kind: 'recover', label: 'Easy float', durationSec: 90, pace: jog, zone: 'Z1–2', cue: 'Chatty jog' },
        ],
      },
      lt,
      'Z3–4',
      'Keeps legs lively and fitness topped up with low fatigue.',
      cal,
    );
  }
  if (wave === 2) {
    return tempoWorkout(
      'Steady Cruise',
      '20 min tempo',
      {
        repeat: 1,
        steps: [{ kind: 'run', label: 'Comfortably hard', durationSec: 20 * 60, pace: lt, zone: 'Z3–4', cue: 'Rhythm run — strong & smooth' }],
      },
      lt,
      'Z3–4',
      'A classic weekly rhythm session that preserves your aerobic engine.',
      cal,
    );
  }
  if (wave === 3) {
    return tempoWorkout(
      'Speed Play · 400s',
      '6 × 400 m',
      {
        repeat: 6,
        steps: [
          { kind: 'run', label: '400 m pop', distanceM: 400, pace: fast, zone: 'Z4', cue: 'Quick, springy form — not a desperate sprint' },
          { kind: 'recover', label: 'Easy jog', durationSec: 90, pace: jog, zone: 'Z1–2', cue: 'Full easy breather' },
        ],
      },
      fast,
      'Z4',
      'Maintains top-end speed and running economy with zero burnout.',
      cal,
    );
  }
  return easyPrescription(week, cal, 35, 'Easy + Strides');
}

function enduranceLongKm(goal: 'half' | 'marathon', week: number, totalWeeks: number, cal: Calibration): number {
  const phase = planPhase(goal, week, totalWeeks);
  const start = goal === 'marathon' ? baseLongKm(cal, 12, 18) : baseLongKm(cal, 7, 12);
  const peak = goal === 'marathon' ? 32 : 19;
  const taperWeeks = goal === 'marathon' ? (totalWeeks >= 16 ? 2 : 1) : 1;
  const peakWeek = Math.max(1, totalWeeks - taperWeeks - 1);

  if (phase === 'race') return goal === 'marathon' ? 42.2 : 21.1;
  if (phase === 'taper') {
    if (goal === 'marathon') {
      return week === totalWeeks - 1 ? 15 : 22;
    }
    return 12;
  }
  if (phase === 'base') {
    const t = Math.min(1, (week - 1) / Math.max(1, peakWeek));
    return roundHalf(start + (peak - start) * 0.45 * t);
  }
  const progress = Math.min(1, (week - 1) / Math.max(1, peakWeek - 1));
  const target = start + (peak - start) * progress;
  if (phase === 'deload') return roundHalf(Math.max(start, target * 0.72));
  return roundHalf(target);
}

/* ───────────────────────── Public dispatcher ───────────────────────── */

export function prescriptionFor(
  slot: Slot,
  week: number,
  cal: Calibration,
  goal: PlanGoal = 'vo2max',
  totalWeeks: number = PLAN_WEEKS,
): Prescription {
  const phase = planPhase(goal, week, totalWeeks);

  if (slot === 'easy2') {
    const min = phase === 'race' ? 20 : phase === 'deload' || phase === 'taper' ? 25 : goal === 'marathon' ? 40 : 30;
    return easyPrescription(week, cal, min, 'Recovery Easy Run');
  }

  if (goal === 'vo2max') {
    if (slot === 'speed') return speedPrescription(week, cal, totalWeeks);
    if (slot === 'easy') {
      const min = totalWeeks === PLAN_WEEKS ? EASY_MIN[week - 1] : phase === 'race' || phase === 'deload' ? 30 : 40;
      return easyPrescription(week, cal, min);
    }
    if (week === totalWeeks) return testPrescription(cal);
    const km = totalWeeks === PLAN_WEEKS ? LONG_KM[week - 1] : phase === 'deload' ? 9 : roundHalf(10 + ((week - 1) / Math.max(1, totalWeeks - 2)) * 6);
    return longPrescription(week, cal, km, phase === 'deload' ? 'Long Run · Deload' : 'Long Run');
  }

  if (goal === 'half') {
    if (slot === 'speed') return halfQuality(week, totalWeeks, cal);
    if (slot === 'easy') {
      const min = phase === 'race' ? 25 : phase === 'taper' || phase === 'deload' ? 35 : 45;
      return easyPrescription(week, cal, min);
    }
    if (phase === 'race') return racePrescription('half', cal);
    const km = enduranceLongKm('half', week, totalWeeks, cal);
    return longPrescription(week, cal, km, phase === 'deload' ? 'Long Run · Deload' : phase === 'taper' ? 'Long Run · Taper' : phase === 'peak' ? 'Peak Long Run' : 'Long Run');
  }

  if (goal === 'marathon') {
    if (slot === 'speed') return marathonQuality(week, totalWeeks, cal);
    if (slot === 'easy') {
      const min = phase === 'race' ? 25 : phase === 'taper' ? 35 : phase === 'deload' ? 40 : 50;
      return easyPrescription(week, cal, min);
    }
    if (phase === 'race') return racePrescription('marathon', cal);
    const km = enduranceLongKm('marathon', week, totalWeeks, cal);
    return longPrescription(week, cal, km, phase === 'deload' ? 'Long Run · Deload' : phase === 'taper' ? 'Long Run · Taper' : phase === 'peak' ? 'Peak Long Run' : 'Long Run');
  }

  // maintain
  const wave = ((week - 1) % 4) + 1;
  if (slot === 'speed') return maintainQuality(week, cal);
  if (slot === 'easy') return easyPrescription(week, cal, wave === 4 ? 30 : 35 + wave * 3);
  const base = baseLongKm(cal, 8, 13);
  const km = wave === 4 ? roundHalf(Math.max(6, base * 0.75)) : roundHalf(base + (wave - 1));
  return longPrescription(week, cal, km, wave === 4 ? 'Long Run · Recovery' : 'Long Run');
}

/** First date inside the 7-day plan week that falls on `wd`. */
export function dateForWeekday(start: ISODate, week: number, wd: number): ISODate {
  const dates = planWeekDates(start, week);
  return dates.find((d) => weekday(d) === wd) ?? addDays(start, 7 * (week - 1));
}

/** Build all workouts for the plan. Pure apart from ids/timestamps (injectable for tests). */
export function generatePlan(
  settings: Pick<PlanSettings, 'startDate' | 'trainingDays' | 'calibration'> &
    Partial<Pick<PlanSettings, 'goal' | 'weeks' | 'raceDate'>>,
  makeId: () => string = newId,
  now: string = nowIso(),
): Workout[] {
  const goal: PlanGoal = settings.goal ?? 'vo2max';
  const totalWeeks = settings.weeks ?? PLAN_WEEKS;
  const out: Workout[] = [];
  const slots: Slot[] = settings.trainingDays.easy2 ? ['speed', 'easy', 'easy2', 'long'] : ['speed', 'easy', 'long'];

  for (let week = 1; week <= totalWeeks; week++) {
    const wkDates = planWeekDates(settings.startDate, week);
    for (const slot of slots) {
      const wd = slot === 'easy2' ? settings.trainingDays.easy2! : settings.trainingDays[slot];
      let date = dateForWeekday(settings.startDate, week, wd);
      // Pin Race Day directly onto `raceDate` when it falls inside the final week.
      if (slot === 'long' && week === totalWeeks && settings.raceDate && settings.raceDate >= wkDates[0] && settings.raceDate <= wkDates[6]) {
        date = settings.raceDate;
      }
      out.push({
        id: makeId(),
        updatedAt: now,
        week,
        slot,
        originalDate: date,
        date,
        prescription: prescriptionFor(slot, week, settings.calibration, goal, totalWeeks),
        status: 'planned',
        paceOffsetSec: 0,
      });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
