/**
 * Island instrument voices, synthesized with the Web Audio API (no audio files → tiny precache).
 *
 * Every voice takes an `Out` (any BaseAudioContext + destination node + optional reverb send),
 * schedules itself at absolute context time `t`, and returns its length in seconds. Nothing here
 * touches `window`, so voices can be rendered with an OfflineAudioContext for level checks.
 */

export interface Out {
  ctx: BaseAudioContext;
  /** Dry destination (usually the master bus). */
  dest: AudioNode;
  /** Optional reverb send input. */
  wet?: AudioNode;
}

export interface VoiceOpts {
  /** Linear peak gain of the voice before the master bus (≈0.05–0.5). */
  gain?: number;
  /** Reverb send amount 0..1. */
  wet?: number;
  /** Stereo position −1..1 (ignored where StereoPanner is unavailable). */
  pan?: number;
}

/* ───────────────────────── note helpers ───────────────────────── */

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'C4', 'F#5', 'Bb3' → Hz (A4 = 440). */
export function hz(note: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`Bad note ${note}`);
  const semis = NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semis - 69) / 12);
}

/* ───────────────────────── routing helpers ───────────────────────── */

/** Voice output stage: gain → (pan) → dest (+ reverb send). Returns the input GainNode. */
export function voiceOut(out: Out, t: number, o: VoiceOpts = {}): GainNode {
  const { ctx } = out;
  const g = ctx.createGain();
  g.gain.value = o.gain ?? 0.3;
  let node: AudioNode = g;
  if (o.pan && typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, o.pan));
    g.connect(p);
    node = p;
  }
  node.connect(out.dest);
  if (out.wet && (o.wet ?? 0) > 0) {
    const s = ctx.createGain();
    s.gain.value = o.wet ?? 0;
    node.connect(s);
    s.connect(out.wet);
  }
  void t;
  return g;
}

/** Attack / exponential decay envelope on a gain param. */
function adEnv(p: AudioParam, t: number, peak: number, attack: number, decay: number): void {
  p.cancelScheduledValues(t);
  p.setValueAtTime(0.00001, t);
  p.linearRampToValueAtTime(peak, t + attack);
  p.setTargetAtTime(0.00001, t + attack, decay / 4.6); // ≈ −40 dB after `decay`
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
/** 2 s of (seeded) white noise, cached per context. */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let b = noiseCache.get(ctx);
  if (b) return b;
  b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const d = b.getChannelData(0);
  let seed = 22_222;
  for (let i = 0; i < d.length; i++) {
    seed = (seed * 16807) % 2147483647;
    d[i] = (seed / 2147483647) * 2 - 1;
  }
  noiseCache.set(ctx, b);
  return b;
}

function noiseSource(ctx: BaseAudioContext, offset = 0): AudioBufferSourceNode {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  s.loop = true;
  s.loopStart = 0;
  s.loopEnd = 2;
  void offset;
  return s;
}

/* ───────────────────────── reverb ───────────────────────── */

/**
 * Small warm "lanai" room: stereo decaying noise impulse, progressively low-passed so the tail
 * darkens like a real room. Synthesized once per context.
 */
export function makeReverb(ctx: BaseAudioContext, seconds = 1.6): ConvolverNode {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const ir = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let seed = c ? 987_654 : 123_457;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      const n = (seed / 2147483647) * 2 - 1;
      const x = i / len;
      const coef = 0.55 - 0.45 * x; // brighter early, darker late
      lp += coef * (n - lp);
      const early = i < sr * 0.012 ? 0 : 1; // pre-delay
      d[i] = lp * early * Math.pow(1 - x, 2.2) * Math.exp(-3.2 * x);
    }
  }
  const conv = ctx.createConvolver();
  conv.normalize = true;
  conv.buffer = ir;
  return conv;
}

/* ───────────────────────── ukulele (Karplus–Strong) ───────────────────────── */

const ksCache = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();
const KS_MAX = 64;

/**
 * Pre-rendered Karplus–Strong nylon string (allpass-tuned so chords are in tune). Rendered in JS
 * into an AudioBuffer and cached, which works at any pitch (a DelayNode feedback loop can't go
 * below one render quantum ≈ 2.7 ms, i.e. above ~370 Hz).
 */
export function ksBuffer(ctx: BaseAudioContext, freq: number, bright = 0.5, seconds = 1.8): AudioBuffer {
  let cache = ksCache.get(ctx);
  if (!cache) ksCache.set(ctx, (cache = new Map()));
  const key = `${freq.toFixed(2)}|${bright.toFixed(2)}|${seconds}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);

  // Loop delay = N (line) + 0.5 (two-tap average) + d (allpass fraction).
  const D = sr / freq - 0.5;
  let N = Math.floor(D);
  let frac = D - N;
  if (frac < 0.1) {
    N -= 1;
    frac += 1;
  }
  const C = (1 - frac) / (1 + frac);
  // Nylon: ~2.2 s T60 low, shorter high.
  const t60 = Math.max(0.7, 2.6 - freq / 600);
  const damp = Math.pow(10, -3 / (t60 * freq));

  // Excitation: low-passed noise (softer = warmer thumb pluck) with a pluck-position comb.
  const line = new Float32Array(N);
  let seed = Math.floor(freq * 977) % 2147483646 || 1;
  let lp = 0;
  const lpCoef = 0.15 + bright * 0.7;
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    seed = (seed * 16807) % 2147483647;
    lp += lpCoef * ((seed / 2147483647) * 2 - 1 - lp);
    raw[i] = lp;
  }
  const pos = Math.max(1, Math.floor(N * 0.18)); // pluck ~1/5 from the bridge
  let mean = 0;
  for (let i = 0; i < N; i++) {
    line[i] = raw[i] - 0.7 * raw[(i + pos) % N];
    mean += line[i];
  }
  mean /= N;
  let peak = 0;
  for (let i = 0; i < N; i++) {
    line[i] -= mean;
    peak = Math.max(peak, Math.abs(line[i]));
  }
  const norm = peak > 0 ? 0.9 / peak : 1;
  for (let i = 0; i < N; i++) line[i] *= norm;

  let idx = 0;
  let prev = 0;
  let apX = 0;
  let apY = 0;
  const S = 0.5 - bright * 0.08; // stretch: slightly brighter sustain when bright
  for (let i = 0; i < len; i++) {
    const cur = line[idx];
    out[i] = cur;
    const avg = damp * ((1 - S) * cur + S * prev);
    prev = cur;
    const ap = C * avg + apX - C * apY;
    apX = avg;
    apY = ap;
    line[idx] = ap;
    idx = idx + 1 === N ? 0 : idx + 1;
  }
  // De-click the tail.
  const fade = Math.floor(sr * 0.05);
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;

  if (cache.size >= KS_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, buf);
  return buf;
}

/**
 * Warm ukulele body: gentle low-mid resonance + soft top roll-off. Connect many plucks into one
 * body to save nodes. Returns the body input.
 */
export function ukeBody(out: Out, o: VoiceOpts = {}): AudioNode {
  const { ctx } = out;
  const body = ctx.createBiquadFilter();
  body.type = 'peaking';
  body.frequency.value = 280;
  body.Q.value = 1.1;
  body.gain.value = 4;
  const air = ctx.createBiquadFilter();
  air.type = 'peaking';
  air.frequency.value = 2400;
  air.Q.value = 0.9;
  air.gain.value = 2;
  const top = ctx.createBiquadFilter();
  top.type = 'lowpass';
  top.frequency.value = 5200;
  top.Q.value = 0.5;
  const g = voiceOut(out, 0, { gain: o.gain ?? 1, wet: o.wet ?? 0.18, pan: o.pan });
  body.connect(air);
  air.connect(top);
  top.connect(g);
  return body;
}

export interface PluckOpts extends VoiceOpts {
  bright?: number;
  /** Max ring time in seconds (release fades after). */
  dur?: number;
  /** Detune in cents (humanize / chorus). */
  cents?: number;
  /** Glide to this frequency (slack-key slide). */
  slideTo?: number;
  slideAt?: number;
  slideTime?: number;
  /** Route into an existing ukeBody instead of creating one. */
  body?: AudioNode;
}

/** Nylon ukulele pluck. */
export function pluck(out: Out, t: number, freq: number, o: PluckOpts = {}): number {
  const { ctx } = out;
  const dur = o.dur ?? 1.4;
  const src = ctx.createBufferSource();
  src.buffer = ksBuffer(ctx, freq, o.bright ?? 0.5, 1.8);
  src.detune.value = o.cents ?? 0;
  if (o.slideTo) {
    const at = t + (o.slideAt ?? 0.08);
    src.playbackRate.setValueAtTime(1, at);
    src.playbackRate.exponentialRampToValueAtTime(o.slideTo / freq, at + (o.slideTime ?? 0.12));
  }
  const g = ctx.createGain();
  const peak = o.gain ?? 0.35;
  g.gain.setValueAtTime(peak, t);
  const end = Math.min(dur, 1.75);
  g.gain.setValueAtTime(peak, t + Math.max(0.01, end - 0.12));
  g.gain.linearRampToValueAtTime(0, t + end);
  src.connect(g);
  g.connect(o.body ?? ukeBody(out, { wet: o.wet, pan: o.pan }));
  src.start(t);
  src.stop(t + end + 0.02);
  return end;
}

export interface StrumOpts extends VoiceOpts {
  /** 'down' plays low→high string order, 'up' reverses and is lighter. */
  dir?: 'down' | 'up';
  /** Seconds between strings. */
  spread?: number;
  dur?: number;
  bright?: number;
  /** Humanize amount 0..1. */
  human?: number;
  body?: AudioNode;
  rand?: () => number;
}

/** Strum a chord given as string frequencies in physical string order (G C E A). */
export function strum(out: Out, t: number, notes: number[], o: StrumOpts = {}): number {
  const rand = o.rand ?? Math.random;
  const up = o.dir === 'up';
  const order = up ? [...notes].reverse().slice(0, 3) : notes;
  const spread = o.spread ?? (up ? 0.012 : 0.016);
  const body = o.body ?? ukeBody(out, { wet: o.wet, pan: o.pan });
  const base = (o.gain ?? 0.22) * (up ? 0.7 : 1);
  const human = o.human ?? 0.6;
  order.forEach((f, i) => {
    const jitter = (rand() - 0.5) * 0.006 * human;
    const vel = 1 - human * 0.15 * rand();
    pluck(out, t + i * spread + jitter, f, {
      gain: base * vel * (up ? 1 - i * 0.12 : 0.85 + i * 0.05),
      bright: o.bright ?? (up ? 0.6 : 0.45),
      dur: o.dur ?? 0.9,
      cents: (rand() - 0.5) * 6 * human,
      body,
    });
  });
  return order.length * spread + (o.dur ?? 0.9);
}

/* ───────────────────────── mallets ───────────────────────── */

export interface MalletOpts extends VoiceOpts {
  kind?: 'steel' | 'marimba';
  dur?: number;
}

/** Steel pan or marimba strike via a few tuned partials. */
export function mallet(out: Out, t: number, freq: number, o: MalletOpts = {}): number {
  const { ctx } = out;
  const kind = o.kind ?? 'steel';
  const dur = o.dur ?? (kind === 'steel' ? 1.1 : 0.5);
  const g = voiceOut(out, t, { gain: o.gain ?? 0.25, wet: o.wet ?? (kind === 'steel' ? 0.3 : 0.15), pan: o.pan });
  // [ratio, amp, decay-scale, detune Hz]
  const partials: [number, number, number, number][] =
    kind === 'steel'
      ? [
          [1, 1, 1, 0],
          [2, 0.55, 0.7, 0.6],
          [3, 0.22, 0.45, -0.8],
          [4.02, 0.08, 0.25, 0],
          [1, 0.25, 0.9, 1.7], // beating twin → shimmer
        ]
      : [
          [1, 1, 1, 0],
          [3.93, 0.32, 0.25, 0],
          [9.2, 0.08, 0.08, 0],
        ];
  const stopAt = t + dur + 0.05;
  for (const [ratio, amp, dScale, dHz] of partials) {
    const f = freq * ratio + dHz;
    if (f > ctx.sampleRate / 2.2) continue;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (kind === 'steel' && ratio === 1) {
      // Pans "sing" slightly sharp on the strike, then settle.
      osc.frequency.setValueAtTime(f * 1.004, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    }
    const pg = ctx.createGain();
    adEnv(pg.gain, t, amp / partials.length * 2.2, kind === 'steel' ? 0.004 : 0.002, dur * dScale);
    osc.connect(pg);
    pg.connect(g);
    osc.start(t);
    osc.stop(stopAt);
  }
  // Soft mallet thunk.
  const n = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = Math.min(freq * 2, 4000);
  bp.Q.value = 1.5;
  const ng = ctx.createGain();
  adEnv(ng.gain, t, 0.12, 0.001, 0.03);
  n.connect(bp);
  bp.connect(ng);
  ng.connect(g);
  n.start(t);
  n.stop(t + 0.06);
  return dur;
}

/* ───────────────────────── percussion & fx ───────────────────────── */

/** Hollow coconut-shell / woodblock "bonk". */
export function bonk(out: Out, t: number, freq = 620, o: VoiceOpts = {}): number {
  const { ctx } = out;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.3, wet: o.wet ?? 0.08, pan: o.pan });
  for (const [ratio, amp, dec] of [
    [1, 1, 0.09],
    [2.76, 0.35, 0.04],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * ratio * 1.12, t);
    osc.frequency.exponentialRampToValueAtTime(freq * ratio, t + 0.012);
    const pg = ctx.createGain();
    adEnv(pg.gain, t, amp, 0.0015, dec);
    osc.connect(pg);
    pg.connect(g);
    osc.start(t);
    osc.stop(t + 0.15);
  }
  const n = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq * 3;
  bp.Q.value = 3;
  const ng = ctx.createGain();
  adEnv(ng.gain, t, 0.25, 0.0005, 0.012);
  n.connect(bp);
  bp.connect(ng);
  ng.connect(g);
  n.start(t);
  n.stop(t + 0.03);
  return 0.15;
}

/** Water-drop / bubble "bloop": sine with a fast pitch glide. */
export function bloop(out: Out, t: number, from = 380, to = 760, o: VoiceOpts & { dur?: number } = {}): number {
  const { ctx } = out;
  const dur = o.dur ?? 0.14;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.28, wet: o.wet ?? 0.2, pan: o.pan });
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(1, t + 0.008);
  env.gain.setTargetAtTime(0.0001, t + dur * 0.45, dur * 0.18);
  osc.connect(env);
  env.connect(g);
  osc.start(t);
  osc.stop(t + dur + 0.15);
  return dur;
}

/** Soft shaker / seed-pod tick. `tone` 0..1 shifts it darker → brighter. */
export function shaker(out: Out, t: number, o: VoiceOpts & { tone?: number; len?: number } = {}): number {
  const { ctx } = out;
  const len = o.len ?? 0.07;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.12, wet: o.wet ?? 0.1, pan: o.pan });
  const n = noiseSource(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.value = 4500 + (o.tone ?? 0.5) * 4000;
  hp.Q.value = 1.2;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(1, t + len * 0.35); // shakers swell in
  env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(hp);
  hp.connect(env);
  env.connect(g);
  n.start(t, (t * 7.31) % 1.5);
  n.stop(t + len + 0.02);
  return len;
}

/** Ipu (gourd drum): low "pa" thump, optional palm slap. */
export function ipu(out: Out, t: number, o: VoiceOpts & { slap?: boolean } = {}): number {
  const { ctx } = out;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.3, wet: o.wet ?? 0.1, pan: o.pan });
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  const f0 = o.slap ? 190 : 120;
  osc.frequency.setValueAtTime(f0 * 1.6, t);
  osc.frequency.exponentialRampToValueAtTime(f0, t + 0.04);
  const env = ctx.createGain();
  adEnv(env.gain, t, 1, 0.003, o.slap ? 0.12 : 0.22);
  osc.connect(env);
  env.connect(g);
  osc.start(t);
  osc.stop(t + 0.3);
  if (o.slap) {
    const n = noiseSource(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.8;
    const ng = ctx.createGain();
    adEnv(ng.gain, t, 0.35, 0.001, 0.04);
    n.connect(bp);
    bp.connect(ng);
    ng.connect(g);
    n.start(t);
    n.stop(t + 0.08);
  }
  return 0.3;
}

/**
 * Ocean wave: filtered noise that swells in, crests and washes out, drifting across the stereo
 * field. `reverse` makes a reverse-swoosh (used for Undo).
 */
export function wave(out: Out, t: number, o: VoiceOpts & { dur?: number; reverse?: boolean; bright?: number } = {}): number {
  const { ctx } = out;
  const dur = o.dur ?? 1.6;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.22, wet: o.wet ?? 0.25, pan: o.pan });
  const n = noiseSource(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.7;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 120;
  const env = ctx.createGain();
  const hi = 900 + (o.bright ?? 0.5) * 2600;
  const crest = o.reverse ? dur * 0.88 : dur * 0.38;
  lp.frequency.setValueAtTime(250, t);
  lp.frequency.exponentialRampToValueAtTime(hi, t + crest);
  lp.frequency.exponentialRampToValueAtTime(o.reverse ? 400 : 300, t + dur);
  env.gain.setValueAtTime(0.0001, t);
  if (o.reverse) {
    env.gain.exponentialRampToValueAtTime(1, t + crest);
    env.gain.linearRampToValueAtTime(0.0001, t + dur);
  } else {
    env.gain.linearRampToValueAtTime(1, t + crest);
    env.gain.setTargetAtTime(0.0001, t + crest, (dur - crest) / 3.5);
  }
  let tail: AudioNode = env;
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(-0.35, t);
    p.pan.linearRampToValueAtTime(0.35, t + dur);
    env.connect(p);
    tail = p;
  }
  n.connect(hp);
  hp.connect(lp);
  lp.connect(env);
  tail.connect(g);
  n.start(t, (t * 3.7) % 1.5);
  n.stop(t + dur + 0.05);
  return dur;
}

/** Soft conch-shell horn: breathy, filter-swelled, never harsh. For gentle warnings. */
export function conch(out: Out, t: number, freq = hz('Bb3'), o: VoiceOpts & { dur?: number; to?: number } = {}): number {
  const { ctx } = out;
  const dur = o.dur ?? 0.7;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.2, wet: o.wet ?? 0.35, pan: o.pan });
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 2;
  lp.frequency.setValueAtTime(freq * 1.2, t);
  lp.frequency.linearRampToValueAtTime(freq * 3.2, t + dur * 0.45);
  lp.frequency.linearRampToValueAtTime(freq * 1.4, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(1, t + 0.14);
  env.gain.setValueAtTime(1, t + dur - 0.22);
  env.gain.linearRampToValueAtTime(0.0001, t + dur);
  const vib = ctx.createOscillator();
  vib.frequency.value = 5;
  const vibG = ctx.createGain();
  vibG.gain.setValueAtTime(0, t);
  vibG.gain.linearRampToValueAtTime(freq * 0.006, t + dur * 0.6);
  vib.connect(vibG);
  for (const [type, amp, mult] of [
    ['sawtooth', 0.35, 1],
    ['triangle', 0.8, 1],
    ['sine', 0.3, 2],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * mult * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime((o.to ?? freq) * mult, t + Math.min(0.18, dur * 0.4) + (o.to ? dur * 0.3 : 0));
    vibG.connect(osc.frequency);
    const og = ctx.createGain();
    og.gain.value = amp * 0.5;
    osc.connect(og);
    og.connect(lp);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  // Breath.
  const n = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq * 4;
  bp.Q.value = 2;
  const ng = ctx.createGain();
  ng.gain.value = 0.08;
  n.connect(bp);
  bp.connect(ng);
  ng.connect(lp);
  n.start(t);
  n.stop(t + dur);
  lp.connect(env);
  env.connect(g);
  vib.start(t);
  vib.stop(t + dur);
  return dur;
}

/** Tiny bird chirp (two quick up-sweeps) for sparkle. */
export function chirp(out: Out, t: number, o: VoiceOpts & { base?: number } = {}): number {
  const { ctx } = out;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.08, wet: o.wet ?? 0.3, pan: o.pan ?? 0.4 });
  const base = o.base ?? 2600;
  [0, 0.09].forEach((dt, i) => {
    const s = t + dt;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * (i ? 1.1 : 1), s);
    osc.frequency.exponentialRampToValueAtTime(base * (i ? 1.7 : 1.5), s + 0.05);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, s);
    env.gain.linearRampToValueAtTime(1, s + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, s + 0.06);
    osc.connect(env);
    env.connect(g);
    osc.start(s);
    osc.stop(s + 0.08);
  });
  return 0.2;
}

/* ───────────────────────── island piano & sunset Rhodes ───────────────────────── */

export interface PianoOpts extends VoiceOpts {
  /** Note ring time in seconds. */
  dur?: number;
  /** Brightness 0..1 (scales upper partials & filter). */
  bright?: number;
}

/** Warm acoustic island piano: detuned fundamental + harmonics + gentle felt hammer tap. */
export function piano(out: Out, t: number, freq: number, o: PianoOpts = {}): number {
  const { ctx } = out;
  const bright = Math.max(0, Math.min(1, o.bright ?? 0.55));
  const scaled = Math.max(0.85, Math.min(2.2, 1.9 - (freq - 220) / 700));
  const dur = o.dur ?? scaled;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.26, wet: o.wet ?? 0.2, pan: o.pan });

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.6;
  const openHz = Math.min(ctx.sampleRate / 2.2, freq * (4.2 + bright * 4.5));
  const darkHz = Math.min(ctx.sampleRate / 2.2, Math.max(380, freq * 2.1));
  lp.frequency.setValueAtTime(openHz, t);
  lp.frequency.exponentialRampToValueAtTime(darkHz, t + Math.min(dur * 0.65, 0.9));
  lp.connect(g);

  // [type, ratio, amp, decayScale, detuneCents]
  const partials: [OscillatorType, number, number, number, number][] = [
    ['triangle', 1, 0.85, 1.0, 0],
    ['sine', 1, 0.55, 1.0, 1.5],
    ['sine', 2, 0.34 * (0.65 + bright * 0.5), 0.72, -1.2],
    ['sine', 3, 0.16 * (0.5 + bright * 0.7), 0.5, 0.9],
    ['sine', 4, 0.08 * (0.3 + bright * 0.9), 0.32, 0],
  ];
  const stopAt = t + dur + 0.08;
  for (const [type, ratio, amp, dScale, cents] of partials) {
    const f = freq * ratio;
    if (f > ctx.sampleRate / 2.2) continue;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    osc.detune.setValueAtTime(cents, t);
    const pg = ctx.createGain();
    adEnv(pg.gain, t, amp / 2.1, 0.005, dur * dScale);
    osc.connect(pg);
    pg.connect(lp);
    osc.start(t);
    osc.stop(stopAt);
  }

  // Soft 18 ms felt-hammer tap.
  const n = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = Math.min(3400, Math.max(700, freq * 2.8));
  bp.Q.value = 1.4;
  const ng = ctx.createGain();
  adEnv(ng.gain, t, 0.09 + bright * 0.07, 0.001, 0.018);
  n.connect(bp);
  bp.connect(ng);
  ng.connect(lp);
  n.start(t, (t * 5.13) % 1.4);
  n.stop(t + 0.04);

  return dur;
}

/** Dreamy sunset Rhodes electric piano: sine body, crisp tine partials & gentle 4.5 Hz tremolo. */
export function epiano(out: Out, t: number, freq: number, o: PianoOpts = {}): number {
  const { ctx } = out;
  const bright = Math.max(0, Math.min(1, o.bright ?? 0.5));
  const dur = o.dur ?? 1.7;
  const g = voiceOut(out, t, { gain: o.gain ?? 0.24, wet: o.wet ?? 0.28, pan: o.pan });

  // Gentle stereo-feel tremolo on the voice bus.
  const trem = ctx.createGain();
  trem.gain.value = 0.88;
  trem.connect(g);
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 4.5;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.14;
  lfo.connect(lfoG);
  lfoG.connect(trem.gain);
  const stopAt = t + dur + 0.08;
  lfo.start(t);
  lfo.stop(stopAt);

  // Warm body + slightly detuned companion + tine bell attack (3rd & 7th partials).
  const partials: [number, number, number, number][] = [
    [1, 0.9, dur, 0],
    [1, 0.3, dur * 0.9, 1.8],
    [2, 0.22 * (0.6 + bright * 0.5), dur * 0.65, -0.8],
    [3, 0.16 * (0.5 + bright * 0.8), 0.14, 1.2],
    [7, 0.08 * (0.4 + bright * 0.8), 0.11, 0],
  ];
  for (const [ratio, amp, dec, cents] of partials) {
    const f = freq * ratio;
    if (f > ctx.sampleRate / 2.2) continue;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    osc.detune.setValueAtTime(cents, t);
    const pg = ctx.createGain();
    adEnv(pg.gain, t, amp / 1.8, 0.004, dec);
    osc.connect(pg);
    pg.connect(trem);
    osc.start(t);
    osc.stop(stopAt);
  }

  return dur;
}
