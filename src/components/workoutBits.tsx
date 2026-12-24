import { Check, Moon, Pause, Plane, Shuffle, SkipForward } from 'lucide-react';
import { formatKmhRange, formatPaceRange } from '../domain/pace';
import type { ResolvedWorkout } from '../domain/resolve';
import type { PaceRange, SessionKind } from '../domain/types';
import { KIND_GLYPH } from '../theme/moods';

export function kindClass(kind: SessionKind | 'rest'): string {
  return `k-${kind}`;
}

export function KindGlyph({ kind, size = 'md' }: { kind: SessionKind | 'rest'; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`glyph glyph-${size} ${kindClass(kind)}`} aria-hidden="true">
      {KIND_GLYPH[kind]}
    </span>
  );
}

/** Primary pace readout: min/km, plus km/h when treadmill mode is on. */
export function PaceReadout({ pace, treadmill, effortMode, zone }: { pace: PaceRange; treadmill: boolean; effortMode?: boolean; zone?: string }) {
  return (
    <span className="pace-readout">
      {effortMode && zone ? (
        <>
          <span className="num pace-main">{zone} effort</span>
          <span className="num pace-sub">≈ {formatPaceRange(pace)}</span>
        </>
      ) : (
        <>
          <span className="num pace-main">{formatPaceRange(pace)}</span>
          {treadmill && <span className="num pace-sub">{formatKmhRange(pace)}</span>}
        </>
      )}
    </span>
  );
}

export function StatusChip({ r }: { r: ResolvedWorkout }) {
  const moved = r.workout.date !== r.workout.originalDate;
  return (
    <span className="status-chips">
      {r.effectiveStatus === 'completed' && (
        <span className="chip ok">
          <Check size={12} /> Done
        </span>
      )}
      {r.effectiveStatus === 'skipped' && (
        <span className="chip">
          <SkipForward size={12} /> Skipped
        </span>
      )}
      {r.effectiveStatus === 'paused' && (
        <span className="chip">
          <Pause size={12} /> Paused
        </span>
      )}
      {r.holiday === 'easy' && (
        <span className="chip accent">
          <Plane size={12} /> Easy only
        </span>
      )}
      {moved && r.effectiveStatus !== 'completed' && (
        <span className="chip">
          <Shuffle size={12} /> Moved
        </span>
      )}
    </span>
  );
}

export function RestGlyph() {
  return <Moon size={18} aria-hidden="true" />;
}
