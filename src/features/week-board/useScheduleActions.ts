import { useStore } from '../../app/store';
import { addDays, formatShort } from '../../domain/dates';
import { moveWorkout, resetToOriginal, restoreWorkout, skipWorkout, swapWorkouts } from '../../domain/schedule';
import type { ISODate } from '../../domain/types';
import { sfx } from '../../theme/sound';

/** Shared schedule actions (drag-drop + action menu) — every one is undoable. */
export function useScheduleActions() {
  const { state, byId, act } = useStore();
  const title = (id: string) => byId.get(id)?.prescription.title.split(' · ')[0] ?? 'Run';

  /** Drop / pick onto a day: swap if another open run is there, else move. */
  const placeOn = (id: string, date: ISODate) => {
    const cur = state.workouts.find((w) => w.id === id);
    if (!cur || cur.date === date || cur.status === 'completed') return;
    const other = state.workouts.find((w) => w.id !== id && w.date === date && w.status !== 'completed');
    if (other) {
      sfx('swap');
      act(`Swapped ${title(id)} ↔ ${title(other.id)}`, (ws, now) => swapWorkouts(ws, id, other.id, now), id);
    } else {
      sfx('move');
      act(`${title(id)} → ${formatShort(date)}`, (ws, now) => moveWorkout(ws, id, date, now), id);
    }
  };

  return {
    placeOn,
    moveTomorrow: (id: string) => {
      const cur = state.workouts.find((w) => w.id === id);
      if (cur) placeOn(id, addDays(cur.date, 1));
    },
    skip: (id: string) => {
      sfx('skip');
      act(`Skipped ${title(id)}`, (ws, now) => skipWorkout(ws, id, now));
    },
    restore: (id: string) => {
      sfx('restore');
      act(`Restored ${title(id)}`, (ws, now) => restoreWorkout(ws, id, now), id);
    },
    resetDate: (id: string) => {
      sfx('move');
      act(`${title(id)} back to original day`, (ws, now) => resetToOriginal(ws, id, now), id);
    },
  };
}
