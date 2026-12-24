import type { AppState } from '../domain/types';
import { migrate } from './migrations';
import type { PlanRepository } from './PlanRepository';

export const STORAGE_KEY = 'justintime:state';
const BACKUP_KEY = 'justintime:state:prev';

/** Minimal Storage shape so tests can inject an in-memory map. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export class LocalStorageRepository implements PlanRepository {
  constructor(private kv: KV = globalThis.localStorage) {}

  async load(): Promise<AppState | null> {
    const raw = this.kv.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return migrate(JSON.parse(raw));
    } catch (err) {
      // Keep the unreadable payload aside instead of silently wiping it.
      this.kv.setItem(`${STORAGE_KEY}:corrupt:${Date.now()}`, raw);
      console.error('[storage] failed to load state', err);
      const prev = this.kv.getItem(BACKUP_KEY);
      return prev ? migrate(JSON.parse(prev)) : null;
    }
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
        try {
          cb(migrate(JSON.parse(e.newValue)));
        } catch {
          /* ignore foreign/corrupt writes */
        }
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
}
