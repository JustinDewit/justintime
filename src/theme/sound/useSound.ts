import { useEffect, useRef } from 'react';
import { useStore } from '../../app/store';
import { isAudioUnlocked, onAudioUnlocked, setSoundEnabled, unlockAudio } from './engine';
import { playWelcomeTune, resetWelcomeTune, setWelcomeTuneAllowed, welcomeTuneStarted } from './welcome';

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
const RESUME_AFTER_MS = 15_000;

/**
 * Unlock Web Audio on the very first tap/keypress anywhere in the app (including Onboarding),
 * so every setup sound effect plays right away.
 */
export function useGlobalAudioUnlock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || isAudioUnlocked()) return;
    const onGesture = () => {
      void unlockAudio().then((ok) => {
        if (ok) cleanup();
      });
    };
    const cleanup = () => {
      GESTURES.forEach((e) => window.removeEventListener(e, onGesture, { capture: true }));
    };
    GESTURES.forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));
    return cleanup;
  }, [enabled]);
}

export interface WelcomeTuneOptions {
  /** Skip playing a resume tune when e.g. the user is mid-workout in Guided View. */
  suppressResume?: boolean;
  /** Optional callback fired when returning from background triggers a welcome-back greeting. */
  onWelcomeBack?: () => void;
}

/**
 * Play the warm Hawaiian welcome tune on EVERY app launch (including Onboarding!) and
 * again whenever returning to the app after >= 15 s in the background.
 * Safe alongside AlohaSplash: calls never double-play.
 */
export function useWelcomeTune(enabled: boolean, options: WelcomeTuneOptions = {}): void {
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    setWelcomeTuneAllowed(enabled);
    if (!enabled) return;

    let offUnlocked = () => {};
    let listening = false;
    const onGesture = () => void unlockAudio();

    const detach = () => {
      offUnlocked();
      offUnlocked = () => {};
      if (listening) {
        GESTURES.forEach((e) => window.removeEventListener(e, onGesture, { capture: true }));
        listening = false;
      }
    };

    const arm = () => {
      detach();
      if (isAudioUnlocked()) {
        void playWelcomeTune();
        return;
      }
      offUnlocked = onAudioUnlocked(() => {
        detach();
        void playWelcomeTune();
      });
      listening = true;
      GESTURES.forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));
      // Installed PWAs / engaged sites may be allowed to start audio without a gesture.
      void unlockAudio();
    };

    if (!welcomeTuneStarted()) arm();

    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt > 0 && Date.now() - hiddenAt >= RESUME_AFTER_MS) {
        hiddenAt = 0;
        if (optsRef.current.suppressResume) return;
        resetWelcomeTune();
        optsRef.current.onWelcomeBack?.();
        arm();
      }
    };

    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && !optsRef.current.suppressResume) {
        resetWelcomeTune();
        optsRef.current.onWelcomeBack?.();
        arm();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      detach();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [enabled]);
}
