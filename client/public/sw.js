const CACHE_VERSION = 'wbh-v6';
const STATIC_CACHE = 'wbh-static-' + CACHE_VERSION;
const API_CACHE = 'wbh-api-' + CACHE_VERSION;
const MAX_API_ENTRIES = 20;

const CACHEABLE_API_PATTERNS = [
  '/api/service-guy/machines',
  '/api/error-codes/stats',
  '/api/service-guy/repair-tickets',
  '/api/service-guy/maintenance-plans',
  '/api/service-guy/history',
];

const API_CODE_PATTERN = /\/api\/service-guy\/(code|search|manufacturers)/;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => {
      return Promise.all(
        names
          .filter((name) => name !== STATIC_CACHE && name !== API_CACHE)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    for (let i = 0; i < keys.length - maxItems; i++) {
      await cache.delete(keys[i]);
    }
  }
}

function isApiCacheable(url) {
  const path = new URL(url).pathname;
  if (CACHEABLE_API_PATTERNS.some((p) => path.startsWith(p))) return true;
  if (API_CODE_PATTERN.test(path)) return true;
  return false;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    if (!isApiCacheable(url.href)) return;

    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(API_CACHE).then((cache) => {
              cache.put(event.request, clone);
              trimCache(API_CACHE, MAX_API_ENTRIES);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return new Response(
              JSON.stringify({ success: false, error: 'Offline', offline: true }),
              { headers: { 'Content-Type': 'application/json' } }
            );
          });
        })
    );
    return;
  }

  if (url.pathname.match(/\.(js|css|png|jpg|svg|ico|woff2?)$/)) {
    // Hashed asset paths under /assets/ are immutable per-build. If a request 404s,
    // it means the user is on a stale HTML referencing a deleted chunk — DO NOT
    // serve a stale cached version; let the 404 propagate so the chunk-load error
    // boundary can purge caches and reload. Only fall back to cache on true
    // network failure (offline).
    const isHashedAsset = url.pathname.startsWith('/assets/');
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, clone));
            return response;
          }
          if (isHashedAsset && (response.status === 404 || response.status === 403)) {
            return response;
          }
          return caches.match(event.request).then((cached) => cached || response);
        })
        .catch(() => {
          return caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return new Response('', { status: 503 });
          });
        })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        return response;
      })
      .catch(() => {
        return new Response(
          '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>WashBizHub — Offline</title></head><body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#09152B;color:#fff;margin:0"><div style="text-align:center"><h1 style="color:#C8A661">WashBizHub</h1><p>You appear to be offline. Please check your connection.</p></div></body></html>',
          { headers: { 'Content-Type': 'text/html' } }
        );
      })
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
  if (event.data === 'getCacheStatus') {
    caches.open(API_CACHE).then((cache) => {
      cache.keys().then((keys) => {
        event.ports[0].postMessage({
          type: 'cacheStatus',
          cachedApis: keys.length,
          ready: keys.length > 0,
        });
      });
    });
  }
});
