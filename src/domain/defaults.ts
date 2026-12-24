import { nextMonday, todayISO } from './dates';
import { newId, nowIso } from './ids';
import { generatePlan } from './plan';
import type { AppState, PlanSettings, Prefs } from './types';

export const SCHEMA_VERSION = 3;

export function defaultSettings(today = todayISO()): PlanSettings {
  return {
    id: newId(),
    updatedAt: nowIso(),
    startDate: nextMonday(today),
    trainingDays: { speed: 1, easy: 3, long: 5 },
    gymDays: [],
    calibration: { vo2max: 49.2, z2Low: 154, z2High: 162 },
  };
}

export function defaultPrefs(): Prefs {
  return {
    treadmill: false,
    batterySaver: false,
    heatGlobal: false,
    heat: { tempC: 18, humidity: 50 },
    sound: true,
    welcomeTune: true,
    dismissedSuggestions: [],
  };
}

export function createInitialState(settings: PlanSettings = defaultSettings(), onboarded = false): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    onboarded,
    settings,
    workouts: generatePlan(settings),
    holidays: [],
    prefs: defaultPrefs(),
  };
}
