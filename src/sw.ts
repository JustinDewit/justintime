import { CACHE_PREFIX } from './config';
import { buildPrecacheName, isStaleAppCache, type PrecacheEntry } from './lib/swCache';

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwFetchEvent extends SwExtendableEvent {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface SwMessageEvent extends Event {
  data?: { type?: string } | null;
}

interface SwScope {
  __WB_MANIFEST: Array<string | PrecacheEntry>;
  registration: ServiceWorkerRegistration;
  clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'install', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: SwMessageEvent) => void): void;
}

const sw = self as unknown as SwScope;
const MANIFEST: Array<string | PrecacheEntry> = self.__WB_MANIFEST;
const CACHE_NAME = buildPrecacheName(MANIFEST, CACHE_PREFIX);

function normalizeResponse(res: Response): Response {
  if (!res.redirected) return res;
  const body = 'body' in res ? res.body : null;
  return new Response(body, {
    headers: res.headers,
    status: res.status,
    statusText: res.statusText,
  });
}

async function precacheAll(): Promise<void> {
  const cache = await caches.open(CACHE_NAME);
  const scope = sw.registration.scope;
  await Promise.all(
    MANIFEST.map(async (entry) => {
      const rawUrl = typeof entry === 'string' ? entry : entry.url;
      const revision = typeof entry === 'string' ? null : (entry.revision ?? null);
      const cacheUrl = new URL(rawUrl, scope).href;
      const fetchTarget = new URL(cacheUrl);
      if (revision) fetchTarget.searchParams.set('__wb_rev', revision);
      const res = await fetch(new Request(fetchTarget.href, { cache: 'reload' }));
      if (!res.ok) {
        throw new Error(`[sw] Failed to precache ${rawUrl}: HTTP ${res.status}`);
      }
      await cache.put(cacheUrl, normalizeResponse(res));
    }),
  );
}

sw.addEventListener('install', (event) => {
  // Do not call skipWaiting() here so prompt-based updates remain user-controlled.
  event.waitUntil(precacheAll());
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => isStaleAppCache(key, CACHE_NAME, CACHE_PREFIX)).map((key) => caches.delete(key)),
      );
      await sw.clients.claim();
    })(),
  );
});

sw.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // Let connectivity probes (`fetch('./index.html', { cache: 'no-store' })`) hit the real network.
  if (request.cache === 'no-store') return;

  const url = new URL(request.url);
  const scope = sw.registration.scope;
  if (url.origin !== new URL(scope).origin || !url.href.startsWith(scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(new URL('index.html', scope).href);
        if (cached) return cached;
        return fetch(request);
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const exact = await cache.match(request.url);
      if (exact) return exact;
      if (url.search) {
        const stripped = await cache.match(`${url.origin}${url.pathname}`);
        if (stripped) return stripped;
      }
      return fetch(request);
    })(),
  );
});
