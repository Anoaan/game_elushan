// Service Worker for Elushan Arena PWA: fast repeat loads & offline support!
const CACHE_NAME = 'elushan-arena-v6';
const PRECACHE = [
  './',
  './index.html',
  './privacy.html',
  './manifest.json',
  './css/styles.css',
  './js/data.js',
  './js/audio.js',
  './js/net.js',
  './js/renderer.js',
  './js/engine.js',
  './js/main.js',
  './assets/bg-dino.jpg',
  './assets/bg-city.jpg',
  './assets/char-kai.jpg',
  './assets/char-zed.jpg',
  './assets/char-hana.jpg',
  './assets/char-bima.jpg',
  './assets/sprite-kai-idle.png',
  './assets/sprite-kai-atk.png',
  './assets/sprite-zed-idle.png',
  './assets/sprite-zed-atk.png',
  './assets/sprite-hana-idle.png',
  './assets/sprite-hana-atk.png',
  './assets/sprite-bima-idle.png',
  './assets/sprite-bima-atk.png',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const isCode = req.destination === 'document' || req.destination === 'script' || req.destination === 'style';

  if (isCode) {
    // Network-first so GitHub Pages updates arrive immediately when online!
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
  } else {
    // Cache-first for sprites, backgrounds & icons for instant loads!
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        });
      })
    );
  }
});
