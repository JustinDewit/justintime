import { useEffect, useState, type CSSProperties } from 'react';
import type { Mood } from '../domain/types';
import { Cloud, Dolphin, Hammock, Honu, Jeep, Palm, Shell, Starfish, Sun, Surfboard, Umbrella, Volcano, Wave, Whale, Crab } from './art';
import { MOODS, SKIES, skyPhase, type SkyPhase } from './moods';
import './island.css';

/**
 * IslandScene — the living Maui backdrop (replaces the old canvas grid).
 * Layered DOM/SVG with CSS-transform animations only (GPU-friendly, ~0 JS per
 * frame). Sky follows the local time of day; sea tint + the "hero prop"
 * follow the active workout mood:
 *   speed → surfboard riding a wave · easy → honu cruising
 *   long  → jeep on the beach road  · rest → hammock between palms
 * `frozen` (battery saver / reduced motion) stops every animation.
 */
export function IslandScene({ mood, frozen }: { mood: Mood; frozen: boolean }) {
  const phase = useSkyPhase();
  const sky = SKIES[phase];
  const m = MOODS[mood];
  const style = {
    '--sky-top': sky.top,
    '--sky-mid': sky.mid,
    '--sky-low': sky.low,
    '--sun': sky.sun,
    '--glow': m.glow,
    '--sea-near': m.sea[0],
    '--sea-far': m.sea[1],
  } as CSSProperties;

  return (
    <div className={`isl isl-${phase} isl-mood-${mood}${frozen ? ' frozen' : ''}`} style={style} aria-hidden="true">
      <div className="isl-sky" />
      <div className="isl-sun">
        <Sun size={96} />
      </div>
      <div className="isl-cloud c1">
        <Cloud size={120} />
      </div>
      <div className="isl-cloud c2">
        <Cloud size={84} />
      </div>
      <div className="isl-cloud c3">
        <Cloud size={64} />
      </div>

      <div className="isl-volcano">
        <Volcano size={260} />
      </div>
      <div className="isl-islet" />

      <div className="isl-sea">
        <span className="isl-wave w1" />
        <span className="isl-wave w2" />
        <span className="isl-wave w3" />
        <span className="isl-sparkle" />
        <div className="isl-whale">
          <Whale size={74} />
        </div>
        <div className="isl-dolphin">
          <Dolphin size={46} />
        </div>
        {mood === 'speed' && (
          <div className="isl-hero isl-surf">
            <Wave size={96} className="isl-surf-wave" />
            <Surfboard size={56} className="isl-surf-board" />
          </div>
        )}
        {mood === 'easy' && (
          <div className="isl-hero isl-honu">
            <Honu size={60} />
          </div>
        )}
      </div>

      <div className="isl-sand">
        <span className="isl-foam" />
        <span className="isl-wet" />
        {mood === 'long' && (
          <div className="isl-hero isl-jeep">
            <Jeep size={92} />
            <span className="isl-dust" />
          </div>
        )}
        {mood === 'rest' && (
          <div className="isl-hero isl-hammock">
            <Hammock size={170} />
          </div>
        )}
        <div className="isl-umbrella">
          <Umbrella size={88} />
        </div>
        <div className="isl-shell">
          <Shell size={30} />
        </div>
        <div className="isl-star">
          <Starfish size={34} />
        </div>
        <div className="isl-crab">
          <Crab size={36} />
        </div>
      </div>

      <div className="isl-palm left">
        <Palm size={210} />
      </div>
      <div className="isl-palm right">
        <Palm size={180} />
      </div>
      <div className="isl-haze" />
    </div>
  );
}

/** Re-evaluates the sky phase every few minutes (cheap). */
function useSkyPhase(): SkyPhase {
  const [phase, setPhase] = useState<SkyPhase>(() => skyPhase(new Date().getHours()));
  useEffect(() => {
    const id = window.setInterval(() => setPhase(skyPhase(new Date().getHours())), 5 * 60_000);
    return () => clearInterval(id);
  }, []);
  return phase;
}
