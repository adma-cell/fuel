// Offline support. App files are cached on install; the app works with no signal.
// Bump VERSION whenever app files change so phones pick up the update.
const VERSION = 'fuel-v2.0.0';
const FILES = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/calc.js',
  './js/units.js',
  './js/store.js',
  './js/sports.js',
  './js/motion.js',
  './fonts/archivo.woff2',
  './js/config.js',
  './js/stats.js',
  './js/install.js',
  './js/foods.js',
  './js/foods-grocery.js',
  './js/restaurants.js',
  './js/plan.js',
  './js/barcode.js',
  './js/share.js',
  './js/school.js',
  './js/extras.js',
  './js/insights.js',
  './js/vendor/zxing.min.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // barcode lookups go straight to the network

  // Network first for the page itself so updates show up; cache first for everything else.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});
