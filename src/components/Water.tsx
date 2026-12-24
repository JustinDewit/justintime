import type { CSSProperties } from 'react';

/**
 * Water progress — the island replacement for every progress bar.
 * WaterBar: horizontal glass tube filling with lagoon water (waves + bubbles).
 * WaterColumn: vertical tide gauge (Stats bars).
 * All motion is CSS transforms/background-position → cheap, and frozen in `.lite`.
 */

function pct(v: number): number {
  return Math.round(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)) * 1000) / 10;
}

export function WaterBar({
  value,
  label,
  height = 18,
  className = '',
  tone,
  drainMs,
  id,
}: {
  /** 0..1 */
  value: number;
  /** Accessible label (e.g. "Week 3: 12 of 20 km"). */
  label?: string;
  height?: number;
  className?: string;
  /** Override water colour (defaults to lagoon turquoise). */
  tone?: string;
  /** When set, the bar drains from full to empty over this many ms (Undo timer). */
  drainMs?: number;
  id?: string;
}) {
  const p = pct(value);
  const style = { '--h': `${height}px`, ...(tone ? { '--water': tone } : {}) } as CSSProperties;
  const fillStyle = (drainMs ? { width: '100%', '--drain': `${drainMs}ms` } : { width: `${p}%` }) as CSSProperties;
  return (
    <div
      className={`water-bar${drainMs ? ' drain' : ''} ${className}`}
      style={style}
      role={drainMs ? undefined : 'progressbar'}
      aria-valuemin={drainMs ? undefined : 0}
      aria-valuemax={drainMs ? undefined : 100}
      aria-valuenow={drainMs ? undefined : p}
      aria-label={label}
      aria-hidden={drainMs ? true : undefined}
      id={id}
    >
      <div className="water-fill" style={fillStyle}>
        <span className="water-shimmer" />
        {height >= 14 && (
          <span className="water-bubbles" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      <span className="water-glass" aria-hidden="true" />
    </div>
  );
}

export function WaterColumn({
  value,
  target,
  className = '',
  label,
}: {
  /** Completed fraction of the column height, 0..1 */
  value: number;
  /** Optional target fraction drawn as a dashed tide line, 0..1 */
  target?: number;
  className?: string;
  label?: string;
}) {
  const p = pct(value);
  return (
    <div className={`water-col ${className}`} role="img" aria-label={label}>
      {target !== undefined && <span className="water-col-target" style={{ height: `${pct(target)}%` }} />}
      <div className="water-col-fill" style={{ height: `${p}%` }}>
        {p > 0 && <span className="water-col-wave" />}
      </div>
    </div>
  );
}
