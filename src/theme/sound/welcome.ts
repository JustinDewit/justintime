import { isAudioUnlocked, isSoundEnabled, liveOut, onMute, unlockAudio } from './engine';
import { CHORDS } from './sfx';
import { chirp, hz, ipu, mallet, pluck, shaker, strum, ukeBody, wave, type Out } from './synth';

/**
 * "Aloha Kakahiaka" — an original ~9 s welcome tune in C (I–IV–V7–I):
 * island-strum ukulele with chorus, a plucked melody on top, slack-key slide into the last
 * chord, steel-pan sparkle, a soft ipu/shaker groove and an ocean-wave bed, then a gentle fade.
 */

export const WELCOME_SECONDS = 9;

const BPM = 120;
const BEAT = 60 / BPM;
const START = 0.35; // let the first wave swell in

/** Deterministic PRNG so the tune is identical every launch (and in offline renders). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stereo chorus (two modulated short delays) → returns its input. */
function chorus(ctx: BaseAudioContext, dest: AudioNode, t: number, stopAt: number): AudioNode {
  const input = ctx.createGain();
  input.connect(dest);
  ([
    [0.011, 0.53, -0.7],
    [0.017, 0.71, 0.7],
  ] as const).forEach(([base, rate, pan]) => {
    const d = ctx.createDelay(0.05);
    d.delayTime.value = base;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const depth = ctx.createGain();
    depth.gain.value = 0.0025;
    lfo.connect(depth);
    depth.connect(d.delayTime);
    const g = ctx.createGain();
    g.gain.value = 0.32;
    input.connect(d);
    d.connect(g);
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(dest);
    } else {
      g.connect(dest);
    }
    lfo.start(t);
    lfo.stop(stopAt);
  });
  return input;
}

export interface WelcomeHandle {
  /** Fades out (default 0.3 s) and releases the tune's bus. */
  stop: (fade?: number) => void;
  duration: number;
}

/**
 * Schedule the whole tune on `out` starting at context time `t0`.
 * Pure Web Audio — usable with an OfflineAudioContext.
 */
export function scheduleWelcomeTune(out: Out, t0: number, seed = 808): WelcomeHandle {
  const { ctx } = out;
  const rand = mulberry32(seed);
  const end = t0 + WELCOME_SECONDS;
  const h = (amt = 0.012) => (rand() - 0.5) * amt; // humanize

  // Own dry + wet buses so the fade/stop also catches reverb sends.
  const bus = ctx.createGain();
  bus.connect(out.dest);
  const wetBus = ctx.createGain();
  if (out.wet) wetBus.connect(out.wet);
  for (const g of [bus, wetBus]) {
    g.gain.setValueAtTime(1, t0);
    g.gain.setValueAtTime(1, t0 + 7.3);
    g.gain.linearRampToValueAtTime(0, end);
  }
  const sub: Out = { ctx, dest: bus, wet: wetBus };
  const ukeOut: Out = { ctx, dest: chorus(ctx, bus, t0, end), wet: wetBus };
  const rhythmBody = ukeBody(ukeOut, { wet: 0.2, gain: 0.9 });
  const melodyBody = ukeBody(ukeOut, { wet: 0.28, gain: 1, pan: 0.15 });

  const T = t0 + START;
  const at = (beat: number) => T + beat * BEAT;
  // Swing the off-beat eighths a touch for a relaxed island feel.
  const swing = (beat: number) => (beat % 1 === 0.5 ? 0.035 : 0);

  // ── Ocean bed ──
  wave(sub, t0, { gain: 0.1, dur: 4.6, bright: 0.25, wet: 0.2 });
  wave(sub, t0 + 3.9, { gain: 0.085, dur: 5.1, bright: 0.2, wet: 0.2 });

  // ── Island strum: D · D U · U D U ──
  const pattern: [number, 'down' | 'up', number][] = [
    [0, 'down', 1],
    [1, 'down', 0.8],
    [1.5, 'up', 0.75],
    [2.5, 'up', 0.7],
    [3, 'down', 0.85],
    [3.5, 'up', 0.7],
  ];
  const prog = [CHORDS.C, CHORDS.F, CHORDS.G7];
  prog.forEach((chord, bar) => {
    for (const [b, dir, vel] of pattern) {
      const beat = bar * 4 + b;
      strum(ukeOut, at(beat) + swing(beat) + h(), chord, {
        dir,
        gain: 0.2 * vel,
        dur: dir === 'down' ? 0.75 : 0.45,
        body: rhythmBody,
        rand,
      });
    }
  });
  // Final C: one big slow roll, left to ring.
  strum(ukeOut, at(12) + h(0.006), CHORDS.C, { gain: 0.24, spread: 0.045, dur: 1.75, bright: 0.5, body: rhythmBody, rand });

  // ── Melody (bright plucks) ──
  const melody: [string, number, number][] = [
    // bar 1 — C
    ['E5', 0, 1],
    ['G5', 1, 0.5],
    ['A5', 1.5, 0.5],
    ['G5', 2, 1],
    ['E5', 3, 1],
    // bar 2 — F
    ['F5', 4, 0.5],
    ['A5', 4.5, 0.5],
    ['C6', 5, 1.5],
    ['A5', 6.5, 0.5],
    ['G5', 7, 1],
    // bar 3 — G7
    ['F5', 8, 0.5],
    ['E5', 8.5, 0.5],
    ['D5', 9, 1],
    ['G5', 10, 0.5],
    ['B4', 10.5, 0.5],
    ['D5', 11, 0.5],
  ];
  melody.forEach(([note, beat, len]) => {
    const t = at(beat) + swing(beat) + h(0.016);
    pluck(ukeOut, t, hz(note), {
      gain: 0.3 * (0.9 + rand() * 0.15) * (beat % 1 === 0 ? 1 : 0.88),
      bright: 0.72,
      dur: Math.min(1.6, len * BEAT + 0.35),
      body: melodyBody,
      cents: h(6),
    });
    // Steel pan doubles the last phrase, softly, for sparkle.
    if (beat >= 8) mallet(sub, t + 0.004, hz(note), { gain: 0.07, pan: -0.35, wet: 0.35, dur: 0.8 });
  });
  // Slack-key slide B4 → C5 into the last bar, then the high landing note.
  pluck(ukeOut, at(11.5) + swing(11.5), hz('B4'), { gain: 0.28, bright: 0.7, dur: 0.6, slideTo: hz('C5'), slideAt: 0.09, slideTime: 0.12, body: melodyBody });
  pluck(ukeOut, at(12) + 0.03, hz('G5'), { gain: 0.26, bright: 0.72, dur: 1.75, body: melodyBody });
  mallet(sub, at(12) + 0.05, hz('C6'), { gain: 0.1, pan: -0.3, wet: 0.45, dur: 1.8 });
  mallet(sub, at(12.5) + 0.05, hz('G6'), { gain: 0.05, pan: 0.35, wet: 0.5, dur: 1.4 });

  // ── Groove: soft shaker eighths + ipu ──
  for (let e = 0; e < 24; e++) {
    const beat = e / 2;
    const accent = e % 2 === 1;
    shaker(sub, at(beat) + swing(beat) + h(0.008), { gain: accent ? 0.05 : 0.03, tone: accent ? 0.6 : 0.4, pan: 0.35, len: accent ? 0.09 : 0.06 });
  }
  for (let bar = 0; bar < 3; bar++) {
    const b = bar * 4;
    ipu(sub, at(b) + h(0.006), { gain: 0.16, pan: -0.15 });
    ipu(sub, at(b + 1.5) + swing(b + 1.5) + h(0.006), { gain: 0.09, pan: -0.15 });
    ipu(sub, at(b + 2) + h(0.006), { gain: 0.1, slap: true, pan: -0.15 });
    ipu(sub, at(b + 3) + h(0.006), { gain: 0.09, pan: -0.15 });
  }
  ipu(sub, at(12), { gain: 0.15, pan: -0.15 });
  shaker(sub, at(12), { gain: 0.05, len: 0.14, pan: 0.35 });

  // A little bird answers at the end.
  chirp(sub, at(13.4), { gain: 0.045, pan: 0.55 });

  let stopped = false;
  return {
    duration: WELCOME_SECONDS,
    stop(fade = 0.3) {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      for (const g of [bus, wetBus]) {
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + fade);
      }
      setTimeout(() => {
        bus.disconnect();
        wetBus.disconnect();
      }, (fade + 0.1) * 1000);
    },
  };
}

/* ───────────────────────── runtime (once per launch) ───────────────────────── */

let started = false;
let allowed = true;
let current: { handle: WelcomeHandle; done: Promise<void>; resolve: () => void; timer: number } | null = null;
const stateListeners = new Set<() => void>();

function emitState(): void {
  stateListeners.forEach((fn) => fn());
}

/** Subscribe to changes in `welcomeTuneStarted()`. Returns unsubscribe. */
export function onWelcomeStateChange(fn: () => void): () => void {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}

/** Gate used by `useWelcomeTune(enabled)` so other callers (e.g. the splash) respect the pref. */
export function setWelcomeTuneAllowed(on: boolean): void {
  allowed = on;
  if (!on) stopWelcomeTune();
}

/** Allow the welcome tune to greet the user again (e.g. returning to the PWA from background). */
export function resetWelcomeTune(): void {
  started = false;
  emitState();
}

/** True once the tune has started this launch/resume. */
export function welcomeTuneStarted(): boolean {
  return started;
}

/**
 * Play the welcome tune. Idempotent per launch/resume: further calls return the in-flight promise
 * (so the splash's "Tap to start" and the first-gesture hook never double-play).
 * `force` replays it (e.g. a "preview" button). Resolves when it finishes or is stopped.
 */
export async function playWelcomeTune(opts: { force?: boolean } = {}): Promise<void> {
  if (!opts.force && (started || !allowed)) return current?.done;
  if (!isSoundEnabled()) return;
  if (!isAudioUnlocked()) {
    await Promise.race([unlockAudio(), new Promise<boolean>((r) => setTimeout(() => r(false), 600))]);
  }
  if (!opts.force && started) return current?.done; // another caller won the race
  const out = liveOut();
  if (!out) return; // still locked — a later gesture can try again
  started = true;
  emitState();
  stopWelcomeTune(0.15);
  const handle = scheduleWelcomeTune(out, out.ctx.currentTime + 0.06);
  let resolve!: () => void;
  const done = new Promise<void>((r) => (resolve = r));
  const timer = window.setTimeout(() => {
    if (current?.handle === handle) current = null;
    resolve();
  }, (handle.duration + 0.2) * 1000);
  current = { handle, done, resolve, timer };
  return done;
}

/** Fade out and stop the welcome tune if it is playing. */
export function stopWelcomeTune(fade = 0.3): void {
  if (!current) return;
  const c = current;
  current = null;
  clearTimeout(c.timer);
  c.handle.stop(fade);
  c.resolve();
}

onMute(() => stopWelcomeTune(0.1));
