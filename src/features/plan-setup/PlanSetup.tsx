import { Activity, HeartPulse, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { Sheet } from '../../components/Sheet';
import { Switch } from '../../components/controls';
import { WEEKDAY_SHORT, formatShort, isISODate, nextMonday } from '../../domain/dates';
import { easyRange, effectiveVdot, formatPace, formatPaceRange, parseClock } from '../../domain/pace';
import { speedPrescription } from '../../domain/plan';
import type { Calibration, PlanSettings, Slot, TrainingDays, Weekday } from '../../domain/types';
import { Hibiscus, Jeep, Kettlebell, Palm, Pineapple, Sun, Surfboard } from '../../theme/art';
import { sfx } from '../../theme/sound';
import './plan-setup.css';

const DAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
const SLOT_LABEL: Record<Slot, string> = { speed: 'Speed', easy: 'Easy', long: 'Long' };

function adjacent(a: Weekday, b: Weekday): boolean {
  const d = Math.abs(a - b);
  return d === 1 || d === 6;
}

/** Plan generator form — used for onboarding and later regeneration. */
export function PlanSetupForm({ onDone }: { onDone?: () => void }) {
  const { state, today, applyPlan } = useStore();
  const s = state.settings;
  const [startDate, setStart] = useState(state.onboarded ? s.startDate : nextMonday(today));
  const [days, setDays] = useState<TrainingDays>(s.trainingDays);
  const [gym, setGym] = useState<Weekday[]>(s.gymDays);
  const [vo2, setVo2] = useState(String(s.calibration.vo2max));
  const [fiveK, setFiveK] = useState(s.calibration.fiveKSec ? formatPace(s.calibration.fiveKSec) : '');
  const [easy, setEasy] = useState(s.calibration.easyPaceSec ? formatPace(s.calibration.easyPaceSec) : '');
  const [z2Low, setZ2Low] = useState(String(s.calibration.z2Low));
  const [z2High, setZ2High] = useState(String(s.calibration.z2High));
  const hasProgress = state.workouts.some((w) => w.status !== 'planned');
  const [keep, setKeep] = useState(true);

  const cal: Calibration = useMemo(
    () => ({
      vo2max: Number(vo2) || 49.2,
      fiveKSec: parseClock(fiveK),
      easyPaceSec: parseClock(easy),
      z2Low: Number(z2Low) || 154,
      z2High: Number(z2High) || 162,
    }),
    [vo2, fiveK, easy, z2Low, z2High],
  );
  const preview = useMemo(() => ({ rep: speedPrescription(1, cal).primaryPace, easy: easyRange(cal), vdot: effectiveVdot(cal) }), [cal]);

  const pick = (slot: Slot, d: Weekday) => {
    sfx('tap');
    setDays((cur) => {
      const clash = (Object.keys(cur) as Slot[]).find((k) => k !== slot && cur[k] === d);
      return clash ? { ...cur, [slot]: d, [clash]: cur[slot] } : { ...cur, [slot]: d };
    });
  };

  const warns: string[] = [];
  if (adjacent(days.speed, days.long)) warns.push('Speed and Long are on back-to-back days — no recovery between hard sessions.');
  if (gym.includes(days.speed)) warns.push('Speed day is tagged as a gym day — consider separating leg work.');
  if (gym.some((g) => adjacent(g, days.speed))) warns.push('A gym day sits right next to Speed day.');
  const fiveKBad = fiveK.trim() !== '' && cal.fiveKSec === undefined;
  const easyBad = easy.trim() !== '' && cal.easyPaceSec === undefined;
  const z2Bad = cal.z2Low >= cal.z2High;
  const valid = isISODate(startDate) && !fiveKBad && !easyBad && !z2Bad && cal.vo2max > 20 && cal.vo2max < 90;

  const submit = () => {
    sfx('celebrate');
    const next: PlanSettings = { ...s, startDate, trainingDays: days, gymDays: gym, calibration: cal };
    applyPlan(next, hasProgress && keep);
    onDone?.();
  };

  return (
    <form
      className="setup"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) submit();
      }}
    >
      <label className="field">
        <span>Plan start date</span>
        <input className="input" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} id="setup-start" required />
        {isISODate(startDate) && <small className="muted num">Week 1 begins {formatShort(startDate)}</small>}
      </label>

      <fieldset className="setup-days">
        <legend className="eyebrow">
          <Activity size={13} /> Training days
        </legend>
        {(['speed', 'easy', 'long'] as Slot[]).map((slot) => (
          <div key={slot} className={`day-pick k-${slot}`}>
            <span className="day-pick-label">{SLOT_LABEL[slot]}</span>
            <div className="day-chips" role="radiogroup" aria-label={`${SLOT_LABEL[slot]} day`}>
              {DAYS.map((d) => (
                <button
                  type="button"
                  key={d}
                  role="radio"
                  aria-checked={days[slot] === d}
                  className="day-chip"
                  onClick={() => pick(slot, d)}
                  id={`setup-${slot}-${d}`}
                >
                  {WEEKDAY_SHORT[d].slice(0, 2)}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="day-pick k-gym">
          <span className="day-pick-label">
            <Kettlebell size={15} /> Gym
          </span>
          <div className="day-chips" role="group" aria-label="Gym days">
            {DAYS.map((d) => (
              <button
                type="button"
                key={d}
                aria-pressed={gym.includes(d)}
                className="day-chip gym"
                onClick={() => {
                  sfx('tap');
                  setGym((g) => (g.includes(d) ? g.filter((x) => x !== d) : [...g, d].sort()));
                }}
                id={`setup-gym-${d}`}
              >
                {WEEKDAY_SHORT[d].slice(0, 2)}
              </button>
            ))}
          </div>
        </div>
        {warns.map((w) => (
          <p key={w} className="setup-warn">
            <TriangleAlert size={13} /> {w}
          </p>
        ))}
      </fieldset>

      <fieldset className="setup-cal">
        <legend className="eyebrow">
          <HeartPulse size={13} /> Fitness calibration
        </legend>
        <div className="cal-grid">
          <label className="field">
            <span>VO2 max</span>
            <input className="input" inputMode="decimal" value={vo2} onChange={(e) => setVo2(e.target.value)} id="setup-vo2" />
          </label>
          <label className="field">
            <span>Recent 5K</span>
            <input className="input" placeholder="mm:ss" value={fiveK} onChange={(e) => setFiveK(e.target.value)} id="setup-5k" aria-invalid={fiveKBad} />
          </label>
          <label className="field">
            <span>Easy pace</span>
            <input className="input" placeholder="m:ss /km" value={easy} onChange={(e) => setEasy(e.target.value)} id="setup-easy" aria-invalid={easyBad} />
          </label>
          <label className="field">
            <span>Zone 2 HR</span>
            <span className="z2">
              <input className="input" inputMode="numeric" value={z2Low} onChange={(e) => setZ2Low(e.target.value)} id="setup-z2lo" aria-label="Zone 2 low" />
              <span className="muted">–</span>
              <input className="input" inputMode="numeric" value={z2High} onChange={(e) => setZ2High(e.target.value)} id="setup-z2hi" aria-label="Zone 2 high" />
            </span>
          </label>
        </div>
        <div className="cal-preview num">
          <span>
            <b>Intervals</b> {formatPaceRange(preview.rep)}
          </span>
          <span>
            <b>Easy</b> {formatPaceRange(preview.easy)}
          </span>
          <span>
            <b>Fitness index</b> {preview.vdot.toFixed(1)}
            {cal.fiveKSec ? ' (from 5K)' : ''}
          </span>
        </div>
        {z2Bad && <p className="setup-warn">Zone 2 low must be below high.</p>}
      </fieldset>

      {hasProgress && <Switch id="setup-keep" checked={keep} onChange={setKeep} label="Keep completed / skipped logs" hint="Matches by week + session type" />}

      <button className="btn pineapple block setup-go" type="submit" disabled={!valid} id="setup-generate">
        <Pineapple size={22} /> Generate 8-week plan
      </button>
    </form>
  );
}

export function PlanSetupSheet() {
  const { setupOpen, openSetup } = useUi();
  if (!setupOpen) return null;
  return (
    <Sheet open onClose={() => openSetup(false)} id="setup" tall eyebrow="Plan generator" title="Edit plan & calibration">
      <PlanSetupForm onDone={() => openSetup(false)} />
    </Sheet>
  );
}

export function Onboarding() {
  return (
    <div className="view onboarding">
      <header className="onb-head rise">
        <div className="onb-stickers" aria-hidden="true">
          <Palm size={48} className="sticker" />
          <Sun size={54} className="sticker bob" />
          <Surfboard size={46} className="sticker" />
          <Jeep size={52} className="sticker bob" />
        </div>
        <div className="onb-title">
          <h1 className="script">JustInTime</h1>
          <Hibiscus size={28} className="sticker onb-flower" />
        </div>
        <div className="onb-club">Maui Training Club · 8-week VO2 max</div>
        <p>Intervals that lift your ceiling, Zone 2 that builds the base, a deload in week 4 and a 5K test in week 8 — all offline in your pocket.</p>
      </header>
      <section className="hud rise onb-card">
        <PlanSetupForm />
      </section>
    </div>
  );
}
