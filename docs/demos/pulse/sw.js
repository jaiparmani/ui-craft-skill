// Offline shell. Network first, so a new version is never hidden behind an old cache; the cache answers when the gym has no signal.
const NAME = 'pulse-shell-1';
const SHELL = ['./', 'style.css', 'js/main.js', 'js/lift.js', 'js/bar.js', 'js/data.js', 'js/store.js', 'js/feel.js', 'js/ui.js', 'js/chart.js', 'manifest.webmanifest',
  'fonts/sofia-sans-latin-wght-normal.woff2', 'fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2', 'assets/rubber.svg', 'assets/icon.svg', 'assets/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(SHELL))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pulse-shell-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), nav = e.request.mode === 'navigate', key = nav ? './' : e.request;
    const slow = new Promise((ok) => setTimeout(ok, 2500)).then(() => c.match(key));
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
    try { return (await Promise.race([net, slow])) || (await net); } catch { return (await c.match(key)) || Response.error(); }
  })());
});
