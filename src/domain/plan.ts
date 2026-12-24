import { addDays, planWeekDates, weekday } from './dates';
import { easyRange, effectiveVdot, midPace, paceRange } from './pace';
import type {
  Calibration,
  ISODate,
  PaceRange,
  PlanSettings,
  Prescription,
  Slot,
  StepBlock,
  WorkoutStep,
  Workout,
} from './types';
import { newId, nowIso } from './ids';

/**
 * Deterministic 8-week VO2 max plan generator.
 *
 * Principles (tweak the tables below — they are the whole "coach"):
 *  - Intensity separation: Speed = VO2max intervals; Easy = strictly Zone 2; Long = aerobic Z2.
 *  - Speed progresses via reps → rep length → pace → shorter rest.
 *  - Week 4 = deload (≈ −30 % volume). Week 8 = sharpen + 5K test, taper volume.
 */

export const PLAN_WEEKS = 8;
export const DELOAD_WEEK = 4;

interface SpeedSpec {
  reps: number;
  repM: number;
  /** Fraction of VDOT for the rep (≈ vVO2max at 0.975–1.0). */
  intensity: number;
  restSec: number;
}

/** Speed session progression table. */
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

/** Easy run minutes per week (strict Z2). */
export const EASY_MIN = [35, 40, 40, 30, 45, 45, 50, 30];

/** Long run km per week (W8 slot becomes a 5K test). */
export const LONG_KM = [10, 11, 12.5, 9, 13.5, 15, 16, 5];

const WARMUP_SEC = 15 * 60;
const COOLDOWN_SEC = 10 * 60;

function warmup(easy: PaceRange, cal: Calibration): WorkoutStep {
  return {
    kind: 'warmup',
    label: 'Warm-up',
    durationSec: WARMUP_SEC,
    pace: easy,
    zone: 'Z1–2',
    hr: { low: cal.z2Low - 15, high: cal.z2High },
    cue: 'Easy jog, finish with 4 × 15 s relaxed strides',
  };
}

function cooldown(easy: PaceRange): WorkoutStep {
  return {
    kind: 'cooldown',
    label: 'Cool-down',
    durationSec: COOLDOWN_SEC,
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

export function speedPrescription(week: number, cal: Calibration): Prescription {
  const spec = SPEED_TABLE[week - 1];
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
  const deload = week === DELOAD_WEEK;
  return {
    kind: 'speed',
    title: deload ? 'Speed Run · Deload' : week === PLAN_WEEKS ? 'Speed Run · Sharpener' : 'Speed Run',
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

export function easyPrescription(week: number, cal: Calibration, minutesOverride?: number): Prescription {
  const easy = easyRange(cal);
  const min = minutesOverride ?? EASY_MIN[week - 1];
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
    title: 'Easy Run',
    headline: `${min} min`,
    blocks,
    why: 'Zone 2 volume grows mitochondria and capillaries so you can absorb harder VO2 work.',
    effort: 'RPE 3–4/10 · full sentences',
    primaryPace: easy,
    zone: 'Z2',
    hr,
    totalDistanceM: t.distanceM,
    totalDurationSec: t.durationSec,
  };
}

export function longPrescription(week: number, cal: Calibration): Prescription {
  if (week === PLAN_WEEKS) return testPrescription(cal);
  const easy = easyRange(cal);
  const km = LONG_KM[week - 1];
  const hr = { low: cal.z2Low, high: cal.z2High };
  const longPace: PaceRange = { fast: easy.fast + 5, slow: easy.slow + 10 };
  const blocks: StepBlock[] = [
    {
      repeat: 1,
      steps: [
        {
          kind: 'steady',
          label: 'Long aerobic run',
          distanceM: km * 1000,
          pace: longPace,
          hr,
          zone: 'Z2',
          cue: 'Even effort; fuel every 40 min if over 75 min',
        },
      ],
    },
  ];
  const t = totals(blocks);
  return {
    kind: 'long',
    title: week === DELOAD_WEEK ? 'Long Run · Deload' : 'Long Run',
    headline: `${km} km`,
    blocks,
    why: 'Time on feet expands blood volume and aerobic base — the ceiling VO2 work builds on.',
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
  // Goal pace ≈ current 5K ability (Daniels %max for ~20 min).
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

export function prescriptionFor(slot: Slot, week: number, cal: Calibration): Prescription {
  if (slot === 'speed') return speedPrescription(week, cal);
  if (slot === 'easy') return easyPrescription(week, cal);
  return longPrescription(week, cal);
}

/** First date inside the 7-day plan week that falls on `wd`. */
export function dateForWeekday(start: ISODate, week: number, wd: number): ISODate {
  const dates = planWeekDates(start, week);
  return dates.find((d) => weekday(d) === wd) ?? addDays(start, 7 * (week - 1));
}

/** Build all 24 workouts. Pure apart from ids/timestamps (injectable for tests). */
export function generatePlan(
  settings: Pick<PlanSettings, 'startDate' | 'trainingDays' | 'calibration'>,
  makeId: () => string = newId,
  now: string = nowIso(),
): Workout[] {
  const out: Workout[] = [];
  const slots: Slot[] = ['speed', 'easy', 'long'];
  for (let week = 1; week <= PLAN_WEEKS; week++) {
    for (const slot of slots) {
      const date = dateForWeekday(settings.startDate, week, settings.trainingDays[slot]);
      out.push({
        id: makeId(),
        updatedAt: now,
        week,
        slot,
        originalDate: date,
        date,
        prescription: prescriptionFor(slot, week, settings.calibration),
        status: 'planned',
        paceOffsetSec: 0,
      });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
