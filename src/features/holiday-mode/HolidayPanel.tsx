import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../app/store';
import { Seg } from '../../components/controls';
import { addDays, compareISO, formatDayMonth, isISODate } from '../../domain/dates';
import { newId } from '../../domain/ids';
import type { HolidayMode } from '../../domain/types';
import { Palm } from '../../theme/art';
import { sfx } from '../../theme/sound';
import './holiday.css';

const MODE_LABEL: Record<HolidayMode, string> = { all: 'All workouts', easy: 'Easy only', break: 'Full break' };

/** Travel / Holiday Mode — date ranges layered over the plan, reversible in one tap. */
export function HolidayPanel() {
  const { state, today, setHolidays, resolved } = useStore();
  const [adding, setAdding] = useState(false);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(addDays(today, 6));
  const [mode, setMode] = useState<HolidayMode>('easy');
  const [label, setLabel] = useState('');
  const valid = isISODate(start) && isISODate(end) && compareISO(start, end) <= 0;

  const affected = (s: string, e: string) => resolved.filter((r) => r.workout.date >= s && r.workout.date <= e).length;

  return (
    <section className="holiday hud" aria-labelledby="holiday-h">
      <div className="section-head">
        <h2 id="holiday-h" className="eyebrow">
          <Palm size={20} /> Travel / Holiday mode
        </h2>
        {!adding && (
          <button className="btn sm lagoon" onClick={() => setAdding(true)} id="holiday-add">
            <Plus size={14} /> Add range
          </button>
        )}
      </div>

      {state.holidays.length === 0 && !adding && <p className="muted small">Mark island trips so Speed/Long runs soften to Easy, or pause entirely without breaking your streak.</p>}

      <ul className="hol-list">
        {state.holidays.map((h) => (
          <li key={h.id} className={`hol-item${h.active ? '' : ' off'}`}>
            <div className="hol-info">
              <strong>{h.label || MODE_LABEL[h.mode]}</strong>
              <span className="num muted small">
                {formatDayMonth(h.start)} → {formatDayMonth(h.end)} · {MODE_LABEL[h.mode]} · {affected(h.start, h.end)} runs
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={h.active}
              className="switch hol-switch"
              aria-label={`${h.active ? 'Disable' : 'Enable'} ${h.label || 'holiday'}`}
              id={`hol-toggle-${h.id}`}
              onClick={() => {
                sfx(!h.active ? 'toggleOn' : 'toggleOff');
                setHolidays(h.active ? 'Holiday off · original plan restored' : 'Holiday on', (hs, now) =>
                  hs.map((x) => (x.id === h.id ? { ...x, active: !x.active, updatedAt: now } : x)),
                );
              }}
            >
              <span className="track" aria-hidden="true" />
            </button>
            <button
              className="icon-btn"
              aria-label="Delete range"
              id={`hol-del-${h.id}`}
              onClick={() => {
                sfx('skip');
                setHolidays('Holiday range removed', (hs) => hs.filter((x) => x.id !== h.id));
              }}
            >
              <Trash2 size={17} />
            </button>
          </li>
        ))}
      </ul>

      {adding && (
        <form
          className="hol-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            sfx('save');
            setHolidays(`${MODE_LABEL[mode]} set for ${affected(start, end)} runs`, (hs, now) => [
              ...hs,
              { id: newId(), updatedAt: now, start, end, mode, label: label.trim() || undefined, active: true },
            ]);
            setAdding(false);
            setLabel('');
          }}
        >
          <div className="hol-dates">
            <label className="field">
              <span>From</span>
              <input className="input" type="date" value={start} onChange={(e) => setStart(e.target.value)} id="hol-start" required />
            </label>
            <label className="field">
              <span>To</span>
              <input className="input" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} id="hol-end" required />
            </label>
          </div>
          <Seg
            id="hol-mode"
            label="Holiday mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'all', label: 'All' },
              { value: 'easy', label: 'Easy only' },
              { value: 'break', label: 'Break' },
            ]}
          />
          <label className="field">
            <span>Label (optional)</span>
            <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Road to Hāna" id="hol-label" maxLength={40} />
          </label>
          {!valid && <p className="small warn-text">End date must be on/after start date.</p>}
          <div className="hol-actions">
            <button type="button" className="btn ghost" onClick={() => setAdding(false)}>
              Cancel
            </button>
            <button type="submit" className="btn pineapple" disabled={!valid} id="hol-save">
              Save range
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
