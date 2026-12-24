import { useStore } from '../../app/store';
import { useUi } from '../../app/ui';
import { Piano, Ukulele } from '../../theme/art';
import { stopWelcomeTune, unlockAudio } from '../../theme/sound';
import './jam-studio.css';

/**
 * Floating side-edge island triggers for Ukulele (left) and Piano (right).
 * - Mobile (<660px): compact peek tabs hugging the left/right edges above bottom nav.
 * - Desktop (>=660px): playful floating medallions in the open ocean beside the 560px shell.
 */
export function JamDock() {
  const { state } = useStore();
  const { jamInstrument, openJam, hudId, detailId, actionsId, completeId, setupOpen } = useUi();

  const hidden = Boolean(jamInstrument || hudId || detailId || actionsId || completeId || setupOpen);
  if (hidden) return null;

  const launch = (inst: 'ukulele' | 'piano') => {
    void unlockAudio();
    stopWelcomeTune(0.2);
    openJam(inst);
  };

  const posClass = state.onboarded ? '' : ' dock-onboarding';

  return (
    <>
      <button
        type="button"
        id="dock-ukulele"
        className={`jam-dock left${posClass}`}
        aria-label="Open Ukulele Jam Studio"
        onClick={() => launch('ukulele')}
      >
        <span className="jam-dock-note" aria-hidden="true">♪</span>
        <Ukulele size={28} />
        <span className="jam-dock-label">Uke</span>
      </button>
      <button
        type="button"
        id="dock-piano"
        className={`jam-dock right${posClass}`}
        aria-label="Open Piano Jam Studio"
        onClick={() => launch('piano')}
      >
        <span className="jam-dock-note" aria-hidden="true">♫</span>
        <Piano size={28} />
        <span className="jam-dock-label">Piano</span>
      </button>
    </>
  );
}
