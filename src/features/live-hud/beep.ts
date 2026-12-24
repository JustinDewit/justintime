/**
 * Guided-view cues. Kept for LiveHud's existing imports; now delegates to the island sound
 * engine (steel-drum style, synthesized — no audio assets to cache offline).
 */
import { sfx, unlockAudio as unlockEngine } from '../../theme/sound';

export function unlockAudio(): void {
  void unlockEngine();
}

/** Short tick (used for the last-seconds countdown pips). Args kept for compatibility. */
export function beep(_freq = 880, _ms = 120, _gain = 0.18): void {
  sfx('countdown');
}

/** Step transition: steel-drum two-note. */
export function transitionChime(): void {
  sfx('stepChange');
}
