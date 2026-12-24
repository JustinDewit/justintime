import { isSoundEnabled, liveOut, unlockAudio } from './engine';
import { bloop, bonk, chirp, conch, hz, ipu, mallet, pluck, shaker, strum, ukeBody, wave, type Out } from './synth';

/** Named UI sound effects, each mapped to a short island sound. */
export type Sfx =
  | 'tap'
  | 'nav'
  | 'open'
  | 'close'
  | 'toggleOn'
  | 'toggleOff'
  | 'pickup'
  | 'drop'
  | 'move'
  | 'swap'
  | 'skip'
  | 'restore'
  | 'undo'
  | 'complete'
  | 'celebrate'
  | 'warn'
  | 'error'
  | 'toast'
  | 'stepChange'
  | 'countdown'
  | 'finish'
  | 'pause'
  | 'resume'
  | 'save'
  | 'export'
  | 'splash';

const n = hz;
/** Ukulele C-major voicing (G C E C), F (A C F A), G7 (G D F B). */
export const CHORDS = {
  C: [n('G4'), n('C4'), n('E4'), n('C5')],
  F: [n('A4'), n('C4'), n('F4'), n('A4')],
  G7: [n('G4'), n('D4'), n('F4'), n('B4')],
  Am: [n('A4'), n('C4'), n('E4'), n('A4')],
};

let navStep = 0;
const NAV_NOTES = [n('G4'), n('A4'), n('C5'), n('E5')];

/**
 * Schedule `name` on any output at time `t`. Returns the approximate length in seconds.
 * Exported for offline rendering/tests; app code should call `sfx(name)`.
 */
export function renderSfx(name: Sfx, out: Out, t: number): number {
  switch (name) {
    case 'tap':
      return bonk(out, t, 640, { gain: 0.22 });
    case 'nav': {
      const f = NAV_NOTES[navStep++ % NAV_NOTES.length];
      return pluck(out, t, f, { gain: 0.32, bright: 0.55, dur: 0.6, wet: 0.15 });
    }
    case 'open':
      bloop(out, t, 330, 720, { gain: 0.22, dur: 0.13 });
      shaker(out, t + 0.02, { gain: 0.04, tone: 0.7, len: 0.08 });
      return 0.2;
    case 'close':
      return bloop(out, t, 700, 300, { gain: 0.2, dur: 0.13 });
    case 'toggleOn':
      shaker(out, t, { gain: 0.08, tone: 0.4, len: 0.05 });
      shaker(out, t + 0.05, { gain: 0.07, tone: 0.9, len: 0.05 });
      pluck(out, t + 0.04, n('G5'), { gain: 0.14, bright: 0.6, dur: 0.35 });
      return 0.4;
    case 'toggleOff':
      shaker(out, t, { gain: 0.08, tone: 0.8, len: 0.05 });
      shaker(out, t + 0.05, { gain: 0.06, tone: 0.3, len: 0.05 });
      pluck(out, t + 0.04, n('C5'), { gain: 0.12, bright: 0.4, dur: 0.3 });
      return 0.35;
    case 'pickup':
      return bloop(out, t, 420, 980, { gain: 0.2, dur: 0.1, wet: 0.25 });
    case 'drop':
      wave(out, t, { gain: 0.16, dur: 0.45, bright: 0.7, wet: 0.15 });
      bonk(out, t, 420, { gain: 0.14 });
      return 0.5;
    case 'move':
      return pluck(out, t, n('E4'), { gain: 0.3, dur: 0.7, slideTo: n('G4'), slideAt: 0.05, slideTime: 0.14 });
    case 'swap': {
      const body = ukeBody(out, { wet: 0.15 });
      pluck(out, t, n('E5'), { gain: 0.26, dur: 0.5, body });
      pluck(out, t + 0.09, n('A4'), { gain: 0.26, dur: 0.6, body });
      return 0.7;
    }
    case 'skip':
      mallet(out, t, n('G4'), { kind: 'marimba', gain: 0.2 });
      mallet(out, t + 0.12, n('E4'), { kind: 'marimba', gain: 0.16 });
      return 0.6;
    case 'restore':
      mallet(out, t, n('E4'), { kind: 'marimba', gain: 0.16 });
      mallet(out, t + 0.08, n('G4'), { kind: 'marimba', gain: 0.18 });
      mallet(out, t + 0.16, n('C5'), { kind: 'marimba', gain: 0.2 });
      return 0.7;
    case 'undo':
      wave(out, t, { gain: 0.16, dur: 0.38, reverse: true, bright: 0.8, wet: 0.1 });
      pluck(out, t + 0.36, n('C5'), { gain: 0.18, dur: 0.4 });
      return 0.8;
    case 'complete': {
      const body = ukeBody(out, { wet: 0.22 });
      strum(out, t, CHORDS.C, { gain: 0.24, spread: 0.035, dur: 1.2, body });
      pluck(out, t + 0.2, n('G5'), { gain: 0.2, bright: 0.65, dur: 1.0, body });
      return 1.4;
    }
    case 'celebrate': {
      const body = ukeBody(out, { wet: 0.22 });
      strum(out, t, CHORDS.F, { gain: 0.2, dur: 0.4, body });
      strum(out, t + 0.22, CHORDS.C, { gain: 0.24, spread: 0.02, dur: 1.3, body });
      ['C5', 'E5', 'G5', 'C6'].forEach((note, i) => mallet(out, t + 0.3 + i * 0.09, n(note), { gain: 0.14, pan: -0.2 + i * 0.15 }));
      shaker(out, t + 0.22, { gain: 0.06 });
      shaker(out, t + 0.48, { gain: 0.05 });
      chirp(out, t + 0.75, { gain: 0.05 });
      return 1.8;
    }
    case 'warn':
      return conch(out, t, n('A3'), { gain: 0.16, dur: 0.6, to: n('C4') });
    case 'error':
      conch(out, t, n('E4'), { gain: 0.13, dur: 0.32 });
      conch(out, t + 0.3, n('C4'), { gain: 0.13, dur: 0.42 });
      return 0.75;
    case 'toast':
      return mallet(out, t, n('G5'), { gain: 0.1, dur: 0.7 });
    case 'stepChange':
      mallet(out, t, n('C5'), { gain: 0.3 });
      mallet(out, t + 0.16, n('G5'), { gain: 0.32, dur: 1.2 });
      return 1.4;
    case 'countdown':
      return mallet(out, t, n('A5'), { kind: 'marimba', gain: 0.3, dur: 0.3 });
    case 'finish': {
      const body = ukeBody(out, { wet: 0.25 });
      const beat = 0.25;
      strum(out, t, CHORDS.F, { gain: 0.2, dur: 0.5, body });
      strum(out, t + beat * 2, CHORDS.G7, { gain: 0.2, dur: 0.5, body });
      strum(out, t + beat * 4, CHORDS.C, { gain: 0.24, spread: 0.03, dur: 1.6, body });
      const tune: [string, number][] = [
        ['E5', 0],
        ['G5', 1],
        ['A5', 2],
        ['G5', 3],
        ['C6', 4],
      ];
      tune.forEach(([note, b]) => mallet(out, t + b * beat, n(note), { gain: 0.16, dur: b === 4 ? 1.6 : 0.6 }));
      for (let i = 0; i < 4; i++) shaker(out, t + i * beat + beat / 2, { gain: 0.05 });
      ipu(out, t, { gain: 0.18 });
      ipu(out, t + beat * 4, { gain: 0.2 });
      wave(out, t + beat * 4, { gain: 0.08, dur: 2 });
      chirp(out, t + beat * 6, { gain: 0.05 });
      return beat * 4 + 2;
    }
    case 'pause':
      mallet(out, t, n('G4'), { kind: 'marimba', gain: 0.2 });
      mallet(out, t + 0.11, n('C4'), { kind: 'marimba', gain: 0.2 });
      return 0.6;
    case 'resume':
      mallet(out, t, n('C4'), { kind: 'marimba', gain: 0.2 });
      mallet(out, t + 0.11, n('G4'), { kind: 'marimba', gain: 0.22 });
      return 0.6;
    case 'save': {
      const body = ukeBody(out, { wet: 0.2 });
      pluck(out, t, n('C5'), { gain: 0.24, dur: 0.8, body });
      pluck(out, t + 0.06, n('G5'), { gain: 0.2, dur: 0.8, body });
      shaker(out, t + 0.06, { gain: 0.05 });
      return 0.9;
    }
    case 'export':
      wave(out, t, { gain: 0.12, dur: 0.5, bright: 0.8, wet: 0.1 });
      bloop(out, t + 0.28, 500, 1100, { gain: 0.16, dur: 0.12 });
      chirp(out, t + 0.42, { gain: 0.06 });
      return 0.7;
    case 'splash':
      return wave(out, t, { gain: 0.24, dur: 1.8 });
  }
}

const THROTTLE_MS = 40;
const last = new Map<Sfx, number>();

/** Play a UI sound. Unlocks audio on first gesture and plays immediately. Safe no-op when muted/unsupported. */
export function sfx(name: Sfx): void {
  try {
    const out = liveOut();
    if (!out) {
      if (!isSoundEnabled()) return;
      void unlockAudio().then((ok) => {
        const ready = ok ? liveOut() : null;
        if (!ready) return;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const prev = last.get(name);
        if (prev !== undefined && nowMs - prev < THROTTLE_MS) return;
        last.set(name, nowMs);
        renderSfx(name, ready, ready.ctx.currentTime + 0.005);
      });
      return;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = last.get(name);
    if (prev !== undefined && nowMs - prev < THROTTLE_MS) return;
    last.set(name, nowMs);
    renderSfx(name, out, out.ctx.currentTime + 0.005);
  } catch {
    /* sound must never break the UI */
  }
}
