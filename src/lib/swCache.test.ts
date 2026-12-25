import { describe, expect, it } from 'vitest';
import { CACHE_PREFIX } from '../config';
import { buildPrecacheName, isStaleAppCache } from './swCache';

describe('swCache helpers', () => {
  it('builds deterministic CACHE_PREFIX-scoped precache names that change with manifest entries', () => {
    const a = buildPrecacheName([
      { url: 'index.html', revision: 'aaa' },
      { url: 'assets/app.js', revision: null },
    ]);
    const b = buildPrecacheName([
      { url: 'assets/app.js', revision: null },
      { url: 'index.html', revision: 'aaa' },
    ]);
    const c = buildPrecacheName([
      { url: 'index.html', revision: 'bbb' },
      { url: 'assets/app.js', revision: null },
    ]);

    expect(a.startsWith(CACHE_PREFIX)).toBe(true);
    expect(a).toBe(b);
    expect(c).not.toBe(a);
  });

  it('marks only older caches starting with CACHE_PREFIX as stale', () => {
    const current = 'justintime-precache-12345678';
    expect(isStaleAppCache('justintime-precache-00000000', current)).toBe(true);
    expect(isStaleAppCache('justintime-legacy', current)).toBe(true);
    expect(isStaleAppCache(current, current)).toBe(false);
    expect(isStaleAppCache('otherapp-v1', current)).toBe(false);
    expect(isStaleAppCache('workbox-precache-v2-https://justindewit.github.io/other/', current)).toBe(false);
    expect(isStaleAppCache('justintime2-precache-1', current)).toBe(false);
  });
});
