import { CheckCircle2, MoreHorizontal, Play, Shuffle, TriangleAlert, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { Seg } from '../../components/controls';
import { RunnerAvatar } from '../../components/RunnerAvatar';
import { Sheet } from '../../components/Sheet';
import { PaceReadout, StatusChip, kindClass } from '../../components/workoutBits';
import { formatShort } from '../../domain/dates';
import { heatDefaultOn, heatSlowdown } from '../../domain/heat';
import { formatDistance, formatDuration } from '../../domain/pace';
import { resolveWorkout } from '../../domain/resolve';
import { CoconutDrink, Hibiscus } from '../../theme/art';
import { GarminPanel } from './GarminPanel';
import { HeatAdjuster } from './HeatAdjuster';
import { StepsTimeline } from './StepsTimeline';
import { useScheduleActions } from '../week-board/useScheduleActions';
import './workout-detail.css';

const FEEL_LABEL = { easy: 'Too easy', right: 'Just right', hard: 'Too hard' } as const;

export function WorkoutDetail() {
  const { detailId, openDetail, openHud, openComplete, openActions } = useUi();
  const { state, byId, warnings, setPrefs } = useStore();
  const { restore } = useScheduleActions();
  const [heatOn, setHeatOn] = useState<boolean | null>(null);
  const base = detailId ? byId.get(detailId) : undefined;
  if (!base) return null;

  const heatEnabled = heatOn ?? heatDefaultOn(state.prefs);
  const r = resolveWorkout(base.workout, {
    holidays: state.holidays,
    calibration: state.settings.calibration,
    heat: heatEnabled ? state.prefs.heat : undefined,
  });
  const p = r.prescription;
  const w = r.workout;
  const effort = heatEnabled && heatSlowdown(state.prefs.heat).effortMode;
  const warn = warnings.get(w.id) ?? [];
  const treadmill = state.prefs.treadmill;
  const muted = r.effectiveStatus === 'skipped' || r.effectiveStatus === 'paused';
  const avatarVariant =
    r.effectiveStatus === 'completed' ? 'celebrate' : r.effectiveStatus === 'paused' ? 'rest' : p.kind === 'test' ? 'speed' : p.kind;
  const close = () => {
    openDetail(null);
    setHeatOn(null);
  };

  return (
    <Sheet open onClose={close} id="detail" tall eyebrow={`${formatShort(w.date)} · Week ${w.week}`} title={p.title}>
      <div className={`detail ${kindClass(p.kind)}`}>
        <div className="detail-hero">
          <RunnerAvatar variant={avatarVariant} size="md" />
          <div className="detail-hero-text">
            <div className={`detail-metric num${muted ? ' is-muted' : ''}`}>{p.headline}</div>
            <div className="num muted small">
              ≈ {formatDistance(p.totalDistanceM)} · {formatDuration(p.totalDurationSec)}
            </div>
          </div>
          <StatusChip r={r} />
        </div>

        {r.holiday === 'easy' && (
          <p className="detail-flag">
            <CoconutDrink size={18} /> Holiday mode: converted to an easy Zone 2 run. Turn the range off to restore the original.
          </p>
        )}
        {r.effectiveStatus === 'paused' && (
          <p className="detail-flag">
            <CoconutDrink size={18} /> Paused by a Full-break holiday — doesn’t count against your streak.
          </p>
        )}
        {w.date !== w.originalDate && (
          <p className="detail-flag">
            <Shuffle size={15} /> Moved from {formatShort(w.originalDate)}
          </p>
        )}
        {warn.map((x) => (
          <p key={x} className="detail-flag warn">
            <TriangleAlert size={15} /> {x}
          </p>
        ))}

        <Seg
          id="mode-seg"
          label="Road or treadmill"
          value={treadmill ? 'treadmill' : 'road'}
          onChange={(v) => setPrefs({ treadmill: v === 'treadmill' })}
          options={[
            { value: 'road', label: 'Road · min/km' },
            { value: 'treadmill', label: 'Treadmill · km/h' },
          ]}
        />

        <div className="detail-targets hud sm">
          <div>
            <span className="eyebrow">Target pace</span>
            <PaceReadout pace={p.primaryPace} treadmill={treadmill} effortMode={effort} zone={p.zone} />
          </div>
          <div>
            <span className="eyebrow">Heart rate</span>
            <span className="num detail-hr">
              {p.zone}
              {p.hr ? ` · ${p.hr.low}–${p.hr.high} bpm` : ''}
            </span>
          </div>
          <div className="detail-effort">
            <span className="eyebrow">Effort</span>
            <span>{p.effort}</span>
          </div>
        </div>

        <HeatAdjuster enabled={heatEnabled} onToggle={setHeatOn} />

        <StepsTimeline p={p} treadmill={treadmill} effortMode={effort} />

        <blockquote className="detail-why">
          <span className="eyebrow">
            <Hibiscus size={15} /> Why this workout works
          </span>
          {p.why}
        </blockquote>

        {w.completion && (
          <div className="detail-log hud sm">
            <span className="eyebrow">Your log</span>
            <div className="log-grid num">
              {w.completion.feel && <span>{FEEL_LABEL[w.completion.feel]}</span>}
              {w.completion.distanceKm != null && <span>{w.completion.distanceKm} km</span>}
              {w.completion.durationMin != null && <span>{w.completion.durationMin} min</span>}
              {w.completion.avgHr != null && <span>{w.completion.avgHr} bpm</span>}
            </div>
            {w.completion.note && <p className="log-note">“{w.completion.note}”</p>}
          </div>
        )}

        <div className="detail-actions">
          {r.effectiveStatus === 'completed' ? (
            <button className="btn block" onClick={() => restore(w.id)} id="detail-undone">
              <Undo2 size={16} /> Mark not done
            </button>
          ) : (
            <>
              <button className="btn pineapple" onClick={() => openHud(w.id, heatEnabled)} disabled={muted} id="detail-start">
                <Play size={16} /> Guided view
              </button>
              <button className="btn coconut" onClick={() => openComplete(w.id)} disabled={muted} id="detail-complete">
                <CheckCircle2 size={16} /> Complete
              </button>
            </>
          )}
          <button className="icon-btn coco" onClick={() => openActions(w.id)} aria-label="Reschedule actions" id="detail-more">
            <MoreHorizontal size={18} />
          </button>
        </div>

        <GarminPanel r={r} p={p} />
      </div>
    </Sheet>
  );
}
