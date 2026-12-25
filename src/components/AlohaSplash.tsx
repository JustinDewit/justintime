import { useEffect, useState } from 'react';
import { useStore } from '../app/store';
import { Hibiscus, Ukulele } from '../theme/art';
import { onWelcomeStateChange, playWelcomeTune, stopWelcomeTune, unlockAudio, welcomeTuneStarted } from '../theme/sound';
import { RunnerAvatar } from './RunnerAvatar';

/**
 * Sunny one-tap "Aloha!" welcome card shown on EVERY cold app launch (both
 * first-time onboarding AND returning visits!) so browsers reliably unlock
 * Web Audio and greet you with the Hawaiian ukulele tune.
 */
export function AlohaSplash() {
  const { state, resolved, today } = useStore();
  const [dismissed, setDismissed] = useState(false);
  const [tunePlaying, setTunePlaying] = useState(() => welcomeTuneStarted());

  useEffect(() => onWelcomeStateChange(() => setTunePlaying(welcomeTuneStarted())), []);

  if (!state.prefs.welcomeTune || !state.prefs.sound || dismissed) {
    return null;
  }

  const todayRun = state.onboarded ? resolved.find((r) => r.workout.date === today && r.effectiveStatus !== 'skipped') : undefined;

  const start = () => {
    void unlockAudio();
    if (!welcomeTuneStarted()) {
      void playWelcomeTune();
    }
    setDismissed(true);
  };

  const skip = () => {
    stopWelcomeTune();
    void unlockAudio();
    setDismissed(true);
  };

  return (
    <div className="aloha-root" role="dialog" aria-modal="true" aria-labelledby="aloha-title" id="aloha-splash">
      <div className="aloha-scrim" />
      <div className="aloha-card hud raised rise">
        <RunnerAvatar variant="welcome" size="hero" speech={state.onboarded ? 'Welcome back! 🤙' : 'Aloha! 🤙'} />
        <div className="aloha-heading">
          <h1 id="aloha-title" className="script">
            {state.onboarded ? 'Welcome Back!' : 'Aloha!'}
          </h1>
          <Hibiscus size={30} className="sticker aloha-flower" />
        </div>
        <p className="aloha-sub">
          {!state.onboarded
            ? 'Welcome to JustInTime · Maui Training Club — let’s build your custom running plan!'
            : todayRun
              ? `Ready for today? ${todayRun.prescription.title} · ${todayRun.prescription.headline}`
              : 'Enjoy your sunny Maui rest day — recovery makes you faster!'}
        </p>
        <button type="button" className="btn pineapple block" onClick={start} id="aloha-go">
          <Ukulele size={24} /> {tunePlaying ? 'Let’s Run!' : state.onboarded ? 'Welcome Back · Play Tune' : 'Aloha! Start & Play Tune'}
        </button>
        <button type="button" className="aloha-skip" onClick={skip} id="aloha-skip">
          Continue quietly
        </button>
      </div>
    </div>
  );
}
