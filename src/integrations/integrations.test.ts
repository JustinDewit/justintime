import { describe, expect, it } from 'vitest';
import { defaultSettings, generatePlan, resolveAll } from '../domain';
import { buildIcs } from './calendar/icsExport';
import { cheatSheet } from './garmin/cheatSheet';
import { buildFitMessages, encodeWorkoutFit, verifyFit } from './garmin/fitExport';

const s = { ...defaultSettings('2026-12-24'), startDate: '2026-12-28' };
const plan = generatePlan(s, () => 'id', '2026-01-01T00:00:00Z');

describe('FIT export', () => {
  it('encodes a decodable structured interval workout', () => {
    const p = plan[0].prescription; // 5 × 800 m
    const msgs = buildFitMessages(p, p.title);
    // warmup, run, recover, repeat, cooldown
    expect(msgs.steps).toHaveLength(5);
    expect(msgs.steps[3]).toMatchObject({ durationType: 'repeatUntilStepsCmplt', durationValue: 1, targetValue: 5 });
    const bytes = encodeWorkoutFit(p);
    const res = verifyFit(bytes);
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);
    expect(res.steps).toBe(5);
  });
  it('encodes HR-targeted easy runs', () => {
    const easy = plan.find((w) => w.slot === 'easy')!.prescription;
    expect(verifyFit(encodeWorkoutFit(easy)).ok).toBe(true);
  });
});

describe('cheat sheet', () => {
  it('formats Garmin-style repeat blocks', () => {
    const txt = cheatSheet(plan[0].prescription);
    expect(txt).toContain('Warm Up · 15:00 time');
    expect(txt).toContain('Repeat 5×');
    expect(txt).toContain('  • Run · 800 m · Pace');
    expect(txt).toContain('  • Recover · 2:00 time');
    expect(txt).toContain('Cool Down');
  });
});

describe('ics export', () => {
  it('emits all-day events', () => {
    const ics = buildIcs(resolveAll(plan.slice(0, 3), { holidays: [], calibration: s.calibration }));
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain('X-WR-CALNAME:JustInTime Running Plan');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261228');
    expect(ics).toContain('DTEND;VALUE=DATE:20261229');
  });
});
