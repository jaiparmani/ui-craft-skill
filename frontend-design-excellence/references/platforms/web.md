# Web: Sites, Apps and Creative Tools

Read this for responsive sites, SPAs, SSR apps and complex browser software. Installable or offline: `references/platforms/pwa.md`. Electron/Tauri: `references/platforms/desktop.md`. Phone-specific design: `references/platforms/mobile.md`. Foldables, TV, kiosks: `references/platforms/form-factors.md`. Support notes are from https://github.com/mdn/browser-compat-data, checked 2026-12-27.

## Contents
1. Choose the rendering model
2. Before JavaScript: theme, hydration, streaming
3. Adaptive navigation and containers
4. Viewport units and the virtual keyboard
5. History, scroll and the back/forward cache
6. Input capability
7. Complex software and creative tools
8. Wide, ultrawide and print
9. Mobile Safari and Android Chrome
10. Verify

## 1. Choose the rendering model

| Product | Default | Break when |
|---|---|---|
| Content, marketing, docs, commerce listing | Static or SSR, islands of JS | Per-user real-time content dominates |
| Authenticated app, dashboard | SSR shell + client data, or SPA | Public pages need indexing or fast first view |
| Editor, canvas tool, IDE | SPA with a precached shell | A shared-link preview must render: SSR a read-only view |

## 2. Before JavaScript: theme, hydration, streaming

Server HTML is a promise that controls work. Keep it:
- Navigation is `<a href>`; mutations are `<form action method="post">` enhanced by JS. Both work during hydration on a slow phone.
- A button that only works with JS renders `disabled` (or not at all) until hydrated. A button that looks live and drops the click is the worst option.
- Do not let hydration reset what the user already typed or toggled: initialise state from the DOM, or keep inputs uncontrolled.
- Never render values the server cannot know (time zone, viewport width, `localStorage`) as if it did. Render a same-size placeholder, or send them in a cookie.

**No theme flash.** CSS follows the system by default; an inline, synchronous script in `<head>` applies only an explicit choice, before first paint. With SSR, a cookie read on the server is better still. Set `<html suppressHydrationWarning>` in React.

```html
<meta name="color-scheme" content="light dark">
<style>
  :root { color-scheme: light dark; --bg: light-dark(#fbfaf8, #141312); --fg: light-dark(#1b1a18, #ecebe8); }
  :root[data-theme="light"] { color-scheme: light; }
  :root[data-theme="dark"]  { color-scheme: dark; }
  body { background: var(--bg); color: var(--fg); }
</style>
<script>
(() => {
  let t = null;
  try { t = localStorage.getItem('theme'); } catch {}          // 'light' | 'dark' | null = system
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
})();
</script>
```

**Streaming.** Flush the shell (nav, headings, filters) first and stream slow regions into boundaries (`<Suspense>`, `loading.tsx`, deferred loaders).
- A skeleton reserves the final geometry (same row height, column widths, aspect ratio), otherwise it trades a spinner for layout shift.
- One boundary per independently useful region. Twenty boundaries popping in separately reads as flicker.
- Under about 200ms show nothing; delay the skeleton's appearance with `animation-delay`.
- When refetching data already on screen, keep it and mark it stale; do not swap back to a skeleton.
- Boundary errors render inline with retry; the rest of the page stays usable.

## 3. Adaptive navigation and containers

Decide by available width **and height** and by the number of destinations, not by device name.

| Situation | Navigation |
|---|---|
| Width < 600, 3 to 5 peer destinations | Bottom bar with labels |
| Width < 600, many or hierarchical | Top bar + drawer or a full "Browse" page |
| 600 to 1023 | Rail (icon + short label) |
| 1024 and up, app with sections | Persistent sidebar, collapsible to rail |
| Height < 480 (phone landscape) | Rail or compact top bar; a bottom bar eats a fifth of the screen |
| Content or marketing site | Top bar; sidebar only for docs |

Keep the same destinations, order and labels across all of them. Render one `<nav>` and restyle it, so focus and state survive a resize.

**Container queries** for anything reused in panes, sidebars, grids or split view; media queries only for page-level structure.

```css
.pane { container: pane / inline-size; }
.row  { display: grid; gap: .25rem 1rem; }
@container pane (width >= 36rem) { .row { grid-template-columns: 2fr 1fr auto; } }
.title { font-size: clamp(1rem, 0.85rem + 1.5cqi, 1.5rem); }
```
`container-type: inline-size` makes the element ignore its content's width: put it on the pane, not on a shrink-to-fit item (it collapses to zero).

## 4. Viewport units and the virtual keyboard

| Unit | Use for |
|---|---|
| `svh` | Heroes and above-the-fold CTAs: fits even with browser bars expanded |
| `dvh` | App shells and drawers that track the bars. It resizes during scroll, so not for large text or many scrolled sections |
| `lvh` | Backgrounds that must never show a gap |

`height: 100vh; height: 100dvh;` in that order gives the fallback. Keyboards do **not** shrink `dvh` by default.

**Keyboard strategy**, in order:
1. `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">`: the layout viewport shrinks, so a flex column with a bottom composer just works. Chrome Android 108+, Safari 27.3+ (https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes). Right for chat and forms.
2. Older iOS only shrinks the *visual* viewport: fixed bottom bars end up under the keyboard. Track the gap and add it to the bar:

```js
const vv = window.visualViewport;
function syncKeyboard() {
  // height of the layout viewport hidden below the visual viewport (0 when the browser resizes content itself)
  const inset = vv.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  document.documentElement.style.setProperty('--kb', `${Math.round(inset)}px`);
}
vv.addEventListener('resize', syncKeyboard);
vv.addEventListener('scroll', syncKeyboard);
syncKeyboard();
```
```css
.composer { position: fixed; inset-inline: 0;
  bottom: max(var(--kb, 0px), env(safe-area-inset-bottom)); }
```
3. Full manual control (Chromium only, secure context): `navigator.virtualKeyboard.overlaysContent = true`, then `env(keyboard-inset-height, 0px)`. Use for canvas editors with a custom accessory bar, with path 2 as the fallback.

Also: `scroll-margin-bottom` on fields so focus does not park them under the bar; never autofocus on touch (the keyboard covers the page the user has not seen).

## 5. History, scroll and the back/forward cache

**Put in the URL** anything a user would expect Back, reload or a shared link to restore: route, tab, filters, sort, page, open item. `pushState` for navigations; `replaceState` for refinements (typing in a filter) so Back is not a keystroke replay.

**SPA scroll restoration.** Use the framework router's (it is usually off or partial until enabled). Without one, the Navigation API (Chrome 102, Safari 26.2, Firefox 147) resets on push, restores on traverse and moves focus, provided the handler resolves only after content has its height:

```js
function initRouter(render) {          // render(url) returns a promise that resolves once the DOM is tall enough
  if (!('navigation' in window)) return false;   // older engines: use the framework's router
  navigation.addEventListener('navigate', (e) => {
    const url = new URL(e.destination.url);
    if (!e.canIntercept || e.hashChange || e.downloadRequest !== null || e.formData) return;
    e.intercept({ handler: () => render(url) });   // scroll reset/restore and focus happen after this resolves
  });
  return true;
}
```
Failure modes: restoring before data arrives (lands at the top), inner scroll containers (not restored by any browser: save `scrollTop` keyed by `navigation.currentEntry.key`), infinite lists (cache loaded pages and item sizes, not just the offset).

**Back/forward cache** ([web.dev/articles/bfcache](https://web.dev/articles/bfcache), 2026-12-27):
- Never use `unload`. Attach `beforeunload` only while there are unsaved changes, then remove it.
- On `pageshow` with `event.persisted`, revalidate: auth state, cart, prices. Reset anything left mid-flight (disabled submit buttons, open menus, spinners).
- Close WebSockets/IndexedDB transactions on `pagehide`, reopen on `pageshow`.
- Check Chrome DevTools > Application > Back/forward cache for blockers.

## 6. Input capability

Width says nothing about input. Query capability, and remember laptops with touch screens have both.

```css
@media (hover: hover) and (pointer: fine) { .row:hover .actions { opacity: 1; } }
@media (hover: none) { .row .actions { opacity: 1; } }           /* never hide actions from touch */
@media (any-pointer: coarse) { button, [role="button"] { min-height: 44px; min-width: 44px; } }
.row:focus-within .actions { opacity: 1; }                        /* keyboard */
```
In JS branch on `event.pointerType` per interaction, not on a one-time device sniff. Every drag, long-press, right-click and hover affordance needs a tap or keyboard equivalent.

## 7. Complex software and creative tools

**Layout.** Canvas fills the space; toolbar, tool strip, layers and inspector are a CSS grid around it. Panels are resizable (splitter: `references/platforms/desktop.md`), collapsible and remembered. Below about 900px, panels become sheets or drawers over the canvas; never shrink the canvas to a stamp. `overscroll-behavior: none` on the app root stops pull-to-refresh and swipe-back from destroying work.

**Infinite canvas.** One world-to-screen transform, zoom anchored at the pointer, `setPointerCapture`, `touch-action: none`, backing store sized by DPR, one render per frame.

```js
function createViewport(canvas, draw) {
  const view = { x: 0, y: 0, z: 1 };                 // screen = world * z + (x, y), CSS px
  const ctx = canvas.getContext('2d');
  let frame = 0;
  const render = () => { frame ||= requestAnimationFrame(() => {
    frame = 0;
    const dpr = devicePixelRatio;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * view.x, dpr * view.y);
    draw(ctx, view);
  }); };
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const zoomAt = (p, factor) => {                    // the world point under p stays under p
    const z = Math.min(64, Math.max(0.02, view.z * factor)), k = z / view.z;
    view.x = p.x - (p.x - view.x) * k; view.y = p.y - (p.y - view.y) * k; view.z = z; render();
  };
  canvas.addEventListener('wheel', (e) => {          // trackpad pinch arrives as ctrl+wheel
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : 1;
    if (e.ctrlKey || e.metaKey) zoomAt(local(e), Math.exp(-Math.max(-50, Math.min(50, e.deltaY * unit)) * 0.01));
    else { view.x -= e.deltaX * unit; view.y -= e.deltaY * unit; render(); }
  }, { passive: false });
  const pointers = new Map();
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, local(e)); });
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId); if (!prev) return;
    const next = local(e), other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    pointers.set(e.pointerId, next);
    if (!other) { view.x += next.x - prev.x; view.y += next.y - prev.y; return render(); }
    view.x += (next.x - prev.x) / 2; view.y += (next.y - prev.y) / 2;       // pinch: pan by midpoint...
    const mid = { x: (next.x + other.x) / 2, y: (next.y + other.y) / 2 };    // ...then scale about it
    zoomAt(mid, Math.hypot(next.x - other.x, next.y - other.y) / (Math.hypot(prev.x - other.x, prev.y - other.y) || 1));
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, (e) => pointers.delete(e.pointerId));
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    canvas.width = Math.round(width * devicePixelRatio); canvas.height = Math.round(height * devicePixelRatio); render();
  }).observe(canvas);
  return { view, render, zoomAt, toWorld: (p) => ({ x: (p.x - view.x) / view.z, y: (p.y - view.y) / view.z }) };
}
```
Give the canvas an explicit CSS size, or the observer feeds back into itself. Add Space-drag to pan, `+`/`-`/`0`/`1` zoom keys, "zoom to fit", and a zoom readout.

**Accessibility of canvas.** Pixels are invisible to assistive tech: mirror objects in a focusable layers list that can select, move (arrows, Shift for larger steps), rename and delete, and announce results in a live region.

**Selection.** Click selects one; Shift-click toggles (lists: Shift extends a range, Cmd/Ctrl toggles); drag on empty space marquees; Escape clears or steps up a group; Cmd/Ctrl+A selects all in the focused surface. The inspector shows the selection, with "Mixed" for differing values. Selection survives pan, zoom, filtering and undo. Store it as a set of ids, never DOM nodes.

**Undo.** Commands, not state snapshots, once documents are large. One gesture is one step. Undo restores selection and scrolls the change into view. Do not hijack Cmd+Z inside text fields. With multiplayer, undo reverts only your own operations.

```js
function createHistory(limit = 500) {
  const done = [], undone = [];
  return {
    run(cmd) {                                   // cmd: { label, do(), undo(), key? }
      cmd.do(); undone.length = 0;
      const last = done.at(-1);
      if (cmd.key && last?.key === cmd.key) last.do = cmd.do;    // one drag = one undo step
      else if (done.push(cmd) > limit) done.shift();
    },
    seal() { const last = done.at(-1); if (last) last.key = undefined; },   // call on pointerup / blur
    undo() { const c = done.pop(); if (c) { c.undo(); undone.push(c); } },
    redo() { const c = undone.pop(); if (c) { c.do(); done.push(c); } },
  };
}
```

**Saving.** Autosave to IndexedDB or OPFS first, then sync. Show a quiet state (Saved / Saving / Offline, saved on this device). Block leaving only while something is truly unsaved.

**Large documents.** Virtualise lists and tables (keep `aria-rowcount`/`aria-rowindex`; native find will not see unrendered rows, so provide in-app search). `content-visibility: auto` plus `contain-intrinsic-size` for long prose. Cull canvas objects with a spatial index; cache static layers in an `OffscreenCanvas`. Move parsing, layout and export to Workers. Show progress and allow cancel for anything over a second.

**Commands.** Past about 20 actions add a command palette (Cmd/Ctrl+K) and show shortcuts in menus and tooltips. Do not bind what the browser owns (Cmd/Ctrl+T, W, N, L).

## 8. Wide, ultrawide and print

- Cap text measure (60 to 75ch), not the app. At 1600px+ add a column (list + detail + inspector, or a denser grid) rather than scaling type or margins.
- At 21:9 keep primary content and dialogs near the centre of attention; anchor toasts to the content column, not the far screen corner. Cap dashboard rows so related charts stay comparable.
- `grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr))` plus a `max-width` on the grid stops one card stretching to 2000px.

Print matters for invoices, tickets, reports, recipes and docs:
```css
@media print {
  nav, aside, .toolbar, .toast { display: none !important; }
  :root { color-scheme: light; }
  body { background: #fff; color: #000; }
  .scroll, .virtual { overflow: visible !important; height: auto !important; }
  tr, figure, .card { break-inside: avoid; }
  thead { display: table-header-group; }
  a[href^="http"]::after { content: " (" attr(href) ")"; }
}
@page { margin: 16mm; }
```
Virtualised content must be rendered in full on `beforeprint`, or offer a server-made PDF.

## 9. Mobile Safari and Android Chrome

| Issue | Do |
|---|---|
| iOS zooms into inputs under 16px | 16px minimum on inputs; never disable zoom |
| Notch, home indicator, Android gesture bar | `viewport-fit=cover` + `env(safe-area-inset-*)` on fixed UI. Chrome Android 135+ draws edge-to-edge on phones ([guide](https://developer.chrome.com/docs/css-ui/edge-to-edge), 2026-12-27) |
| Background scrolls behind a modal | `<dialog>` with `showModal()`, `overscroll-behavior: contain`, `html:has(dialog[open]) { overflow: hidden }` |
| `:active` not firing on iOS | A touch listener on the element or body (a no-op `touchstart`) |
| Video will not autoplay | `muted playsinline autoplay` |
| Audio, clipboard, share, sensor permission | Call directly inside the user gesture, before any `await` |
| Pull-to-refresh kills state | `overscroll-behavior-y: contain` on the scroller |
| Background tab frozen or killed | Persist drafts on `visibilitychange`; iOS gives no later chance |
| Swipe-back collides with carousels | Keep horizontal drags about 24px off the screen edges |

## 10. Verify

Widths 320, 390, 768, 1280, 1920, 2560; landscape 844x390; 200% zoom; both themes; hard reload with dark stored (no flash); JS disabled or throttled for SSR; Back after scrolling a list; keyboard open on a real iOS device and an Android device (desktop emulation shows no keyboard: say so if unverified).
