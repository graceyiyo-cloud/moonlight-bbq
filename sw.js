// 先抓網路最新版，離線時用快取；發布新版時把版本號加一
const C = 'moonlight-bbq-2';
const FILES = ['./', 'index.html', 'style.css', 'js/data.js', 'js/engine.js', 'js/art-food.js', 'js/art-guests.js', 'js/photo.js', 'js/scene.js', 'js/audio.js', 'js/main.js', 'icon.svg', 'icon-192.png', 'manifest.webmanifest',
  ...['coal-0', 'coal-1', 'coal-2', 'coal-3', 'grate', 'konro', 'wood', 'smoke', 'flame', 'pork', 'pepper', 'sausage', 'mushroom', 'toast', 'corn', 'shrimp', 'jiaobai', 'wing', 'marsh', 'sandwich'].map((n) => `img/${n}.webp`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('moonlight-bbq-') && n !== C).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
