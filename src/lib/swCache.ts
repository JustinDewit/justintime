import { CACHE_PREFIX } from '../config';

export interface PrecacheEntry {
  url: string;
  revision?: string | null;
}

/** Deterministic 32-bit FNV-1a hex digest over the precache manifest. */
export function hashManifest(entries: Array<string | PrecacheEntry>): string {
  const canonical = entries
    .map((e) => (typeof e === 'string' ? e : `${e.url}|${e.revision ?? ''}`))
    .sort()
    .join('\n');
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Build a precache bucket name strictly prefixed with CACHE_PREFIX. */
export function buildPrecacheName(entries: Array<string | PrecacheEntry>, prefix = CACHE_PREFIX): string {
  return `${prefix}precache-${hashManifest(entries)}`;
}

/** Only treat caches belonging to this app (matching prefix) and older than current as stale. */
export function isStaleAppCache(cacheName: string, currentCacheName: string, prefix = CACHE_PREFIX): boolean {
  return cacheName.startsWith(prefix) && cacheName !== currentCacheName;
}
