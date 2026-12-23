// Serve from the cache so the app opens without a signal, and refresh the cache in the background.
// A new release therefore shows up the second time the app is opened.
const CACHE = 'flip7';
const FILES = [
  './', 'style.css', 'app.js', 'score.js', 'manifest.webmanifest', 'icons/icon-192.png',
  'fonts/bungee.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-700.woff2',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request.url, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fresh));
});
