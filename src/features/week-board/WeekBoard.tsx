import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { GripVertical, Lock, MoreHorizontal, TriangleAlert } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { KindGlyph, StatusChip, kindClass } from '../../components/workoutBits';
import { WEEKDAY_SHORT, dayOfMonth, formatDayMonth, planWeekDates, weekday } from '../../domain/dates';
import { formatKmhRange, formatPaceRange } from '../../domain/pace';
import { holidayFor, type ResolvedWorkout } from '../../domain/resolve';
import { previewMove } from '../../domain/warnings';
import type { ISODate } from '../../domain/types';
import { CoconutDrink, Hammock, Kettlebell } from '../../theme/art';
import { sfx } from '../../theme/sound';
import { useScheduleActions } from './useScheduleActions';

/** Pointer-first collision so dropping inside any day row works reliably on mobile & desktop. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCenter(args);
};

/**
 * Bulletproof drag-and-drop week board:
 *  - Grab the visible grip handle (`[data-drag-handle]`) for INSTANT 0ms drag.
 *  - OR press-and-hold anywhere on an uncompleted workout card (180ms touch / 6px mouse).
 *  - Coconut `…` button sits outside the draggable zone so taps never fight dragging.
 */
export function WeekBoard({ week }: { week: number }) {
  const { state, resolved } = useStore();
  const { placeOn } = useScheduleActions();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overDate, setOverDate] = useState<ISODate | null>(null);
  const justDragged = useRef(false);
  const dates = planWeekDates(state.settings.startDate, week);
  const totalWeeks = state.settings.weeks ?? 8;
  const hasNextWeek = week < totalWeeks;
  const nextDates = hasNextWeek ? planWeekDates(state.settings.startDate, week + 1) : [];

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 12 },
      bypassActivationConstraint: ({ event }) =>
        Boolean((event.target as Element | null)?.closest?.('[data-drag-handle]')),
    }),
    useSensor(KeyboardSensor),
  );

  const active = activeId ? resolved.find((r) => r.workout.id === activeId) : undefined;
  const preview = useMemo(
    () => (activeId && overDate && active?.workout.date !== overDate ? previewMove(resolved, activeId, overDate, state.settings.gymDays) : []),
    [activeId, overDate, resolved, state.settings.gymDays, active],
  );

  const clearJustDragged = () => {
    window.setTimeout(() => {
      justDragged.current = false;
    }, 120);
  };

  const onStart = (e: DragStartEvent) => {
    justDragged.current = true;
    setActiveId(String(e.active.id));
    sfx('pickup');
    navigator.vibrate?.(12);
  };
  const onOver = (e: DragOverEvent) => setOverDate((e.over?.data.current?.date as ISODate | undefined) ?? null);
  const onEnd = (e: DragEndEvent) => {
    const id = String(e.active.id);
    const date = e.over?.data.current?.date as ISODate | undefined;
    if (date && active?.workout.date !== date) {
      const warns = previewMove(resolved, id, date, state.settings.gymDays);
      sfx('drop');
      if (warns.length > 0) sfx('warn');
      placeOn(id, date);
    }
    setActiveId(null);
    setOverDate(null);
    clearJustDragged();
  };
  const onCancel = () => {
    setActiveId(null);
    setOverDate(null);
    clearJustDragged();
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      autoScroll={{ threshold: { x: 0, y: 0.15 } }}
      onDragStart={onStart}
      onDragOver={onOver}
      onDragEnd={onEnd}
      onDragCancel={onCancel}
    >
      <div className={`board${activeId ? ' is-dragging' : ''}`}>
        {dates.map((d) => {
          const dayRuns = resolved.filter((r) => r.workout.date === d);
          const hasOpen = dayRuns.some((r) => r.workout.status !== 'completed' && r.workout.id !== activeId);
          return (
            <DayRow
              key={d}
              date={d}
              warn={overDate === d && preview.length > 0}
              dragging={Boolean(activeId)}
              canSwap={hasOpen}
            >
              {dayRuns.map((r) => (
                <WorkoutCard key={r.workout.id} r={r} wasDragging={() => justDragged.current} />
              ))}
            </DayRow>
          );
        })}
        {hasNextWeek && (
          <div className={`next-rail${activeId ? ' show' : ''}`} aria-label="Drop onto next week">
            <span className="eyebrow">Next week ▸</span>
            <div className="next-cells">
              {nextDates.map((d) => (
                <NextCell key={d} date={d} warn={overDate === d && preview.length > 0} />
              ))}
            </div>
          </div>
        )}
      </div>
      <DragOverlay zIndex={100} dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2,0.8,0.2,1)' }}>
        {active ? (
          <div className="drag-ghost-wrap">
            <CardBody r={active} ghost />
            {preview.length > 0 && (
              <div className="drag-nudge" role="status">
                <TriangleAlert size={14} /> {preview[0]}
              </div>
            )}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function DayRow({
  date,
  warn,
  dragging,
  canSwap,
  children,
}: {
  date: ISODate;
  warn: boolean;
  dragging: boolean;
  canSwap: boolean;
  children: ReactNode;
}) {
  const { state, today } = useStore();
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}`, data: { date } });
  const gym = state.settings.gymDays.includes(weekday(date));
  const hol = holidayFor(date, state.holidays);
  const empty = !children || (Array.isArray(children) && children.length === 0);
  return (
    <section
      ref={setNodeRef}
      className={`day-row${isOver ? ' over' : ''}${warn ? ' warn' : ''}${dragging ? ' drop-ready' : ''}${date === today ? ' is-today' : ''}${date < today ? ' is-past' : ''}`}
      aria-label={`${WEEKDAY_SHORT[weekday(date)]} ${formatDayMonth(date)}`}
      id={`row-${date}`}
    >
      <div className="day-label">
        <span className="dl-dow">{WEEKDAY_SHORT[weekday(date)]}</span>
        <span className="dl-num num">{dayOfMonth(date)}</span>
        {date === today && <span className="dl-today">Today</span>}
      </div>
      <div className="day-slot">
        {(gym || hol) && (
          <div className="day-badges">
            {gym && (
              <span className="chip warn">
                <Kettlebell size={14} /> Gym
              </span>
            )}
            {hol && (
              <span className="chip accent">
                <CoconutDrink size={14} /> {hol.mode === 'break' ? 'Break' : 'Easy only'}
              </span>
            )}
          </div>
        )}
        {isOver && dragging && (
          <span className={`drop-pill${warn ? ' warn' : ''}`}>{canSwap ? 'Drop to swap' : 'Drop here to move'}</span>
        )}
        {empty ? (
          <div className="day-empty">
            <Hammock size={20} /> {dragging && isOver ? 'Move here' : 'Rest · Aloha'}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

function NextCell({ date, warn }: { date: ISODate; warn: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}`, data: { date } });
  return (
    <div ref={setNodeRef} className={`next-cell${isOver ? ' over' : ''}${warn ? ' warn' : ''}`}>
      <span>{WEEKDAY_SHORT[weekday(date)]}</span>
      <span className="num">{dayOfMonth(date)}</span>
    </div>
  );
}

function WorkoutCard({ r, wasDragging }: { r: ResolvedWorkout; wasDragging: () => boolean }) {
  const { warnings } = useStore();
  const { openDetail, openActions } = useUi();
  const canDrag = r.workout.status !== 'completed';
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: r.workout.id, disabled: !canDrag });
  const warns = warnings.get(r.workout.id) ?? [];
  return (
    <article ref={setNodeRef} className={`wcard-wrap${isDragging ? ' dragging' : ''}`}>
      <div className="wcard-row">
        <div
          className={`wcard-draggable${canDrag ? ' can-drag' : ''}`}
          {...(canDrag ? listeners : {})}
          {...(canDrag ? attributes : {})}
          onContextMenu={(e) => {
            if (canDrag) e.preventDefault();
          }}
        >
          {canDrag ? (
            <span className="drag-handle" data-drag-handle="true" aria-hidden="true">
              <GripVertical size={20} />
            </span>
          ) : (
            <span className="drag-handle locked" aria-hidden="true">
              <Lock size={14} />
            </span>
          )}
          <button
            type="button"
            className="wcard-main"
            onClick={() => {
              if (!wasDragging()) openDetail(r.workout.id);
            }}
            id={`card-${r.workout.id}`}
          >
            <CardBody r={r} />
          </button>
        </div>
        <button
          type="button"
          className="icon-btn coco wcard-more"
          onClick={() => openActions(r.workout.id)}
          aria-label={`Actions for ${r.prescription.title}`}
          id={`more-${r.workout.id}`}
        >
          <MoreHorizontal size={18} />
        </button>
      </div>
      {warns.length > 0 && r.effectiveStatus === 'planned' && (
        <p className="wcard-warn">
          <TriangleAlert size={13} /> {warns.join(' · ')}
        </p>
      )}
    </article>
  );
}

function CardBody({ r, ghost }: { r: ResolvedWorkout; ghost?: boolean }) {
  const { state } = useStore();
  const p = r.prescription;
  const muted = r.effectiveStatus === 'skipped' || r.effectiveStatus === 'paused';
  return (
    <div className={`wcard ${kindClass(p.kind)}${muted ? ' is-muted' : ''}${r.effectiveStatus === 'completed' ? ' is-done' : ''}${ghost ? ' ghost' : ''}`}>
      <KindGlyph kind={p.kind} />
      <div className="wcard-text">
        <span className="wcard-title">{p.title}</span>
        <span className="wcard-sub num">
          {p.headline} · {state.prefs.treadmill ? formatKmhRange(p.primaryPace) : formatPaceRange(p.primaryPace)}
        </span>
        <StatusChip r={r} />
      </div>
    </div>
  );
}
