import { isSoundEnabled, liveOut, unlockAudio } from './engine';
import { bonk, epiano, hz, ipu, mallet, piano, pluck, shaker, strum, ukeBody, wave, type Out } from './synth';

/**
 * Pure music theory, preset island tunes, and Web Audio scheduling for Maui Jam Studio.
 * No React or DOM imports — unit-testable with a stub AudioContext.
 */

export type JamInstrument = 'ukulele' | 'piano' | 'steel';
export type PianoTimbre = 'piano' | 'epiano';
export type KeyId = 'C' | 'G' | 'F' | 'Am';
export type GrooveId = 'off' | 'chill' | 'bounce' | 'surf';

export type JamEvent =
  | {
      id: string;
      takeId: number;
      beat: number;
      instrument: JamInstrument;
      timbre?: PianoTimbre;
      kind: 'note';
      note: string;
      dur?: number;
    }
  | {
      id: string;
      takeId: number;
      beat: number;
      instrument: JamInstrument;
      timbre?: PianoTimbre;
      kind: 'chord';
      chord: string;
      dir?: 'down' | 'up';
      dur?: number;
    };

export interface JamTune {
  id: string;
  name: string;
  key: KeyId;
  bpm: number;
  bars: 4 | 8;
  groove: GrooveId;
  events: JamEvent[];
  updatedAt: string;
  preset?: boolean;
}

/** Standard high-G ukulele voicings in physical string order (G C E A). */
export const UKE_CHORDS: Record<string, string[]> = {
  C: ['G4', 'C4', 'E4', 'C5'],
  Cmaj7: ['G4', 'C4', 'E4', 'B4'],
  C7: ['G4', 'C4', 'E4', 'Bb4'],
  Dm: ['A4', 'D4', 'F4', 'A4'],
  D: ['A4', 'D4', 'F#4', 'A4'],
  D7: ['A4', 'D4', 'F#4', 'C5'],
  Em: ['G4', 'E4', 'G4', 'B4'],
  E7: ['G#4', 'D4', 'E4', 'B4'],
  F: ['A4', 'C4', 'F4', 'A4'],
  Fmaj7: ['A4', 'E4', 'F4', 'C5'],
  G: ['G4', 'D4', 'G4', 'B4'],
  G7: ['G4', 'D4', 'F4', 'B4'],
  Gm: ['G4', 'D4', 'G4', 'Bb4'],
  Am: ['A4', 'C4', 'E4', 'A4'],
  Bm: ['B4', 'D4', 'F#4', 'B4'],
  Bb: ['Bb4', 'D4', 'F4', 'Bb4'],
  Bbmaj7: ['A4', 'D4', 'F4', 'Bb4'],
};

/** Warm left-hand island piano chord voicings. */
export const PIANO_CHORDS: Record<string, string[]> = {
  C: ['C3', 'G3', 'C4', 'E4'],
  Cmaj7: ['C3', 'G3', 'B3', 'E4'],
  C7: ['C3', 'G3', 'Bb3', 'E4'],
  Dm: ['D3', 'A3', 'D4', 'F4'],
  D: ['D3', 'A3', 'D4', 'F#4'],
  D7: ['D3', 'A3', 'C4', 'F#4'],
  Em: ['E3', 'B3', 'E4', 'G4'],
  E7: ['E3', 'B3', 'D4', 'G#4'],
  F: ['F3', 'C4', 'F4', 'A4'],
  Fmaj7: ['F3', 'C4', 'E4', 'A4'],
  G: ['G3', 'D4', 'G4', 'B4'],
  G7: ['G3', 'B3', 'F4', 'G4'],
  Gm: ['G3', 'D4', 'G4', 'Bb4'],
  Am: ['A3', 'E4', 'A4', 'C5'],
  Bm: ['B3', 'F#4', 'B4', 'D5'],
  Bb: ['Bb2', 'F3', 'Bb3', 'D4'],
  Bbmaj7: ['Bb2', 'F3', 'A3', 'D4'],
};

export interface KeyMeta {
  label: string;
  vibe: string;
  /** 8 diatonic/color chords for the 4×2 pad grid. */
  chords: string[];
  /** 10 diatonic melody pads across ~1.5 octaves. */
  scale: string[];
  /** Pitch classes for optional scale dots on the piano keyboard. */
  pitchClasses: string[];
}

export const KEY_INFO: Record<KeyId, KeyMeta> = {
  C: {
    label: 'C Major',
    vibe: 'Sunny & bright',
    chords: ['C', 'G', 'Am', 'F', 'Dm', 'Em', 'G7', 'Fmaj7'],
    scale: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'],
    pitchClasses: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  },
  G: {
    label: 'G Major',
    vibe: 'Breezy beach',
    chords: ['G', 'D', 'Em', 'C', 'Am', 'Bm', 'D7', 'Cmaj7'],
    scale: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5'],
    pitchClasses: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
  },
  F: {
    label: 'F Major',
    vibe: 'Warm lagoon',
    chords: ['F', 'C', 'Dm', 'Bb', 'Gm', 'Am', 'C7', 'Bbmaj7'],
    scale: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'],
    pitchClasses: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'],
  },
  Am: {
    label: 'A Minor',
    vibe: 'Golden sunset',
    chords: ['Am', 'F', 'C', 'G', 'Dm', 'Em', 'E7', 'Fmaj7'],
    scale: ['A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'],
    pitchClasses: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  },
};

export const GROOVE_LABELS: Record<GrooveId, string> = {
  off: 'Off',
  chill: 'Chill',
  bounce: 'Bounce',
  surf: 'Surf',
};

/** Shift a note name by whole octaves, safely clamped to octaves 2..6. */
export function transposeNote(note: string, octaves: number): string {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!m) return note;
  const oct = Math.max(2, Math.min(6, Number(m[2]) + octaves));
  return `${m[1]}${oct}`;
}

/** Pitch class (e.g. 'C#', 'Bb', 'F') without octave. */
export function pitchClass(note: string): string {
  return note.replace(/-?\d$/, '');
}

/** Snap a beat position to the nearest grid subdivision and wrap into [0, totalBeats). */
export function quantizeBeat(beat: number, totalBeats: number, subdiv = 4): number {
  if (totalBeats <= 0) return 0;
  const snapped = Math.round(beat * subdiv) / subdiv;
  const mod = snapped % totalBeats;
  return mod < 0 ? mod + totalBeats : mod;
}

/** Schedule one JamEvent onto any Web Audio output `out` at context time `t`. */
export function scheduleJamEvent(out: Out, t: number, ev: JamEvent): number {
  if (ev.instrument === 'ukulele') {
    if (ev.kind === 'chord') {
      const notes = (UKE_CHORDS[ev.chord] ?? UKE_CHORDS.C).map(hz);
      const dir = ev.dir ?? 'down';
      return strum(out, t, notes, {
        dir,
        gain: dir === 'down' ? 0.24 : 0.19,
        dur: ev.dur ?? (dir === 'down' ? 0.95 : 0.55),
        bright: dir === 'down' ? 0.55 : 0.65,
        wet: 0.2,
      });
    }
    return pluck(out, t, hz(ev.note), {
      gain: 0.34,
      bright: 0.68,
      dur: ev.dur ?? 1.0,
      wet: 0.22,
    });
  }

  if (ev.instrument === 'piano') {
    const voice = ev.timbre === 'epiano' ? epiano : piano;
    if (ev.kind === 'chord') {
      const notes = PIANO_CHORDS[ev.chord] ?? PIANO_CHORDS.C;
      const gain = ev.timbre === 'epiano' ? 0.14 : 0.15;
      notes.forEach((n, i) => {
        voice(out, t + i * 0.012, hz(n), {
          gain,
          dur: ev.dur ?? 1.35,
          bright: 0.5,
          pan: -0.25 + i * 0.16,
        });
      });
      return ev.dur ?? 1.35;
    }
    return voice(out, t, hz(ev.note), {
      gain: ev.timbre === 'epiano' ? 0.28 : 0.3,
      dur: ev.dur ?? 1.25,
      bright: 0.6,
    });
  }

  // steel pan
  if (ev.kind === 'chord') {
    const notes = (PIANO_CHORDS[ev.chord] ?? PIANO_CHORDS.C).slice(1);
    notes.forEach((n, i) => {
      mallet(out, t + i * 0.015, hz(transposeNote(n, 1)), { kind: 'steel', gain: 0.14, dur: ev.dur ?? 0.9 });
    });
    return ev.dur ?? 0.9;
  }
  return mallet(out, t, hz(ev.note), {
    kind: 'steel',
    gain: 0.24,
    dur: ev.dur ?? 0.95,
    wet: 0.32,
  });
}

/** Schedule one 16th-note step (0..15 within a 4/4 bar) of an island percussion groove. */
export function scheduleGrooveStep(out: Out, t: number, groove: GrooveId, step16: number): void {
  if (groove === 'off') return;
  const s = ((step16 % 16) + 16) % 16;

  if (groove === 'chill') {
    if (s === 0) ipu(out, t, { gain: 0.18, pan: -0.15 });
    if (s === 6) ipu(out, t, { gain: 0.1, pan: -0.15 });
    if (s === 8) ipu(out, t, { gain: 0.12, slap: true, pan: -0.15 });
    if (s === 12) ipu(out, t, { gain: 0.09, pan: -0.15 });
    if (s % 2 === 0) shaker(out, t, { gain: s % 4 === 2 ? 0.055 : 0.03, tone: s % 4 === 2 ? 0.65 : 0.4, pan: 0.35, len: 0.07 });
    if (s === 0) wave(out, t, { gain: 0.025, dur: 1.8, bright: 0.22, wet: 0.2 });
    return;
  }

  if (groove === 'bounce') {
    if (s === 0 || s === 10) ipu(out, t, { gain: 0.2, pan: -0.12 });
    if (s === 4 || s === 12) ipu(out, t, { gain: 0.15, slap: true, pan: -0.12 });
    if (s === 3 || s === 7 || s === 14) bonk(out, t, s === 14 ? 760 : 620, { gain: 0.08, pan: 0.25 });
    if (s % 2 === 0) shaker(out, t, { gain: s % 4 === 2 ? 0.06 : 0.032, tone: 0.68, pan: 0.35, len: 0.06 });
    return;
  }

  // surf (upbeat island drive)
  if (s === 0 || s === 6 || s === 10) ipu(out, t, { gain: 0.21, pan: -0.15 });
  if (s === 4 || s === 12) ipu(out, t, { gain: 0.16, slap: true, pan: -0.15 });
  if (s === 2 || s === 14) bonk(out, t, s === 2 ? 540 : 700, { gain: 0.09, pan: -0.25 });
  shaker(out, t, { gain: s % 2 === 1 ? 0.048 : 0.028, tone: s % 2 === 1 ? 0.8 : 0.45, pan: 0.35, len: 0.05 });
}

/** Schedule one complete loop pass of a `JamTune` onto any `Out` (great for offline tests). */
export function scheduleTunePass(out: Out, t0: number, tune: JamTune): number {
  const secPerBeat = 60 / tune.bpm;
  const totalBeats = tune.bars * 4;
  const totalSteps = totalBeats * 4;
  for (let s = 0; s < totalSteps; s++) {
    scheduleGrooveStep(out, t0 + s * (secPerBeat / 4), tune.groove, s);
  }
  for (const ev of tune.events) {
    if (ev.beat >= 0 && ev.beat < totalBeats) {
      scheduleJamEvent(out, t0 + ev.beat * secPerBeat, ev);
    }
  }
  return totalBeats * secPerBeat;
}

/* ───────────────────────── live one-shot helpers ───────────────────────── */

async function ensureLiveOut(): Promise<Out | null> {
  if (!isSoundEnabled()) return null;
  let out = liveOut();
  if (!out) {
    await unlockAudio();
    out = liveOut();
  }
  return out;
}

export async function playLiveNote(inst: JamInstrument, note: string, opts: { timbre?: PianoTimbre } = {}): Promise<boolean> {
  const out = await ensureLiveOut();
  if (!out) return false;
  scheduleJamEvent(out, out.ctx.currentTime + 0.004, {
    id: 'live',
    takeId: 0,
    beat: 0,
    instrument: inst,
    timbre: opts.timbre,
    kind: 'note',
    note,
  });
  return true;
}

export async function playLiveChord(
  inst: 'ukulele' | 'piano',
  chord: string,
  opts: { dir?: 'down' | 'up'; timbre?: PianoTimbre } = {},
): Promise<boolean> {
  const out = await ensureLiveOut();
  if (!out) return false;
  scheduleJamEvent(out, out.ctx.currentTime + 0.004, {
    id: 'live',
    takeId: 0,
    beat: 0,
    instrument: inst,
    timbre: opts.timbre,
    kind: 'chord',
    chord,
    dir: opts.dir,
  });
  return true;
}

/** Pluck a single ukulele string (0 = G, 1 = C, 2 = E, 3 = A) of the active chord. */
export async function playLiveUkeString(chord: string, stringIdx: number): Promise<boolean> {
  const out = await ensureLiveOut();
  if (!out) return false;
  const notes = UKE_CHORDS[chord] ?? UKE_CHORDS.C;
  const note = notes[Math.max(0, Math.min(3, stringIdx))];
  const body = ukeBody(out, { wet: 0.22, gain: 1 });
  pluck(out, out.ctx.currentTime + 0.003, hz(note), {
    gain: 0.36,
    bright: 0.56 + stringIdx * 0.05,
    dur: 1.15,
    body,
  });
  return true;
}

/* ───────────────────────── 3 starter preset tunes ───────────────────────── */

function islandStrumEvents(prefix: string, chords: string[]): JamEvent[] {
  const pattern: [number, 'down' | 'up'][] = [
    [0, 'down'],
    [1, 'down'],
    [1.5, 'up'],
    [2.5, 'up'],
    [3, 'down'],
    [3.5, 'up'],
  ];
  const out: JamEvent[] = [];
  chords.forEach((chord, bar) => {
    pattern.forEach(([b, dir], idx) => {
      out.push({
        id: `${prefix}-u-${bar}-${idx}`,
        takeId: 1,
        beat: bar * 4 + b,
        instrument: 'ukulele',
        kind: 'chord',
        chord,
        dir,
      });
    });
  });
  return out;
}

function melodyEvents(prefix: string, inst: JamInstrument, notes: [string, number, number?][], timbre?: PianoTimbre): JamEvent[] {
  return notes.map(([note, beat, dur], i) => ({
    id: `${prefix}-${inst}-${i}`,
    takeId: 2,
    beat,
    instrument: inst,
    timbre,
    kind: 'note',
    note,
    dur,
  }));
}

export const PRESET_TUNES: JamTune[] = [
  {
    id: 'preset-maui-sunrise',
    name: 'Maui Sunrise',
    key: 'C',
    bpm: 108,
    bars: 4,
    groove: 'chill',
    preset: true,
    updatedAt: '2026-12-24T00:00:00.000Z',
    events: [
      ...islandStrumEvents('ms', ['C', 'G', 'Am', 'F']),
      ...melodyEvents(
        'ms',
        'piano',
        [
          ['E5', 0, 0.9],
          ['G5', 1, 0.5],
          ['C5', 2, 0.9],
          ['D5', 4, 0.9],
          ['G5', 5.5, 0.6],
          ['B4', 6.5, 0.8],
          ['C5', 8, 0.9],
          ['E5', 9.5, 0.5],
          ['A4', 10.5, 0.9],
          ['F4', 12, 0.9],
          ['A4', 13, 0.6],
          ['G4', 14.5, 1.0],
        ],
        'piano',
      ),
      ...melodyEvents('ms', 'steel', [
        ['G5', 3, 0.7],
        ['B5', 7, 0.7],
        ['E5', 11, 0.7],
        ['C6', 15, 0.9],
      ]),
    ],
  },
  {
    id: 'preset-lagoon-chill',
    name: 'Lagoon Chill',
    key: 'F',
    bpm: 92,
    bars: 4,
    groove: 'chill',
    preset: true,
    updatedAt: '2026-12-24T00:00:00.000Z',
    events: [
      ...(['F', 'Dm', 'Bb', 'C'] as const).flatMap((chord, bar): JamEvent[] => [
        { id: `lc-p-${bar}-0`, takeId: 1, beat: bar * 4, instrument: 'piano', timbre: 'epiano', kind: 'chord', chord, dur: 2.2 },
        { id: `lc-p-${bar}-1`, takeId: 1, beat: bar * 4 + 2.5, instrument: 'piano', timbre: 'epiano', kind: 'chord', chord, dur: 1.5 },
      ]),
      ...melodyEvents('lc', 'ukulele', [
        ['A4', 0.5, 0.8],
        ['C5', 1.5, 0.8],
        ['F5', 2.5, 1.0],
        ['D5', 4.5, 0.8],
        ['F5', 5.5, 0.8],
        ['A5', 6.5, 1.0],
        ['D5', 8.5, 0.8],
        ['F5', 9.5, 0.8],
        ['G5', 10.5, 0.9],
        ['E5', 12.5, 0.9],
        ['C5', 13.5, 0.8],
        ['G4', 14.5, 1.2],
      ]),
    ],
  },
  {
    id: 'preset-haleakala-sunset',
    name: 'Haleakalā Sunset',
    key: 'Am',
    bpm: 118,
    bars: 4,
    groove: 'surf',
    preset: true,
    updatedAt: '2026-12-24T00:00:00.000Z',
    events: [
      ...islandStrumEvents('hs', ['Am', 'F', 'C', 'G']),
      ...(['Am', 'F', 'C', 'G'] as const).map(
        (chord, bar): JamEvent => ({
          id: `hs-p-${bar}`,
          takeId: 2,
          beat: bar * 4,
          instrument: 'piano',
          timbre: 'piano',
          kind: 'chord',
          chord,
          dur: 1.1,
        }),
      ),
      ...melodyEvents('hs', 'steel', [
        ['E5', 0, 0.6],
        ['A5', 1, 0.5],
        ['G5', 1.5, 0.5],
        ['E5', 2.5, 0.7],
        ['F5', 4, 0.6],
        ['C6', 5, 0.6],
        ['A5', 6.5, 0.7],
        ['G5', 8, 0.6],
        ['E5', 9, 0.5],
        ['C5', 10, 0.7],
        ['D5', 12, 0.6],
        ['G5', 13.5, 0.6],
        ['B5', 14.5, 0.8],
      ]),
    ],
  },
];
