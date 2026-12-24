import { ArrowRight, CalendarDays, Eye, RotateCcw, SkipForward, Undo2, Repeat2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { Sheet } from '../../components/Sheet';
import { WEEKDAY_SHORT, addDays, dayOfMonth, formatShort, planWeekDates, weekday } from '../../domain/dates';
import { previewMove } from '../../domain/warnings';
import { useScheduleActions } from './useScheduleActions';

/** One-tap action menu for one-handed rescheduling. */
export function ActionMenu() {
  const { actionsId, openActions, openDetail } = useUi();
  const { byId, state, resolved } = useStore();
  const actions = useScheduleActions();
  const [mode, setMode] = useState<'menu' | 'swap'>('menu');
  const r = actionsId ? byId.get(actionsId) : undefined;
  const close = () => {
    openActions(null);
    setMode('menu');
  };
  if (!r) return null;
  const w = r.workout;
  const done = w.status === 'completed';
  const run = (fn: () => void) => {
    fn();
    close();
  };
  const swapDates = [...planWeekDates(state.settings.startDate, w.week), ...planWeekDates(state.settings.startDate, w.week + 1)].filter((d) => d !== w.date);

  return (
    <Sheet open onClose={close} id="actions" eyebrow={formatShort(w.date)} title={r.prescription.title}>
      {mode === 'menu' ? (
        <div className="menu-list">
          {!done && w.status !== 'skipped' && (
            <>
              <button className="menu-item" onClick={() => run(() => actions.moveTomorrow(w.id))} id="act-tomorrow">
                <ArrowRight size={18} /> Move to tomorrow <span className="num muted">{formatShort(addDays(w.date, 1))}</span>
              </button>
              <label className="menu-item" htmlFor="act-pick">
                <CalendarDays size={18} /> Pick date…
                <input
                  id="act-pick"
                  type="date"
                  className="menu-date"
                  defaultValue={w.date}
                  onChange={(e) => e.target.value && run(() => actions.placeOn(w.id, e.target.value))}
                />
              </label>
              <button className="menu-item" onClick={() => setMode('swap')} id="act-swap">
                <Repeat2 size={18} /> Swap with another day
              </button>
              <button className="menu-item" onClick={() => run(() => actions.skip(w.id))} id="act-skip">
                <SkipForward size={18} /> Skip run
              </button>
            </>
          )}
          {w.status === 'skipped' && (
            <button className="menu-item" onClick={() => run(() => actions.restore(w.id))} id="act-restore">
              <RotateCcw size={18} /> Restore skipped
            </button>
          )}
          {done && (
            <button className="menu-item" onClick={() => run(() => actions.restore(w.id))} id="act-undone">
              <Undo2 size={18} /> Mark as not done
            </button>
          )}
          {!done && w.date !== w.originalDate && (
            <button className="menu-item" onClick={() => run(() => actions.resetDate(w.id))} id="act-reset">
              <Undo2 size={18} /> Back to original day <span className="num muted">{formatShort(w.originalDate)}</span>
            </button>
          )}
          <button
            className="menu-item"
            onClick={() => {
              close();
              openDetail(w.id);
            }}
            id="act-open"
          >
            <Eye size={18} /> Open workout
          </button>
        </div>
      ) : (
        <div className="swap-grid">
          <p className="muted small">Tap a day. If another run sits there, they trade places.</p>
          <div className="swap-days">
            {swapDates.map((d) => {
              const there = resolved.find((x) => x.workout.date === d && x.workout.status !== 'completed');
              const warn = previewMove(resolved, w.id, d, state.settings.gymDays)[0];
              return (
                <button key={d} className={`swap-day${warn ? ' warn' : ''}`} onClick={() => run(() => actions.placeOn(w.id, d))} id={`swap-${d}`}>
                  <span className="eyebrow">{WEEKDAY_SHORT[weekday(d)]}</span>
                  <span className="num swap-num">{dayOfMonth(d)}</span>
                  <span className="swap-what">{there ? there.prescription.title.split(' · ')[0] : 'Rest'}</span>
                  {warn && <span className="swap-warn">!</span>}
                </button>
              );
            })}
          </div>
          <button className="btn ghost block" onClick={() => setMode('menu')}>
            Back
          </button>
        </div>
      )}
    </Sheet>
  );
}
