import { useState } from 'react';
import { useStore } from '../app/store';
import { Hibiscus, Jeep, Sun, Surfboard, Ukulele } from '../theme/art';
import { playWelcomeTune, stopWelcomeTune, unlockAudio, welcomeTuneStarted } from '../theme/sound';

/**
 * Sunny one-tap "Aloha!" welcome card shown once per app launch when the
 * welcome tune is enabled and audio hasn't auto-started yet (browsers require
 * a user gesture to unlock Web Audio).
 */
export function AlohaSplash() {
  const { state } = useStore();
  const [dismissed, setDismissed] = useState(false);

  if (!state.onboarded || !state.prefs.welcomeTune || !state.prefs.sound || dismissed || welcomeTuneStarted()) {
    return null;
  }

  const start = () => {
    unlockAudio();
    void playWelcomeTune();
    setDismissed(true);
  };

  const skip = () => {
    stopWelcomeTune();
    setDismissed(true);
  };

  return (
    <div className="aloha-root" role="dialog" aria-modal="true" aria-labelledby="aloha-title" id="aloha-splash">
      <div className="aloha-scrim" />
      <div className="aloha-card hud raised rise">
        <div className="aloha-art" aria-hidden="true">
          <Surfboard size={48} className="sticker bob" />
          <Sun size={64} className="sticker" />
          <Jeep size={52} className="sticker bob" />
        </div>
        <div className="aloha-heading">
          <h1 id="aloha-title" className="script">
            Aloha!
          </h1>
          <Hibiscus size={30} className="sticker aloha-flower" />
        </div>
        <p className="aloha-sub">Welcome to Maui Training Club. Ready for sun, waves &amp; strong miles?</p>
        <button type="button" className="btn pineapple block" onClick={start} id="aloha-go">
          <Ukulele size={24} /> Start &amp; play Aloha tune
        </button>
        <button type="button" className="aloha-skip" onClick={skip} id="aloha-skip">
          Continue quietly
        </button>
      </div>
    </div>
  );
}
