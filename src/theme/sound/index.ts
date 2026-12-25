/** Island sound kit — synthesized Web Audio, no audio files. */
export { isAudioUnlocked, isSoundEnabled, onAudioUnlocked, setSoundEnabled, unlockAudio, createMasterChain } from './engine';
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
