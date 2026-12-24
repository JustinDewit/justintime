export type PersistStatus = 'persisted' | 'standard' | 'unsupported';

/** Ask the browser to protect our storage from eviction. Safe to call repeatedly. */
export async function requestPersistence(): Promise<PersistStatus> {
  const sm = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  if (!sm?.persist) return 'unsupported';
  try {
    if (await sm.persisted?.()) return 'persisted';
    return (await sm.persist()) ? 'persisted' : 'standard';
  } catch {
    return 'standard';
  }
}

export function persistLabel(s: PersistStatus): string {
  if (s === 'persisted') return 'Protected — browser will not evict your plan';
  if (s === 'standard') return 'Standard browser storage — install the PWA & back up periodically';
  return 'Persistence API unavailable — back up periodically';
}
