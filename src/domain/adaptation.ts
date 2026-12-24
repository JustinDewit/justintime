import type { ISODate, Workout } from './types';

/**
 * Adaptation rule: if the last two completed Speed sessions were both rated
 * Too Hard (or both Too Easy), suggest nudging upcoming Speed paces by ±4 s/km.
 * The user must confirm; nothing is applied automatically.
 */

export const ADAPT_STEP_SEC = 4;

export interface AdaptationSuggestion {
  id: string;
  deltaSec: number; // + slower, − faster
  message: string;
  affected: number;
}

export function adaptationSuggestion(ws: Workout[], dismissed: string[], today: ISODate): AdaptationSuggestion | null {
  const rated = ws
    .filter((w) => w.slot === 'speed' && w.status === 'completed' && w.completion?.feel)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (rated.length < 2) return null;
  const [a, b] = rated.slice(-2);
  const fa = a.completion?.feel;
  const fb = b.completion?.feel;
  if (fa !== fb || fa === 'right') return null;
  const id = `adapt:${a.id}:${b.id}`;
  if (dismissed.includes(id)) return null;
  const affected = ws.filter((w) => w.slot === 'speed' && w.status === 'planned' && w.date >= today).length;
  if (!affected) return null;
  const deltaSec = fa === 'hard' ? ADAPT_STEP_SEC : -ADAPT_STEP_SEC;
  const message =
    fa === 'hard'
      ? `Last two Speed runs felt Too Hard. Ease upcoming rep paces by ${ADAPT_STEP_SEC} s/km?`
      : `Last two Speed runs felt Too Easy. Sharpen upcoming rep paces by ${ADAPT_STEP_SEC} s/km?`;
  return { id, deltaSec, message, affected };
}

export function applyAdaptation(ws: Workout[], deltaSec: number, today: ISODate, now: string): Workout[] {
  return ws.map((w) =>
    w.slot === 'speed' && w.status === 'planned' && w.date >= today
      ? { ...w, paceOffsetSec: w.paceOffsetSec + deltaSec, updatedAt: now }
      : w,
  );
}
