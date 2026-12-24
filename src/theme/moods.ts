import type { Mood } from '../domain/types';

/**
 * Island moods — the single source for scene + accent colours.
 * Each workout type gets its own Maui vibe; the background (IslandScene)
 * combines the mood with the local time of day — always sunny, warm and happy!
 */
export interface MoodPalette {
  /** Short vibe name shown in the header chip. */
  label: string;
  /** Friendly one-liner for the Today screen. */
  tagline: string;
  /** Bright UI accent (fills, water, highlights). */
  accent: string;
  /** Partner accent. */
  accent2: string;
  /** Readable accent for text on light panels (WCAG AA on white). */
  accentInk: string;
  /** Horizon glow tint blended into the sky. */
  glow: string;
  /** Lagoon colours (near shore, deep). */
  sea: [string, string];
}

export const MOODS: Record<Mood, MoodPalette> = {
  speed: {
    label: 'Surf’s Up',
    tagline: 'Fast reps, big waves — paddle hard!',
    accent: '#ff7a59',
    accent2: '#ffcc3d',
    accentInk: '#c2401c',
    glow: '#ffb38a',
    sea: ['#2fd3dc', '#0a8fb0'],
  },
  easy: {
    label: 'Lagoon',
    tagline: 'Cruise like a honu — easy breezy.',
    accent: '#19c3d1',
    accent2: '#34c26f',
    accentInk: '#08788a',
    glow: '#bff4ff',
    sea: ['#5fe6e6', '#14a9c4'],
  },
  long: {
    label: 'Road to Hāna',
    tagline: 'Long and scenic — enjoy every mile marker.',
    accent: '#2fb867',
    accent2: '#ffcc3d',
    accentInk: '#147a3f',
    glow: '#ffe28a',
    sea: ['#3fd6cf', '#0c94a8'],
  },
  rest: {
    label: 'Beach Day',
    tagline: 'Hammock time. Rest is training too.',
    accent: '#ff4f8b',
    accent2: '#8fe3ff',
    accentInk: '#c42a62',
    glow: '#ffc6d9',
    sea: ['#7fe8ee', '#22b3cc'],
  },
};

/** Time-of-day sky phases (local clock). Always bright, sunny & readable! */
export type SkyPhase = 'dawn' | 'day' | 'golden' | 'night';

export function skyPhase(hour: number): SkyPhase {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'golden';
  return 'night';
}

export const SKIES: Record<SkyPhase, { top: string; mid: string; low: string; sun: string }> = {
  dawn: { top: '#9ad8ff', mid: '#ffd8c4', low: '#fff0cc', sun: '#ffbe4a' },
  day: { top: '#68ceff', mid: '#a8eaff', low: '#eefcff', sun: '#ffd94a' },
  golden: { top: '#8ed0ff', mid: '#ffcf9e', low: '#fff0ba', sun: '#ffae42' },
  // Soft sunny pastel evening — keeps the joyful bright Maui vibe at any hour!
  night: { top: '#7ecbff', mid: '#b5e7ff', low: '#fff1d2', sun: '#ffd966' },
};
