import { ChevronsLeft, ChevronsRight, Pause, Play, Sun, SunDim, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import {
  catchUp,
  flattenSteps,
  gotoStep,
  pauseTimer,
  remainingSec,
  resumeTimer,
  startTimer,
  totalRemainingSec,
  type TimerState,
} from '../../domain/hud';
import { formatDistance, formatDuration, formatKmhRange, formatPaceRange } from '../../domain/pace';
import { RunnerAvatar, type AvatarVariant } from '../../components/RunnerAvatar';
import { WaterBar } from '../../components/Water';
import { KindArt, kindClass } from '../../components/workoutBits';
import { heatDefaultOn } from '../../domain/heat';
import { resolveWorkout } from '../../domain/resolve';
import { Shaka } from '../../theme/art';
import { unlockAudio } from './beep';
import { sfx } from '../../theme/sound';
import { useWakeLock } from './useWakeLock';
import './live-hud.css';

const KIND_BANNER = { warmup: 'Warm-up', run: 'Run', recover: 'Recover', cooldown: 'Cool-down', steady: 'Steady' } as const;

/**
 * Live Step HUD — treadmill companion. All timing derives from Date.now()
 * deltas (domain/hud.ts) so backgrounding the app never drifts intervals.
 */
export function LiveHud() {
  const { hudId, hudHeat, openHud, openComplete } = useUi();
  const { byId, state, setPrefs } = useStore();
  const base = hudId ? byId.get(hudId) : undefined;
  // Same heat rule as Workout Detail (incl. its per-workout toggle) so the HUD shows identical targets.
  const heatOn = hudHeat ?? heatDefaultOn(state.prefs);
  const r = useMemo(
    () =>
      base &&
      resolveWorkout(base.workout, {
        holidays: state.holidays,
        calibration: state.settings.calibration,
        heat: heatOn ? state.prefs.heat : undefined,
      }),
    [base, heatOn, state.holidays, state.settings.calibration, state.prefs.heat],
  );
  const steps = useMemo(() => (r ? flattenSteps(r.prescription) : []), [r]);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [now, setNow] = useState(Date.now());
  const lastPip = useRef<number>(-1);
  const lastIndex = useRef(0);
  const finishedCue = useRef(false);
  const wake = useWakeLock(!!r);
  const beeps = state.prefs.sound;

  useEffect(() => {
    if (!timer) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [timer]);

  // Auto-advance + audio cues, derived from wall-clock time.
  useEffect(() => {
    if (!timer || timer.pausedAt !== null) return;
    const caught = catchUp(timer, steps, now);
    if (caught.index !== timer.index) {
      setTimer(caught);
      return;
    }
    if (caught.index !== lastIndex.current) {
      lastIndex.current = caught.index;
      lastPip.current = -1;
      if (beeps) sfx('stepChange');
      navigator.vibrate?.([60, 60, 60]);
    }
    const rem = Math.ceil(remainingSec(caught, steps[caught.index], now));
    if (rem <= 3 && rem > 0 && rem !== lastPip.current) {
      lastPip.current = rem;
      if (beeps) sfx('countdown');
    }
    if (caught.index === steps.length - 1 && rem <= 0 && !finishedCue.current) {
      finishedCue.current = true;
      if (beeps) sfx('finish');
    }
  }, [now, timer, steps, beeps]);

  if (!r) return null;
  const close = () => {
    openHud(null);
    setTimer(null);
    lastIndex.current = 0;
  };

  const idx = timer?.index ?? 0;
  const step = steps[idx];
  const next = steps[idx + 1];
  const t = Date.now();
  const rem = timer ? remainingSec(timer, step, t) : step.durationSec;
  const finished = !!timer && idx === steps.length - 1 && rem <= 0;
  const progress = step.durationSec ? 1 - rem / step.durationSec : 0;
  const totalLeft = timer ? totalRemainingSec(timer, steps, t) : steps.reduce((s, x) => s + x.durationSec, 0);
  const kind = r.prescription.kind;

  const start = () => {
    unlockAudio();
    lastIndex.current = 0;
    finishedCue.current = false;
    setTimer(startTimer(Date.now()));
    if (beeps) sfx('stepChange');
  };
  const go = (i: number) => {
    if (!timer || i < 0 || i >= steps.length) return;
    lastPip.current = -1;
    setTimer(gotoStep(timer, i, Date.now()));
  };
  const togglePause = () => {
    if (!timer) return;
    sfx(timer.pausedAt === null ? 'pause' : 'resume');
    setTimer(timer.pausedAt === null ? pauseTimer(timer, Date.now()) : resumeTimer(timer, Date.now()));
  };

  return (
    <div className={`hud-screen ${kindClass(kind)} step-${step.kind}${timer?.pausedAt ? ' paused' : ''}`} role="dialog" aria-modal="true" aria-label="Guided workout">
      <header className="hud-top">
        <button className="icon-btn" onClick={close} aria-label="Exit guided view" id="hud-close">
          <X size={24} />
        </button>
        <div className="hud-title">
          <span className="hud-title-row">
            <KindArt kind={kind} size={24} className="sticker" />
            <span className="eyebrow">{r.prescription.title}</span>
          </span>
          <span className={`hud-wake ${wake}`}>
            {wake === 'active' ? <Sun size={12} /> : <SunDim size={12} />}
            {wake === 'active' ? 'Screen awake' : wake === 'unsupported' ? 'Wake lock unsupported — keep screen on manually' : wake === 'denied' ? 'Wake lock blocked' : 'Wake lock idle'}
          </span>
        </div>
        <button className="icon-btn" onClick={() => setPrefs({ sound: !beeps })} aria-label={beeps ? 'Mute sounds' : 'Enable sounds'} id="hud-beeps">
          {beeps ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </button>
      </header>

      <div className="hud-stepcount num">
        STEP {String(idx + 1).padStart(2, '0')}/{String(steps.length).padStart(2, '0')}
        <span className="hud-total">· {formatDuration(totalLeft)} left</span>
      </div>

      <section className="hud-banner-wrap" aria-live="polite">
        <RunnerAvatar
          variant={
            (finished
              ? 'celebrate'
              : step.kind === 'run'
                ? 'speed'
                : step.kind === 'steady' && kind === 'long'
                  ? 'long'
                  : 'easy') satisfies AvatarVariant
          }
          size="md"
        />
        <div className="hud-banner">
          <div className="hud-kind">{finished ? 'Shaka!' : KIND_BANNER[step.kind]}</div>
          {(step.label !== KIND_BANNER[step.kind] || step.repLabel) && (
            <div className="hud-steplabel">
              {step.label}
              {step.repLabel && <span className="num"> · {step.repLabel}</span>}
            </div>
          )}
        </div>
      </section>

      <div className="hud-timer num" aria-label="Time remaining">
        {finished ? '00:00' : formatDuration(rem).padStart(5, '0')}
      </div>
      <div className="hud-progress">
        <WaterBar value={progress} height={22} label="Step progress" />
      </div>
      {step.distanceM && <div className="hud-dist num">{formatDistance(step.distanceM)} · time est. at target speed</div>}

      {step.pace && (
        <div className="hud-targets">
          <div>
            <span className="eyebrow">Pace</span>
            <span className="num hud-big">{formatPaceRange(step.pace).replace(' /km', '')}</span>
            <span className="hud-unit">min/km</span>
          </div>
          <div>
            <span className="eyebrow">Treadmill</span>
            <span className="num hud-big">{formatKmhRange(step.pace).replace(' km/h', '')}</span>
            <span className="hud-unit">km/h</span>
          </div>
        </div>
      )}
      <p className="hud-cue">
        {step.zone && <span className="chip accent">{step.zone}</span>} {step.cue}
      </p>

      <div className="hud-next">
        <span className="eyebrow">Next</span>
        {next ? (
          <span>
            {KIND_BANNER[next.kind]} · {next.label} {next.repLabel ? `(${next.repLabel})` : ''} ·{' '}
            <span className="num">{next.distanceM ? formatDistance(next.distanceM) : formatDuration(next.durationSec)}</span>
          </span>
        ) : (
          <span className="hud-finish">
            Finish <Shaka size={20} />
          </span>
        )}
      </div>

      <footer className="hud-controls">
        {!timer ? (
          <button className="btn pineapple hud-start" onClick={start} id="hud-start">
            <Play size={22} /> Start
          </button>
        ) : finished ? (
          <button
            className="btn coconut hud-start"
            onClick={() => {
              const id = r.workout.id;
              close();
              openComplete(id);
            }}
            id="hud-log"
          >
            <Shaka size={22} /> Log completion
          </button>
        ) : (
          <>
            <button className="hud-ctrl" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous step" id="hud-prev">
              <ChevronsLeft size={30} />
              <span>Prev</span>
            </button>
            <button className="hud-ctrl main" onClick={togglePause} aria-label={timer.pausedAt ? 'Resume' : 'Pause'} id="hud-pause">
              {timer.pausedAt ? <Play size={34} /> : <Pause size={34} />}
              <span>{timer.pausedAt ? 'Resume' : 'Pause'}</span>
            </button>
            <button className="hud-ctrl" onClick={() => go(idx + 1)} disabled={idx >= steps.length - 1} aria-label="Next step" id="hud-next">
              <ChevronsRight size={30} />
              <span>Next</span>
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
