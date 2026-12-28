# Motion tech stack

Start with the platform. Add a library when you can name the thing it does that the platform cannot. Versions are from npm and sizes are gzip -9, measured 2026-12-27; bundle figures use esbuild, minified, with React excluded where noted.

## Contents
1. Decision table
2. Versions and sizes
3. Rules for mixing
4. Setup: GSAP, Lenis, Motion, Three.js, Lottie and Rive, Reanimated
5. Advice that is now wrong
6. Documentation

---

## 1. Decision table

| Need | First choice | Move up when |
|---|---|---|
| Hover, press, toggle, menu, popover | CSS transitions, `@starting-style` | You need to interrupt with velocity: spring |
| Scroll-linked movement, pinned scene | CSS scroll timelines + sticky (`scroll.md` section 3) | Over ~5 overlapping tweens, labels, snapping: GSAP ScrollTrigger |
| Timed sequence that can pause, seek, reverse | WAAPI `element.animate()` | A long score that is edited often: GSAP timeline |
| Drag, throw, sheet, detents | 30-line spring (`Lab.spring`) + pointer events | React: Motion. Rotation, bounds and inertia together: GSAP Draggable |
| Reorder, filter, resize | FLIP with WAAPI | React: Motion `layout`. Nested or reparented: GSAP Flip |
| List to detail, page to page | View Transitions API | Must follow a finger, or stay interactive: Motion `layoutId` |
| Exit animation in React | Motion `AnimatePresence` | |
| Split text by line with resize handling | Own word split (`#split`) | Many headings, nested markup: SplitText |
| Morph with unequal points | Redraw with equal points (`#morph`) | Cannot redraw: MorphSVG |
| Smooth wheel scrolling | None | A scene really looks stepped with a mouse wheel: Lenis |
| 3D product, real light, free camera | Three.js; React Three Fiber in React | A fixed turn needs no 3D: `#sequence` or `#rotate` |
| Illustration from After Effects | dotLottie or lottie-web light | It reacts to state or input: Rive |
| Character or icon with states | Rive | One simple icon: SVG + CSS |
| React Native | Reanimated + Gesture Handler | Custom drawing, shaders: React Native Skia |
| iOS, Android native | SwiftUI springs, `matchedGeometryEffect`, zoom transition; Compose `spring()`, `SharedTransitionLayout` | See `../platforms/mobile.md` |

**WAAPI is underused.** It gives pause, seek, reverse, `finished`, `composite: 'add'` and compositor playback for 0 KB. Two traps: call `anim.cancel()` or use `fill: 'backwards'` so that a finished animation does not override later styles, and pad staggered sets with `endDelay` before reversing.

## 2. Versions and sizes

| Package | Version | gzip |
|---|---|---|
| gsap core | 3.15.1 | 28.5 KB |
| + ScrollTrigger / SplitText / Flip | same | 18.0 / 3.7 / 9.7 KB |
| + MorphSVG / DrawSVG / Draggable | same | 9.6 / 2.2 / 13.5 KB |
| @gsap/react | 2.1.2 | small |
| motion: `animate` from `motion/mini` | 15.0.3 | 3.7 KB |
| motion: `scroll` only | | 4.4 KB |
| motion: `animate` (full) | | 33.1 KB |
| `motion/react`, `motion` + `AnimatePresence` | | 59.7 KB, React excluded |
| `motion/react-m` + `LazyMotion` + `domAnimation` | | 38.4 KB, React excluded |
| lenis | 1.3.32 | 6.9 KB |
| three, one lit mesh, tree-shaken | 0.188.0 | 137 KB |
| @react-three/fiber, `Canvas` + `useFrame` | 9.8.2 | 256 KB with three, React excluded |
| @react-three/drei | 10.7.9 | depends on imports; import single helpers |
| lottie-web, light / full | 5.13.0 | 46.5 / 76.1 KB |
| @lottiefiles/dotlottie-web | 0.85.0 | about 490 KB WASM + loader |
| @rive-app/canvas-lite | 2.61.0 | 125 KB JS + 387 KB WASM |
| @rive-app/canvas | 2.61.0 | 160 KB JS + 1016 KB WASM |
| react-native-reanimated | 4.9.0 | native |
| react-native-gesture-handler | 3.5.2 | native |

Check again before pinning: `npm view gsap version`. The `.riv` and `.lottie` files are small, but the players are not: one animated icon does not justify 500 KB of WASM. One hero character, loaded on demand with a still image first, can.

## 3. Rules for mixing

- One owner per element and property. A CSS `transition: transform` on an element that GSAP or a spring moves makes it lag; remove the transition.
- One clock. If Lenis and GSAP are both present, drive Lenis from `gsap.ticker`.
- Use what the project already ships before adding a second library that does the same job.
- React: Motion for components and gestures, GSAP for a long scroll score, never both on one node.
- Load heavy players (3D, Rive, Lottie) when the scene is about one screen away, behind a still image of the same size.
- Prefer files you host or a bundler to a CDN. If the library fails to load, the page must still be complete, which it is when hidden states live in the script.

## 4. Setup

### GSAP
```js
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => { /* scenes; reverted automatically */ });
```
React: `useGSAP(() => { ... }, { scope: ref })` from `@gsap/react`. All plugins are free, including for commercial work; the licence forbids building no-code animation tools that compete with Webflow (https://gsap.com/standard-license/, checked 2026-12-27).

### Lenis (optional)
```js
import Lenis from 'lenis'; import 'lenis/dist/lenis.css';
const lenis = new Lenis({ autoRaf: false, anchors: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));   // seconds to ms
gsap.ticker.lagSmoothing(0);
```
Without GSAP use `new Lenis({ autoRaf: true })`; never both, or it advances twice a frame. Anchor links are blocked unless `anchors` is set. It follows `prefers-reduced-motion` by itself (`respectReducedMotion`, on by default). It does not work with CSS scroll snap, and nested scrollers need `data-lenis-prevent` or `allowNestedScroll`. Do not also set `scroll-behavior: smooth`. Source: the Lenis README, checked 2026-12-27.

### Motion
```jsx
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
<MotionConfig reducedMotion="user">
  <AnimatePresence mode="popLayout" initial={false}>
    {open && <motion.div key="panel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4, transition: { duration: .15 } }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} />}
  </AnimatePresence>
</MotionConfig>
```
`reducedMotion="user"` drops transform and layout animation and keeps opacity and colour. Every child of `AnimatePresence` needs a stable `key`. Not run here.

### Three.js
Pause offscreen, cap `setPixelRatio(Math.min(devicePixelRatio, 2))`, render on demand when nothing moves, and dispose on unmount. Provide a designed still for no-WebGL. Without a bundler, use an import map for `three` and `three/addons/`, with both on the same version.

### Lottie and Rive
Prefer the light lottie-web build (SVG, no expressions) for simple loops and `.lottie` files when there are many. Pause offscreen; add a pause control over 5 s; under reduced motion show one chosen frame, not frame 0. Drive Rive through state-machine inputs, not by playing named timelines.

### Reanimated (React Native)
Version 4 needs the New Architecture and a matching `react-native-worklets`: 4.9.x goes with React Native 0.87-0.89 and worklets 0.15.x (https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/, checked 2026-12-27). Use CSS-style transitions for state changes, `useSharedValue` + `withSpring({ velocity })` for gestures, and `useReducedMotion()`. In Expo, install with `npx expo install` so the versions match. Not run here.

## 5. Advice that is now wrong

| Old advice | Now |
|---|---|
| `ScrollTrigger.matchMedia()` | Deprecated since 3.11: `gsap.matchMedia()`, which also reverts |
| "Scroll-driven CSS is Chromium only" | Chrome 115, Safari 26, Firefox 159 |
| "Page transitions need a router or Barba" | `@view-transition` in Chrome 126, Safari 18.2, Firefox 162 |
| SplitText, MorphSVG, Draggable are paid | Free since 3.13 |
| `framer-motion` | `motion`, import from `motion/react` |
| `requestAnimationFrame` loop beside `gsap.ticker` for Lenis | One loop |
| AOS, ScrollMagic, Locomotive Scroll v4 for reveals | An observer and a transition, or scroll timelines |
| `will-change: transform` on everything | Only just before movement |
| `animation-trigger`, `interpolate-size` as a base | Not in stable Firefox or Safari yet |

Support data: MDN browser-compat-data 8.1.14, 17 Dec 2026. Full tables in `scroll.md` and `type-svg-transitions.md`.

## 6. Documentation

GSAP gsap.com/docs/v3 · Motion motion.dev/docs · Lenis github.com/darkroomengineering/lenis · Three.js threejs.org/docs · R3F r3f.docs.pmnd.rs · Rive rive.app/docs · dotLottie developers.lottiefiles.com · Reanimated docs.swmansion.com/react-native-reanimated · View transitions developer.chrome.com/docs/web-platform/view-transitions · Scroll-driven animations scroll-driven-animations.style
