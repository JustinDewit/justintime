/** Island sound kit — synthesized Web Audio, no audio files. */
export { isAudioUnlocked, isSoundEnabled, onAudioUnlocked, setSoundEnabled, unlockAudio, createMasterChain } from './engine';
export { sfx, renderSfx, type Sfx } from './sfx';
export { playWelcomeTune, stopWelcomeTune, scheduleWelcomeTune, welcomeTuneStarted, WELCOME_SECONDS } from './welcome';
export { useSoundPrefsSync, useWelcomeTune } from './useSound';
