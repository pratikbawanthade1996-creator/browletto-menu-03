const CACHE_NAME = 'browletto-menu-v1';
const BASE_URL = new URL('./', self.registration.scope);
const SHELL_URLS = [
  BASE_URL.href,
  new URL('index.html', BASE_URL).href,
  new URL('style.css', BASE_URL).href,
  new URL('manifest.json', BASE_URL).href,
  new URL('images/icon-192.png', BASE_URL).href,
  new URL('images/icon-512.png', BASE_URL).href,
  new URL('images/apple-touch-icon.png', BASE_URL).href
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_URLS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok && new URL(event.request.url).origin === self.location.origin) {
          const responseCopy = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(event.request, responseCopy))
            .catch(error => console.error('Cache update failed:', error));
        }
        return response;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) return cachedResponse;

        if (event.request.mode === 'navigate') {
          const rootResponse = await caches.match(BASE_URL.href);
          if (rootResponse) return rootResponse;
        }

        return Response.error();
      })
  );
});
