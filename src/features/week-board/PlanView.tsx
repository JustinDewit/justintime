import { ChevronLeft, ChevronRight, Info, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { formatDayMonth, planWeekDates, planWeekOf } from '../../domain/dates';
import { DELOAD_WEEK, PLAN_WEEKS } from '../../domain/plan';
import { HolidayPanel } from '../holiday-mode/HolidayPanel';
import { Roadmap } from './Roadmap';
import { WeekBoard } from './WeekBoard';
import './week-board.css';

export function PlanView() {
  const { state, today, resolved } = useStore();
  const { planWeek, setPlanWeek, openSetup } = useUi();
  const current = Math.min(Math.max(planWeekOf(state.settings.startDate, today), 1), PLAN_WEEKS);
  const week = planWeek ?? current;
  const dates = planWeekDates(state.settings.startDate, week);
  const km = resolved
    .filter((r) => r.workout.week === week && r.effectiveStatus !== 'paused' && r.effectiveStatus !== 'skipped')
    .reduce((s, r) => s + r.prescription.totalDistanceM / 1000, 0);
  const go = (w: number) => setPlanWeek(Math.min(Math.max(w, 1), PLAN_WEEKS));

  return (
    <div className="view plan-view">
      <header className="plan-head rise">
        <button className="icon-btn" onClick={() => go(week - 1)} disabled={week <= 1} aria-label="Previous week" id="week-prev">
          <ChevronLeft size={24} />
        </button>
        <div className="plan-title" key={week}>
          <div className="eyebrow">
            {formatDayMonth(dates[0])} – {formatDayMonth(dates[6])}
          </div>
          <h1>
            Week <span className="num">{week}</span>
            <small className="num">/{PLAN_WEEKS}</small>
          </h1>
          <div className="plan-tags">
            {week === DELOAD_WEEK && <span className="chip accent">Deload</span>}
            {week === PLAN_WEEKS && <span className="chip accent">Test + taper</span>}
            {week === current && <span className="chip ok">Current</span>}
            <span className="chip num">{km.toFixed(1)} km</span>
          </div>
        </div>
        <button className="icon-btn" onClick={() => go(week + 1)} disabled={week >= PLAN_WEEKS} aria-label="Next week" id="week-next">
          <ChevronRight size={24} />
        </button>
      </header>

      <Roadmap activeWeek={week} onPick={go} />

      <p className="board-hint">
        <Info size={13} /> Hold the grip to drag · drop on a booked day to swap · ⋯ for quick moves
      </p>

      <WeekBoard week={week} key={week} />

      <HolidayPanel />

      <button className="btn block" onClick={() => openSetup(true)} id="open-setup">
        <SlidersHorizontal size={16} /> Edit plan & calibration
      </button>
    </div>
  );
}
