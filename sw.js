// オフラインでも開けるように、アプリのファイルを端末に置いておく。つながっているときは新しいものを取りに行く。
const CACHE = 'kyuburu-v60';
const FILES = ['./', 'app.js', 'cube.js', 'data.js', 'kits.js', 'puzzles.js', 'look3d.js', 'drills.js', 'algs.js', 'store.js', 'holiday.js', 'card.js', 'deck.js', 'updates.js', 'daily.js', 'backup.js', 'tally.js', 'smart.js', 'smartview.js', 'smarthold.js', 'smartdrill.js', 'smartcards.js', 'smartcoach.js', 'smartstops.js', 'smartstats.js', 'smartsolve.js', 'draw.js', 'sky.js', 'scenes.js', 'worker.js', 'solver.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
