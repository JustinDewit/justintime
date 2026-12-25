import { describe, expect, it, vi } from 'vitest';
import { APP_ID, CACHE_PREFIX, STORAGE_PREFIX } from '../config';
import {
  buildCacheBustUrl,
  checkConnectivity,
  clearAppCaches,
  clearScopedIndexedDB,
  clearScopedLocalStorage,
  fullResetApp,
  getAppBaseUrl,
  LEGACY_STORAGE_PREFIX,
  stripReloadParam,
  unregisterAppServiceWorkers,
  updateApp,
  type CacheStorageLike,
  type HistoryLike,
  type IndexedDbFactoryLike,
  type ServiceWorkerContainerLike,
  type StorageLike,
} from './appLifecycle';

function makeStorage(initial: Record<string, string>): StorageLike & { data: Map<string, string>; clear: ReturnType<typeof vi.fn> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    get length() {
      return data.size;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    clear: vi.fn(() => {
      throw new Error('localStorage.clear() must never be called');
    }),
  };
}

function makeSw(scopes: string[]) {
  const unregistered: string[] = [];
  const sw: ServiceWorkerContainerLike = {
    getRegistrations: async () =>
      scopes.map((scope) => ({
        scope,
        unregister: async () => {
          unregistered.push(scope);
          return true;
        },
      })),
  };
  return { sw, unregistered };
}

function makeCaches(names: string[]) {
  const deleted: string[] = [];
  const cacheStorage: CacheStorageLike = {
    keys: async () => [...names],
    delete: async (name) => {
      deleted.push(name);
      return true;
    },
  };
  return { cacheStorage, deleted };
}

function makeIdb(names: string[]) {
  const deleted: string[] = [];
  const idb: IndexedDbFactoryLike = {
    databases: async () => names.map((name) => ({ name })),
    deleteDatabase: (name) => {
      deleted.push(name);
      const req = {
        onsuccess: null as ((ev: Event) => unknown) | null,
        onerror: null as ((ev: Event) => unknown) | null,
        onblocked: null as ((ev: Event) => unknown) | null,
      };
      queueMicrotask(() => req.onsuccess?.({} as Event));
      return req;
    },
  };
  return { idb, deleted };
}

describe('app config prefixes', () => {
  it('defines single-source-of-truth prefixes for JustInTime', () => {
    expect(APP_ID).toBe('justintime');
    expect(CACHE_PREFIX).toBe('justintime-');
    expect(STORAGE_PREFIX).toBe('justintime_');
    expect(LEGACY_STORAGE_PREFIX).toBe('justintime:');
  });
});

describe('checkConnectivity', () => {
  it('fetches ./index.html with cache no-store and returns true on ok', async () => {
    const fetchFn = vi.fn(async () => new Response('ok', { status: 200 }));
    await expect(checkConnectivity(fetchFn as unknown as typeof fetch)).resolves.toBe(true);
    expect(fetchFn).toHaveBeenCalledWith(
      './index.html',
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('returns false on HTTP error or rejected fetch', async () => {
    const errRes = vi.fn(async () => new Response('nope', { status: 500 }));
    await expect(checkConnectivity(errRes as unknown as typeof fetch)).resolves.toBe(false);

    const rejected = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(checkConnectivity(rejected as unknown as typeof fetch)).resolves.toBe(false);
  });
});

describe('scoped cleanup helpers', () => {
  const href = 'https://justindewit.github.io/justintime/';
  const baseUrl = getAppBaseUrl(href);

  it('unregisters only Service Worker registrations matching this app base URL', async () => {
    const { sw, unregistered } = makeSw([
      'https://justindewit.github.io/justintime/',
      'https://justindewit.github.io/other/',
      'https://justindewit.github.io/',
      'https://justindewit.github.io/justintime/sub/',
    ]);
    await unregisterAppServiceWorkers(sw, baseUrl);
    expect(unregistered).toEqual(['https://justindewit.github.io/justintime/']);
  });

  it('deletes only caches starting with CACHE_PREFIX', async () => {
    const { cacheStorage, deleted } = makeCaches([
      'justintime-precache-abc12345',
      'justintime-old',
      'otherapp-v1',
      'workbox-precache-v2-https://justindewit.github.io/other/',
      'justintime2-v1',
    ]);
    await clearAppCaches(cacheStorage);
    expect(deleted).toEqual(['justintime-precache-abc12345', 'justintime-old']);
  });

  it('collects matching localStorage keys first and leaves sibling and generic keys untouched', () => {
    const storage = makeStorage({
      justintime_state: '{}',
      justintime_state_prev: '{}',
      justintime_extra: '1',
      'justintime:state': '{}',
      'justintime:state:prev': '{}',
      other_state: 'keep',
      settings: 'keep',
      history: 'keep',
      justintime2_state: 'keep',
    });
    const removed = clearScopedLocalStorage(storage);
    expect(removed).toEqual([
      'justintime_state',
      'justintime_state_prev',
      'justintime_extra',
      'justintime:state',
      'justintime:state:prev',
    ]);
    expect(storage.clear).not.toHaveBeenCalled();
    expect([...storage.data.keys()]).toEqual(['other_state', 'settings', 'history', 'justintime2_state']);
  });

  it('deletes only IndexedDB databases starting with justintime-', async () => {
    const { idb, deleted } = makeIdb(['justintime-cache', 'justintime-sync', 'other-db', 'justintime2-db']);
    await clearScopedIndexedDB(idb);
    expect(deleted).toEqual(['justintime-cache', 'justintime-sync']);
  });
});

describe('reload cache-bust param helpers', () => {
  it('appends _r query param cleanly while preserving existing query and hash', () => {
    expect(buildCacheBustUrl('https://justindewit.github.io/justintime/?tab=settings#top', 1700000000000)).toBe(
      'https://justindewit.github.io/justintime/?tab=settings&_r=1700000000000#top',
    );
  });

  it('strips _r cleanly without leaving a dangling question mark', () => {
    const replaceState = vi.fn();
    const hist: HistoryLike = { state: { a: 1 }, replaceState };
    expect(stripReloadParam({ href: 'https://justindewit.github.io/justintime/?_r=123#sec' }, hist)).toBe(true);
    expect(replaceState).toHaveBeenCalledWith({ a: 1 }, '', '/justintime/#sec');
  });

  it('preserves other query params and hash when stripping _r', () => {
    const replaceState = vi.fn();
    const hist: HistoryLike = { state: null, replaceState };
    expect(stripReloadParam({ href: 'https://justindewit.github.io/justintime/?foo=1&_r=123&bar=2#top' }, hist)).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/justintime/?foo=1&bar=2#top');
  });

  it('no-ops when _r is absent', () => {
    const replaceState = vi.fn();
    const hist: HistoryLike = { state: null, replaceState };
    expect(stripReloadParam({ href: 'https://justindewit.github.io/justintime/?foo=1' }, hist)).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe('updateApp', () => {
  const href = 'https://justindewit.github.io/justintime/';

  it('stops without wiping anything when offline', async () => {
    const { sw, unregistered } = makeSw([href]);
    const { cacheStorage, deleted } = makeCaches(['justintime-precache-1']);
    const storage = makeStorage({ justintime_state: 'keep' });
    const reload = vi.fn();
    const res = await updateApp({
      href,
      fetchFn: (async () => {
        throw new Error('offline');
      }) as unknown as typeof fetch,
      sw,
      cacheStorage,
      storage,
      reload,
    });
    expect(res).toEqual({ status: 'offline' });
    expect(unregistered).toEqual([]);
    expect(deleted).toEqual([]);
    expect(storage.data.get('justintime_state')).toBe('keep');
    expect(reload).not.toHaveBeenCalled();
  });

  it('unregisters scoped SW, deletes scoped caches, preserves localStorage, and reloads with ?_r=', async () => {
    const { sw, unregistered } = makeSw([href, 'https://justindewit.github.io/other/']);
    const { cacheStorage, deleted } = makeCaches(['justintime-precache-1', 'other-v1']);
    const storage = makeStorage({ justintime_state: 'keep', other_state: 'keep' });
    const reload = vi.fn();
    const res = await updateApp({
      href,
      now: 424242,
      fetchFn: (async () => new Response('ok', { status: 200 })) as unknown as typeof fetch,
      sw,
      cacheStorage,
      storage,
      reload,
    });
    expect(res).toEqual({ status: 'reloading' });
    expect(unregistered).toEqual([href]);
    expect(deleted).toEqual(['justintime-precache-1']);
    expect(storage.data.get('justintime_state')).toBe('keep');
    expect(storage.data.get('other_state')).toBe('keep');
    expect(reload).toHaveBeenCalledWith('https://justindewit.github.io/justintime/?_r=424242');
  });
});

describe('fullResetApp', () => {
  const href = 'https://justindewit.github.io/justintime/';

  it('clears scoped storage/IDB/SW/caches and reloads with ?_r= when online', async () => {
    const { sw, unregistered } = makeSw([href, 'https://justindewit.github.io/other/']);
    const { cacheStorage, deleted } = makeCaches(['justintime-precache-1', 'other-v1']);
    const storage = makeStorage({
      justintime_state: 'wipe',
      'justintime:state': 'wipe',
      other_state: 'keep',
      settings: 'keep',
    });
    const { idb, deleted: deletedDbs } = makeIdb(['justintime-db', 'other-db']);
    const reload = vi.fn();
    const res = await fullResetApp({
      href,
      now: 987654,
      fetchFn: (async () => new Response('ok', { status: 200 })) as unknown as typeof fetch,
      sw,
      cacheStorage,
      storage,
      idb,
      reload,
    });
    expect(res).toEqual({ status: 'reloading' });
    expect([...storage.data.keys()]).toEqual(['other_state', 'settings']);
    expect(storage.clear).not.toHaveBeenCalled();
    expect(deletedDbs).toEqual(['justintime-db']);
    expect(unregistered).toEqual([href]);
    expect(deleted).toEqual(['justintime-precache-1']);
    expect(reload).toHaveBeenCalledWith('https://justindewit.github.io/justintime/?_r=987654');
  });

  it('clears scoped storage/IDB while keeping SW and caches intact when offline', async () => {
    const { sw, unregistered } = makeSw([href]);
    const { cacheStorage, deleted } = makeCaches(['justintime-precache-1']);
    const storage = makeStorage({
      justintime_state: 'wipe',
      other_state: 'keep',
    });
    const { idb, deleted: deletedDbs } = makeIdb(['justintime-db', 'other-db']);
    const reload = vi.fn();
    const res = await fullResetApp({
      href,
      fetchFn: (async () => {
        throw new Error('offline');
      }) as unknown as typeof fetch,
      sw,
      cacheStorage,
      storage,
      idb,
      reload,
    });
    expect(res).toEqual({ status: 'offline-reset' });
    expect([...storage.data.keys()]).toEqual(['other_state']);
    expect(deletedDbs).toEqual(['justintime-db']);
    expect(unregistered).toEqual([]);
    expect(deleted).toEqual([]);
    expect(reload).not.toHaveBeenCalled();
  });
});
