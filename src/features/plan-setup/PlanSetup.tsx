import { Activity, CalendarDays, HeartPulse, Info, Minus, Plus, TriangleAlert } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { RunnerAvatar } from '../../components/RunnerAvatar';
import { Sheet } from '../../components/Sheet';
import { Seg, Switch } from '../../components/controls';
import { WEEKDAY_SHORT, formatShort, isISODate, nextMonday } from '../../domain/dates';
import {
  easyRange,
  effectiveVdot,
  estimateZ2FromMaxHr,
  formatClock,
  formatPace,
  formatPaceRange,
  halfMarathonRange,
  marathonRange,
  maxHrFromAge,
  parseClock,
} from '../../domain/pace';
import { PLAN_GOAL_META, planPhase, rawWeeksUntil, speedPrescription, weeksBetween } from '../../domain/plan';
import type { Calibration, PaceAnchor, PlanGoal, PlanSettings, TrainingDays, Weekday } from '../../domain/types';
import { Honu, Jeep, Kettlebell, Pineapple, Surfboard, Trophy } from '../../theme/art';
import { sfx } from '../../theme/sound';
import './plan-setup.css';

const DAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
const GOALS: PlanGoal[] = ['vo2max', 'half', 'marathon', 'maintain'];
const RACE_DISTANCES = [
  { m: 5000, label: '5K' },
  { m: 10000, label: '10K' },
  { m: 21097, label: 'Half' },
] as const;
const WEEKLY_KM_CHIPS = [15, 25, 40, 55] as const;

const PRESETS = [
  { id: 'beg', label: 'Beginner', vo2: 38, weeklyKm: 15, z2Lo: 138, z2Hi: 152, easy: '6:50' },
  { id: 'reg', label: 'Regular', vo2: 45, weeklyKm: 28, z2Lo: 145, z2Hi: 158, easy: '5:55' },
  { id: 'fast', label: 'Fast', vo2: 55, weeklyKm: 48, z2Lo: 148, z2Hi: 162, easy: '5:00' },
  { id: 'vo2', label: 'VO2 49.2', vo2: 49.2, weeklyKm: 25, z2Lo: 154, z2Hi: 162, easy: '' },
] as const;

function goalArt(g: PlanGoal, size = 34) {
  if (g === 'vo2max') return <Surfboard size={size} className="sticker" />;
  if (g === 'half') return <Jeep size={size} className="sticker" />;
  if (g === 'marathon') return <Trophy size={size} className="sticker" />;
  return <Honu size={size} className="sticker" />;
}

function adjacent(a: Weekday, b: Weekday): boolean {
  const d = Math.abs(a - b);
  return d === 1 || d === 6;
}

/** Accessible interactive (i) info popover explaining how to find a metric. */
function HelpTip({ id, openId, setOpenId, label, children }: { id: string; openId: string | null; setOpenId: (v: string | null) => void; label: string; children: ReactNode }) {
  const open = openId === id;
  return (
    <>
      <button
        type="button"
        className={`help-btn${open ? ' open' : ''}`}
        aria-expanded={open}
        aria-controls={`help-${id}`}
        aria-label={`How to find ${label}`}
        id={`help-btn-${id}`}
        onClick={() => {
          sfx(open ? 'close' : 'open');
          setOpenId(open ? null : id);
        }}
      >
        <Info size={14} />
      </button>
      {open && (
        <div className="help-card" id={`help-${id}`} role="region" aria-label={`About ${label}`}>
          {children}
        </div>
      )}
    </>
  );
}

/** Multi-goal plan builder form — used for Onboarding and Settings → Edit plan. */
export function PlanSetupForm({ onDone }: { onDone?: () => void }) {
  const { state, today, applyPlan } = useStore();
  const s = state.settings;
  const [goal, setGoal] = useState<PlanGoal>(s.goal ?? 'vo2max');
  const [startDate, setStart] = useState(state.onboarded ? s.startDate : nextMonday(today));
  const [raceDate, setRaceDate] = useState<string>(s.raceDate ?? '');
  const [weeks, setWeeks] = useState<number>(s.weeks ?? PLAN_GOAL_META[s.goal ?? 'vo2max'].defaultWeeks);
  const [days, setDays] = useState<TrainingDays>(s.trainingDays);
  const [fourthRun, setFourthRun] = useState<boolean>(Boolean(s.trainingDays.easy2));
  const [gym, setGym] = useState<Weekday[]>(s.gymDays);

  const [anchor, setAnchor] = useState<PaceAnchor>(s.calibration.anchor ?? (s.calibration.fiveKSec ? 'race' : 'vo2'));
  const [vo2, setVo2] = useState(String(s.calibration.vo2max));
  const [raceDist, setRaceDist] = useState<number>(s.calibration.raceDistanceM ?? 5000);
  const [raceTime, setRaceTime] = useState<string>(
    s.calibration.raceTimeSec ? formatClock(s.calibration.raceTimeSec) : s.calibration.fiveKSec ? formatClock(s.calibration.fiveKSec) : '',
  );
  const [easy, setEasy] = useState(s.calibration.easyPaceSec ? formatPace(s.calibration.easyPaceSec) : '');
  const [weeklyKm, setWeeklyKm] = useState(String(s.calibration.weeklyKm ?? 25));
  const [z2Low, setZ2Low] = useState(String(s.calibration.z2Low));
  const [z2High, setZ2High] = useState(String(s.calibration.z2High));

  const [openHelp, setOpenHelp] = useState<string | null>(null);
  const [estAge, setEstAge] = useState('32');
  const [estMaxHr, setEstMaxHr] = useState('');

  const hasProgress = state.workouts.some((w) => w.status !== 'planned');
  const [keep, setKeep] = useState(true);

  const meta = PLAN_GOAL_META[goal];
  const supportsRaceDate = goal === 'half' || goal === 'marathon';

  const selectGoal = (g: PlanGoal) => {
    sfx('nav');
    setGoal(g);
    const nextSupportsRace = g === 'half' || g === 'marathon';
    if (!nextSupportsRace) {
      setRaceDate('');
      setWeeks(PLAN_GOAL_META[g].defaultWeeks);
    } else if (raceDate && isISODate(raceDate) && isISODate(startDate)) {
      setWeeks(weeksBetween(startDate, raceDate));
    } else {
      setWeeks(PLAN_GOAL_META[g].defaultWeeks);
    }
    if (g === 'marathon' && !fourthRun) {
      setFourthRun(true);
      setDays((cur) => ({ ...cur, easy2: cur.easy2 ?? freeDay(cur) }));
    }
  };

  const freeDay = (cur: TrainingDays): Weekday => {
    const used = new Set<Weekday>([cur.speed, cur.easy, cur.long]);
    return DAYS.find((d) => !used.has(d)) ?? 4;
  };

  const onRaceDateChange = (val: string) => {
    sfx('tap');
    setRaceDate(val);
    if (isISODate(val) && isISODate(startDate) && val > startDate) {
      setWeeks(weeksBetween(startDate, val));
    }
  };

  const rawRaceWks = supportsRaceDate && isISODate(raceDate) && isISODate(startDate) && raceDate > startDate ? rawWeeksUntil(startDate, raceDate) : null;

  const cal: Calibration = useMemo(() => {
    const rt = parseClock(raceTime);
    const ep = parseClock(easy);
    return {
      vo2max: Number(vo2) || 49.2,
      anchor,
      raceDistanceM: anchor === 'race' ? raceDist : s.calibration.raceDistanceM,
      raceTimeSec: anchor === 'race' ? rt : s.calibration.raceTimeSec,
      fiveKSec: anchor === 'race' && raceDist === 5000 ? rt : undefined,
      easyPaceSec: ep,
      weeklyKm: Math.max(5, Math.min(200, Number(weeklyKm) || 25)),
      z2Low: Number(z2Low) || 154,
      z2High: Number(z2High) || 162,
    };
  }, [vo2, anchor, raceDist, raceTime, easy, weeklyKm, z2Low, z2High, s.calibration.raceDistanceM, s.calibration.raceTimeSec]);

  const vdot = useMemo(() => effectiveVdot(cal), [cal]);
  const preview = useMemo(
    () => ({
      rep: speedPrescription(1, cal).primaryPace,
      easy: easyRange(cal),
      race: goal === 'half' ? halfMarathonRange(vdot) : goal === 'marathon' ? marathonRange(vdot) : undefined,
      vdot,
    }),
    [cal, goal, vdot],
  );

  const pick = (slot: 'speed' | 'easy' | 'easy2' | 'long', d: Weekday) => {
    sfx('tap');
    setDays((cur) => {
      const clash = (['speed', 'easy', 'easy2', 'long'] as const).find((k) => k !== slot && cur[k] === d);
      if (!clash) return { ...cur, [slot]: d };
      const prevVal = slot === 'easy2' ? cur.easy2 ?? freeDay(cur) : cur[slot];
      return { ...cur, [slot]: d, [clash]: prevVal };
    });
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    sfx('tap');
    setVo2(String(p.vo2));
    setWeeklyKm(String(p.weeklyKm));
    setZ2Low(String(p.z2Lo));
    setZ2High(String(p.z2Hi));
    if (p.easy) {
      setEasy(p.easy);
      setAnchor('easy');
    } else {
      setEasy('');
      setAnchor('vo2');
    }
  };

  const fillZ2 = () => {
    const max = Number(estMaxHr) > 120 ? Number(estMaxHr) : maxHrFromAge(Math.max(14, Math.min(90, Number(estAge) || 32)));
    const z2 = estimateZ2FromMaxHr(max);
    setZ2Low(String(z2.low));
    setZ2High(String(z2.high));
    sfx('save');
  };

  const phaseCount = useMemo(() => {
    const counts = { base: 0, build: 0, peak: 0, deload: 0, taper: 0, race: 0, maintain: 0 };
    for (let w = 1; w <= weeks; w++) counts[planPhase(goal, w, weeks)]++;
    return counts;
  }, [goal, weeks]);

  const warns: string[] = [];
  if (adjacent(days.speed, days.long)) warns.push('Hard/Quality and Long are back-to-back — consider adding a recovery day between them.');
  if (gym.includes(days.speed)) warns.push('Quality day is tagged as a gym day — consider separating leg work.');
  if (gym.some((g) => adjacent(g, days.speed))) warns.push('A gym day sits right next to your Quality run.');

  const raceBad = anchor === 'race' && raceTime.trim() !== '' && parseClock(raceTime) === undefined;
  const easyBad = anchor === 'easy' && easy.trim() !== '' && parseClock(easy) === undefined;
  const z2Bad = cal.z2Low >= cal.z2High;
  const valid = isISODate(startDate) && !raceBad && !easyBad && !z2Bad && cal.vo2max > 20 && cal.vo2max < 90;

  const submit = () => {
    sfx('celebrate');
    const cleanDays: TrainingDays = fourthRun
      ? { speed: days.speed, easy: days.easy, easy2: days.easy2 ?? freeDay(days), long: days.long }
      : { speed: days.speed, easy: days.easy, long: days.long };
    const next: PlanSettings = {
      ...s,
      goal,
      weeks,
      raceDate: supportsRaceDate && isISODate(raceDate) ? raceDate : undefined,
      startDate,
      trainingDays: cleanDays,
      gymDays: gym,
      calibration: cal,
    };
    applyPlan(next, hasProgress && keep);
    onDone?.();
  };

  const qualityLabel = goal === 'vo2max' ? 'Speed' : goal === 'maintain' ? 'Fun' : 'Tempo';

  return (
    <form
      className="setup"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) submit();
      }}
    >
      {/* STEP 1 — GOAL */}
      <fieldset className="setup-sec">
        <legend className="setup-legend">
          <span className="step-num">1</span> Choose Your Goal
        </legend>
        <div className="goal-grid" role="radiogroup" aria-label="Training goal">
          {GOALS.map((g) => {
            const m = PLAN_GOAL_META[g];
            const active = goal === g;
            return (
              <button
                type="button"
                key={g}
                role="radio"
                aria-checked={active}
                className={`goal-card${active ? ' active' : ''}`}
                id={`goal-${g}`}
                onClick={() => selectGoal(g)}
              >
                {goalArt(g, 38)}
                <strong>{m.label}</strong>
                <small>{m.tagline}</small>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* STEP 2 — DATES & SCHEDULE */}
      <fieldset className="setup-sec">
        <legend className="setup-legend">
          <span className="step-num">2</span> <CalendarDays size={14} /> Dates &amp; Running Days
        </legend>

        <div className="dates-grid">
          <label className="field">
            <span>Start date</span>
            <input
              className="input"
              type="date"
              value={startDate}
              onChange={(e) => {
                sfx('tap');
                setStart(e.target.value);
                if (raceDate && isISODate(raceDate) && isISODate(e.target.value) && raceDate > e.target.value) {
                  setWeeks(weeksBetween(e.target.value, raceDate));
                }
              }}
              id="setup-start"
              required
            />
            {isISODate(startDate) && <small className="muted num">W1 starts {formatShort(startDate)}</small>}
          </label>

          {supportsRaceDate ? (
            <label className="field">
              <span>Race date (optional)</span>
              <input
                className="input"
                type="date"
                value={raceDate}
                min={startDate}
                onChange={(e) => onRaceDateChange(e.target.value)}
                id="setup-race-date"
              />
              <small className="muted">
                {raceDate && isISODate(raceDate)
                  ? rawRaceWks && rawRaceWks > 52
                    ? `${rawRaceWks} wks away — capped at 52`
                    : `${weeks} wks to race day!`
                  : 'e.g. Oct 2027'}
              </small>
            </label>
          ) : (
            <div className="field">
              <span>Plan length</span>
              <div className="wk-stepper">
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Fewer weeks"
                  disabled={weeks <= meta.minWeeks}
                  onClick={() => {
                    sfx('tap');
                    setWeeks((w) => Math.max(meta.minWeeks, w - 1));
                  }}
                >
                  <Minus size={16} />
                </button>
                <span className="num wk-val">{weeks} wks</span>
                <button
                  type="button"
                  className="step-btn"
                  aria-label="More weeks"
                  disabled={weeks >= meta.maxWeeks}
                  onClick={() => {
                    sfx('tap');
                    setWeeks((w) => Math.min(meta.maxWeeks, w + 1));
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {supportsRaceDate && (
          <div className="phase-strip" aria-label="Plan phases">
            <div className="wk-stepper inline">
              <button
                type="button"
                className="step-btn"
                aria-label="Fewer weeks"
                disabled={weeks <= meta.minWeeks}
                onClick={() => {
                  sfx('tap');
                  setRaceDate('');
                  setWeeks((w) => Math.max(meta.minWeeks, w - 1));
                }}
              >
                <Minus size={16} />
              </button>
              <span className="num wk-val">{weeks} wks</span>
              <button
                type="button"
                className="step-btn"
                aria-label="More weeks"
                disabled={weeks >= meta.maxWeeks}
                onClick={() => {
                  sfx('tap');
                  setRaceDate('');
                  setWeeks((w) => Math.min(meta.maxWeeks, w + 1));
                }}
              >
                <Plus size={16} />
              </button>
            </div>
            <div className="phase-pills num">
              {phaseCount.base > 0 && <span className="chip">{phaseCount.base} Base</span>}
              {phaseCount.build > 0 && <span className="chip accent">{phaseCount.build} Build</span>}
              {phaseCount.deload > 0 && <span className="chip">{phaseCount.deload} Deload</span>}
              {phaseCount.taper > 0 && <span className="chip warn">{phaseCount.taper} Taper</span>}
              {phaseCount.race > 0 && <span className="chip ok">Race</span>}
            </div>
          </div>
        )}

        <div className="day-rows">
          <div className="day-pick k-speed">
            <span className="day-pick-label">{qualityLabel}</span>
            <div className="day-chips" role="radiogroup" aria-label={`${qualityLabel} day`}>
              {DAYS.map((d) => (
                <button type="button" key={d} role="radio" aria-checked={days.speed === d} className="day-chip" onClick={() => pick('speed', d)} id={`setup-speed-${d}`}>
                  {WEEKDAY_SHORT[d].slice(0, 2)}
                </button>
              ))}
            </div>
          </div>
          <div className="day-pick k-easy">
            <span className="day-pick-label">Easy</span>
            <div className="day-chips" role="radiogroup" aria-label="Easy day">
              {DAYS.map((d) => (
                <button type="button" key={d} role="radio" aria-checked={days.easy === d} className="day-chip" onClick={() => pick('easy', d)} id={`setup-easy-${d}`}>
                  {WEEKDAY_SHORT[d].slice(0, 2)}
                </button>
              ))}
            </div>
          </div>
          {fourthRun && (
            <div className="day-pick k-easy">
              <span className="day-pick-label">Easy 2</span>
              <div className="day-chips" role="radiogroup" aria-label="Extra easy day">
                {DAYS.map((d) => (
                  <button
                    type="button"
                    key={d}
                    role="radio"
                    aria-checked={(days.easy2 ?? freeDay(days)) === d}
                    className="day-chip"
                    onClick={() => pick('easy2', d)}
                    id={`setup-easy2-${d}`}
                  >
                    {WEEKDAY_SHORT[d].slice(0, 2)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="day-pick k-long">
            <span className="day-pick-label">Long</span>
            <div className="day-chips" role="radiogroup" aria-label="Long day">
              {DAYS.map((d) => (
                <button type="button" key={d} role="radio" aria-checked={days.long === d} className="day-chip" onClick={() => pick('long', d)} id={`setup-long-${d}`}>
                  {WEEKDAY_SHORT[d].slice(0, 2)}
                </button>
              ))}
            </div>
          </div>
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
                    const adding = !gym.includes(d);
                    sfx(adding ? 'toggleOn' : 'toggleOff');
                    setGym((g) => (g.includes(d) ? g.filter((x) => x !== d) : [...g, d].sort()));
                  }}
                  id={`setup-gym-${d}`}
                >
                  {WEEKDAY_SHORT[d].slice(0, 2)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Switch
          id="setup-4th"
          checked={fourthRun}
          onChange={(on) => {
            setFourthRun(on);
            if (on && !days.easy2) setDays((cur) => ({ ...cur, easy2: freeDay(cur) }));
          }}
          label="Add a 4th run per week"
          hint={goal === 'marathon' ? 'Recommended for Full Marathon endurance' : 'Extra easy Zone 2 recovery jog'}
        />

        {warns.map((w) => (
          <p key={w} className="setup-warn">
            <TriangleAlert size={13} /> {w}
          </p>
        ))}
      </fieldset>

      {/* STEP 3 — FITNESS CALIBRATION + INFO TIPS */}
      <fieldset className="setup-sec">
        <legend className="setup-legend">
          <span className="step-num">3</span> <HeartPulse size={14} /> Fitness Calibration
        </legend>

        <div className="preset-row" aria-label="Quick fitness presets">
          <span className="eyebrow">Quick presets:</span>
          {PRESETS.map((p) => (
            <button type="button" key={p.id} className="preset-chip" onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>

        {/* Pace anchor selector */}
        <div className="field">
          <span className="label-row">
            Pace anchor <Activity size={13} />
            <HelpTip id="anchor" openId={openHelp} setOpenId={setOpenHelp} label="pace anchor">
              <b>Pick the one number you know best!</b>
              <ul>
                <li><b>Recent Race</b> — most accurate for target paces.</li>
                <li><b>VO2 Max</b> — great if you wear a Garmin or Apple Watch.</li>
                <li><b>Easy Pace</b> — best for beginners or no-watch runners.</li>
              </ul>
            </HelpTip>
          </span>
          <Seg
            id="setup-anchor"
            label="Pace anchor"
            value={anchor}
            onChange={(v) => setAnchor(v)}
            options={[
              { value: 'race', label: 'Recent Race' },
              { value: 'vo2', label: 'VO2 Max' },
              { value: 'easy', label: 'Easy Pace' },
            ]}
          />
        </div>

        {anchor === 'race' && (
          <div className="field">
            <span className="label-row">
              Recent race result
              <HelpTip id="race" openId={openHelp} setOpenId={setOpenHelp} label="recent race result">
                Use your best <b>5K, 10K, or Half Marathon</b> from the last 3–6 months. Find it in <b>Strava → Profile → Best Efforts</b>, <b>Garmin Connect → Records</b>, or a local Parkrun email.
              </HelpTip>
            </span>
            <div className="race-row">
              <div className="mini-chips">
                {RACE_DISTANCES.map((d) => (
                  <button
                    type="button"
                    key={d.m}
                    aria-pressed={raceDist === d.m}
                    className={`mini-chip${raceDist === d.m ? ' active' : ''}`}
                    onClick={() => {
                      sfx('tap');
                      setRaceDist(d.m);
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <input
                className="input"
                placeholder={raceDist === 21097 ? '1:55:00' : raceDist === 10000 ? '52:00' : '24:30'}
                value={raceTime}
                onChange={(e) => setRaceTime(e.target.value)}
                id="setup-5k"
                aria-invalid={raceBad}
              />
            </div>
            {raceBad && <small className="setup-warn">Use mm:ss (e.g. 24:30) or h:mm:ss (e.g. 1:55:00).</small>}
          </div>
        )}

        {anchor === 'vo2' && (
          <label className="field">
            <span className="label-row">
              Watch VO2 max
              <HelpTip id="vo2" openId={openHelp} setOpenId={setOpenHelp} label="VO2 max">
                <b>Garmin Connect:</b> More → Performance Stats → VO2 Max.<br />
                <b>Apple Health:</b> Browse → Heart → Cardio Fitness.<br />
                Don’t own a watch? Switch to <b>Easy Pace</b> above!
              </HelpTip>
            </span>
            <input className="input" inputMode="decimal" value={vo2} onChange={(e) => setVo2(e.target.value)} id="setup-vo2" />
          </label>
        )}

        {anchor === 'easy' && (
          <label className="field">
            <span className="label-row">
              Conversational easy pace (min/km)
              <HelpTip id="easy" openId={openHelp} setOpenId={setOpenHelp} label="easy pace">
                Your relaxed jog pace where you can speak in <b>full sentences</b> without gasping. Typical range: 5:30–7:30 /km. No watch or race time needed!
              </HelpTip>
            </span>
            <input className="input" placeholder="6:15" value={easy} onChange={(e) => setEasy(e.target.value)} id="setup-easy" aria-invalid={easyBad} />
            {easyBad && <small className="setup-warn">Use m:ss (e.g. 6:15).</small>}
          </label>
        )}

        {/* Current Weekly km */}
        <div className="field">
          <span className="label-row">
            Current weekly distance (km/wk)
            <HelpTip id="weekly" openId={openHelp} setOpenId={setOpenHelp} label="weekly distance">
              Your average km run per week over the past month. Check <b>Garmin Connect → Reports → Running</b> or <b>Strava → Training Log</b>. We use this so your Week 1 long run starts safely!
            </HelpTip>
          </span>
          <div className="race-row">
            <div className="mini-chips">
              {WEEKLY_KM_CHIPS.map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={Number(weeklyKm) === k}
                  className={`mini-chip${Number(weeklyKm) === k ? ' active' : ''}`}
                  onClick={() => {
                    sfx('tap');
                    setWeeklyKm(String(k));
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
            <input className="input" inputMode="numeric" value={weeklyKm} onChange={(e) => setWeeklyKm(e.target.value)} id="setup-weekly-km" />
          </div>
        </div>

        {/* Zone 2 HR + built-in estimator */}
        <div className="field">
          <span className="label-row">
            Zone 2 heart rate (bpm)
            <HelpTip id="z2" openId={openHelp} setOpenId={setOpenHelp} label="Zone 2 heart rate">
              <b>Garmin Connect:</b> Watch → User Profile → Heart Rate Zones (Z2). Or just use the <b>Talk Test</b> (easy enough to chat)!
              <div className="z2-est">
                <span className="eyebrow">Quick Z2 estimator</span>
                <div className="z2-est-row">
                  <input className="input" inputMode="numeric" placeholder="Age" value={estAge} onChange={(e) => setEstAge(e.target.value)} aria-label="Age for HR estimate" />
                  <input className="input" inputMode="numeric" placeholder="or Max HR" value={estMaxHr} onChange={(e) => setEstMaxHr(e.target.value)} aria-label="Max heart rate" />
                  <button type="button" className="btn sm lagoon" onClick={fillZ2} id="setup-z2-fill">
                    Fill Z2
                  </button>
                </div>
                <small className="muted">Uses 65–75% of max HR (208 − 0.7 × age if Max HR is blank).</small>
              </div>
            </HelpTip>
          </span>
          <span className="z2">
            <input className="input" inputMode="numeric" value={z2Low} onChange={(e) => setZ2Low(e.target.value)} id="setup-z2lo" aria-label="Zone 2 low" />
            <span className="muted">–</span>
            <input className="input" inputMode="numeric" value={z2High} onChange={(e) => setZ2High(e.target.value)} id="setup-z2hi" aria-label="Zone 2 high" />
          </span>
          {z2Bad && <small className="setup-warn">Zone 2 low must be below high.</small>}
        </div>

        <div className="cal-preview num">
          <span>
            <b>{goal === 'vo2max' ? 'Intervals' : 'Quality'}</b> {formatPaceRange(preview.rep)}
          </span>
          <span>
            <b>Easy Z2</b> {formatPaceRange(preview.easy)}
          </span>
          {preview.race && (
            <span>
              <b>Goal {goal === 'half' ? 'HM' : 'MP'}</b> {formatPaceRange(preview.race)}
            </span>
          )}
          <span>
            <b>Fitness index</b> {preview.vdot.toFixed(1)}
          </span>
        </div>
      </fieldset>

      {hasProgress && <Switch id="setup-keep" checked={keep} onChange={setKeep} label="Keep completed / skipped logs" hint="Matches by week + session type" />}

      <button className="btn pineapple block setup-go" type="submit" disabled={!valid} id="setup-generate">
        <Pineapple size={22} /> {state.onboarded ? `Update ${weeks}-Week ${meta.short} Plan` : `Create My ${weeks}-Week ${meta.short} Plan`}
      </button>
    </form>
  );
}

export function PlanSetupSheet() {
  const { setupOpen, openSetup } = useUi();
  if (!setupOpen) return null;
  return (
    <Sheet open onClose={() => openSetup(false)} id="setup" tall eyebrow="Plan builder" title="Edit plan & calibration">
      <PlanSetupForm onDone={() => openSetup(false)} />
    </Sheet>
  );
}

export function Onboarding() {
  return (
    <div className="view onboarding">
      <header className="onb-head rise">
        <RunnerAvatar variant="welcome" size="lg" speech="Let’s build your plan! 🤙" />
        <div className="onb-badge">Step 1 · Plan Builder</div>
        <h1>Create Your Running Plan</h1>
        <p>Pick your goal, your running days, and your fitness level — built for VO2 max, Half &amp; Full Marathons, or staying fit. All offline on your phone.</p>
      </header>
      <section className="hud rise onb-card">
        <PlanSetupForm />
      </section>
    </div>
  );
}
