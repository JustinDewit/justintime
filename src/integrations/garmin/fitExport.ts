import { Decoder, Encoder, Profile, Stream } from '@garmin/fitsdk';
import { paceToMps } from '../../domain/pace';
import type { Prescription, StepKind, WorkoutStep } from '../../domain/types';

/**
 * Client-side structured workout (.fit) encoder using Garmin's official FIT SDK.
 *
 * Notes on raw values: the JS Encoder writes *main* fields, so we pass the raw
 * scaled integers that the dynamic sub-fields would otherwise produce:
 *   durationValue  time → milliseconds, distance → centimetres, repeat → step index
 *   customTargetValueLow/High  speed → mm/s, heart rate → bpm + 100
 *   targetValue    repeat → number of iterations
 */

export class FitEncodeError extends Error {}

const INTENSITY: Record<StepKind, string> = {
  warmup: 'warmup',
  cooldown: 'cooldown',
  recover: 'recovery',
  run: 'active',
  steady: 'active',
};

type StepMesg = Record<string, unknown>;

function stepMesg(s: WorkoutStep, index: number): StepMesg {
  const m: StepMesg = {
    messageIndex: index,
    wktStepName: s.label.slice(0, 15),
    intensity: INTENSITY[s.kind],
    notes: s.cue.slice(0, 50),
  };
  if (s.durationSec) {
    m.durationType = 'time';
    m.durationValue = Math.round(s.durationSec * 1000);
  } else if (s.distanceM) {
    m.durationType = 'distance';
    m.durationValue = Math.round(s.distanceM * 100);
  } else {
    m.durationType = 'open';
  }
  if (s.hr && (s.kind === 'steady' || !s.pace)) {
    m.targetType = 'heartRate';
    m.targetValue = 0;
    m.customTargetValueLow = s.hr.low + 100;
    m.customTargetValueHigh = s.hr.high + 100;
  } else if (s.pace) {
    m.targetType = 'speed';
    m.targetValue = 0;
    m.customTargetValueLow = Math.round(paceToMps(s.pace.slow) * 1000);
    m.customTargetValueHigh = Math.round(paceToMps(s.pace.fast) * 1000);
  } else {
    m.targetType = 'open';
  }
  return m;
}

export function buildFitMessages(p: Prescription, name: string): { workout: StepMesg; steps: StepMesg[] } {
  const steps: StepMesg[] = [];
  for (const block of p.blocks) {
    const first = steps.length;
    for (const s of block.steps) steps.push(stepMesg(s, steps.length));
    if (block.repeat > 1) {
      steps.push({
        messageIndex: steps.length,
        durationType: 'repeatUntilStepsCmplt',
        durationValue: first,
        targetType: 'open',
        targetValue: block.repeat,
      });
    }
  }
  return {
    workout: { wktName: name.slice(0, 15), sport: 'running', subSport: 'generic', numValidSteps: steps.length },
    steps,
  };
}

export function encodeWorkoutFit(p: Prescription, name = p.title, now = new Date()): Uint8Array {
  const { workout, steps } = buildFitMessages(p, name);
  try {
    const enc = new Encoder();
    const fileId: StepMesg = {
      type: 'workout',
      manufacturer: 'development',
      product: 0,
      serialNumber: 0x4a49_5400 + (now.getTime() % 255),
      timeCreated: now,
    };
    enc.onMesg(Profile.MesgNum.FILE_ID, fileId);
    enc.onMesg(Profile.MesgNum.WORKOUT, workout);
    steps.forEach((s, i) => {
      try {
        enc.onMesg(Profile.MesgNum.WORKOUT_STEP, s);
      } catch (err) {
        throw new FitEncodeError(`Step ${i + 1} (${String(s.wktStepName ?? 'repeat')}) failed to encode: ${(err as Error).message}`);
      }
    });
    return enc.close();
  } catch (err) {
    if (err instanceof FitEncodeError) throw err;
    throw new FitEncodeError(`FIT encoding failed: ${(err as Error).message}`);
  }
}

/** Decode + sanity-check (used by tests and as a self-check before download). */
export function verifyFit(bytes: Uint8Array): { ok: boolean; steps: number; errors: string[] } {
  const dec = new Decoder(Stream.fromByteArray(Array.from(bytes)));
  if (!dec.isFIT() || !dec.checkIntegrity()) return { ok: false, steps: 0, errors: ['Integrity check failed'] };
  const { messages, errors } = dec.read();
  const steps = (messages.workoutStepMesgs ?? []).length;
  return { ok: errors.length === 0 && steps > 0, steps, errors: errors.map((e: Error) => e.message) };
}

export function fitFileName(title: string, date: string): string {
  return `${date}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.fit`;
}
