import { defaultPrefs, SCHEMA_VERSION } from '../domain/defaults';
import { isISODate } from '../domain/dates';
import { newId, nowIso } from '../domain/ids';
import type { AppState } from '../domain/types';

/**
 * Schema migrations. RULES:
 *  - Never delete a step; append `n → n+1` and bump SCHEMA_VERSION in domain/defaults.ts.
 *  - Steps must be pure, idempotent-safe, and tolerate missing optional fields.
 *  - Unknown future versions are rejected (never downgrade-overwrite user data).
 */

type Raw = Record<string, unknown> & { schemaVersion?: number };
type Step = (s: Raw) => Raw;

export const MIGRATIONS: Record<number, Step> = {
  // v1 (early prototype) lacked sync fields on holidays and the beeps pref.
  1: (s) => {
    const holidays = Array.isArray(s.holidays) ? (s.holidays as Raw[]) : [];
    const prefs = { ...defaultPrefs(), ...((s.prefs as Raw) ?? {}) };
    return {
      ...s,
      holidays: holidays.map((h) => ({ id: newId(), updatedAt: nowIso(), active: true, ...h })),
      prefs,
      schemaVersion: 2,
    };
  },
  // v2 → v3: `beeps` became the master `sound` switch; new `welcomeTune` pref.
  2: (s) => {
    const prev = ((s.prefs as Raw) ?? {}) as Raw;
    const { beeps, ...rest } = prev;
    const sound = typeof beeps === 'boolean' ? beeps : typeof rest.sound === 'boolean' ? rest.sound : true;
    const welcomeTune = typeof rest.welcomeTune === 'boolean' ? rest.welcomeTune : true;
    return { ...s, prefs: { ...defaultPrefs(), ...rest, sound, welcomeTune }, schemaVersion: 3 };
  },
};

export class MigrationError extends Error {}

export function migrate(input: unknown): AppState {
  if (!input || typeof input !== 'object') throw new MigrationError('Backup is not a JSON object');
  let s = input as Raw;
  let v = typeof s.schemaVersion === 'number' ? s.schemaVersion : 1;
  if (v > SCHEMA_VERSION) throw new MigrationError(`Data is from a newer app version (v${v}). Update the app first.`);
  while (v < SCHEMA_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) throw new MigrationError(`No migration from v${v}`);
    s = step(s);
    v = s.schemaVersion as number;
  }
  validate(s);
  return s as unknown as AppState;
}

function validate(s: Raw): void {
  const settings = s.settings as Raw | undefined;
  if (!settings || !isISODate(settings.startDate)) throw new MigrationError('Missing or invalid plan settings');
  if (!Array.isArray(s.workouts)) throw new MigrationError('Missing workouts');
  for (const w of s.workouts as Raw[]) {
    if (typeof w.id !== 'string' || !isISODate(w.date) || !w.prescription) {
      throw new MigrationError('Corrupt workout record');
    }
  }
}
