// Offline-Cache: App funktioniert nach dem ersten Öffnen auch ohne Netz.
const CACHE = 'reelcalculator-v109';
const FILES = ['./', './index.html', './manifest.json', './img/icon-192.png?v=4', './img/icon-512.png?v=4', './img/logo.png?v=4', './img/optimal.png', './img/params.png', './img/scale.png', './img/btn-incdec.jpg?v=4', './img/btn-optimize.jpg?v=4', './img/settings.png?v=1', './img/theme-1.jpg?v=1', './img/theme-2.jpg?v=1', './img/theme-3.jpg?v=1', './img/theme-4.jpg?v=1', './img/theme-5.jpg?v=1', './img/theme-6.jpg?v=1', './img/theme-7.jpg?v=1', './img/theme-8.jpg?v=1', './img/theme-9.jpg?v=1', './img/theme-10.jpg?v=1', './img/theme-11.jpg?v=1', './img/theme-12.jpg?v=1', './img/theme-13.jpg?v=1'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Netz zuerst (damit Updates ankommen), sonst Cache
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/api/')) return;   // API nie cachen
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
