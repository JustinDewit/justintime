import { makeReverb, type Out } from './synth';

/**
 * AudioContext lifecycle for island sounds.
 *  - One lazily-created AudioContext; browsers keep it suspended until a user gesture,
 *    so call `unlockAudio()` from a tap/keypress. Every play path is a safe no-op until then.
 *  - Master chain: voices → master gain (0.5) → gentle compressor/limiter → speakers,
 *    plus a shared synthesized reverb send.
 *  - Global mute via `setSoundEnabled` (synced from `prefs.sound`).
 */

const MASTER_GAIN = 0.62;

/** Build the master bus on any context (also used by offline renders in tests). */
export function createMasterChain(ctx: BaseAudioContext, destination: AudioNode, gain = MASTER_GAIN): Out & { master: GainNode } {
  const master = ctx.createGain();
  master.gain.value = gain;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 12;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.25;
  // Soft ceiling after the compressor catches the rare stacked transient.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.1;
  master.connect(comp);
  comp.connect(limiter);
  limiter.connect(destination);
  const reverb = makeReverb(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.6;
  wet.connect(reverb);
  reverb.connect(master);
  return { ctx, dest: master, wet, master };
}

let ctx: AudioContext | null = null;
let chain: (Out & { master: GainNode }) | null = null;
let enabled = true;
let failed = false;
const unlockWaiters = new Set<() => void>();
const muteHooks = new Set<() => void>();

function AC(): typeof AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
}

function ensureContext(): AudioContext | null {
  if (ctx || failed) return ctx;
  const Ctor = AC();
  if (!Ctor) {
    failed = true;
    return null;
  }
  try {
    ctx = new Ctor({ latencyHint: 'interactive' });
    chain = createMasterChain(ctx, ctx.destination);
    ctx.addEventListener('statechange', flushUnlockWaiters);
    flushUnlockWaiters();
  } catch {
    failed = true;
    ctx = null;
    chain = null;
  }
  return ctx;
}

function flushUnlockWaiters(): void {
  if (ctx?.state !== 'running') return;
  const fns = [...unlockWaiters];
  unlockWaiters.clear();
  fns.forEach((f) => f());
}

/**
 * Create/resume the AudioContext. Call from a user gesture (tap, keypress).
 * Resolves true once audio is running. Never throws.
 */
export function unlockAudio(): Promise<boolean> {
  const c = ensureContext();
  if (!c) return Promise.resolve(false);
  if (c.state === 'running') return Promise.resolve(true);
  try {
    // iOS needs something started inside the gesture.
    const s = c.createBufferSource();
    s.buffer = c.createBuffer(1, 1, c.sampleRate);
    s.connect(c.destination);
    s.start();
    return c.resume().then(
      () => (c.state as AudioContextState) === 'running',
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

/** True when the context exists and is running (i.e. a gesture has unlocked it). */
export function isAudioUnlocked(): boolean {
  return ctx?.state === 'running';
}

/** Run `fn` once audio is running (immediately if it already is). Returns an unsubscribe. */
export function onAudioUnlocked(fn: () => void): () => void {
  if (isAudioUnlocked()) {
    fn();
    return () => {};
  }
  unlockWaiters.add(fn);
  return () => unlockWaiters.delete(fn);
}

export function setSoundEnabled(on: boolean): void {
  if (enabled === on) return;
  enabled = on;
  if (!on) muteHooks.forEach((f) => f());
  if (chain && ctx) {
    const t = ctx.currentTime;
    chain.master.gain.cancelScheduledValues(t);
    chain.master.gain.setTargetAtTime(on ? MASTER_GAIN : 0, t, 0.03);
  }
}

export function isSoundEnabled(): boolean {
  return enabled;
}

/** Register a callback fired when sound gets muted (e.g. stop the welcome tune). */
export function onMute(fn: () => void): () => void {
  muteHooks.add(fn);
  return () => muteHooks.delete(fn);
}

/**
 * The live output if sound may play right now, else null (locked / unsupported / muted).
 * Never creates or resumes the context by itself.
 */
export function liveOut(): Out | null {
  if (!enabled || !ctx || !chain || ctx.state !== 'running') return null;
  return chain;
}

/** Current context time (0 when there is no context). */
export function now(): number {
  return ctx?.currentTime ?? 0;
}

// Mobile browsers suspend audio in the background; resume when we come back (only if it was
// unlocked before — resuming a never-unlocked context would be blocked anyway).
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && (ctx.state as string) !== 'running' && ctx.state !== 'closed') {
      void ctx.resume().catch(() => {});
    }
  });
}
