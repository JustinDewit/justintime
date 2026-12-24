import { describe, expect, it } from 'vitest';
import { ART } from '../art';
import { renderSfx, scheduleWelcomeTune, WELCOME_SECONDS, type Sfx } from './index';
import type { Out } from './synth';

function makeStubOut(): { out: Out; created: { osc: number; buf: number; gain: number } } {
  const created = { osc: 0, buf: 0, gain: 0 };
  const param = (v = 0) => ({
    value: v,
    setValueAtTime: (n: number) => {
      if (!Number.isFinite(n)) throw new Error(`non-finite param: ${n}`);
    },
    linearRampToValueAtTime: (n: number) => {
      if (!Number.isFinite(n)) throw new Error(`non-finite param: ${n}`);
    },
    exponentialRampToValueAtTime: (n: number) => {
      if (!Number.isFinite(n) || n <= 0) throw new Error(`bad exp ramp: ${n}`);
    },
    setTargetAtTime: (n: number) => {
      if (!Number.isFinite(n)) throw new Error(`non-finite param: ${n}`);
    },
    cancelScheduledValues: () => {},
  });
  const node = () => ({
    connect(target: unknown) {
      return target;
    },
    disconnect() {},
  });
  const ctx = {
    currentTime: 0,
    sampleRate: 44100,
    createOscillator: () => {
      created.osc++;
      return { ...node(), type: 'sine', frequency: param(440), detune: param(0), start: () => {}, stop: () => {} };
    },
    createGain: () => {
      created.gain++;
      return { ...node(), gain: param(1) };
    },
    createBiquadFilter: () => ({ ...node(), type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }),
    createBuffer: (_ch: number, len: number, sr: number) => {
      const data = new Float32Array(len);
      return { sampleRate: sr, length: len, getChannelData: () => data };
    },
    createBufferSource: () => {
      created.buf++;
      return { ...node(), buffer: null, loop: false, detune: param(0), playbackRate: param(1), start: () => {}, stop: () => {} };
    },
    createDelay: () => ({ ...node(), delayTime: param(0) }),
    createConvolver: () => ({ ...node(), buffer: null, normalize: true }),
    createDynamicsCompressor: () => ({ ...node(), threshold: param(-12), knee: param(18), ratio: param(4), attack: param(0.005), release: param(0.15) }),
    createStereoPanner: () => ({ ...node(), pan: param(0) }),
    createWaveShaper: () => ({ ...node(), curve: null, oversample: 'none' }),
  } as unknown as BaseAudioContext;
  const dest = node() as unknown as AudioNode;
  return { out: { ctx, dest, wet: dest }, created };
}

const ALL_SFX: Sfx[] = [
  'tap',
  'nav',
  'open',
  'close',
  'toggleOn',
  'toggleOff',
  'pickup',
  'drop',
  'move',
  'swap',
  'skip',
  'restore',
  'undo',
  'complete',
  'celebrate',
  'warn',
  'error',
  'toast',
  'stepChange',
  'countdown',
  'finish',
  'pause',
  'resume',
  'save',
  'export',
  'splash',
];

describe('island sound kit & art library', () => {
  it('renders every Sfx without throwing or scheduling invalid AudioParams', () => {
    for (const name of ALL_SFX) {
      const { out, created } = makeStubOut();
      expect(() => renderSfx(name, out, 0.1), name).not.toThrow();
      expect(created.osc + created.buf, name).toBeGreaterThan(0);
    }
  });

  it('schedules the Hawaiian welcome tune across ~9s with valid params', () => {
    const { out, created } = makeStubOut();
    const h = scheduleWelcomeTune(out, 0);
    expect(WELCOME_SECONDS).toBeGreaterThanOrEqual(6);
    expect(created.osc + created.buf).toBeGreaterThan(10);
    expect(() => h.stop(0.2)).not.toThrow();
  });

  it('exports all required Maui sticker illustrations', () => {
    const required = [
      'Pineapple',
      'Coconut',
      'CoconutDrink',
      'Mango',
      'ShaveIce',
      'Palm',
      'PalmPair',
      'Hammock',
      'Hibiscus',
      'Plumeria',
      'Lei',
      'Volcano',
      'Sun',
      'Cloud',
      'Rainbow',
      'Wave',
      'Honu',
      'Whale',
      'Dolphin',
      'Fish',
      'Crab',
      'Shell',
      'Starfish',
      'Bubbles',
      'Anchor',
      'Surfboard',
      'Jeep',
      'Ukulele',
      'Piano',
      'Tiki',
      'Umbrella',
      'Sandcastle',
      'Flipflops',
      'Sunglasses',
      'Compass',
      'Calendar',
      'Shaka',
      'Kettlebell',
      'Trophy',
      'Medal',
      'Fire',
      'Footprints',
    ];
    for (const key of required) {
      expect(typeof ART[key], key).toBe('function');
    }
  });
});

describe('jam studio synth voices & sequencer', () => {
  it('renders piano and epiano voices cleanly with valid AudioParams', async () => {
    const { piano, epiano, hz } = await import('./synth');
    const p = makeStubOut();
    expect(() => piano(p.out, 0, hz('C4'))).not.toThrow();
    expect(p.created.osc + p.created.buf).toBeGreaterThan(3);

    const ep = makeStubOut();
    expect(() => epiano(ep.out, 0, hz('F4'))).not.toThrow();
    expect(ep.created.osc).toBeGreaterThan(3);
  });

  it('schedules every chord in KEY_INFO for ukulele and piano', async () => {
    const { KEY_INFO, scheduleJamEvent } = await import('./jam');
    for (const meta of Object.values(KEY_INFO)) {
      for (const chord of meta.chords) {
        const u = makeStubOut();
        expect(() => scheduleJamEvent(u.out, 0, { id: 't', takeId: 1, beat: 0, instrument: 'ukulele', kind: 'chord', chord }), `uke ${chord}`).not.toThrow();
        expect(u.created.buf).toBeGreaterThan(0);

        const p = makeStubOut();
        expect(() => scheduleJamEvent(p.out, 0, { id: 't', takeId: 1, beat: 0, instrument: 'piano', kind: 'chord', chord }), `piano ${chord}`).not.toThrow();
        expect(p.created.osc).toBeGreaterThan(0);
      }
    }
  });

  it('schedules all 16 groove steps for chill, bounce, and surf', async () => {
    const { scheduleGrooveStep } = await import('./jam');
    for (const groove of ['chill', 'bounce', 'surf'] as const) {
      const s = makeStubOut();
      for (let i = 0; i < 16; i++) {
        expect(() => scheduleGrooveStep(s.out, i * 0.125, groove, i), `${groove} step ${i}`).not.toThrow();
      }
      expect(s.created.osc + s.created.buf).toBeGreaterThan(0);
    }
  });

  it('schedules every starter preset tune cleanly with >15 audio nodes', async () => {
    const { PRESET_TUNES, scheduleTunePass } = await import('./jam');
    expect(PRESET_TUNES).toHaveLength(3);
    for (const tune of PRESET_TUNES) {
      const s = makeStubOut();
      const dur = scheduleTunePass(s.out, 0, tune);
      expect(dur).toBeGreaterThan(0);
      expect(s.created.osc + s.created.buf, tune.name).toBeGreaterThan(15);
    }
  });

  it('quantizes and wraps beats modulo totalBeats', async () => {
    const { quantizeBeat } = await import('./jam');
    expect(quantizeBeat(0.13, 16, 4)).toBe(0.25);
    expect(quantizeBeat(15.95, 16, 4)).toBe(0);
    expect(quantizeBeat(-0.2, 16, 4)).toBe(15.75);
  });
});
