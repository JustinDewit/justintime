import { useEffect } from 'react';
import { useStore } from '../../app/store';
import { isAudioUnlocked, onAudioUnlocked, setSoundEnabled, unlockAudio } from './engine';
import { playWelcomeTune, setWelcomeTuneAllowed, welcomeTuneStarted } from './welcome';

/** Keep the sound engine's global mute in sync with `prefs.sound`. Call once (in App). */
export function useSoundPrefsSync(): void {
  const { state } = useStore();
  const on = state.prefs.sound !== false;
  useEffect(() => {
    setSoundEnabled(on);
  }, [on]);
}

// Events that count as user activation across browsers (touch only activates on pointerup/touchend).
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'] as const;

/**
 * Play the welcome tune once per app launch, as soon as audio is allowed. If the AudioContext
 * is still locked, the first tap/keypress anywhere unlocks it and starts the tune.
 * Safe alongside a splash that calls `unlockAudio()` + `playWelcomeTune()` itself.
 */
export function useWelcomeTune(enabled: boolean): void {
  useEffect(() => {
    setWelcomeTuneAllowed(enabled);
    if (!enabled || welcomeTuneStarted()) return;
    if (isAudioUnlocked()) {
      void playWelcomeTune();
      return;
    }
    const offUnlocked = onAudioUnlocked(() => {
      cleanup();
      void playWelcomeTune();
    });
    const onGesture = () => void unlockAudio();
    GESTURES.forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));
    // Installed PWAs / engaged sites may be allowed to start audio without a gesture.
    void unlockAudio();
    function cleanup() {
      offUnlocked();
      GESTURES.forEach((e) => window.removeEventListener(e, onGesture, { capture: true }));
    }
    return cleanup;
  }, [enabled]);
}
