// Kritimalika service worker: makes the site work offline after the first visit.
// Nothing here needs editing when you upload a new version: pages are fetched fresh
// whenever there is a connection, and icons refresh themselves in the background.
const VERSION = 'kritimalika-2026-12-29-web';
const CORE = ['/', '/manifest.webmanifest', '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-192.png', '/icons/maskable-512.png',
  // About > licences, saved for offline use.
  '/licenses/GPL-3.0.txt', '/licenses/OFL-1.1.txt', '/licenses/CC0-1.0.txt', '/licenses/notices-web.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // The update check: always from the network, never saved or answered from a cache.
  if (url.pathname === '/version.json') {
    e.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  // Pages: try the network first so people always get the latest kritis; fall back to the saved copy offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('/', copy)); }
      return res;
    }).catch(() => caches.match('/')));
    return;
  }

  // Icons and other files: answer from the saved copy at once, and refresh it in the background,
  // so a new logo or manifest shows up on the next visit without any manual step.
  e.respondWith(caches.open(VERSION).then(c => c.match(req).then(hit => {
    const fresh = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  })));
});
