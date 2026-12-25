import { LocalStorageRepository } from './localStorageRepository';
import type { PlanRepository } from './PlanRepository';

/** The single place that picks the active storage adapter. */
export const repository: PlanRepository = new LocalStorageRepository();

export type { PlanRepository } from './PlanRepository';
export { requestPersistence, persistLabel, type PersistStatus } from './persistence';
export { exportBackup, importBackupFile, parseBackup, serializeBackup } from './backup';
export { seedDemoWeek4 } from './seed';
export { STORAGE_KEY, LEGACY_STORAGE_PREFIX } from './localStorageRepository';
export { migrate, MigrationError } from './migrations';
