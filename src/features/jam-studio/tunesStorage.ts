import type { JamTune } from '../../theme/sound';

const KEY = 'justintime:tunes';
const MAX_TUNES = 20;

export function loadSavedTunes(): JamTune[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((t): t is JamTune => Boolean(t && typeof t.id === 'string' && Array.isArray(t.events)));
  } catch {
    return [];
  }
}

function writeSavedTunes(tunes: JamTune[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(tunes.slice(0, MAX_TUNES)));
  } catch {
    // storage full or unavailable — fail silently so jamming still works
  }
}

export function saveUserTune(tune: JamTune): JamTune[] {
  const existing = loadSavedTunes().filter((t) => t.id !== tune.id);
  const clean: JamTune = { ...tune, preset: false, updatedAt: new Date().toISOString() };
  const next = [clean, ...existing].slice(0, MAX_TUNES);
  writeSavedTunes(next);
  return next;
}

export function deleteUserTune(id: string): JamTune[] {
  const next = loadSavedTunes().filter((t) => t.id !== id);
  writeSavedTunes(next);
  return next;
}
