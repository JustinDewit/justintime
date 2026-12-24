import type { AppState } from '../domain/types';
import type { PlanRepository } from './PlanRepository';

/**
 * Cloud sync — STUB (not wired in v1).
 *
 * Plan for Firebase Cloud Firestore (Spark free tier):
 *   1. `npm i firebase`; init with
 *        initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
 *      so the app stays offline-first.
 *   2. Sign in (Firebase Auth, Google provider) → uid becomes `ownerId` on every record.
 *   3. Layout: users/{uid}/meta/state  (settings, prefs, schemaVersion)
 *              users/{uid}/workouts/{id}
 *              users/{uid}/holidays/{id}
 *   4. Merge rule: per-record last-write-wins on `updatedAt` (ISO strings compare lexically).
 *   5. Implement `FirestoreRepository implements PlanRepository` and swap it in
 *      `src/storage/index.ts`. No UI changes required.
 */
export interface CloudSyncAdapter {
  readonly kind: string;
  isAvailable(): boolean;
  /** Push local state, pull remote, return merged state. */
  sync(local: AppState): Promise<AppState>;
}

export class NotConfiguredCloudSync implements CloudSyncAdapter {
  readonly kind = 'none';
  isAvailable(): boolean {
    return false;
  }
  async sync(local: AppState): Promise<AppState> {
    return local;
  }
}

/** Placeholder so the shape is obvious; throws if accidentally used. */
export class FirestoreRepository implements PlanRepository {
  async load(): Promise<AppState | null> {
    throw new Error('FirestoreRepository not implemented in v1 — see cloudSync.ts');
  }
  async save(): Promise<void> {
    throw new Error('FirestoreRepository not implemented in v1 — see cloudSync.ts');
  }
  async clear(): Promise<void> {
    throw new Error('FirestoreRepository not implemented in v1 — see cloudSync.ts');
  }
}

/** Last-write-wins merge of two record lists by id/updatedAt (ready for any cloud adapter). */
export function mergeById<T extends { id: string; updatedAt: string }>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const r of [...a, ...b]) {
    const cur = m.get(r.id);
    if (!cur || r.updatedAt > cur.updatedAt) m.set(r.id, r);
  }
  return [...m.values()];
}
