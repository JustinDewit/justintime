/** Island sound kit — synthesized Web Audio, no audio files. */
export { isAudioUnlocked, isSoundEnabled, liveOut, onAudioUnlocked, setSoundEnabled, unlockAudio, createMasterChain } from './engine';
export { sfx, renderSfx, type Sfx } from './sfx';
export {
  playWelcomeTune,
  stopWelcomeTune,
  resetWelcomeTune,
  scheduleWelcomeTune,
  welcomeTuneStarted,
  onWelcomeStateChange,
  WELCOME_SECONDS,
} from './welcome';
export { useGlobalAudioUnlock, useSoundPrefsSync, useWelcomeTune, type WelcomeTuneOptions } from './useSound';
export { piano, epiano, type PianoOpts } from './synth';
export {
  UKE_CHORDS,
  PIANO_CHORDS,
  KEY_INFO,
  GROOVE_LABELS,
  PRESET_TUNES,
  transposeNote,
  pitchClass,
  quantizeBeat,
  scheduleJamEvent,
  scheduleGrooveStep,
  scheduleTunePass,
  playLiveNote,
  playLiveChord,
  playLiveUkeString,
  type JamInstrument,
  type PianoTimbre,
  type KeyId,
  type GrooveId,
  type JamEvent,
  type JamTune,
  type KeyMeta,
} from './jam';
