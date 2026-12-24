/**
 * Future read-only Garmin activity pulls (e.g. Garmin Personal API through a
 * small proxy that holds OAuth tokens). No UI code depends on an implementation;
 * the app only ever sees `GarminSyncAdapter`.
 *
 * Deliberately NOT implemented: credential scraping or unofficial private APIs.
 */

export interface GarminActivitySummary {
  /** Garmin activity id. */
  externalId: string;
  /** Local calendar date of the activity start, `YYYY-MM-DD`. */
  date: string;
  distanceKm: number;
  durationMin: number;
  avgHr?: number;
  name?: string;
}

export interface GarminSyncAdapter {
  readonly kind: 'none' | 'personal-api-proxy';
  isConnected(): Promise<boolean>;
  /** Activities between two local dates (inclusive). */
  listActivities(from: string, to: string): Promise<GarminActivitySummary[]>;
}

export class DisconnectedGarminSync implements GarminSyncAdapter {
  readonly kind = 'none' as const;
  async isConnected(): Promise<boolean> {
    return false;
  }
  async listActivities(): Promise<GarminActivitySummary[]> {
    return [];
  }
}

export const garminSync: GarminSyncAdapter = new DisconnectedGarminSync();
