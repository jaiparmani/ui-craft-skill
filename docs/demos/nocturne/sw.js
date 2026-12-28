// Nocturne service worker. Scope is this folder only, so it works from any sub-path.
const VERSION = '1.0.0';
const SHELL = `nocturne-shell-${VERSION}`, AUDIO = 'nocturne-audio-v1';
const FILES = ['./', 'index.html', 'style.css', 'main.js', 'manifest.webmanifest',
  ...['analysis', 'audio', 'colour', 'data', 'dial', 'offline', 'player', 'sheet', 'store', 'views'].map((f) => `js/${f}.js`),
  'fonts/anybody-latin-wdth-normal.woff2', 'fonts/radio-canada-latin-wght-normal.woff2',
  ...['last-tram-home', 'moth-hours', 'signal-station'].flatMap((c) => [`assets/covers/${c}.webp`, `assets/covers/${c}-s.webp`]),
  'assets/icons/icon-192.png', 'assets/icons/favicon.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
// A new version waits until the page asks: the page only asks when nothing is playing.
self.addEventListener('message', (e) => { if (e.data === 'activate') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('nocturne-shell-') && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

/** Safari only plays media that answers byte ranges, so a stored file is cut to the range asked for. */
async function slice(res, header) {
  const blob = await res.blob(), size = blob.size, m = /^bytes=(\d*)-(\d*)$/.exec(header || '');
  const type = res.headers.get('Content-Type') || 'audio/mpeg';
  if (!m || (!m[1] && !m[2])) return new Response(blob, { headers: { 'Content-Type': type, 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size || from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(from, to + 1, type), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': type, 'Content-Length': String(to - from + 1), 'Content-Range': `bytes ${from}-${to}/${size}`, 'Accept-Ranges': 'bytes' } });
}
async function audio(req) {
  const range = req.headers.get('range'), kept = await (await caches.open(AUDIO)).match(req.url, { ignoreVary: true });
  if (kept) return slice(kept, range);
  const res = await fetch(req); return range && res.status === 200 ? slice(res, range) : res;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('.mp3')) return e.respondWith(audio(e.request));
  if (e.request.mode === 'navigate') { const home = new URL('./', self.registration.scope).pathname; if (u.pathname !== home && u.pathname !== home + 'index.html') return; return e.respondWith(caches.open(SHELL).then((c) => c.match('index.html')).then((r) => r || fetch(e.request))); }
  e.respondWith(caches.open(SHELL).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
