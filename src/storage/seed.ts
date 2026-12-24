import { addDays, mondayOf, todayISO } from '../domain/dates';
import { createInitialState, defaultSettings } from '../domain/defaults';
import { newId, nowIso } from '../domain/ids';
import { completeWorkout, moveWorkout, skipWorkout } from '../domain/schedule';
import type { AppState, Feel, Workout } from '../domain/types';

/**
 * Developer seeder: a plan whose Week 4 contains *today*, with completed,
 * skipped, rescheduled and holiday-paused runs — handy for screenshots/QA.
 */
export function seedDemoWeek4(today = todayISO()): AppState {
  const settings = { ...defaultSettings(today), startDate: addDays(mondayOf(today), -21), gymDays: [2 as const] };
  const base = createInitialState(settings, true);
  const now = nowIso();
  let ws: Workout[] = base.workouts;
  const by = (week: number, slot: Workout['slot']) => ws.find((w) => w.week === week && w.slot === slot)!;
  const done = (w: Workout, feel: Feel, extra: Partial<{ avgHr: number; note: string }> = {}) => {
    ws = completeWorkout(
      ws,
      w.id,
      {
        completedAt: `${w.date}T07:30:00.000Z`,
        feel,
        distanceKm: Math.round(w.prescription.totalDistanceM / 100) / 10,
        durationMin: Math.round(w.prescription.totalDurationSec / 60),
        ...extra,
      },
      now,
    );
  };

  // Week 1 — clean sweep.
  done(by(1, 'speed'), 'right', { avgHr: 168, note: 'Felt smooth, legs fresh' });
  done(by(1, 'easy'), 'right', { avgHr: 157 });
  done(by(1, 'long'), 'right', { avgHr: 159 });

  // Week 2 — speed done, then a mid-week trip (Full break holiday).
  done(by(2, 'speed'), 'hard', { avgHr: 174, note: 'Hot hotel gym' });
  const trip = {
    id: newId(),
    updatedAt: now,
    start: addDays(by(2, 'speed').date, 1),
    end: addDays(by(2, 'speed').date, 6),
    mode: 'break' as const,
    label: 'Lisbon work trip',
    active: true,
  };

  // Week 3 — speed hard again (triggers adaptation suggestion), easy skipped,
  // long run rescheduled +1 day and completed.
  done(by(3, 'speed'), 'hard', { avgHr: 176, note: 'Last 2 reps fell apart' });
  ws = skipWorkout(ws, by(3, 'easy').id, now);
  ws = moveWorkout(ws, by(3, 'long').id, addDays(by(3, 'long').date, 1), now);
  done(by(3, 'long'), 'right', { avgHr: 160 });

  // Week 4 — complete anything already past; pull the next open run onto today.
  for (const w of ws.filter((x) => x.week === 4 && x.date < today && x.status === 'planned')) done(w, 'right');
  if (!ws.some((w) => w.date === today)) {
    const next = ws.find((w) => w.week === 4 && w.status === 'planned' && w.date > today);
    if (next) ws = moveWorkout(ws, next.id, today, now);
  }

  // Upcoming Easy-only holiday in week 6 to demo the transform.
  const w6 = by(6, 'speed').date;
  const beach = { id: newId(), updatedAt: now, start: w6, end: addDays(w6, 6), mode: 'easy' as const, label: 'Beach week', active: true };

  return { ...base, workouts: ws, holidays: [trip, beach] };
}
