/* UNITE Spin service worker — versioned app-shell cache. Build id and precache list are stamped
   by scripts/prerender.ts. Strategy: network-first for navigations (fresh HTML, offline fallback),
   cache-first for immutable hashed assets. Competitive data is bundled into versioned JS, so an
   old cache can never present stale stats as current: a new build = a new cache. */
const BUILD_ID = '__BUILD_ID__';
const CACHE = `unite-spin-${BUILD_ID}`;
const PRECACHE = "__PRECACHE__";

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(Array.isArray(PRECACHE) ? PRECACHE : ['/']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('unite-spin-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Each page keeps its own copy (keyed by its path, without the query), so an offline visit to
    // /draft/ never gets the generator's HTML, nor the other way round.
    const page = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(page, copy));
          }
          return res;
        })
        .catch(() => caches.match(page).then((hit) => hit || caches.match('/'))),
    );
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/pokemon/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
