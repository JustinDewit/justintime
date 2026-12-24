import { todayISO } from '../domain/dates';
import type { AppState } from '../domain/types';
import { deliverFile, type DeliverResult } from '../lib/deliver';
import { migrate } from './migrations';

/** JSON backup / restore. Backups are the full AppState incl. schemaVersion. */

export function serializeBackup(state: AppState): string {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString(), app: 'JustInTime' }, null, 2);
}

export async function exportBackup(state: AppState): Promise<DeliverResult> {
  return deliverFile(serializeBackup(state), `justintime-backup-${todayISO()}.json`, 'application/json', {
    title: 'JustInTime backup',
    textTwin: true,
  });
}

export function parseBackup(text: string): AppState {
  const raw = JSON.parse(text) as Record<string, unknown>;
  delete raw.exportedAt;
  delete raw.app;
  return migrate(raw);
}

export async function importBackupFile(file: File): Promise<AppState> {
  return parseBackup(await file.text());
}
