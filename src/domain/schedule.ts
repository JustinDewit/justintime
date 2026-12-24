import type { CompletionLog, ISODate, Workout } from './types';

/**
 * Pure schedule mutations. Each returns a new array; touched records get a
 * fresh `updatedAt` so a future cloud adapter can last-write-wins merge.
 */

function touch(w: Workout, patch: Partial<Workout>, now: string): Workout {
  return { ...w, ...patch, updatedAt: now };
}

function sortByDate(ws: Workout[]): Workout[] {
  return [...ws].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.slot < b.slot ? -1 : 1));
}

export function moveWorkout(ws: Workout[], id: string, date: ISODate, now: string): Workout[] {
  return sortByDate(ws.map((w) => (w.id === id && w.status !== 'completed' ? touch(w, { date }, now) : w)));
}

export function swapWorkouts(ws: Workout[], idA: string, idB: string, now: string): Workout[] {
  const a = ws.find((w) => w.id === idA);
  const b = ws.find((w) => w.id === idB);
  if (!a || !b || a.status === 'completed' || b.status === 'completed') return ws;
  return sortByDate(
    ws.map((w) => (w.id === idA ? touch(w, { date: b.date }, now) : w.id === idB ? touch(w, { date: a.date }, now) : w)),
  );
}

/** Swap with whatever run is on `date`; plain move if that day is empty. */
export function swapWithDate(ws: Workout[], id: string, date: ISODate, now: string): Workout[] {
  const other = ws.find((w) => w.id !== id && w.date === date && w.status !== 'completed');
  return other ? swapWorkouts(ws, id, other.id, now) : moveWorkout(ws, id, date, now);
}

export function skipWorkout(ws: Workout[], id: string, now: string): Workout[] {
  return ws.map((w) => (w.id === id && w.status === 'planned' ? touch(w, { status: 'skipped' }, now) : w));
}

export function restoreWorkout(ws: Workout[], id: string, now: string): Workout[] {
  return ws.map((w) =>
    w.id === id && w.status !== 'planned' ? touch(w, { status: 'planned', completion: undefined }, now) : w,
  );
}

export function completeWorkout(ws: Workout[], id: string, log: CompletionLog, now: string): Workout[] {
  return ws.map((w) => (w.id === id ? touch(w, { status: 'completed', completion: log }, now) : w));
}

export function resetToOriginal(ws: Workout[], id: string, now: string): Workout[] {
  return sortByDate(ws.map((w) => (w.id === id ? touch(w, { date: w.originalDate }, now) : w)));
}
