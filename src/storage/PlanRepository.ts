import type { AppState } from '../domain/types';

/**
 * Persistence boundary. UI code talks only to this interface, so swapping
 * localStorage for Firestore (or anything else) = add an adapter, change one
 * line in `src/storage/index.ts`.
 */
export interface PlanRepository {
  /** Returns migrated state, or null when nothing is stored yet. */
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
  clear(): Promise<void>;
  /** Optional: notify when another tab/device changed data. */
  subscribe?(cb: (state: AppState) => void): () => void;
}
