import { useState } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { RunnerAvatar } from '../../components/RunnerAvatar';
import { Seg } from '../../components/controls';
import { Sheet } from '../../components/Sheet';
import { completeWorkout } from '../../domain/schedule';
import type { Feel } from '../../domain/types';
import { Shaka } from '../../theme/art';
import { sfx } from '../../theme/sound';

/** One-tap completion with optional feedback + actuals. */
export function CompleteSheet() {
  const { completeId, openComplete, openDetail } = useUi();
  const { byId, act } = useStore();
  const r = completeId ? byId.get(completeId) : undefined;
  const [feel, setFeel] = useState<Feel>('right');
  const [km, setKm] = useState('');
  const [min, setMin] = useState('');
  const [hr, setHr] = useState('');
  const [note, setNote] = useState('');
  if (!r) return null;
  const p = r.prescription;
  const num = (s: string) => {
    const n = Number(s.replace(',', '.'));
    return s.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const close = () => {
    openComplete(null);
    setKm('');
    setMin('');
    setHr('');
    setNote('');
    setFeel('right');
  };
  const save = () => {
    const log = {
      completedAt: new Date().toISOString(),
      feel,
      distanceKm: num(km) ?? Math.round(p.totalDistanceM / 100) / 10,
      durationMin: num(min) ?? Math.round(p.totalDurationSec / 60),
      avgHr: num(hr),
      note: note.trim() || undefined,
    };
    sfx('celebrate');
    act(`${p.title.split(' · ')[0]} complete — shaka!`, (ws, now) => completeWorkout(ws, r.workout.id, log, now));
    navigator.vibrate?.([10, 40, 18]);
    close();
    openDetail(null);
  };

  return (
    <Sheet open onClose={close} id="complete" eyebrow="Log it" title={`Complete · ${p.title}`}>
      <div className="complete-form">
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 10 }}>
          <RunnerAvatar variant="celebrate" size="md" speech="Crushed it! 🤙" />
        </div>
        <span className="eyebrow">How did it feel?</span>
        <Seg
          id="feel"
          label="How did it feel"
          value={feel}
          onChange={setFeel}
          options={[
            { value: 'easy', label: 'Too easy' },
            { value: 'right', label: 'Just right' },
            { value: 'hard', label: 'Too hard' },
          ]}
        />
        <div className="complete-grid">
          <label className="field">
            <span>Distance km</span>
            <input className="input" inputMode="decimal" placeholder={(p.totalDistanceM / 1000).toFixed(1)} value={km} onChange={(e) => setKm(e.target.value)} id="c-km" />
          </label>
          <label className="field">
            <span>Duration min</span>
            <input className="input" inputMode="numeric" placeholder={String(Math.round(p.totalDurationSec / 60))} value={min} onChange={(e) => setMin(e.target.value)} id="c-min" />
          </label>
          <label className="field">
            <span>Avg HR</span>
            <input className="input" inputMode="numeric" placeholder="optional" value={hr} onChange={(e) => setHr(e.target.value)} id="c-hr" />
          </label>
        </div>
        <label className="field">
          <span>Note</span>
          <input className="input note-input" maxLength={120} placeholder="One line — e.g. ocean breeze, legs strong" value={note} onChange={(e) => setNote(e.target.value)} id="c-note" />
        </label>
        <button className="btn coconut block" onClick={save} id="c-save">
          <Shaka size={22} /> Mark complete
        </button>
      </div>
    </Sheet>
  );
}
