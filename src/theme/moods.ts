import type { Mood } from '../domain/types';

/**
 * Workout mood palettes — the single source for background + accent colours.
 * RGB triplets so the background engine can lerp between moods smoothly.
 */
export type RGB = [number, number, number];

export interface MoodPalette {
  label: string;
  /** UI accents (CSS). */
  accent: string;
  accent2: string;
  /** Background engine colours. */
  skyTop: RGB;
  skyMid: RGB;
  horizon: RGB;
  sun: RGB;
  grid: RGB;
  particle: RGB;
}

export const MOODS: Record<Mood, MoodPalette> = {
  speed: {
    label: 'Heatwave',
    accent: '#ff3fd2',
    accent2: '#ffb22e',
    skyTop: [8, 3, 18],
    skyMid: [52, 6, 58],
    horizon: [255, 70, 120],
    sun: [255, 178, 46],
    grid: [255, 63, 210],
    particle: [255, 196, 120],
  },
  easy: {
    label: 'Coolant',
    accent: '#2ee8ff',
    accent2: '#21d3a4',
    skyTop: [2, 8, 18],
    skyMid: [4, 38, 58],
    horizon: [33, 211, 200],
    sun: [150, 255, 236],
    grid: [46, 232, 255],
    particle: [160, 250, 255],
  },
  long: {
    label: 'Solar UV',
    accent: '#ffc94a',
    accent2: '#9a6bff',
    skyTop: [6, 3, 20],
    skyMid: [40, 14, 86],
    horizon: [154, 107, 255],
    sun: [255, 201, 74],
    grid: [176, 130, 255],
    particle: [255, 220, 150],
  },
  rest: {
    label: 'Midnight',
    accent: '#86b6ff',
    accent2: '#5c6cff',
    skyTop: [3, 4, 14],
    skyMid: [14, 18, 52],
    horizon: [72, 96, 210],
    sun: [134, 182, 255],
    grid: [92, 108, 255],
    particle: [170, 200, 255],
  },
};

export const KIND_GLYPH: Record<string, string> = {
  speed: '⚡',
  easy: '≈',
  long: '∞',
  test: '◎',
  rest: '◐',
};
