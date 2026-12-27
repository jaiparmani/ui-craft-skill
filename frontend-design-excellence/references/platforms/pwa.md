# PWA: Installable and Offline Web Apps

Read this when a web app should install, work offline or feel like an app. Layout, keyboard and history basics: `references/platforms/web.md`. Support notes: https://github.com/mdn/browser-compat-data, checked 2026-12-27. Do not add a service worker to a content site that does not need offline: it is a cache you now have to debug.

## Contents
1. Manifest
2. Display modes and window-controls-overlay
3. Standalone navigation and safe areas
4. Install prompt UX
5. Service worker: tested shell and update flow
6. Offline, reconnect and the outbox
7. System integration
8. iOS limits
9. Verify

## 1. Manifest

```json
{
  "id": "/",
  "name": "Field Notes",
  "short_name": "Notes",
  "description": "Capture site notes, online or off.",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "display_override": ["window-controls-overlay", "standalone"],
  "theme_color": "#1b1a18",
  "background_color": "#fbfaf8",
  "icons": [
    { "src": "/icons/192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/shots/phone.png", "sizes": "1080x2400", "type": "image/png", "form_factor": "narrow", "label": "Note list" },
    { "src": "/shots/desktop.png", "sizes": "2560x1600", "type": "image/png", "form_factor": "wide", "label": "Editor" }
  ],
  "shortcuts": [{ "name": "New note", "url": "/new", "icons": [{ "src": "/icons/new.png", "sizes": "96x96" }] }]
}
```
- `id` fixes identity; without it, changing `start_url` can create a second app.
- Maskable art keeps the mark inside the central 80% circle; keep a separate non-maskable icon.
- Chrome needs name, 192 and 512 icons, `start_url`, an app-like `display` and a little engagement before offering install ([criteria](https://web.dev/articles/install-criteria), 2026-12-27). `description` + `screenshots` upgrade the Android and desktop dialog.
- iOS: add `<link rel="apple-touch-icon" href="/icons/180.png">` (opaque, square).
- `<meta name="theme-color">` with `media="(prefers-color-scheme: dark)"` variants; the meta tag overrides the manifest value.

## 2. Display modes and window-controls-overlay

| `display` | Use | Cost |
|---|---|---|
| `standalone` | Default for apps | You own back, reload and sharing the URL |
| `minimal-ui` | Content apps that live on links | Falls back to a browser tab where unsupported (iOS) |
| `fullscreen` | Games, kiosks | No clock or battery; needs an in-app exit |
| `browser` | Not really an app | No install offer |

Style by mode: `@media (display-mode: standalone) { .install-cta { display: none; } }`; on iOS also check `navigator.standalone`.

**Window controls overlay** (desktop Chromium 105+) gives you the title bar. Controls sit left on macOS and right on Windows, and the user can toggle it off, so use the env values, not fixed padding:
```css
.titlebar {
  position: fixed; left: env(titlebar-area-x, 0); top: env(titlebar-area-y, 0);
  width: env(titlebar-area-width, 100%); height: env(titlebar-area-height, 40px);
  app-region: drag; -webkit-app-region: drag;
}
.titlebar :is(button, input, a) { app-region: no-drag; -webkit-app-region: no-drag; }
```
Listen to `navigator.windowControlsOverlay` `geometrychange` if canvas layout depends on it.

## 3. Standalone navigation and safe areas

- There is no browser back button. Every non-root screen shows one. A deep link or shortcut opens with no history, so fall back to the parent:
```js
const goUp = (parent) =>
  (window.navigation ? navigation.canGoBack : history.length > 1) ? history.back() : location.replace(parent);
```
- Android's system back closes the top layer first: use `<dialog>`/`popover` (Chromium closes modal dialogs on back) or push a history entry for sheets and pop it on close.
- Links out of `scope` open in a browser view; keep auth redirects in mind.
- `viewport-fit=cover`, then pad bars, not the body, so backgrounds bleed:
```css
.topbar { padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }
.tabbar { padding-bottom: env(safe-area-inset-bottom); }
```

## 4. Install prompt UX

Offer install after the user got value (saved something, second visit), from a settings or menu item plus at most one dismissible card. Remember dismissal for weeks. Never block content.

Android and desktop Chromium (`beforeinstallprompt` does not exist in Safari or Firefox). Not run here: headless browsers do not fire it.
```js
let deferred = null;
const button = document.querySelector('#install');
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; button.hidden = false; });
addEventListener('appinstalled', () => { deferred = null; button.hidden = true; });
button.addEventListener('click', async () => {
  if (!deferred) return;
  await deferred.prompt();                 // usable once
  await deferred.userChoice;
  deferred = null; button.hidden = true;
});
```
iOS and iPadOS have no prompt API. When not standalone, show short steps: Share, then Add to Home Screen, naming the control as the user sees it on their version (verify on a device; Apple moves it). Inside in-app browsers, say "Open in Safari". Since iOS 26 any site added to the Home Screen opens as a web app by default ([WebKit](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/), 2026-12-27), so standalone needs to work even without your manifest.

## 5. Service worker: tested shell and update flow

Tested in Chromium 161 (Playwright, 2026-12-27): offline reload and deep link, update waits, no reload until the user accepts, other tabs are asked rather than reloaded, previous cache retained.

Strategy: precache a versioned shell; serve navigations and assets from **that version** so HTML and JS never mismatch; updates arrive only through the worker lifecycle. For SSR or multi-page sites use network-first navigations with an offline fallback page. In production, generate the list with Workbox or your bundler's PWA plugin and keep this update UX.

```js
// sw.js — served from the site root, with Cache-Control: no-cache
const VERSION = 'v1';                       // build step: replace with a content hash
const CACHE = `shell-${VERSION}`;
const SHELL = ['/index.html', '/app.js', '/app.css', '/register-sw.js'];   // build step: inject hashed filenames

self.addEventListener('install', (e) => {
  // {cache:'reload'} bypasses the HTTP cache, so a new version never precaches stale files.
  // No skipWaiting() here: the new worker waits until the user accepts the update.
  e.waitUntil(caches.open(CACHE).then((c) =>
    c.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Keep one previous cache: tabs not yet reloaded may still lazy-load its files.
    const old = (await caches.keys()).filter((k) => k.startsWith('shell-') && k !== CACHE);
    await Promise.all(old.slice(0, -1).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return;      // data caching belongs to the app

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // SPA: every navigation gets this version's shell, so HTML and assets always match.
    // Multi-page or SSR site: use network-first with an offline page instead.
    if (request.mode === 'navigate') {
      return (await cache.match('/index.html')) ?? fetch(request);
    }
    return (await cache.match(request)) ?? (await caches.match(request)) ?? fetch(request);
  })());
});
```

```js
// register-sw.js — onUpdate(apply) shows a non-modal "Update available" bar.
export async function registerSW(onUpdate) {
  if (!('serviceWorker' in navigator)) return;
  let wasControlled = !!navigator.serviceWorker.controller;
  let accepted = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!wasControlled) { wasControlled = true; return; }   // first install claiming the page
    if (accepted) location.reload();                        // the tab where the user said yes
    else onUpdate(() => location.reload());                 // other tabs: ask, never yank
  });

  const reg = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  const offer = (worker) => onUpdate(() => {
    if (worker.state === 'installed') { accepted = true; worker.postMessage('SKIP_WAITING'); }
    else location.reload();                                 // another tab already activated it
  });

  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const worker = reg.installing;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
    });
  });

  // Installed apps stay open for days: check when they come back to the foreground.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reg.update().catch(() => {});
  });
  return reg;
}
```
```js
registerSW((apply) => {
  const bar = document.querySelector('#update');   // <button id="update" hidden>Update available. Reload</button>
  bar.hidden = false; bar.onclick = apply;
});
```
Persist drafts before calling `apply`. Failure modes: `skipWaiting()` in `install` (mixed versions), caching `sw.js` for a long time, `addAll` with one 404 (install fails silently), caching opaque or error responses, no kill switch (ship a worker that unregisters and clears caches if needed).

## 6. Offline, reconnect and the outbox

States to design: offline with cached data ("Offline. Changes will sync"), offline with nothing cached, reconnecting, syncing n items, an item rejected by the server. `navigator.onLine === true` does not mean the server is reachable; treat failed requests as the truth. Show cached data with its age. Disable only what truly needs the network, and say why.

Outbox (tested: queued offline, flushed once each in order, 5xx retried with the same key, 4xx surfaced):
```js
// outbox.js — writes survive offline, reload and app kill. Server must dedupe on Idempotency-Key.
const db = new Promise((resolve, reject) => {
  const open = indexedDB.open('outbox', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('q', { autoIncrement: true });
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});
const tx = async (mode, run) => {
  const t = (await db).transaction('q', mode);
  const req = run(t.objectStore('q'));
  return new Promise((res, rej) => { t.oncomplete = () => res(req.result); t.onerror = () => rej(t.error); });
};
const changed = async () => dispatchEvent(new CustomEvent('outbox', { detail: (await tx('readonly', (s) => s.count())) }));

export async function send(url, body) {
  await tx('readwrite', (s) => s.add({ url, body, key: crypto.randomUUID() }));
  await changed();
  return flush();
}

export function flush() {
  const run = async () => {
    for (;;) {
      const [id] = await tx('readonly', (s) => s.getAllKeys(null, 1));
      if (id === undefined) return;
      const item = await tx('readonly', (s) => s.get(id));
      let res;
      try {
        res = await fetch(item.url, { method: 'POST', body: JSON.stringify(item.body),
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': item.key } });
      } catch { return; }                                   // offline: keep, retry later
      if (res.status >= 500 || [401, 408, 429].includes(res.status)) return;   // keep order, retry later
      if (!res.ok) dispatchEvent(new CustomEvent('outbox-rejected', { detail: { ...item, status: res.status } }));
      await tx('readwrite', (s) => s.delete(id));
      await changed();
    }
  };
  // One flusher across tabs.
  return navigator.locks.request('outbox', run);
}

addEventListener('online', flush);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && flush());
flush();
```
Background Sync is Chromium only; treat it as a bonus on top of this. Keep a rejected item for the user to edit or discard; never drop input silently. For concurrent edits, send a version and design the conflict screen.

Ask `navigator.storage.persist()` once the user has data worth keeping; unsynced data can still be evicted (https://webkit.org/blog/14403/updates-to-storage-policy/, 2026-12-27).

## 7. System integration

| Feature | Support | Notes |
|---|---|---|
| `navigator.setAppBadge(n)` | Desktop Chromium, iOS/iPadOS 16.4+ (installed), not Chrome Android | Count only actionable items; `clearAppBadge()` on view. iOS needs notification permission |
| Web Push | Broad; iOS only for Home Screen apps, 16.4+ ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)) | Ask from a tap, after explaining value; never on load |
| `share_target` | Chromium (desktop, Android); not iOS or Firefox | POST targets are handled in the service worker |
| `navigator.share` | Safari, Chrome Android, more | Feature-detect; fall back to copy link |
| Media Session | Broad | Set `metadata` (artwork), `setActionHandler` for play/pause/seek/next, `setPositionState`; needs real media playback |
| `file_handlers`, `protocol_handlers` | Chromium desktop | Progressive enhancement only |

Share target: `"share_target": { "action": "/share", "method": "GET", "params": { "title": "title", "text": "text", "url": "url" } }`. Android often puts the link in `text`: parse both, and show a confirmable draft.

## 8. iOS limits

Plan for these rather than discovering them: no install prompt, no share target, no Background Sync, no web haptics, push only when installed, separate storage between Safari and the Home Screen app (the user may have to sign in again), background execution stops quickly, and Safari deletes a site's script-writable storage after 7 days of Safari use without interaction with it; Home Screen apps count their own days of use and are not expected to lose data (https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/, 2026-12-27). Assume the same engine limits in other iOS browsers. If the product depends on background work, reliable push or share extensions, say a native app is needed.

## 9. Verify

Lighthouse no longer has a PWA score; check by hand. DevTools > Application: manifest errors, installability, worker state, "Offline". Then: first load, go offline, reload a deep link; deploy twice with a tab open and confirm nothing reloads by itself; install on one Android and one iOS device (or state that you could not).
