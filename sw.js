// Serve from the cache so the app opens without a signal, and refresh the cache in the background.
// A new release therefore shows up the second time the app is opened.
const CACHE = 'flip7';
const FILES = [
  './', 'style.css', 'app.js', 'score.js', 'manifest.webmanifest', 'icons/icon-192.png',
  'fonts/bungee.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-700.woff2',
];

// addAll stores every file or none, so the cache never mixes two releases.
const refresh = async () => (await caches.open(CACHE)).addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })));

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(refresh());
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.waitUntil(refresh().catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
