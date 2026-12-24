/**
 * Core domain types. Pure TypeScript — no React, no browser APIs.
 *
 * Date discipline: every calendar date is a local `YYYY-MM-DD` string (ISODate).
 * Never store raw UTC timestamps for scheduling. ISO timestamps (`updatedAt`,
 * `completedAt`) are audit metadata only and never drive which day a run is on.
 */

/** Local calendar date, `YYYY-MM-DD`. */
export type ISODate = string;

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Training goal supported by the plan generator. */
export type PlanGoal = 'vo2max' | 'half' | 'marathon' | 'maintain';

/** Macrocycle phase shown on Plan/Today badges. */
export type PlanPhase = 'base' | 'build' | 'peak' | 'deload' | 'taper' | 'race' | 'maintain';

/** The three core training slots plus optional 4th easy run per week. */
export type Slot = 'speed' | 'easy' | 'easy2' | 'long';

/** What a session actually is (a slot can host a race/test in final week). */
export type SessionKind = 'speed' | 'easy' | 'long' | 'test';

/** Visual/semantic mood for the background + accents. */
export type Mood = 'speed' | 'easy' | 'long' | 'rest';

/** Fields every mutable record carries so a cloud adapter can merge later. */
export interface SyncFields {
  /** Stable UUID. */
  id: string;
  /** ISO-8601 timestamp of last local mutation (last-write-wins key). */
  updatedAt: string;
  /** Future multi-user owner (Firebase Auth uid). Unused in v1. */
  ownerId?: string;
}

/** Pace range in seconds per km. `fast` < `slow`. */
export interface PaceRange {
  fast: number;
  slow: number;
}

export interface HrRange {
  low: number;
  high: number;
}

export type StepKind = 'warmup' | 'run' | 'recover' | 'cooldown' | 'steady';

export interface WorkoutStep {
  kind: StepKind;
  label: string;
  /** Exactly one of durationSec / distanceM is set (or neither = open). */
  durationSec?: number;
  distanceM?: number;
  pace?: PaceRange;
  hr?: HrRange;
  /** e.g. "Z2", "Z4–5". */
  zone?: string;
  /** Short effort cue, e.g. "RPE 8 — controlled hard". */
  cue: string;
}

/** A block repeats its steps `repeat` times (1 = plain sequential). */
export interface StepBlock {
  repeat: number;
  steps: WorkoutStep[];
}

export interface Prescription {
  kind: SessionKind;
  title: string;
  /** Short headline metric, e.g. "6 × 800 m", "40 min", "12.5 km". */
  headline: string;
  blocks: StepBlock[];
  /** One-line coaching note ("why this session matters"). */
  why: string;
  /** Overall effort cue. */
  effort: string;
  primaryPace: PaceRange;
  zone: string;
  hr?: HrRange;
  /** Estimated totals, used for stats + calendar. */
  totalDistanceM: number;
  totalDurationSec: number;
}

export type Feel = 'easy' | 'right' | 'hard';

export interface CompletionLog {
  completedAt: string;
  feel?: Feel;
  distanceKm?: number;
  durationMin?: number;
  avgHr?: number;
  note?: string;
}

export type WorkoutStatus = 'planned' | 'completed' | 'skipped';

export interface Workout extends SyncFields {
  week: number; // 1..settings.weeks
  slot: Slot;
  /** Date the generator originally placed it on. */
  originalDate: ISODate;
  /** Current scheduled local date. */
  date: ISODate;
  /** Original generated prescription (never mutated by holiday/heat views). */
  prescription: Prescription;
  status: WorkoutStatus;
  /** Adaptation offset for speed paces, sec/km (+ = slower). */
  paceOffsetSec: number;
  completion?: CompletionLog;
}

export type HolidayMode = 'all' | 'easy' | 'break';

export interface HolidayRange extends SyncFields {
  start: ISODate;
  end: ISODate;
  mode: HolidayMode;
  label?: string;
  /** One-tap reversible: inactive ranges are ignored by transforms. */
  active: boolean;
}

export type PaceAnchor = 'race' | 'vo2' | 'easy';

export interface Calibration {
  /** Watch / lab VO2 max (ml/kg/min). */
  vo2max: number;
  /** Optional recent 5K time in seconds (legacy + shortcut for 5K race). */
  fiveKSec?: number;
  /** Optional recent race distance (m): 5000, 10000, or 21097. */
  raceDistanceM?: number;
  /** Optional recent race finish time in seconds. */
  raceTimeSec?: number;
  /** Optional known easy pace sec/km — overrides easy pace band centre. */
  easyPaceSec?: number;
  /** Which fitness input drives calculated target paces. */
  anchor?: PaceAnchor;
  /** Current average weekly volume (km/wk) to scale safe long-run starting point. */
  weeklyKm?: number;
  z2Low: number;
  z2High: number;
}

export interface TrainingDays {
  speed: Weekday;
  easy: Weekday;
  /** Optional 4th run per week (extra easy Zone 2 recovery). */
  easy2?: Weekday;
  long: Weekday;
}

export interface PlanSettings extends SyncFields {
  /** Plan goal: VO2 max, Half Marathon, Full Marathon, or Maintain. */
  goal: PlanGoal;
  /** Plan length in weeks (4..52). */
  weeks: number;
  /** Optional target race day (for Half / Full Marathon plans). */
  raceDate?: ISODate;
  startDate: ISODate;
  trainingDays: TrainingDays;
  gymDays: Weekday[];
  calibration: Calibration;
}

export interface HeatInput {
  /** Feels-like temperature °C. */
  tempC: number;
  /** Relative humidity %. */
  humidity: number;
}

export interface Prefs {
  treadmill: boolean;
  batterySaver: boolean;
  /** Global heat adjuster (applies everywhere when enabled). */
  heatGlobal: boolean;
  heat: HeatInput;
  /** Master switch for all UI / guided-view sounds (replaced `beeps` in schema v3). */
  sound: boolean;
  /** Play the aloha welcome tune once per app launch/resume (requires `sound`). */
  welcomeTune: boolean;
  dismissedSuggestions: string[];
}

export interface AppState {
  schemaVersion: number;
  onboarded: boolean;
  settings: PlanSettings;
  workouts: Workout[];
  holidays: HolidayRange[];
  prefs: Prefs;
}
