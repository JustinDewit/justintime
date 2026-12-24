import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION } from '../domain/defaults';
import { createInitialState, defaultSettings } from '../domain';
import { mergeById } from './cloudSync';
import { LocalStorageRepository, STORAGE_KEY, type KV } from './localStorageRepository';
import { migrate, MigrationError } from './migrations';
import { parseBackup, serializeBackup } from './backup';
import { seedDemoWeek4 } from './seed';
import { computeStats, resolveAll } from '../domain';

class MemKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

describe('LocalStorageRepository', () => {
  it('round-trips state', async () => {
    const repo = new LocalStorageRepository(new MemKV());
    const s = createInitialState(defaultSettings('2026-12-24'));
    await repo.save(s);
    expect(await repo.load()).toEqual(s);
  });
  it('quarantines corrupt payloads and falls back to the previous save', async () => {
    const kv = new MemKV();
    const repo = new LocalStorageRepository(kv);
    const s = createInitialState(defaultSettings('2026-12-24'));
    await repo.save(s);
    await repo.save(s);
    kv.setItem(STORAGE_KEY, '{oops');
    expect(await repo.load()).toEqual(s);
    expect([...kv.m.keys()].some((k) => k.includes(':corrupt:'))).toBe(true);
  });
});

describe('migrations', () => {
  it('upgrades v1 data without losing workouts', () => {
    const s = createInitialState(defaultSettings('2026-12-24'));
    const v1 = { ...s, schemaVersion: 1, holidays: [{ start: '2027-01-01', end: '2027-01-03', mode: 'easy' }], prefs: { treadmill: true } };
    const out = migrate(v1);
    expect(out.schemaVersion).toBe(SCHEMA_VERSION);
    expect(out.workouts).toHaveLength(24);
    expect(out.holidays[0].id).toBeTruthy();
    expect(out.holidays[0].active).toBe(true);
    expect(out.prefs.treadmill).toBe(true);
    expect(out.prefs.sound).toBe(true);
    expect(out.prefs.welcomeTune).toBe(true);
    expect('beeps' in out.prefs).toBe(false);
  });
  it('v2 → v4 maps beeps to sound, adds welcomeTune, and backfills goal/weeks/anchor', () => {
    const s = createInitialState(defaultSettings('2026-12-24'));
    const { sound: _s, welcomeTune: _w, ...prefsV2 } = s.prefs;
    const off = migrate({ ...s, schemaVersion: 2, prefs: { ...prefsV2, beeps: false } });
    expect(off.schemaVersion).toBe(SCHEMA_VERSION);
    expect(off.prefs.sound).toBe(false);
    expect(off.prefs.welcomeTune).toBe(true);
    expect('beeps' in off.prefs).toBe(false);
    expect(off.workouts).toHaveLength(24);
    const missing = migrate({ ...s, schemaVersion: 2, prefs: { ...prefsV2 } });
    expect(missing.prefs.sound).toBe(true);
    expect(missing.prefs.welcomeTune).toBe(true);
  });
  it('v3 → v4 backfills goal, weeks and calibration anchor', () => {
    const s = createInitialState(defaultSettings('2026-12-24'));
    const { goal: _g, weeks: _wk, ...settingsV3 } = s.settings;
    const { anchor: _a, ...calV3 } = s.settings.calibration;
    const out = migrate({
      ...s,
      schemaVersion: 3,
      settings: { ...settingsV3, calibration: { ...calV3, fiveKSec: 1200 } },
    });
    expect(out.schemaVersion).toBe(4);
    expect(out.settings.goal).toBe('vo2max');
    expect(out.settings.weeks).toBe(8);
    expect(out.settings.calibration.anchor).toBe('race');
  });
  it('rejects newer schema versions and garbage', () => {
    expect(() => migrate({ schemaVersion: 999 })).toThrow(MigrationError);
    expect(() => migrate('nope')).toThrow(MigrationError);
  });
  it('backup serialize/parse round-trips', () => {
    const s = createInitialState(defaultSettings('2026-12-24'));
    expect(parseBackup(serializeBackup(s))).toEqual(s);
  });
});

describe('demo seeder', () => {
  it('places today in week 4 with mixed statuses', () => {
    const today = '2026-12-24';
    const s = seedDemoWeek4(today);
    const rs = resolveAll(s.workouts, { holidays: s.holidays, calibration: s.settings.calibration });
    const st = computeStats(rs, today, s.settings.startDate);
    expect(st.completed).toBeGreaterThanOrEqual(7);
    expect(st.skipped).toBe(1);
    expect(st.paused).toBe(2);
    expect(s.workouts.some((w) => w.date !== w.originalDate)).toBe(true);
    expect(s.workouts.some((w) => w.date === today)).toBe(true);
  });
});

describe('mergeById', () => {
  it('keeps the newest record per id', () => {
    const a = [{ id: '1', updatedAt: '2026-01-01T00:00:00Z', v: 'a' }];
    const b = [{ id: '1', updatedAt: '2026-01-02T00:00:00Z', v: 'b' }];
    expect(mergeById(a, b)[0].v).toBe('b');
  });
});
