import { Check, Pause, Shuffle, SkipForward } from 'lucide-react';
import { formatKmhRange, formatPaceRange } from '../domain/pace';
import type { ResolvedWorkout } from '../domain/resolve';
import type { PaceRange, SessionKind } from '../domain/types';
import { CoconutDrink, Hammock, Honu, Jeep, Surfboard, Trophy } from '../theme/art';

export function kindClass(kind: SessionKind | 'rest'): string {
  return `k-${kind}`;
}

export function KindArt({ kind, size = 36, className = 'sticker' }: { kind: SessionKind | 'rest'; size?: number; className?: string }) {
  switch (kind) {
    case 'speed':
      return <Surfboard size={size} className={className} />;
    case 'easy':
      return <Honu size={size} className={className} />;
    case 'long':
      return <Jeep size={size} className={className} />;
    case 'test':
      return <Trophy size={size} className={className} />;
    case 'rest':
      return <Hammock size={size} className={className} />;
  }
}

const GLYPH_PX = { sm: 22, md: 34, lg: 50 } as const;

export function KindGlyph({ kind, size = 'md' }: { kind: SessionKind | 'rest'; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`glyph glyph-${size} ${kindClass(kind)}`} aria-hidden="true">
      <KindArt kind={kind} size={GLYPH_PX[size]} className={size === 'sm' ? '' : 'sticker'} />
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
          <Check size={13} /> Done
        </span>
      )}
      {r.effectiveStatus === 'skipped' && (
        <span className="chip">
          <SkipForward size={13} /> Skipped
        </span>
      )}
      {r.effectiveStatus === 'paused' && (
        <span className="chip">
          <Pause size={13} /> Paused
        </span>
      )}
      {r.holiday === 'easy' && (
        <span className="chip accent">
          <CoconutDrink size={14} /> Easy only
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
  return <Hammock size={22} aria-hidden="true" />;
}
