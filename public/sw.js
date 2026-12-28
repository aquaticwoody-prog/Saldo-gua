const CACHE_NAME = 'saldo-gua-v2';
const APP_BASE_URL = new URL('./', self.registration.scope);
const APP_SHELL = [
  APP_BASE_URL.href,
  new URL('manifest.webmanifest', APP_BASE_URL).href,
  new URL('icons/icon-192.png', APP_BASE_URL).href,
  new URL('icons/icon-512.png', APP_BASE_URL).href,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('saldo-gua-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  const apiPath = new URL('api/', APP_BASE_URL).pathname;
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith(apiPath)
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      let response;
      try {
        response = await fetch(request);
      } catch (networkError) {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === 'navigate') {
          const appShell = await caches.match(APP_BASE_URL.href);
          if (appShell) return appShell;
        }

        throw networkError;
      }

      if (response.ok) {
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        } catch (cacheError) {
          console.warn('Could not update the offline cache:', cacheError);
        }
      }
      return response;
    })(),
  );
});
