import { describe, expect, it } from 'vitest';
import {
  addDays,
  adaptationSuggestion,
  applyAdaptation,
  applyHeat,
  catchUp,
  completeWorkout,
  computeStats,
  createInitialState,
  dateForWeekday,
  defaultSettings,
  diffDays,
  effectiveVdot,
  estimateZ2FromMaxHr,
  flattenSteps,
  formatKmhRange,
  formatPace,
  generatePlan,
  heatSlowdown,
  isISODate,
  maxHrFromAge,
  mondayOf,
  moveWorkout,
  nextMonday,
  paceAtIntensity,
  paceToKmh,
  pauseTimer,
  planPhase,
  vdotFromEasyPace,
  weeksBetween,
  planWeekOf,
  previewMove,
  remainingSec,
  resolveAll,
  restoreWorkout,
  resumeTimer,
  skipWorkout,
  startTimer,
  swapWorkouts,
  todayISO,
  vdotFromRace,
  weekday,
  WARN_BACK_TO_BACK,
  WARN_LEG_DAY,
  type HolidayRange,
  type PlanSettings,
  type Workout,
} from './index';

let n = 0;
const id = () => `id-${++n}`;
const NOW = '2026-01-01T00:00:00.000Z';

function settings(over: Partial<PlanSettings> = {}): PlanSettings {
  return { ...defaultSettings('2026-12-24'), startDate: '2026-12-28', ...over };
}

describe('dates', () => {
  it('validates ISO dates strictly', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('2026-2-3')).toBe(false);
  });
  it('adds days across DST and year boundaries without drift', () => {
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(diffDays('2026-12-24', '2027-01-04')).toBe(11);
  });
  it('computes weekdays and Mondays', () => {
    expect(weekday('2026-12-24')).toBe(4); // Thursday
    expect(weekday('2026-12-27')).toBe(7);
    expect(mondayOf('2026-12-27')).toBe('2026-12-21');
    expect(nextMonday('2026-12-24')).toBe('2026-12-28');
    expect(nextMonday('2026-12-28')).toBe('2027-01-04');
    expect(nextMonday('2026-12-28', true)).toBe('2026-12-28');
  });
  it('todayISO reads local calendar fields', () => {
    expect(todayISO(new Date(2026, 11, 24, 23, 59))).toBe('2026-12-24');
  });
  it('plan weeks index from start date', () => {
    expect(planWeekOf('2026-12-28', '2026-12-28')).toBe(1);
    expect(planWeekOf('2026-12-28', '2027-01-03')).toBe(1);
    expect(planWeekOf('2026-12-28', '2027-01-04')).toBe(2);
  });
});

describe('pace math', () => {
  it('matches Daniels-ish VDOT for a 20:00 5K (~49.8)', () => {
    expect(vdotFromRace(5000, 1200)).toBeGreaterThan(49);
    expect(vdotFromRace(5000, 1200)).toBeLessThan(50.5);
  });
  it('vVO2max pace for VDOT 49.2 ≈ 3:50–3:56/km', () => {
    const p = paceAtIntensity(49.2, 1);
    expect(p).toBeGreaterThan(228);
    expect(p).toBeLessThan(237);
  });
  it('converts pace to treadmill speed', () => {
    expect(paceToKmh(240)).toBe(15);
    expect(formatPace(245)).toBe('4:05');
    expect(formatKmhRange({ fast: 240, slow: 300 })).toBe('12.0–15.0 km/h');
  });
});

describe('plan generator', () => {
  const plan = generatePlan(settings(), id, NOW);
  it('creates 24 sessions on Mon/Wed/Fri by default', () => {
    expect(plan).toHaveLength(24);
    const speeds = plan.filter((w) => w.slot === 'speed');
    expect(speeds.every((w) => weekday(w.date) === 1)).toBe(true);
    expect(plan.filter((w) => w.slot === 'easy').every((w) => weekday(w.date) === 3)).toBe(true);
    expect(plan.filter((w) => w.slot === 'long').every((w) => weekday(w.date) === 5)).toBe(true);
  });
  it('is deterministic', () => {
    const a = generatePlan(settings(), () => 'x', NOW);
    const b = generatePlan(settings(), () => 'x', NOW);
    expect(a).toEqual(b);
  });
  it('progresses speed and long volume with a week-4 deload and week-8 test', () => {
    const longs = plan.filter((w) => w.slot === 'long').map((w) => w.prescription.totalDistanceM);
    expect(longs[1]).toBeGreaterThan(longs[0]);
    expect(longs[3]).toBeLessThan(longs[2]); // deload
    expect(longs[6]).toBeGreaterThan(longs[4]);
    expect(plan.find((w) => w.week === 8 && w.slot === 'long')?.prescription.kind).toBe('test');
    const speedWork = plan
      .filter((w) => w.slot === 'speed')
      .map((w) => w.prescription.blocks[1].repeat * (w.prescription.blocks[1].steps[0].distanceM ?? 0));
    expect(speedWork[3]).toBeLessThan(speedWork[2]);
    expect(speedWork[6]).toBeGreaterThan(speedWork[0]);
  });
  it('keeps easy runs strictly Zone 2 with HR from calibration', () => {
    const easy = plan.filter((w) => w.slot === 'easy');
    for (const e of easy) {
      expect(e.prescription.zone).toBe('Z2');
      expect(e.prescription.hr).toEqual({ low: 154, high: 162 });
    }
  });
  it('handles non-Monday start dates and custom days', () => {
    const s = settings({ startDate: '2026-12-24', trainingDays: { speed: 2, easy: 4, long: 7 } });
    expect(dateForWeekday(s.startDate, 1, 2)).toBe('2026-12-29');
    const p = generatePlan(s, id, NOW);
    expect(p[0].date >= '2026-12-24').toBe(true);
    expect(p.every((w) => planWeekOf(s.startDate, w.date) === w.week)).toBe(true);
  });
});

describe('heat adjuster', () => {
  it('no change at or below 20 °C / normal humidity', () => {
    expect(heatSlowdown({ tempC: 20, humidity: 50 }).slowdown).toBe(0);
  });
  it('softens paces and switches to effort cues in heat', () => {
    const adj = heatSlowdown({ tempC: 30, humidity: 80 });
    expect(adj.slowdown).toBeCloseTo(0.08, 5);
    expect(adj.effortMode).toBe(true);
    const p = generatePlan(settings(), id, NOW)[0].prescription;
    const hot = applyHeat(p, { tempC: 30, humidity: 80 });
    expect(hot.primaryPace.fast).toBeGreaterThan(p.primaryPace.fast);
    expect(hot.effort.startsWith('Heat')).toBe(true);
  });
  it('caps at 15 %', () => {
    expect(heatSlowdown({ tempC: 45, humidity: 100 }).slowdown).toBe(0.15);
  });
});

function ctx(holidays: HolidayRange[] = []) {
  return { holidays, calibration: settings().calibration };
}

describe('holiday mode', () => {
  const plan = generatePlan(settings(), id, NOW);
  const wk2 = plan.filter((w) => w.week === 2);
  const range = (mode: HolidayRange['mode'], active = true): HolidayRange => ({
    id: 'h',
    updatedAt: NOW,
    start: wk2[0].date,
    end: addDays(wk2[0].date, 6),
    mode,
    active,
  });
  it('easy-only converts hard sessions and is reversible', () => {
    const on = resolveAll(wk2, ctx([range('easy')]));
    expect(on.every((r) => r.prescription.kind === 'easy')).toBe(true);
    const off = resolveAll(wk2, ctx([range('easy', false)]));
    expect(off.map((r) => r.prescription.kind)).toEqual(['speed', 'easy', 'long']);
  });
  it('full break pauses planned runs without breaking the streak', () => {
    let ws = plan;
    for (const w of plan.filter((x) => x.week === 1)) ws = completeWorkout(ws, w.id, { completedAt: NOW }, NOW);
    const today = addDays(wk2[2].date, 1);
    const rs = resolveAll(ws.filter((w) => w.week <= 2), ctx([range('break')]));
    expect(rs.filter((r) => r.effectiveStatus === 'paused')).toHaveLength(3);
    const stats = computeStats(rs, today, settings().startDate);
    expect(stats.streak).toBe(3);
    expect(stats.paused).toBe(3);
  });
});

describe('schedule ops + warnings', () => {
  const s = settings();
  const plan = generatePlan(s, id, NOW);
  const [speed, easy, long] = plan.filter((w) => w.week === 1);
  it('moves, swaps, skips, restores', () => {
    let ws = moveWorkout(plan, speed.id, addDays(speed.date, 1), 'T1');
    expect(ws.find((w) => w.id === speed.id)?.date).toBe(addDays(speed.date, 1));
    expect(ws.find((w) => w.id === speed.id)?.updatedAt).toBe('T1');
    ws = swapWorkouts(plan, speed.id, long.id, 'T2');
    expect(ws.find((w) => w.id === speed.id)?.date).toBe(long.date);
    expect(ws.find((w) => w.id === long.id)?.date).toBe(speed.date);
    ws = skipWorkout(plan, easy.id, 'T3');
    expect(ws.find((w) => w.id === easy.id)?.status).toBe('skipped');
    ws = restoreWorkout(ws, easy.id, 'T4');
    expect(ws.find((w) => w.id === easy.id)?.status).toBe('planned');
  });
  it('never moves completed sessions', () => {
    const ws = completeWorkout(plan, speed.id, { completedAt: NOW }, NOW);
    expect(moveWorkout(ws, speed.id, '2030-01-01', 'T').find((w) => w.id === speed.id)?.date).toBe(speed.date);
  });
  it('warns when speed lands next to long or on a gym day', () => {
    const rs = resolveAll(plan, ctx());
    // Long is Friday; move speed to Thursday.
    expect(previewMove(rs, speed.id, addDays(long.date, -1), [])).toContain(WARN_BACK_TO_BACK);
    expect(previewMove(rs, speed.id, addDays(speed.date, 1), [2])).toContain(WARN_LEG_DAY);
    expect(previewMove(rs, speed.id, addDays(speed.date, 1), [])).toEqual([]);
  });
});

describe('adaptation', () => {
  it('suggests slower paces after two Too Hard speed sessions, then applies on confirm', () => {
    let ws: Workout[] = generatePlan(settings(), id, NOW);
    const speeds = ws.filter((w) => w.slot === 'speed');
    ws = completeWorkout(ws, speeds[0].id, { completedAt: NOW, feel: 'hard' }, NOW);
    expect(adaptationSuggestion(ws, [], speeds[1].date)).toBeNull();
    ws = completeWorkout(ws, speeds[1].id, { completedAt: NOW, feel: 'hard' }, NOW);
    const sug = adaptationSuggestion(ws, [], speeds[2].date);
    expect(sug?.deltaSec).toBe(4);
    expect(sug?.affected).toBe(6);
    expect(adaptationSuggestion(ws, [sug!.id], speeds[2].date)).toBeNull();
    const applied = applyAdaptation(ws, sug!.deltaSec, speeds[2].date, NOW);
    expect(applied.find((w) => w.id === speeds[2].id)?.paceOffsetSec).toBe(4);
    const r = resolveAll(applied, ctx()).find((x) => x.workout.id === speeds[2].id)!;
    expect(r.prescription.primaryPace.fast).toBe(speeds[2].prescription.primaryPace.fast + 4);
  });
});

describe('live HUD timer', () => {
  const p = generatePlan(settings(), id, NOW)[0].prescription; // W1 speed 5×800
  const steps = flattenSteps(p);
  it('flattens repeats', () => {
    expect(steps).toHaveLength(1 + 5 * 2 + 1);
    expect(steps[1].repLabel).toBe('Rep 1/5');
    expect(steps[1].durationSec).toBeGreaterThan(150);
  });
  it('derives remaining time from wall-clock deltas and handles pause', () => {
    let t = startTimer(1_000_000);
    expect(remainingSec(t, steps[0], 1_060_000)).toBe(steps[0].durationSec - 60);
    t = pauseTimer(t, 1_060_000);
    expect(remainingSec(t, steps[0], 9_999_999)).toBe(steps[0].durationSec - 60);
    t = resumeTimer(t, 1_100_000);
    expect(remainingSec(t, steps[0], 1_110_000)).toBe(steps[0].durationSec - 70);
  });
  it('catches up across steps after the phone was locked', () => {
    const t0 = startTimer(0);
    const later = (steps[0].durationSec + steps[1].durationSec + 5) * 1000;
    const t = catchUp(t0, steps, later);
    expect(t.index).toBe(2);
    expect(Math.round(remainingSec(t, steps[2], later))).toBe(steps[2].durationSec - 5);
  });
});

describe('initial state', () => {
  it('uses spec defaults', () => {
    const st = createInitialState(defaultSettings('2026-12-24'));
    expect(st.settings.startDate).toBe('2026-12-28');
    expect(st.settings.goal).toBe('vo2max');
    expect(st.settings.weeks).toBe(8);
    expect(st.settings.calibration.vo2max).toBe(49.2);
    expect(st.settings.trainingDays).toEqual({ speed: 1, easy: 3, long: 5 });
    expect(st.workouts).toHaveLength(24);
  });
});

describe('multi-goal plans & calibration', () => {
  it('builds a long Half Marathon plan targeting Oct 2027 with race pinned', () => {
    const start = '2026-12-28';
    const raceDate = '2027-10-17';
    const weeks = weeksBetween(start, raceDate);
    expect(weeks).toBeGreaterThanOrEqual(41);
    expect(weeks).toBeLessThanOrEqual(43);
    const s = { ...defaultSettings(start), startDate: start, goal: 'half' as const, weeks, raceDate };
    const ws = generatePlan(s);
    expect(ws).toHaveLength(weeks * 3);
    const race = ws.find((w) => w.week === weeks && w.slot === 'long')!;
    expect(race.prescription.title).toContain('Half Marathon');
    expect(race.prescription.headline).toBe('21.1 km');
    expect(race.date).toBe(raceDate);
    expect(planPhase('half', 1, weeks)).toBe('base');
    expect(planPhase('half', weeks, weeks)).toBe('race');
  });

  it('builds a 16-week Full Marathon plan with 30+ km peak and 2-week taper', () => {
    const start = '2026-12-28';
    const s = { ...defaultSettings(start), startDate: start, goal: 'marathon' as const, weeks: 16 };
    const ws = generatePlan(s);
    expect(ws).toHaveLength(48);
    const longRuns = ws.filter((w) => w.slot === 'long' && w.week < 16);
    expect(Math.max(...longRuns.map((w) => w.prescription.totalDistanceM))).toBeGreaterThanOrEqual(30000);
    expect(planPhase('marathon', 14, 16)).toBe('taper');
    expect(planPhase('marathon', 15, 16)).toBe('taper');
    expect(ws.find((w) => w.week === 16 && w.slot === 'long')!.prescription.headline).toBe('42.2 km');
  });

  it('builds a Maintain plan with no race week and supports 4-day weeks (easy2)', () => {
    const start = '2026-12-28';
    const s = {
      ...defaultSettings(start),
      startDate: start,
      goal: 'maintain' as const,
      weeks: 8,
      trainingDays: { speed: 1 as const, easy: 3 as const, easy2: 4 as const, long: 6 as const },
    };
    const ws = generatePlan(s);
    expect(ws).toHaveLength(32);
    expect(ws.some((w) => w.prescription.kind === 'test')).toBe(false);
    expect(ws.filter((w) => w.slot === 'easy2')).toHaveLength(8);
  });

  it('supports easy-pace anchor, race-distance anchor, and HR Z2 estimator', () => {
    expect(vdotFromEasyPace(360)).toBeGreaterThan(30);
    expect(vdotFromEasyPace(360)).toBeLessThan(65);
    const fromEasy = effectiveVdot({ vo2max: 49.2, anchor: 'easy', easyPaceSec: 390, z2Low: 140, z2High: 155 });
    expect(fromEasy).toBeCloseTo(vdotFromEasyPace(390), 1);
    const from10k = effectiveVdot({ vo2max: 40, anchor: 'race', raceDistanceM: 10000, raceTimeSec: 2700, z2Low: 140, z2High: 155 });
    expect(from10k).toBeGreaterThan(42);
    const z2 = estimateZ2FromMaxHr(maxHrFromAge(30));
    expect(z2.low).toBeLessThan(z2.high);
    expect(z2.low).toBeGreaterThan(100);
  });
});
