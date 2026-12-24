import { Flag } from 'lucide-react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { planWeekOf } from '../../domain/dates';
import { DELOAD_WEEK, PLAN_WEEKS } from '../../domain/plan';

/** Compact 8-week roadmap strip. Tap a segment to jump to that week's board. */
export function Roadmap({ activeWeek, onPick }: { activeWeek: number; onPick?: (w: number) => void }) {
  const { state, resolved, today } = useStore();
  const { setTab, setPlanWeek } = useUi();
  const todayWeek = planWeekOf(state.settings.startDate, today);
  const weeks = Array.from({ length: PLAN_WEEKS }, (_, i) => {
    const wk = i + 1;
    const rs = resolved.filter((r) => r.workout.week === wk);
    const done = rs.filter((r) => r.effectiveStatus === 'completed').length;
    const counted = rs.filter((r) => r.effectiveStatus !== 'paused').length || 1;
    return { wk, pct: done / counted, paused: rs.some((r) => r.effectiveStatus === 'paused') };
  });
  const pick = (w: number) => {
    if (onPick) onPick(w);
    else {
      setPlanWeek(w);
      setTab('plan');
    }
  };
  return (
    <nav className="roadmap" aria-label="8-week roadmap">
      {weeks.map(({ wk, pct, paused }) => (
        <button
          key={wk}
          className={`rm-seg${wk === activeWeek ? ' active' : ''}${wk === todayWeek ? ' now' : ''}${wk < todayWeek ? ' past' : ''}`}
          onClick={() => pick(wk)}
          aria-label={`Week ${wk}${wk === DELOAD_WEEK ? ', deload' : ''}${wk === PLAN_WEEKS ? ', test week' : ''}`}
          aria-current={wk === activeWeek ? 'true' : undefined}
          id={`roadmap-w${wk}`}
        >
          <span className="rm-bar">
            <span className="rm-fill" style={{ transform: `scaleX(${pct})` }} />
          </span>
          <span className="rm-label num">
            {wk === PLAN_WEEKS ? <Flag size={11} /> : wk === DELOAD_WEEK ? 'DL' : `W${wk}`}
          </span>
          {paused && <span className="rm-paused" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}
