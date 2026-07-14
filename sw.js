const CACHE = 'sandviper-v2';
const ASSETS = [
  './', './index.html', './f15.glb', './manifest.webmanifest',
  './icon-192.png', './icon-512.png',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const isNav = e.request.mode === 'navigate' || e.request.url.endsWith('/index.html');
  if (isNav) {
    // network-first for the page itself, so updates reach players
    e.respondWith(
      fetch(e.request).then(res => {
        const cl = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cl));
        return res;
      }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  // cache-first for everything else (models, CDN modules, icons)
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const clone = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, clone));
      return res;
    }))
  );
});
