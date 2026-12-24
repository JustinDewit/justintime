import { useEffect, useRef } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { WaterBar } from '../../components/Water';
import { planWeekOf } from '../../domain/dates';
import { isDeloadWeek, isRaceWeek } from '../../domain/plan';
import { CoconutDrink, Trophy } from '../../theme/art';
import { sfx } from '../../theme/sound';

/** Compact or horizontally scrollable multi-week roadmap strip with water progress tubes. */
export function Roadmap({ activeWeek, onPick }: { activeWeek: number; onPick?: (w: number) => void }) {
  const { state, resolved, today } = useStore();
  const { setTab, setPlanWeek } = useUi();
  const navRef = useRef<HTMLElement>(null);
  const goal = state.settings.goal ?? 'vo2max';
  const totalWeeks = state.settings.weeks ?? 8;
  const todayWeek = planWeekOf(state.settings.startDate, today);
  const scrollable = totalWeeks > 8;

  const weeks = Array.from({ length: totalWeeks }, (_, i) => {
    const wk = i + 1;
    const rs = resolved.filter((r) => r.workout.week === wk);
    const done = rs.filter((r) => r.effectiveStatus === 'completed').length;
    const counted = rs.filter((r) => r.effectiveStatus !== 'paused').length || 1;
    return {
      wk,
      pct: done / counted,
      paused: rs.some((r) => r.effectiveStatus === 'paused'),
      deload: isDeloadWeek(goal, wk, totalWeeks),
      race: isRaceWeek(goal, wk, totalWeeks),
    };
  });

  useEffect(() => {
    if (!scrollable || !navRef.current) return;
    const el = navRef.current.querySelector(`#roadmap-w${activeWeek}`) as HTMLElement | null;
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeWeek, scrollable]);

  const pick = (w: number) => {
    sfx('tap');
    if (onPick) onPick(w);
    else {
      setPlanWeek(w);
      setTab('plan');
    }
  };

  return (
    <nav ref={navRef} className={`roadmap${scrollable ? ' is-scroll' : ''}`} aria-label={`${totalWeeks}-week roadmap`}>
      {weeks.map(({ wk, pct, paused, deload, race }) => (
        <button
          key={wk}
          className={`rm-seg${wk === activeWeek ? ' active' : ''}${wk === todayWeek ? ' now' : ''}${wk < todayWeek ? ' past' : ''}`}
          onClick={() => pick(wk)}
          aria-label={`Week ${wk}${deload ? ', deload' : ''}${race ? ', race week' : ''}`}
          aria-current={wk === activeWeek ? 'true' : undefined}
          id={`roadmap-w${wk}`}
        >
          <WaterBar value={pct} height={10} tone={deload ? '#ffcc3d' : race ? '#ff7a59' : '#19c3d1'} />
          <span className="rm-label num">
            {race ? (
              <Trophy size={14} />
            ) : deload ? (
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
