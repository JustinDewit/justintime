import { formatDistance, formatDuration, formatKmhRange, formatPaceRange } from '../../domain/pace';
import type { Prescription, WorkoutStep } from '../../domain/types';

const KIND_LABEL: Record<WorkoutStep['kind'], string> = {
  warmup: 'Warm-up',
  run: 'Work',
  recover: 'Recover',
  cooldown: 'Cool-down',
  steady: 'Steady',
};

function StepRow({ s, treadmill, effortMode }: { s: WorkoutStep; treadmill: boolean; effortMode: boolean }) {
  const amount = s.distanceM ? formatDistance(s.distanceM) : s.durationSec ? formatDuration(s.durationSec) : 'Open';
  return (
    <li className={`step step-${s.kind}`}>
      <span className="step-bar" aria-hidden="true" />
      <div className="step-main">
        <div className="step-top">
          <span className="eyebrow">{KIND_LABEL[s.kind]}</span>
          <span className="num step-amt">{amount}</span>
        </div>
        <div className="step-label">{s.label}</div>
        {s.pace && (
          <div className="step-targets num">
            {effortMode && (s.kind === 'run' || s.kind === 'steady') ? (
              <span className="step-pace">{s.zone ?? 'RPE'} effort</span>
            ) : (
              <span className="step-pace">{formatPaceRange(s.pace)}</span>
            )}
            {treadmill && <span className="step-kmh">{formatKmhRange(s.pace)}</span>}
            {s.hr ? (
              <span className="step-zone">
                {s.zone} · {s.hr.low}–{s.hr.high} bpm
              </span>
            ) : (
              s.zone && <span className="step-zone">{s.zone}</span>
            )}
          </div>
        )}
        <p className="step-cue">{s.cue}</p>
      </div>
    </li>
  );
}

export function StepsTimeline({ p, treadmill, effortMode }: { p: Prescription; treadmill: boolean; effortMode: boolean }) {
  return (
    <ol className="steps">
      {p.blocks.map((b, i) =>
        b.repeat > 1 ? (
          <li key={i} className="step-block">
            <div className="block-head">
              <span className="eyebrow">Main set</span>
              <span className="num block-rep">{b.repeat}×</span>
            </div>
            <ol className="steps nested">
              {b.steps.map((s, j) => (
                <StepRow key={j} s={s} treadmill={treadmill} effortMode={effortMode} />
              ))}
            </ol>
          </li>
        ) : (
          b.steps.map((s, j) => <StepRow key={`${i}-${j}`} s={s} treadmill={treadmill} effortMode={effortMode} />)
        ),
      )}
    </ol>
  );
}
