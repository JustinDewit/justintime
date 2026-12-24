import { ChevronLeft, ChevronRight, Info, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { formatDayMonth, planWeekDates, planWeekOf } from '../../domain/dates';
import { PHASE_LABEL, PLAN_GOAL_META, planPhase } from '../../domain/plan';
import { HolidayPanel } from '../holiday-mode/HolidayPanel';
import { Roadmap } from './Roadmap';
import { WeekBoard } from './WeekBoard';
import './week-board.css';

export function PlanView() {
  const { state, today, resolved } = useStore();
  const { planWeek, setPlanWeek, openSetup } = useUi();
  const goal = state.settings.goal ?? 'vo2max';
  const totalWeeks = state.settings.weeks ?? 8;
  const current = Math.min(Math.max(planWeekOf(state.settings.startDate, today), 1), totalWeeks);
  const week = Math.min(Math.max(planWeek ?? current, 1), totalWeeks);
  const phase = planPhase(goal, week, totalWeeks);
  const dates = planWeekDates(state.settings.startDate, week);
  const km = resolved
    .filter((r) => r.workout.week === week && r.effectiveStatus !== 'paused' && r.effectiveStatus !== 'skipped')
    .reduce((s, r) => s + r.prescription.totalDistanceM / 1000, 0);
  const go = (w: number) => setPlanWeek(Math.min(Math.max(w, 1), totalWeeks));

  return (
    <div className="view plan-view">
      <header className="plan-head rise">
        <button className="icon-btn" onClick={() => go(week - 1)} disabled={week <= 1} aria-label="Previous week" id="week-prev">
          <ChevronLeft size={24} />
        </button>
        <div className="plan-title" key={week}>
          <div className="eyebrow">
            {PLAN_GOAL_META[goal].short} · {formatDayMonth(dates[0])} – {formatDayMonth(dates[6])}
          </div>
          <h1>
            Week <span className="num">{week}</span>
            <small className="num">/{totalWeeks}</small>
          </h1>
          <div className="plan-tags">
            <span className={`chip ${phase === 'race' ? 'ok' : phase === 'taper' ? 'warn' : 'accent'}`}>{PHASE_LABEL[phase]}</span>
            {week === current && <span className="chip ok">Current</span>}
            <span className="chip num">{km.toFixed(1)} km</span>
          </div>
        </div>
        <button className="icon-btn" onClick={() => go(week + 1)} disabled={week >= totalWeeks} aria-label="Next week" id="week-next">
          <ChevronRight size={24} />
        </button>
      </header>

      <Roadmap activeWeek={week} onPick={go} />

      <p className="board-hint">
        <Info size={13} /> Drag the grip handle (or hold any card) to move or swap days · ⋯ for quick moves
      </p>

      <WeekBoard week={week} key={week} />

      <HolidayPanel />

      <button className="btn block" onClick={() => openSetup(true)} id="open-setup">
        <SlidersHorizontal size={16} /> Edit plan &amp; calibration
      </button>
    </div>
  );
}
