# Performance

## Contents
1. Budgets by page type
2. Core Web Vitals: thresholds, causes, fixes
3. Lab vs field
4. Images, fonts, code
5. Main thread and frames
6. GPU, battery, memory
7. Large lists and low-end devices
8. Quality tiers and manager

## 1. Budgets by page type
Starting budgets chosen for a mid-range phone on 4G; they are this skill's defaults, not a standard. Compressed transfer, first load. Set them before building and break them only on purpose.

| Page | JS | Total before interaction | LCP target (lab, throttled) |
|---|---|---|---|
| Content, marketing | 100 KB | 800 KB | 2.0s |
| Commerce product | 150 KB | 1.2 MB | 2.5s |
| App shell / dashboard | 250 KB | 1.5 MB | 2.5s |
| Editor, tool | 350 KB, rest on demand | 2 MB | 3.0s, show shell sooner |
| Cinematic / 3D launch | 200 KB to first content | 1 MB to first content; scene lazy, under 5 MB | 2.5s from poster or text |

## 2. Core Web Vitals
At the 75th percentile of page views, mobile and desktop separately (https://web.dev/articles/defining-core-web-vitals-thresholds, checked 2026-12-27):

| Metric | Good | Poor |
|---|---|---|
| LCP | 2.5s or less | over 4s |
| INP | 200ms or less | over 500ms |
| CLS | 0.1 or less | over 0.25 |

**LCP** = TTFB + resource load delay + load time + render delay. Delays should be near zero (guide split 40/<10/40/<10, https://web.dev/articles/optimize-lcp).

| Cause | Fix |
|---|---|
| Hero found late (CSS background, JS-inserted, client-rendered) | `<img>` in the HTML, `fetchpriority="high"`, or preload; server render |
| Hero lazy-loaded | never `loading="lazy"` on the LCP image |
| Hero hidden until JS or an entrance animation | render visible; animate something else (opacity 0 start delays the paint that counts) |
| Blocking CSS/JS, slow server | inline critical CSS, `defer`, cache HTML at the edge, no redirect chains |

**INP** = input delay + processing + presentation delay, over clicks, taps and key presses (not scroll or hover).

| Cause | Fix |
|---|---|
| Long tasks (over 50ms) when the user acts | split work, ship less, move to a Worker |
| Handler does everything before paint | update visible state, yield, then the rest: `await (globalThis.scheduler?.yield?.() ?? new Promise(r => setTimeout(r)))` |
| Huge re-render or DOM | narrow state updates, memoise where measured, `content-visibility: auto` with `contain-intrinsic-size` |
| Layout thrash | batch reads before writes |

**Heavy start-up work (3D geometry, generated textures, big parses).** Do not run it in one go behind a poster: the page looks ready and ignores taps. Write the builder as a generator that yields after each row or part, and run it in slices:

```js
const ch = new MessageChannel(), waiting = []; ch.port1.onmessage = () => waiting.shift()?.();
const breathe = () => new Promise((r) => { waiting.push(r); ch.port2.postMessage(0); });
async function gently(job) {
  for (;;) { await breathe(); const until = performance.now() + 8; let r; do r = job.next(); while (!r.done && performance.now() < until); if (r.done) return r.value; }
}
const shoe = await gently(buildShoe());   // function* buildShoe() { ... yield; ... }
```

- `scheduler.yield()` resumes ahead of waiting timers and messages, so a long job built on it still starves the rest of the page. The long-task count will read zero anyway. Time real taps during start-up, not only long tasks.
- **Test with no shader cache.** Browsers keep compiled shaders, so your second run hides the worst freeze of a first visit. To defeat the cache in a test, wrap `shaderSource` and rename a variable differently on each load.
- Compile every program before it is drawn: `renderer.compile(mesh, camera, scene)` per mesh, then `await renderer.compileAsync(scene, camera)`. That covers the screen only. A material drawn into a render target (shadows, transmission, post-processing) needs a second program: call `setRenderTarget(target)` around `compile`. Count `linkProgram` calls to see what you missed.
- `transmission` draws the scene twice with separate programs. Show a plain material first and swap the clear one in when it is ready.
- Without `KHR_parallel_shader_compile`, asking a program anything waits for it. Use `fenceSync` and poll `clientWaitSync(sync, 0, 0)` on a timer. Some drivers finish a shader at its first draw, so draw each mesh once off screen, one at a time.
- Assume the user acts meanwhile: read their choices when the scene is ready, not when it started, and do not swap the poster under a finger.
- Working code: `docs/demos/velocity/pace.js` and `warm.js` in the repository. In lab runs of a first visit at desktop size, the slowest tap while the shoe loaded fell from 4.6 s to 54 ms in Chromium (4x CPU slowdown) and from 12.8 s to 0.24 s in WebKit.

**CLS:** unsized images, embeds and ads (set `width`/`height` or `aspect-ratio`); late banners (reserve space or overlay); font swap (metric overrides); content inserted above the reader. Shifts within 500ms of a tap, click or key do not count; scrolling does not excuse them. Score is the worst session window (gaps under 1s, max 5s).

## 3. Lab vs field
- Field (CrUX, or the `web-vitals` library sent to your analytics) is the truth; it includes real devices and real interactions.
- Lab (Lighthouse, `scripts/perf.mjs`) is for reproducing and regressions. **Never report INP from the lab** as the page's INP: a load-only run has no interactions, and scripted ones are your guess. Report Total Blocking Time and the duration of specific scripted interactions, named as such.
- Report conditions: device, CPU and network throttle, cold or warm cache, number of runs, median. Headless frame rates say nothing about a phone's GPU.

```js
import { onCLS, onINP, onLCP } from 'web-vitals/attribution';   // Not run here
[onCLS, onINP, onLCP].forEach((on) => on((m) => navigator.sendBeacon('/vitals', JSON.stringify(m))));
```

## 4. Images, fonts, code
- AVIF or WebP with `srcset` and correct `sizes`; no source more than about 2× displayed size; lazy-load below the fold only; video instead of GIF, with poster and `preload="none"` or `metadata`.
- WOFF2, self-hosted, subset by script, at most 2 families and 3–4 files (or one variable font if smaller). Preload only the files used in the first screen. `font-display: swap` with `size-adjust` / `ascent-override` fallback; `optional` when stability beats brand.
- Split by route and by heavy feature (editor, charts, 3D) with `import()`; load on intent (hover, focus, visible). Check the bundle report; one date or icon library can exceed a budget. Third-party scripts count against you: defer, facade, or drop.

## 5. Main thread and frames
| Refresh | Frame | Realistic script+layout+paint |
|---|---|---|
| 60Hz | 16.7ms | about 10ms |
| 120Hz | 8.3ms | about 5ms |

- Animate `transform` and `opacity`; they can run on the compositor. `width`, `top`, `margin` force layout every frame; large `filter`, `backdrop-filter`, `box-shadow` and `mask` animation force costly paint.
- Make motion time-based (use the rAF timestamp) so 120Hz is not double speed. Do not assume 60.
- `will-change` only just before animating and only on the moving element; each layer costs GPU memory.
- One rAF loop. Render on demand; stop when hidden or off screen (`IntersectionObserver`, `visibilitychange`). Passive listeners for touch and wheel.

## 6. GPU, battery, memory
- Fill rate is the usual mobile limit: cap canvas pixel ratio (1.5–2), reduce overdraw, stacked blurs and full-screen shaders; render effects at half resolution.
- Battery: a loop that draws an unchanged scene is a bug. Pause decorative video and shaders off screen and after idle.
- Dispose on unmount: cancel rAF, remove listeners and observers, abort fetches, `URL.revokeObjectURL`, close workers and audio contexts; for 3D call `dispose()` on geometries, materials, textures, render targets and renderer. Handle `webglcontextlost`/`restored`.
- Test leaks: repeat open/close 20 times and compare heap snapshots and detached nodes.

## 7. Large lists and low-end devices
- Paginate first. `content-visibility` next. Virtualise when profiling shows rendering cost (typically hundreds of complex rows); use a library, fix or measure row heights, and keep the accessibility rules in `references/accessibility/accessibility.md`.
- Test at 4–6× CPU throttle and on one real low-end Android before claiming smoothness. Say when you have not.

## 8. Quality tiers

| Tier | What runs |
|---|---|
| full | full scene: post-processing, shadows, high particle counts, DPR up to 2 |
| balanced | no heavy post, fewer particles, DPR 1.5 |
| lightweight | simple materials or 2D, DPR 1, no blur |
| reduced | user asked for reduced motion: still or user-driven scene, fades only |
| static | poster images and HTML; save-data, no WebGL, or context lost twice |

Every tier keeps all content and actions. Offer a visible quality setting; it overrides detection.

The manager starts from preferences and hints (absent hints mean "unknown", not "weak"), judges the 90th-percentile frame interval against a 60fps budget, steps down after 2 bad windows, and probes upward only after a long good run. Because vsync hides spare headroom, a probe is an experiment: a tier that fails twice is not retried. `reduced` and `static` are never entered or left by timing. Tested with synthetic timestamps in Chromium, 2026-12-27; not run on physical low-end hardware.

```js
const LADDER = ['lightweight', 'balanced', 'full']; // tiers that frame timing may move between

function readEnv() {
  const q = (s) => matchMedia(s).matches;
  return {
    reducedMotion: q('(prefers-reduced-motion: reduce)'),
    saveData: navigator.connection?.saveData === true, // Chromium only
    cores: navigator.hardwareConcurrency,
    memory: navigator.deviceMemory,                    // Chromium only, may be undefined
    coarse: q('(pointer: coarse)'),
    canRender: !!document.createElement('canvas').getContext('webgl2'), // drop if no WebGL used
  };
}

function startTier(env) {
  if (!env.canRender || env.saveData) return 'static';
  if (env.reducedMotion) return 'reduced';
  if (env.cores <= 2 || env.memory <= 2) return 'lightweight';
  if (env.coarse || env.cores <= 4 || env.memory <= 4) return 'balanced';
  return env.cores >= 8 ? 'full' : 'balanced';
}

function createQualityManager({ env = readEnv(), onChange = () => {}, budget = 1000 / 60,
  size = 90, warmup = 45, downAfter = 2, upAfter = 6 } = {}) {
  let tier = startTier(env), pinned = null, last = null, skip = warmup;
  let samples = [], bad = 0, good = 0;
  const failures = {};

  const reset = () => { last = null; skip = warmup; samples = []; bad = good = 0; };
  const set = (next) => {
    if (next === tier) return;
    tier = next; reset(); onChange(tier);
  };

  return {
    get tier() { return tier; },
    reset,                                    // call after pause, tab return, resize, scene change
    override(next) { pinned = next; set(next ?? startTier(env)); }, // user setting; null = auto
    update(nextEnv) { env = nextEnv; if (!pinned) set(startTier(env)); },
    frame(now) {                              // feed rAF timestamps while animating continuously
      if (pinned || !LADDER.includes(tier)) return;
      const dt = last === null ? null : now - last;
      last = now;
      if (dt === null || dt > 250) return;    // stall or hidden tab, not rendering cost
      if (skip > 0) { skip--; return; }       // shader compile and uploads after a change
      samples.push(dt);
      if (samples.length < size) return;
      samples.sort((a, b) => a - b);
      const p90 = samples[Math.floor(size * 0.9)];
      samples = [];
      bad = p90 > budget * 1.35 ? bad + 1 : 0;
      good = p90 < budget * 1.15 ? good + 1 : 0; // the gap between 1.15 and 1.35 is hysteresis
      const i = LADDER.indexOf(tier);
      if (bad >= downAfter && i > 0) {
        failures[tier] = (failures[tier] || 0) + 1;
        set(LADDER[i - 1]);
      } else if (good >= upAfter * (1 + (failures[LADDER[i + 1]] || 0) * 4)
                 && i < LADDER.length - 1 && (failures[LADDER[i + 1]] || 0) < 2) {
        set(LADDER[i + 1]);                   // a probe: vsync hides headroom
      }
    },
  };
}
```
```js
const q = createQualityManager({ onChange: (tier) => applyTier(tier) });  // yours: idempotent, cheap to repeat
applyTier(q.tier);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => q.update(readEnv()));
document.addEventListener('visibilitychange', () => q.reset());
function loop(now) {
  q.frame(now);
  if (q.tier !== 'static') render(now);   // yours
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
```
Caveats: feed it only during continuous animation and call `reset()` after idle. A browser capping rAF at 30fps (power saving) reads as slow and settles on lightweight, which also saves power. For a 120fps target pass `budget: 1000 / 120`. In `applyTier`, avoid rebuilding shaders if you can: the warm-up skip covers a short hitch only.
