// Offline cache for Lieblingsrezepte. Raise the version to throw away old cached files.
const CACHE = 'lieblingsrezepte-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== self.location.origin && !font) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (font) {
      // fonts never change: cache first
      const hit = await cache.match(event.request);
      if (hit) return hit;
      try { const res = await fetch(event.request); cache.put(event.request, res.clone()); return res; }
      catch (e) { return Response.error(); }
    }
    // app files: network first so updates arrive, cache when offline
    try {
      const res = await fetch(event.request);
      if (res.ok) cache.put(event.request, res.clone());
      return res;
    } catch (e) {
      return (await cache.match(event.request, { ignoreSearch: true })) || (await cache.match('./index.html')) || Response.error();
    }
  })());
});
