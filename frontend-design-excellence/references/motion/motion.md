# Motion

Direction and judgement: what should move, when, how fast, and how to check it. Working code for every pattern named `#id` is in `examples/recipes/motion-lab.html` (open it, copy the block between `recipe:id` and `/recipe:id`).

## Contents
1. Decide what the motion is for
2. The motion score (write it before code)
3. Choreography: staging, anticipation, follow-through, continuity
4. Timing and easing values
5. Springs
6. Budget
7. Five quality tiers
8. Accessibility
9. Performance
10. How to review motion
11. Failure table

For tactile controls, animated validation, pull widgets, reactive icons, assistant states, payments and data-driven micro-motion, read `microinteractions.md` (original pattern recipes and credited Lottie Wizard inspiration index). For a broader product-specific catalog see `reel-catalog.md` (54 source reels, with caption and playback evidence distinguished).

Other files: scroll scenes `scroll.md`; text, SVG, morph, page and shared-element transitions `type-svg-transitions.md`; libraries and versions `tech-stack.md`; drag, scrub, flick, undo `../interaction/interaction.md`; native phone motion `../platforms/mobile.md`.

---

## 1. Decide what the motion is for

Each animation must do one of these jobs. If you cannot name the job in a short phrase, delete it.

| Job | Example phrase | Typical form |
|---|---|---|
| Answer an action | "the switch moved because I pressed it" | 100-160 ms, starts on pointerdown |
| Keep continuity | "this page is the card I tapped" | shared element, FLIP `#flip` `#shared` |
| Explain a structure or cause | "the tank sits under the burner" | exploded view, pinned steps `#explode` `#pinned` |
| Show progress or quantity | "I am halfway along the route" | scroll-linked line, timeline `#draw` `#timeline` |
| Set a place or mood, once per page | "the sun goes down" | light, camera `#light` `#camera` |

"It feels empty without it" is a composition problem. Fix the layout, then ask again.

**Refuse the template.** Fade-up on every section, word-by-word headings, counters that roll on load, staggered card grids and a floating hero object are what every generated page does. One entrance pattern on one group is enough; the rest of the page is simply there.

## 2. The motion score

Write 5-10 lines before any code. One line per moment:

`cause -> what moves (from, to) -> duration or scroll range -> easing -> what stays still -> reduced-motion version`

```
press "Open"   -> bail, cap, globe leave upward in assembly order -> 850 ms total, 110 ms apart -> ease-in-out -> tank and frame -> jump to open
scroll 0-100%  -> tin turns 360deg about its own axis -> 160svh of travel -> none (scroll is the easing) -> page, copy -> four faces laid flat
```

If "what stays still" is empty, the scene has no reference point and will read as noise.

## 3. Choreography

- **Staging.** One idea moves at a time. The lead element starts first and travels furthest; support starts 60-120 ms later and travels less. Darken, blur or stop what is not the subject. Never move text while the reader is meant to read it.
- **Order = meaning.** Stagger in reading order, in assembly order, or outward from the point of the user's touch. Random or index-based order on unrelated items means nothing.
- **Anticipation.** A small move the other way before a large one (2-6% of the distance, 80-120 ms). Use it for objects with weight and for playful brands. Skip it on direct responses: a button that pulls back first feels late.
- **Follow-through and overlap.** Attached parts arrive after the body: handle after lantern, shadow after card, label after bar. Offset 40-80 ms or give the follower a softer spring. Two parts that stop on the same frame look like one flat picture.
- **Arcs and axes.** Objects move along the axis they are built on (a globe lifts, a drawer slides). For free travel over about 300 px, curve the path slightly by easing x and y differently.
- **Exits.** 60-75% of the enter duration, less distance, reverse order. The user has already decided to leave.
- **Continuity.** The same object keeps its identity: no fade out and fade in of something that could travel. Every state must be reachable from the current *visual* state, so interruption never jumps (`#morph`, `#reverse`, `#flip`).
- **Rhythm.** After a dense scene, give one screen with no motion at all. A page of equal peaks has no peak.
- **Reverse is a design task.** Scroll scenes run backward as often as forward. Compute state from position, never by accumulating events. Test by scrolling up from the bottom.

## 4. Timing and easing values

| Situation | Duration | Curve |
|---|---|---|
| Press, toggle, checkbox | 80-140 ms | `ease-out` |
| Hover | 120-180 ms in, 200-250 ms out | `ease-out` |
| Menu, tooltip, popover | 140-220 ms | `cubic-bezier(.22,1,.36,1)` |
| Panel, dialog, sheet by button | 240-400 ms, exit 160-260 ms | same; exit `cubic-bezier(.4,0,1,1)` |
| Layout change, shared element | 320-500 ms | same, or a spring with no overshoot |
| Moving between two on-screen points | 300-600 ms | `cubic-bezier(.4,0,.2,1)` (needs both ends eased) |
| Large reveal, once per page | 700-1100 ms | `cubic-bezier(.16,1,.3,1)` |
| Colour, opacity | 120-250 ms | `linear` or `ease-out` |
| Scroll-linked | none, tied to distance | `linear` between keyframes |

- Duration follows distance and size: add about 100 ms when travel doubles. The same 300 ms is slow for 8 px and rushed for 800 px.
- Phones: reduce by 10-20%. Large screens: distances grow, so check that 60 px of travel still reads.
- Travel for entrances: 12-28 px in product UI, 24-60 px in marketing, 100% of the line height inside a mask.
- Stagger: 20-60 ms per item, and cap the whole group at about 400 ms. For 30 items animate the first 8 and show the rest.
- Never leave the browser default `ease` or a library default on a hero moment; the curve is where a brand's character shows. Precise: short, strong ease-out, no overshoot. Heavy: long, ease-in-out, late follow-through. Playful: spring with 4-10% overshoot.
- A linear curve on an object looks mechanical. Keep it for scroll, rotation loops, progress and colour.

## 5. Springs

Use a spring for anything the user touched, anything that can be interrupted, and anything with weight. Use a curve for timed sequences and for anything that must finish on a beat.

Damping ratio `c / (2 * sqrt(k * m))` tells you the feel: 1 = no overshoot, 0.8 = barely, 0.5 = bouncy.

| Feel | stiffness / damping (mass 1) | Ratio | Use |
|---|---|---|---|
| Tight | 400 / 34 | 0.85 | menus, switches, snaps |
| Default | 300 / 30 | 0.87 | sheets, cards, layout |
| Soft | 170 / 20 | 0.77 | morphs, large panels |
| Playful | 180 / 14 | 0.52 | toys, celebration, once |

- Carry velocity: on release pass pointer speed in px/s into the spring (`#sheet`, `#magnetic`). Without it every throw feels caught by a hand.
- Choose the resting point from `position + velocity * 0.2 s`, not from position alone.
- Integrate with real elapsed time and fixed substeps (`Lab.spring` uses 1/240 s). One step per frame runs twice as fast at 120 Hz.
- For CSS, sample a spring into `linear()`. It cannot take velocity and restarts badly when interrupted, so use it for button-driven changes only:

```css
/* 300 / 30, run it for 540 ms */
--spring: linear(0,.099,.292,.516,.678,.798,.882,.936,.969,.99,.998,1.002,1.004,1.003,1.003,1.002,1.001,1.001,1);
/* 180 / 14, run it for 1020 ms */
--spring-play: linear(0,.231,.611,.945,1.107,1.144,1.106,1.047,1.005,.982,.98,.986,.994,1,1.003,1.003,1.002,1.001,1);
```

## 6. Budget

- **One signature moment per page**, and it must be the subject doing its own thing. Up to two supporting scenes. Everything else is feedback.
- At most one pinned scene per 3-4 screens. Pinned travel 120-300svh; past that people think the page is stuck.
- Page-load choreography ends within 1.2 s and never delays the h1 or the main action. LCP content is not faded in from 0.
- No loop runs without a purpose. Any that lasts over 5 s needs a pause control (WCAG 2.2.2).
- JavaScript for motion: aim for 0 KB in product UI, under 50 KB gzip on marketing pages, 3D loaded on demand. Sizes are in `tech-stack.md`.

## 7. Five quality tiers

Choose the tier in the brief, then meet every line up to it. A clean tier 2 beats a broken tier 4.

| Tier | What it has | Right for | Gate before moving up |
|---|---|---|---|
| 1 Still | Correct states, no movement, focus visible | Dense tools, first build of anything | Page is complete and well composed with motion off |
| 2 Responsive | Every control answers within 100 ms; enter and exit on overlays | All product UI | Interrupting any transition causes no jump |
| 3 Continuous | Shared elements, FLIP, springs with velocity, nothing teleports | Premium product, mobile apps | Back, reverse and rapid repeat all hold |
| 4 Choreographed | A written score, one signature scene, scroll scenes that run both ways | Launch pages, product stories | Every sampled frame is a good still; holds frame rate on a mid-range phone |
| 5 Directed | One idea drives type, light, camera and sound; content could not exist without the motion | Campaigns, showpieces | Someone can retell it in one sentence; reduced version is still worth visiting |

Common misjudgement: adding tier 4 scenes on top of tier 1 controls. Users touch the controls more often than they watch the scene.

## 8. Accessibility

- `prefers-reduced-motion: reduce` means *less movement*, not less feedback. Remove travel, scale, parallax, pinning, camera, autoplay and smooth scrolling. Keep colour, opacity under 200 ms, and direct manipulation. Provide the content of a scene another way: the turning tin becomes four flat faces (`#rotate`).
- Do not set `animation-duration: .01ms` globally as the whole solution. It leaves sticky tracks as screens of empty scrolling and breaks scroll-timeline scenes. Design the resting layout per scene.
- Read the preference live (`matchMedia(...).matches` at the time of the animation), since people change it while the page is open.
- Content exists before the script runs. Hidden start states are added by JavaScript or live in `@keyframes`, never in base CSS.
- Vestibular risk grows with the moving area: full-screen zoom, rotation, parallax and opposing directions are the worst. Avoid them where the user did not cause them.
- Nothing flashes more than three times a second. Large light-to-dark swings count.
- Focus follows continuity: after a shared-element open, focus the new heading; on return, focus the item that was opened (`#shared`).
- Split text keeps one readable copy for assistive technology (`#split`). Decorative stages are `aria-hidden`.

## 9. Performance

- `transform`, `opacity` and (in most engines) `filter` can run on the compositor. `clip-path`, colours, custom properties, `font-variation-settings` and SVG attributes repaint each frame: fine for one element of moderate size, not for thirty. A registered property that drives children also recalculates their style, so keep the subtree small.
- One scroll listener, one `requestAnimationFrame` loop, reads before writes. Measure only elements near the viewport (`Lab.track`).
- `will-change` only on elements about to move, and few of them; each layer costs memory (width x height x 4 bytes x DPR squared).
- Stop loops when the scene is offscreen, the tab is hidden, or nothing has changed (`#pointer` draws only when the lamp moves).
- Cap canvas DPR at 2. Reserve space for media so nothing shifts.
- Budget: 16.7 ms a frame at 60 Hz, 8.3 ms at 120 Hz, with script under half. Check with 4x CPU throttling and `scripts/perf.mjs`.

## 10. How to review motion

You cannot watch it, so sample it.

1. **Scroll frames.** `node scripts/shots.mjs page.html --scroll 0,10,20,...,100`. Every frame must work as a still. Look for half-revealed text, empty pinned screens, and an object cut by the edge.
2. **Both directions.** Record computed `transform`, `clip-path` and state at eight positions going down, jump to the end, then go back up. The values must match. This finds one-way flags and stale state.
3. **Timed frames.** Pause and seek instead of racing the clock: `document.getAnimations().forEach(a => { a.pause(); a.currentTime = 240; })`, then screenshot at 0, 25, 50, 75 and 100%. GSAP: `gsap.globalTimeline.pause()` and `tl.progress(.5)`.
4. **Interrupt.** Trigger, wait 100 ms, trigger the opposite, and compare position just before and after. A change of more than a few pixels is a jump.
5. **Modes.** `--reduced`, `--no-js`, 390 px wide, 200% zoom, and Firefox and WebKit.
6. **Then judge.** For each moment: what is it for, what do I look at, does it end cleanly, would the page be worse without it? Remove the weakest one.

Headless WebKit screenshots flatten `transform-style: preserve-3d` (checked with Playwright WebKit 27.2, 2026-12-27, on a two-face test box). Judge CSS 3D for Safari on a real Safari, not from that screenshot.

## 11. Failure table

| Symptom | Cause | Fix |
|---|---|---|
| Feels cheap | Same fade-up everywhere, default easing | Section 1; one group, tuned curve |
| Feels slow | Over 300 ms on frequent actions; enter animation blocks input | Shorten; accept input from frame one |
| Jumps when pressed twice | Animation starts from the logical state | Start from the measured or computed current value |
| Jitters on scroll | Smoothing library plus CSS smooth scroll, or layout reads after writes | Remove one; batch reads |
| Reverses out of step | Staggered WAAPI animations of different total length | Pad with `endDelay` (`#reverse`) |
| Blank page in search preview or without JS | `opacity: 0` in base CSS | Hide from script or keyframes only |
| Runs double speed on some screens | Fixed step per frame | Use elapsed time |
