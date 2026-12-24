import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { WaterBar } from '../../components/Water';
import { planWeekOf } from '../../domain/dates';
import { DELOAD_WEEK, PLAN_WEEKS } from '../../domain/plan';
import { CoconutDrink, Trophy } from '../../theme/art';
import { sfx } from '../../theme/sound';

/** Compact 8-week roadmap strip with water progress tubes. */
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
    sfx('tap');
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
          <WaterBar value={pct} height={10} tone={wk === DELOAD_WEEK ? '#ffcc3d' : wk === PLAN_WEEKS ? '#ff7a59' : '#19c3d1'} />
          <span className="rm-label num">
            {wk === PLAN_WEEKS ? (
              <Trophy size={14} />
            ) : wk === DELOAD_WEEK ? (
              <>
                <CoconutDrink size={13} /> DL
              </>
            ) : (
              `W${wk}`
            )}
          </span>
          {paused && <span className="rm-paused" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}
