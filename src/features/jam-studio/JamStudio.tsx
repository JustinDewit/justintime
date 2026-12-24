import {
  ArrowDown,
  ArrowUp,
  Circle,
  Minus,
  Music,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
  Undo2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { newId } from '../../domain/ids';
import { Piano as PianoArt, Ukulele as UkuleleArt } from '../../theme/art';
import {
  GROOVE_LABELS,
  KEY_INFO,
  PRESET_TUNES,
  UKE_CHORDS,
  isSoundEnabled,
  liveOut,
  pitchClass,
  playLiveChord,
  playLiveNote,
  playLiveUkeString,
  quantizeBeat,
  scheduleGrooveStep,
  scheduleJamEvent,
  stopWelcomeTune,
  transposeNote,
  unlockAudio,
  type GrooveId,
  type JamEvent,
  type JamInstrument,
  type JamTune,
  type KeyId,
  type PianoTimbre,
} from '../../theme/sound';
import { deleteUserTune, loadSavedTunes, saveUserTune } from './tunesStorage';
import './jam-studio.css';

const KEYS: KeyId[] = ['C', 'G', 'F', 'Am'];
const GROOVES: GrooveId[] = ['off', 'chill', 'bounce', 'surf'];
// White and black keys relative to octave offset (`baseOct`)
const WHITE_KEYS: { pc: string; off: number }[] = [
  { pc: 'C', off: 0 },
  { pc: 'D', off: 0 },
  { pc: 'E', off: 0 },
  { pc: 'F', off: 0 },
  { pc: 'G', off: 0 },
  { pc: 'A', off: 0 },
  { pc: 'B', off: 0 },
  { pc: 'C', off: 1 },
  { pc: 'D', off: 1 },
  { pc: 'E', off: 1 },
];
// Positioned at left edge of white key index (`afterWhite` + 1)
const BLACK_KEYS: { pc: string; off: number; afterWhite: number }[] = [
  { pc: 'C#', off: 0, afterWhite: 0 },
  { pc: 'D#', off: 0, afterWhite: 1 },
  { pc: 'F#', off: 0, afterWhite: 3 },
  { pc: 'G#', off: 0, afterWhite: 4 },
  { pc: 'A#', off: 0, afterWhite: 5 },
  { pc: 'C#', off: 1, afterWhite: 7 },
  { pc: 'D#', off: 1, afterWhite: 8 },
];

// Desktop computer keyboard → semitone offset map
const KB_MAP: Record<string, { pc: string; off: number }> = {
  a: { pc: 'C', off: 0 },
  w: { pc: 'C#', off: 0 },
  s: { pc: 'D', off: 0 },
  e: { pc: 'D#', off: 0 },
  d: { pc: 'E', off: 0 },
  f: { pc: 'F', off: 0 },
  t: { pc: 'F#', off: 0 },
  g: { pc: 'G', off: 0 },
  y: { pc: 'G#', off: 0 },
  h: { pc: 'A', off: 0 },
  u: { pc: 'A#', off: 0 },
  j: { pc: 'B', off: 0 },
  k: { pc: 'C', off: 1 },
  o: { pc: 'C#', off: 1 },
  l: { pc: 'D', off: 1 },
  p: { pc: 'D#', off: 1 },
  ';': { pc: 'E', off: 1 },
};

// Strings displayed top → bottom on the Koa soundhole pad: A (3), E (2), C (1), G (0)
const UKE_STRINGS = [
  { label: 'A', idx: 3 },
  { label: 'E', idx: 2 },
  { label: 'C', idx: 1 },
  { label: 'G', idx: 0 },
];

const LOOKAHEAD_SEC = 0.12;
const SCHED_MS = 25;

export function JamStudio() {
  const { state, setPrefs, notify } = useStore();
  const { jamInstrument, openJam } = useUi();

  if (!jamInstrument) return null;
  return (
    <JamStudioInner
      initialInstrument={jamInstrument}
      soundEnabled={state.prefs.sound}
      onUnmute={() => {
        setPrefs({ sound: true });
        void unlockAudio();
      }}
      onNotify={notify}
      onClose={() => openJam(null)}
    />
  );
}

function JamStudioInner({
  initialInstrument,
  soundEnabled,
  onUnmute,
  onNotify,
  onClose,
}: {
  initialInstrument: 'ukulele' | 'piano';
  soundEnabled: boolean;
  onUnmute: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}) {
  const [inst, setInst] = useState<JamInstrument>(initialInstrument);
  const [ukeMode, setUkeMode] = useState<'chords' | 'melody'>('chords');
  const [timbre, setTimbre] = useState<PianoTimbre>('piano');
  const [pianoOct, setPianoOct] = useState(4); // C4..E5
  const [showScaleDots, setShowScaleDots] = useState(true);
  const [melodyShift, setMelodyShift] = useState(0); // -1 | 0 | 1 octave for melody/steel pads

  // Song state
  const [tuneId, setTuneId] = useState<string>(() => newId());
  const [tuneName, setTuneName] = useState('Maui Jam #1');
  const [musicKey, setMusicKey] = useState<KeyId>('C');
  const [bpm, setBpm] = useState(108);
  const [bars, setBars] = useState<4 | 8>(4);
  const [groove, setGroove] = useState<GrooveId>('chill');
  const [events, setEvents] = useState<JamEvent[]>([]);
  const [activeChord, setActiveChord] = useState<string>(KEY_INFO.C.chords[0]);
  const [muted, setMuted] = useState<Record<JamInstrument, boolean>>({ ukulele: false, piano: false, steel: false });

  // Transport & takes
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [takeId, setTakeId] = useState(1);
  const [playheadFrac, setPlayheadFrac] = useState(0);

  // Saved tunes
  const [savedTunes, setSavedTunes] = useState<JamTune[]>(() => loadSavedTunes());

  // Visual press states
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [pluckedStrings, setPluckedStrings] = useState<Record<number, number>>({});
  const [activePad, setActivePad] = useState<string | null>(null);

  // Refs for accurate lookahead Web Audio loop scheduling
  const playingRef = useRef(false);
  const recordingRef = useRef(false);
  const takeIdRef = useRef(1);
  const eventsRef = useRef<JamEvent[]>(events);
  const bpmRef = useRef(bpm);
  const barsRef = useRef<4 | 8>(bars);
  const grooveRef = useRef<GrooveId>(groove);
  const mutedRef = useRef(muted);
  const loopStartCtxRef = useRef(0);
  const nextStepRef = useRef(0);
  const nextStepTimeRef = useRef(0);
  const schedTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const justRecordedRef = useRef<Map<string, number>>(new Map());
  const pointerLastKeyRef = useRef<Map<number, string>>(new Map());
  const pointerLastStringRef = useRef<Map<number, number>>(new Map());

  eventsRef.current = events;
  bpmRef.current = bpm;
  barsRef.current = bars;
  grooveRef.current = groove;
  mutedRef.current = muted;
  recordingRef.current = recording;
  takeIdRef.current = takeId;

  const keyInfo = useMemo(() => KEY_INFO[musicKey], [musicKey]);
  const totalBeats = bars * 4;

  // Keep activeChord valid when key changes
  useEffect(() => {
    if (!KEY_INFO[musicKey].chords.includes(activeChord)) {
      setActiveChord(KEY_INFO[musicKey].chords[0]);
    }
  }, [musicKey, activeChord]);

  // Stop welcome tune and lock body scroll while Jam Studio is open
  useEffect(() => {
    stopWelcomeTune(0.2);
    void unlockAudio();
    document.documentElement.classList.add('sheet-open');
    return () => {
      document.documentElement.classList.remove('sheet-open');
    };
  }, []);

  const stopTransport = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    setRecording(false);
    recordingRef.current = false;
    setPlayheadFrac(0);
    if (schedTimerRef.current !== null) {
      clearInterval(schedTimerRef.current);
      schedTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => stopTransport, [stopTransport]);

  const startTransport = useCallback(async (fromZero = true) => {
    if (!isSoundEnabled()) {
      onUnmute();
    }
    await unlockAudio();
    const out = liveOut();
    if (!out) return;

    if (schedTimerRef.current !== null) clearInterval(schedTimerRef.current);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    const startAt = out.ctx.currentTime + 0.04;
    if (fromZero || !playingRef.current) {
      loopStartCtxRef.current = startAt;
      nextStepRef.current = 0;
      nextStepTimeRef.current = startAt;
    }
    playingRef.current = true;
    setPlaying(true);

    const tick = () => {
      if (!playingRef.current) return;
      const curOut = liveOut();
      if (!curOut) return;
      const ctxNow = curOut.ctx.currentTime;
      const secPerBeat = 60 / bpmRef.current;
      const stepDur = secPerBeat / 4;
      const stepsPerLoop = barsRef.current * 16;

      while (nextStepTimeRef.current < ctxNow + LOOKAHEAD_SEC) {
        const s = nextStepRef.current % stepsPerLoop;
        const t = nextStepTimeRef.current;
        const beat = s / 4;

        scheduleGrooveStep(curOut, t, grooveRef.current, s % 16);

        const wallNow = performance.now();
        for (const ev of eventsRef.current) {
          if (mutedRef.current[ev.instrument]) continue;
          const evStep = Math.round(ev.beat * 4) % stepsPerLoop;
          if (evStep !== s) continue;
          const recAt = justRecordedRef.current.get(ev.id);
          if (recAt && wallNow - recAt < 220) continue;
          scheduleJamEvent(curOut, t, ev);
        }

        // Advance loop boundary anchor softly when wrapping
        if (s === stepsPerLoop - 1) {
          loopStartCtxRef.current = t + stepDur;
        }
        nextStepRef.current = (s + 1) % stepsPerLoop;
        nextStepTimeRef.current += stepDur;
        void beat;
      }
    };

    tick();
    schedTimerRef.current = window.setInterval(tick, SCHED_MS);

    const drawHead = () => {
      if (!playingRef.current) return;
      const curOut = liveOut();
      if (curOut) {
        const loopSec = barsRef.current * 4 * (60 / bpmRef.current);
        const elapsed = Math.max(0, curOut.ctx.currentTime - loopStartCtxRef.current);
        setPlayheadFrac((elapsed % loopSec) / loopSec);
      }
      rafRef.current = requestAnimationFrame(drawHead);
    };
    rafRef.current = requestAnimationFrame(drawHead);
  }, [onUnmute]);

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      stopTransport();
    } else {
      void startTransport(true);
    }
  }, [startTransport, stopTransport]);

  const toggleRec = useCallback(() => {
    if (recordingRef.current) {
      recordingRef.current = false;
      setRecording(false);
    } else {
      const nextTake = takeIdRef.current + 1;
      takeIdRef.current = nextTake;
      setTakeId(nextTake);
      recordingRef.current = true;
      setRecording(true);
      if (!playingRef.current) {
        void startTransport(true);
      }
    }
  }, [startTransport]);

  // Escape & desktop piano keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          stopTransport();
          onClose();
        }
        return;
      }
      if (e.key === 'Escape') {
        stopTransport();
        onClose();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
        return;
      }
      if (e.repeat) return;
      const k = KB_MAP[e.key.toLowerCase()];
      if (k && (inst === 'piano' || inst === 'steel' || ukeMode === 'melody')) {
        const note = `${k.pc}${Math.max(2, Math.min(6, pianoOct + k.off))}`;
        void triggerNote(inst, note, inst === 'piano' ? timbre : undefined);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inst, ukeMode, pianoOct, timbre, onClose, stopTransport, togglePlay]);

  const recordIfArmed = useCallback(
    (
      partial:
        | Omit<Extract<JamEvent, { kind: 'note' }>, 'id' | 'takeId' | 'beat'>
        | Omit<Extract<JamEvent, { kind: 'chord' }>, 'id' | 'takeId' | 'beat'>,
    ) => {
      if (!recordingRef.current) return;
      const total = barsRef.current * 4;
      const curOut = liveOut();
      let rawBeat = 0;
      if (playingRef.current && curOut) {
        const secPerBeat = 60 / bpmRef.current;
        rawBeat = Math.max(0, (curOut.ctx.currentTime - loopStartCtxRef.current) / secPerBeat);
      } else {
        // Auto-start loop from beat 0 when user hits a note while armed & stopped
        void startTransport(true);
      }
      const id = newId();
      const beat = quantizeBeat(rawBeat, total, 4);
      const ev = { ...partial, id, takeId: takeIdRef.current, beat } as JamEvent;
      justRecordedRef.current.set(id, performance.now());
      setEvents((prev) => [...prev, ev]);
    },
    [startTransport],
  );

  const flashPad = (key: string) => {
    setActivePad(key);
    window.setTimeout(() => setActivePad((cur) => (cur === key ? null : cur)), 170);
  };

  const triggerNote = useCallback(
    async (instrument: JamInstrument, note: string, useTimbre?: PianoTimbre) => {
      setPressedKey(note);
      window.setTimeout(() => setPressedKey((cur) => (cur === note ? null : cur)), 190);
      await playLiveNote(instrument, note, { timbre: useTimbre });
      recordIfArmed({ instrument, timbre: useTimbre, kind: 'note', note });
    },
    [recordIfArmed],
  );

  const triggerChord = useCallback(
    async (instrument: 'ukulele' | 'piano', chord: string, dir: 'down' | 'up' = 'down', useTimbre?: PianoTimbre) => {
      setActiveChord(chord);
      flashPad(`${instrument}-${chord}-${dir}`);
      await playLiveChord(instrument, chord, { dir, timbre: useTimbre });
      recordIfArmed({ instrument, timbre: useTimbre, kind: 'chord', chord, dir });
    },
    [recordIfArmed],
  );

  const triggerString = useCallback(
    async (stringIdx: number) => {
      setPluckedStrings((prev) => ({ ...prev, [stringIdx]: (prev[stringIdx] ?? 0) + 1 }));
      await playLiveUkeString(activeChord, stringIdx);
      const note = UKE_CHORDS[activeChord]?.[stringIdx] ?? 'C4';
      recordIfArmed({ instrument: 'ukulele', kind: 'note', note });
    },
    [activeChord, recordIfArmed],
  );

  // Pointer-slide strum for Ukulele soundhole pad
  const handleStrumPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-uke-str]') as HTMLElement | null;
    if (hit) {
      const idx = Number(hit.dataset.ukeStr);
      pointerLastStringRef.current.set(e.pointerId, idx);
      void triggerString(idx);
    }
  };

  const handleStrumPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerLastStringRef.current.has(e.pointerId)) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-uke-str]') as HTMLElement | null;
    if (!hit) return;
    const idx = Number(hit.dataset.ukeStr);
    if (pointerLastStringRef.current.get(e.pointerId) !== idx) {
      pointerLastStringRef.current.set(e.pointerId, idx);
      void triggerString(idx);
    }
  };

  const handleStrumPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointerLastStringRef.current.delete(e.pointerId);
  };

  // Pointer-slide glissando for Piano keyboard
  const handlePianoPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-note]') as HTMLElement | null;
    if (hit?.dataset.note) {
      pointerLastKeyRef.current.set(e.pointerId, hit.dataset.note);
      void triggerNote('piano', hit.dataset.note, timbre);
    }
  };

  const handlePianoPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerLastKeyRef.current.has(e.pointerId)) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-note]') as HTMLElement | null;
    if (!hit?.dataset.note) return;
    if (pointerLastKeyRef.current.get(e.pointerId) !== hit.dataset.note) {
      pointerLastKeyRef.current.set(e.pointerId, hit.dataset.note);
      void triggerNote('piano', hit.dataset.note, timbre);
    }
  };

  const handlePianoPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointerLastKeyRef.current.delete(e.pointerId);
  };

  const undoTake = () => {
    setEvents((prev) => {
      if (prev.length === 0) return prev;
      const maxTake = Math.max(...prev.map((e) => e.takeId));
      return prev.filter((e) => e.takeId !== maxTake);
    });
  };

  const clearSong = () => {
    setEvents([]);
    setTuneId(newId());
    setTuneName(`Maui Jam #${savedTunes.length + 1}`);
  };

  const loadTune = (t: JamTune) => {
    setTuneId(t.preset ? newId() : t.id);
    setTuneName(t.preset ? `${t.name} Remix` : t.name);
    setMusicKey(t.key);
    setBpm(t.bpm);
    setBars(t.bars);
    setGroove(t.groove);
    setEvents(t.events.map((e) => ({ ...e })));
    setActiveChord(KEY_INFO[t.key].chords[0]);
    const maxTake = t.events.reduce((m, e) => Math.max(m, e.takeId), 1);
    setTakeId(maxTake);
    setMuted({ ukulele: false, piano: false, steel: false });
    void startTransport(true);
  };

  const saveTune = () => {
    const cleanName = tuneName.trim() || `Maui Jam #${savedTunes.length + 1}`;
    const tune: JamTune = {
      id: tuneId,
      name: cleanName,
      key: musicKey,
      bpm,
      bars,
      groove,
      events,
      updatedAt: new Date().toISOString(),
    };
    const next = saveUserTune(tune);
    setSavedTunes(next);
    setTuneName(cleanName);
    onNotify(`Saved "${cleanName}" 🎵`);
  };

  const removeSavedTune = (id: string) => {
    setSavedTunes(deleteUserTune(id));
  };

  const melodyNotes = useMemo(
    () => keyInfo.scale.map((n) => transposeNote(n, melodyShift)),
    [keyInfo.scale, melodyShift],
  );

  const scaleSet = useMemo(() => new Set(keyInfo.pitchClasses), [keyInfo.pitchClasses]);

  const toggleMute = (lane: JamInstrument) => {
    setMuted((m) => ({ ...m, [lane]: !m[lane] }));
  };

  return (
    <div className="jam-root" role="presentation">
      <div className="jam-scrim" onClick={() => { stopTransport(); onClose(); }} />
      <div
        className="jam-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="jam-title"
        id="jam-studio"
      >
        <div className="sheet-grip" aria-hidden="true" />
        <header className="jam-head">
          <div className="jam-head-left">
            {inst === 'ukulele' ? <UkuleleArt size={28} /> : inst === 'piano' ? <PianoArt size={28} /> : <Music size={24} className="jam-pan-ico" />}
            <div>
              <h2 id="jam-title">Maui Jam Studio</h2>
              <span className="eyebrow">Key of {keyInfo.label} · {keyInfo.vibe}</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close Jam Studio"
            id="jam-close"
            onClick={() => {
              stopTransport();
              onClose();
            }}
          >
            <X size={20} />
          </button>
        </header>

        <div className="jam-body">
          {!soundEnabled && (
            <button type="button" className="jam-mute-banner" onClick={onUnmute} id="jam-unmute">
              <VolumeX size={16} /> Sounds are muted — Tap to unmute &amp; jam
            </button>
          )}

          {/* Instrument switcher */}
          <div className="seg jam-inst-seg" role="group" aria-label="Choose instrument">
            <button type="button" aria-pressed={inst === 'ukulele'} onClick={() => setInst('ukulele')} id="jam-tab-ukulele">
              Ukulele
            </button>
            <button type="button" aria-pressed={inst === 'piano'} onClick={() => setInst('piano')} id="jam-tab-piano">
              Piano
            </button>
            <button type="button" aria-pressed={inst === 'steel'} onClick={() => setInst('steel')} id="jam-tab-steel">
              Steel Pan
            </button>
          </div>

          {/* Transport */}
          <div className="jam-transport">
            <button
              type="button"
              className={`btn sm ${playing ? 'coconut' : 'lagoon'}`}
              id="jam-play"
              onClick={togglePlay}
            >
              {playing ? <Square size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
              {playing ? 'Stop' : 'Play'}
            </button>
            <button
              type="button"
              className={`btn sm jam-rec-btn${recording ? ' is-rec' : ''}`}
              id="jam-rec"
              aria-pressed={recording}
              onClick={toggleRec}
            >
              <Circle size={13} fill={recording ? 'currentColor' : 'none'} />
              {recording ? 'Overdub' : 'Rec'}
            </button>
            <button type="button" className="jam-tool-btn" id="jam-undo" onClick={undoTake} disabled={events.length === 0} aria-label="Undo last take" title="Undo take">
              <Undo2 size={16} />
            </button>
            <button type="button" className="jam-tool-btn" id="jam-clear" onClick={clearSong} aria-label="Clear tune" title="Clear">
              <Trash2 size={16} />
            </button>
            <span className="jam-ev-count num" title="Recorded notes/chords">{events.length}</span>
          </div>

          {/* Multi-track Song Roll */}
          <div className="jam-roll" aria-label="Multi-track song roll">
            <div className="jam-roll-labels">
              {(['ukulele', 'piano', 'steel'] as JamInstrument[]).map((lane) => (
                <button
                  type="button"
                  key={lane}
                  className={`lane-pill lane-${lane}${muted[lane] ? ' muted' : ''}`}
                  aria-pressed={!muted[lane]}
                  onClick={() => toggleMute(lane)}
                >
                  {lane === 'ukulele' ? 'Uke' : lane === 'piano' ? 'Keys' : 'Pan'}
                </button>
              ))}
            </div>
            <div className="jam-roll-grid" style={{ gridTemplateColumns: `repeat(${bars}, 1fr)` }}>
              {Array.from({ length: bars }, (_, b) => (
                <div key={b} className="roll-bar">
                  <span>{b + 1}</span>
                </div>
              ))}
              {(['ukulele', 'piano', 'steel'] as JamInstrument[]).map((lane, laneIdx) => (
                <div key={lane} className={`roll-lane lane-row-${laneIdx}`}>
                  {events
                    .filter((ev) => ev.instrument === lane)
                    .map((ev) => {
                      const left = (ev.beat / totalBeats) * 100;
                      const width = Math.max(2.6, ((ev.kind === 'chord' ? 0.9 : 0.45) / totalBeats) * 100);
                      return (
                        <span
                          key={ev.id}
                          className={`roll-dot lane-${lane}${muted[lane] ? ' muted' : ''}`}
                          style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }}
                          title={ev.kind === 'chord' ? ev.chord : ev.note}
                        />
                      );
                    })}
                </div>
              ))}
              {playing && (
                <span className="roll-head" style={{ left: `${playheadFrac * 100}%` }} aria-hidden="true" />
              )}
            </div>
          </div>

          {/* Compact Tune Settings */}
          <div className="jam-settings">
            <div className="jam-chip-group" role="group" aria-label="Musical key">
              {KEYS.map((k) => (
                <button
                  type="button"
                  key={k}
                  className={`jam-chip${musicKey === k ? ' active' : ''}`}
                  aria-pressed={musicKey === k}
                  onClick={() => setMusicKey(k)}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="jam-bpm">
              <button type="button" className="jam-step" aria-label="Slower BPM" onClick={() => setBpm((b) => Math.max(70, b - 4))}>
                <Minus size={13} />
              </button>
              <span className="num">{bpm}</span>
              <button type="button" className="jam-step" aria-label="Faster BPM" onClick={() => setBpm((b) => Math.min(145, b + 4))}>
                <Plus size={13} />
              </button>
            </div>
            <div className="jam-chip-group" role="group" aria-label="Bars">
              {([4, 8] as const).map((b) => (
                <button
                  type="button"
                  key={b}
                  className={`jam-chip${bars === b ? ' active' : ''}`}
                  aria-pressed={bars === b}
                  onClick={() => setBars(b)}
                >
                  {b}b
                </button>
              ))}
            </div>
            <div className="jam-chip-group groove-row" role="group" aria-label="Island groove">
              {GROOVES.map((g) => (
                <button
                  type="button"
                  key={g}
                  className={`jam-chip${groove === g ? ' active' : ''}`}
                  aria-pressed={groove === g}
                  onClick={() => setGroove(g)}
                >
                  {GROOVE_LABELS[g]}
                </button>
              ))}
            </div>
          </div>

          {/* ── INSTRUMENT DECKS ── */}
          {inst === 'ukulele' && (
            <section className="jam-deck">
              <div className="deck-bar">
                <div className="jam-chip-group">
                  <button
                    type="button"
                    className={`jam-chip${ukeMode === 'chords' ? ' active' : ''}`}
                    id="uke-mode-chords"
                    onClick={() => setUkeMode('chords')}
                  >
                    Chords &amp; Strum
                  </button>
                  <button
                    type="button"
                    className={`jam-chip${ukeMode === 'melody' ? ' active' : ''}`}
                    id="uke-mode-melody"
                    onClick={() => setUkeMode('melody')}
                  >
                    Melody Pads
                  </button>
                </div>
                {ukeMode === 'melody' && (
                  <div className="jam-oct">
                    <button type="button" className="jam-step" onClick={() => setMelodyShift((s) => Math.max(-1, s - 1))} aria-label="Octave down">−8</button>
                    <span className="num">{melodyShift === 0 ? 'mid' : melodyShift > 0 ? '+8va' : '−8va'}</span>
                    <button type="button" className="jam-step" onClick={() => setMelodyShift((s) => Math.min(1, s + 1))} aria-label="Octave up">+8</button>
                  </div>
                )}
              </div>

              {ukeMode === 'chords' ? (
                <>
                  <div className="chord-grid" role="group" aria-label="Ukulele chords">
                    {keyInfo.chords.map((c) => (
                      <button
                        type="button"
                        key={c}
                        className={`chord-pad${activeChord === c ? ' selected' : ''}${activePad === `ukulele-${c}-down` ? ' flash' : ''}`}
                        onClick={() => void triggerChord('ukulele', c, 'down')}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="uke-body-row">
                    <div
                      className="uke-pad"
                      role="application"
                      aria-label={`Strum ${activeChord} chord across 4 ukulele strings`}
                      onPointerDown={handleStrumPointerDown}
                      onPointerMove={handleStrumPointerMove}
                      onPointerUp={handleStrumPointerUp}
                      onPointerCancel={handleStrumPointerUp}
                    >
                      <span className="uke-rosette" aria-hidden="true" />
                      <span className="uke-chord-badge">{activeChord}</span>
                      {UKE_STRINGS.map((s) => (
                        <div
                          key={`${s.idx}-${pluckedStrings[s.idx] ?? 0}`}
                          data-uke-str={s.idx}
                          className={`uke-string${pluckedStrings[s.idx] ? ' pluck' : ''}`}
                        >
                          <span className="str-label">{s.label}</span>
                          <span className="str-line" />
                        </div>
                      ))}
                    </div>
                    <div className="uke-strum-btns">
                      <button
                        type="button"
                        className={`btn sm pineapple${activePad === `ukulele-${activeChord}-down` ? ' flash' : ''}`}
                        onClick={() => void triggerChord('ukulele', activeChord, 'down')}
                      >
                        <ArrowDown size={15} /> Down
                      </button>
                      <button
                        type="button"
                        className={`btn sm lagoon${activePad === `ukulele-${activeChord}-up` ? ' flash' : ''}`}
                        onClick={() => void triggerChord('ukulele', activeChord, 'up')}
                      >
                        <ArrowUp size={15} /> Up
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="melody-grid" role="group" aria-label="Ukulele melody pads">
                  {melodyNotes.map((n) => (
                    <button
                      type="button"
                      key={n}
                      className={`melody-pad uke${pressedKey === n ? ' pressed' : ''}`}
                      onPointerDown={() => void triggerNote('ukulele', n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {inst === 'piano' && (
            <section className="jam-deck">
              <div className="deck-bar">
                <div className="jam-chip-group">
                  <button
                    type="button"
                    className={`jam-chip${timbre === 'piano' ? ' active' : ''}`}
                    id="piano-timbre-acoustic"
                    onClick={() => setTimbre('piano')}
                  >
                    Island Piano
                  </button>
                  <button
                    type="button"
                    className={`jam-chip${timbre === 'epiano' ? ' active' : ''}`}
                    id="piano-timbre-epiano"
                    onClick={() => setTimbre('epiano')}
                  >
                    Sunset Rhodes
                  </button>
                </div>
                <div className="jam-oct">
                  <button type="button" className="jam-step" onClick={() => setPianoOct((o) => Math.max(3, o - 1))} aria-label="Lower octave">
                    <Minus size={12} />
                  </button>
                  <span className="num">C{pianoOct}</span>
                  <button type="button" className="jam-step" onClick={() => setPianoOct((o) => Math.min(5, o + 1))} aria-label="Higher octave">
                    <Plus size={12} />
                  </button>
                  <button
                    type="button"
                    className={`jam-chip dot-toggle${showScaleDots ? ' active' : ''}`}
                    aria-pressed={showScaleDots}
                    onClick={() => setShowScaleDots((v) => !v)}
                    title="Highlight scale notes"
                  >
                    ●
                  </button>
                </div>
              </div>

              {/* Left-hand chord strip */}
              <div className="lh-chords" role="group" aria-label="Piano left-hand chords">
                {keyInfo.chords.slice(0, 6).map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={`lh-chord${activeChord === c ? ' selected' : ''}${activePad === `piano-${c}-down` ? ' flash' : ''}`}
                    onClick={() => void triggerChord('piano', c, 'down', timbre)}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {/* Interactive keyboard with slide glissando */}
              <div
                className="piano-kb"
                role="application"
                aria-label="Island piano keyboard"
                onPointerDown={handlePianoPointerDown}
                onPointerMove={handlePianoPointerMove}
                onPointerUp={handlePianoPointerUp}
                onPointerCancel={handlePianoPointerUp}
              >
                <div className="white-keys">
                  {WHITE_KEYS.map((k, idx) => {
                    const note = `${k.pc}${pianoOct + k.off}`;
                    const inScale = showScaleDots && scaleSet.has(pitchClass(note));
                    return (
                      <button
                        type="button"
                        key={`${note}-${idx}`}
                        data-note={note}
                        className={`wkey${pressedKey === note ? ' pressed' : ''}`}
                        aria-label={`Piano key ${note}`}
                      >
                        {inScale && <span className="scale-dot" aria-hidden="true" />}
                        <span className="klabel">{k.pc === 'C' ? note : k.pc}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="black-keys">
                  {BLACK_KEYS.map((k) => {
                    const note = `${k.pc}${pianoOct + k.off}`;
                    const leftPct = ((k.afterWhite + 1) / WHITE_KEYS.length) * 100;
                    const inScale = showScaleDots && scaleSet.has(pitchClass(note));
                    return (
                      <button
                        type="button"
                        key={note}
                        data-note={note}
                        className={`bkey${pressedKey === note ? ' pressed' : ''}`}
                        style={{ left: `${leftPct}%` }}
                        aria-label={`Piano key ${note}`}
                      >
                        {inScale && <span className="scale-dot" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {inst === 'steel' && (
            <section className="jam-deck">
              <div className="deck-bar">
                <span className="eyebrow">Shimmering steel pan · {keyInfo.label}</span>
                <div className="jam-oct">
                  <button type="button" className="jam-step" onClick={() => setMelodyShift((s) => Math.max(-1, s - 1))} aria-label="Octave down">−8</button>
                  <span className="num">{melodyShift === 0 ? 'mid' : melodyShift > 0 ? '+8va' : '−8va'}</span>
                  <button type="button" className="jam-step" onClick={() => setMelodyShift((s) => Math.min(1, s + 1))} aria-label="Octave up">+8</button>
                </div>
              </div>
              <div className="melody-grid" role="group" aria-label="Steel pan pads">
                {melodyNotes.map((n) => (
                  <button
                    type="button"
                    key={n}
                    className={`melody-pad steel${pressedKey === n ? ' pressed' : ''}`}
                    onPointerDown={() => void triggerNote('steel', n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Starter tunes & Saved tunes */}
          <section className="jam-tray">
            <div className="tray-row">
              <span className="eyebrow">Starter tunes</span>
              <div className="tune-scroll wrap">
                {PRESET_TUNES.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    id={t.id}
                    className="tune-chip preset"
                    onClick={() => loadTune(t)}
                  >
                    <Play size={11} fill="currentColor" /> {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="save-row">
              <input
                type="text"
                className="input jam-name-input"
                id="jam-tune-name"
                value={tuneName}
                onChange={(e) => setTuneName(e.target.value)}
                placeholder="Name your tune…"
                aria-label="Tune name"
                maxLength={32}
              />
              <button type="button" className="btn sm pineapple" id="jam-save" onClick={saveTune}>
                <Save size={14} /> Save
              </button>
            </div>

            {savedTunes.length > 0 && (
              <div className="tray-row">
                <span className="eyebrow">Your saved tunes</span>
                <div className="tune-scroll">
                  {savedTunes.map((t) => (
                    <span key={t.id} className="saved-chip-wrap">
                      <button type="button" className="tune-chip saved" onClick={() => loadTune(t)}>
                        <Play size={10} fill="currentColor" /> {t.name}
                      </button>
                      <button
                        type="button"
                        className="tune-del"
                        aria-label={`Delete ${t.name}`}
                        onClick={() => removeSavedTune(t.id)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
