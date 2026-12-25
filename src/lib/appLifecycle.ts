import { APP_ID, CACHE_PREFIX, STORAGE_PREFIX } from '../config';

export const LEGACY_STORAGE_PREFIX = `${APP_ID}:`;
export const RELOAD_PARAM = '_r';

export type UpdateResult = { status: 'offline' } | { status: 'reloading' };
export type ResetResult = { status: 'offline-reset' } | { status: 'reloading' };

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  removeItem(key: string): void;
}

export interface ServiceWorkerRegistrationLike {
  scope: string;
  unregister(): Promise<boolean>;
}

export interface ServiceWorkerContainerLike {
  getRegistrations(): Promise<readonly ServiceWorkerRegistrationLike[]>;
}

export interface CacheStorageLike {
  keys(): Promise<string[]>;
  delete(cacheName: string): Promise<boolean>;
}

export interface IndexedDbFactoryLike {
  databases?: () => Promise<Array<{ name?: string | null }>>;
  deleteDatabase(name: string): {
    onsuccess: ((ev: Event) => unknown) | null;
    onerror: ((ev: Event) => unknown) | null;
    onblocked: ((ev: Event) => unknown) | null;
  };
}

export interface LocationLike {
  href: string;
}

export interface HistoryLike {
  state: unknown;
  replaceState(data: unknown, unused: string, url?: string | URL | null): void;
}

export interface LifecycleDeps {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  sw?: ServiceWorkerContainerLike | null;
  cacheStorage?: CacheStorageLike | null;
  storage?: StorageLike | null;
  idb?: IndexedDbFactoryLike | null;
  href?: string;
  now?: number;
  reload?: (url: string) => void;
}

export function getAppBaseUrl(href = typeof window !== 'undefined' ? window.location.href : 'http://localhost/'): string {
  return new URL('./', href).href;
}

/** Probe real network reachability without relying on navigator.onLine alone. */
export async function checkConnectivity(
  fetchFn: typeof fetch | undefined = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined,
  timeoutMs = 8000,
): Promise<boolean> {
  if (!fetchFn) return false;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
  const timer = controller ? globalThis.setTimeout(() => controller.abort(), timeoutMs) : undefined;
  try {
    const res = await fetchFn('./index.html', {
      cache: 'no-store',
      ...(controller ? { signal: controller.signal } : {}),
    });
    return Boolean(res?.ok);
  } catch {
    return false;
  } finally {
    if (timer !== undefined) globalThis.clearTimeout(timer);
  }
}

/** Unregister only Service Worker registrations whose scope matches this app's base URL. */
export async function unregisterAppServiceWorkers(
  sw: ServiceWorkerContainerLike | null | undefined = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined,
  baseUrl = getAppBaseUrl(),
): Promise<string[]> {
  if (!sw?.getRegistrations) return [];
  const regs = await sw.getRegistrations();
  const unregistered: string[] = [];
  await Promise.all(
    regs
      .filter((reg) => reg.scope === baseUrl)
      .map(async (reg) => {
        await reg.unregister();
        unregistered.push(reg.scope);
      }),
  );
  return unregistered;
}

/** Delete only Cache API buckets whose name starts with CACHE_PREFIX. */
export async function clearAppCaches(
  cacheStorage: CacheStorageLike | null | undefined = typeof globalThis !== 'undefined' && 'caches' in globalThis
    ? globalThis.caches
    : undefined,
  prefix = CACHE_PREFIX,
): Promise<string[]> {
  if (!cacheStorage?.keys) return [];
  const names = await cacheStorage.keys();
  const targets = names.filter((name) => name.startsWith(prefix));
  await Promise.all(targets.map((name) => cacheStorage.delete(name)));
  return targets;
}

/** Collect matching localStorage keys into an array first, then remove only those keys (never calls clear()). */
export function clearScopedLocalStorage(
  storage: StorageLike | null | undefined = typeof globalThis !== 'undefined' && 'localStorage' in globalThis
    ? globalThis.localStorage
    : undefined,
  prefixes: readonly string[] = [STORAGE_PREFIX, LEGACY_STORAGE_PREFIX],
): string[] {
  if (!storage) return [];
  const toRemove: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && prefixes.some((p) => key.startsWith(p))) {
      toRemove.push(key);
    }
  }
  for (const key of toRemove) {
    storage.removeItem(key);
  }
  return toRemove;
}

/** Delete only IndexedDB databases whose name starts with `${APP_ID}-`. */
export async function clearScopedIndexedDB(
  idb: IndexedDbFactoryLike | null | undefined = typeof globalThis !== 'undefined' && 'indexedDB' in globalThis
    ? (globalThis.indexedDB as unknown as IndexedDbFactoryLike)
    : undefined,
  prefix = CACHE_PREFIX,
): Promise<string[]> {
  if (!idb?.databases) return [];
  let dbs: Array<{ name?: string | null }>;
  try {
    dbs = await idb.databases();
  } catch {
    return [];
  }
  const targets = dbs.map((d) => d.name).filter((name): name is string => typeof name === 'string' && name.startsWith(prefix));
  await Promise.all(
    targets.map(
      (name) =>
        new Promise<void>((resolve) => {
          try {
            const req = idb.deleteDatabase(name);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
            req.onblocked = () => resolve();
          } catch {
            resolve();
          }
        }),
    ),
  );
  return targets;
}

export function buildCacheBustUrl(
  href = typeof window !== 'undefined' ? window.location.href : 'http://localhost/',
  now = Date.now(),
): string {
  const url = new URL(href);
  url.searchParams.set(RELOAD_PARAM, String(now));
  return url.toString();
}

/** Strip the one-time `_r` cache-busting query parameter cleanly on startup. */
export function stripReloadParam(
  loc: LocationLike | undefined = typeof window !== 'undefined' ? window.location : undefined,
  hist: HistoryLike | undefined = typeof window !== 'undefined' ? window.history : undefined,
): boolean {
  if (!loc || !hist?.replaceState) return false;
  const url = new URL(loc.href);
  if (!url.searchParams.has(RELOAD_PARAM)) return false;
  url.searchParams.delete(RELOAD_PARAM);
  hist.replaceState(hist.state, '', `${url.pathname}${url.search}${url.hash}`);
  return true;
}

function defaultReload(url: string): void {
  if (typeof window !== 'undefined') {
    window.location.replace(url);
  }
}

/** Update app: check connectivity, unregister scoped SWs, delete scoped caches, keep localStorage, reload with ?_r=. */
export async function updateApp(deps: LifecycleDeps = {}): Promise<UpdateResult> {
  const online = await checkConnectivity(deps.fetchFn, deps.timeoutMs);
  if (!online) return { status: 'offline' };

  const href = deps.href ?? (typeof window !== 'undefined' ? window.location.href : 'http://localhost/');
  const baseUrl = getAppBaseUrl(href);
  await unregisterAppServiceWorkers(deps.sw, baseUrl);
  await clearAppCaches(deps.cacheStorage, CACHE_PREFIX);

  const reload = deps.reload ?? defaultReload;
  reload(buildCacheBustUrl(href, deps.now));
  return { status: 'reloading' };
}

/** Full reset: wipe scoped localStorage/IndexedDB; if online also clear scoped SW/caches and reload, else keep caches intact. */
export async function fullResetApp(deps: LifecycleDeps = {}): Promise<ResetResult> {
  clearScopedLocalStorage(deps.storage, [STORAGE_PREFIX, LEGACY_STORAGE_PREFIX]);
  await clearScopedIndexedDB(deps.idb, CACHE_PREFIX);

  const online = await checkConnectivity(deps.fetchFn, deps.timeoutMs);
  if (!online) return { status: 'offline-reset' };

  const href = deps.href ?? (typeof window !== 'undefined' ? window.location.href : 'http://localhost/');
  const baseUrl = getAppBaseUrl(href);
  await unregisterAppServiceWorkers(deps.sw, baseUrl);
  await clearAppCaches(deps.cacheStorage, CACHE_PREFIX);

  const reload = deps.reload ?? defaultReload;
  reload(buildCacheBustUrl(href, deps.now));
  return { status: 'reloading' };
}
