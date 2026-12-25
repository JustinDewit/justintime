import { APP_ID, STORAGE_PREFIX } from '../config';
import type { AppState } from '../domain/types';
import { migrate } from './migrations';
import type { PlanRepository } from './PlanRepository';

export const STORAGE_KEY = `${STORAGE_PREFIX}state`;
export const LEGACY_STORAGE_PREFIX = `${APP_ID}:`;
const BACKUP_KEY = `${STORAGE_PREFIX}state_prev`;
const LEGACY_STORAGE_KEY = `${LEGACY_STORAGE_PREFIX}state`;
const LEGACY_BACKUP_KEY = `${LEGACY_STORAGE_PREFIX}state:prev`;

/** Minimal Storage shape so tests can inject an in-memory map. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

type ParseResult = { ok: true; state: AppState } | { ok: false; error: unknown };

function tryParseAndMigrate(raw: string): ParseResult {
  try {
    return { ok: true, state: migrate(JSON.parse(raw)) };
  } catch (error) {
    return { ok: false, error };
  }
}

export class LocalStorageRepository implements PlanRepository {
  constructor(private kv: KV = globalThis.localStorage) {}

  private quarantine(raw: string): void {
    try {
      this.kv.setItem(`${STORAGE_PREFIX}state_corrupt_${Date.now()}`, raw);
    } catch {
      /* ignore quota / private-mode errors */
    }
  }

  private tryLoadBackup(key: string): AppState | null {
    const raw = this.kv.getItem(key);
    if (!raw) return null;
    const parsed = tryParseAndMigrate(raw);
    if (!parsed.ok) {
      console.error('[storage] failed to load backup state', parsed.error);
      return null;
    }
    return parsed.state;
  }

  private migrateLegacyKeys(state: AppState): void {
    try {
      this.kv.setItem(STORAGE_KEY, JSON.stringify(state));
      this.kv.removeItem(LEGACY_STORAGE_KEY);
      this.kv.removeItem(LEGACY_BACKUP_KEY);
    } catch {
      /* ignore quota / private-mode errors */
    }
  }

  async load(): Promise<AppState | null> {
    const raw = this.kv.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = tryParseAndMigrate(raw);
      if (parsed.ok) return parsed.state;
      // Keep the unreadable payload aside instead of silently wiping it.
      this.quarantine(raw);
      console.error('[storage] failed to load state', parsed.error);
      return this.tryLoadBackup(BACKUP_KEY);
    }

    const legacyRaw = this.kv.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return null;

    const legacyParsed = tryParseAndMigrate(legacyRaw);
    if (legacyParsed.ok) {
      this.migrateLegacyKeys(legacyParsed.state);
      return legacyParsed.state;
    }

    this.quarantine(legacyRaw);
    console.error('[storage] failed to load legacy state', legacyParsed.error);
    const legacyBackup = this.tryLoadBackup(LEGACY_BACKUP_KEY);
    if (legacyBackup) {
      this.migrateLegacyKeys(legacyBackup);
      return legacyBackup;
    }
    return null;
  }

  async save(state: AppState): Promise<void> {
    const prev = this.kv.getItem(STORAGE_KEY);
    if (prev) this.kv.setItem(BACKUP_KEY, prev); // one-step rollback copy
    this.kv.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  async clear(): Promise<void> {
    this.kv.removeItem(STORAGE_KEY);
  }

  subscribe(cb: (state: AppState) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        const parsed = tryParseAndMigrate(e.newValue);
        if (parsed.ok) cb(parsed.state);
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
}
