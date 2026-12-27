# Scroll and storytelling

Every `#id` is a complete, tested block in `examples/recipes/motion-lab.html`. Copy the block plus the two core blocks from its head (`lab-core` CSS, `lab-core-js`). Values and judgement are in `motion.md`.

## Contents
1. Pick the technique
2. Browser support
3. The core: one keyframe, two drivers
4. Triggered, not linked
5. Pinned scenes with sticky
6. Turn, explode, camera, light
7. Image sequence and video
8. Horizontal story
9. Parallax and masks
10. GSAP and Motion equivalents
11. Pitfalls

---

## 1. Pick the technique

First decide **linked** (position = progress, runs both ways, the user sets the pace) or **triggered** (crossing a line starts a timed animation). Link things that explain; trigger things that merely arrive.

| You want | Use | Lab id |
|---|---|---|
| An object moves with the page | `view()` timeline | `#scrub` |
| A group arrives once it is seen | IntersectionObserver + transition | `#reveal` |
| The same, CSS only, as an extra | `animation-trigger` | `#trigger` |
| Steps explained beside one picture | sticky stage, step crossing the centre sets state | `#pinned` |
| Turn a box, card or pack | CSS 3D + named timeline | `#rotate` |
| Show how it is assembled | one registered number, parts multiply it | `#explode` |
| Turn a rendered or photographed product | canvas frame sequence, 40-120 frames | `#sequence` |
| Long photographic move, over ~120 frames | all-keyframe video, scrubbed | `#video` |
| A real 3D model or a user-controlled view | WebGL, see `../three-dimensional/` | |
| Content that runs left to right (time, route) | sticky row, native swipe on phones | `#horizontal` |
| Depth in a flat scene | 3-4 layers, small ranges | `#parallax` |
| Travel into a place | CSS planes in depth, one moving world | `#camera` |
| Day to night, mood | registered colours on one timeline | `#light` |
| Uncover with a meaningful edge | `clip-path` | `#mask` |
| Progress along a route | `stroke-dashoffset` | `#draw` in `type-svg-transitions.md` |

If the content is a list of features with no order or cause between them, use none of these. Lay it out well.

## 2. Browser support

From MDN browser-compat-data 8.1.14 (17 Dec 2026), checked 2026-12-27.

| Feature | Chrome | Firefox | Safari | Use it as |
|---|---|---|---|---|
| `animation-timeline`, `scroll()`, `view()`, `animation-range`, named timelines | 115 | 159 (27 Oct 2026) | 26 | Default, with the small fallback |
| `timeline-scope` | 116 | 159 | 26 | Default |
| `timeline-trigger`, `animation-trigger` | 146 | no | no | Enhancement only |
| `@container scroll-state()` | 133 | no | no | Enhancement only |
| `@property` | 85 | 128 | 16.4 | Default |
| `scrollend` event | 114 | 109 | 26.2 | With a timeout fallback |

Firefox release note: https://www.firefox.com/en-US/firefox/159.0/releasenotes/. Chrome's article gives 145 for triggers (https://developer.chrome.com/blog/scroll-triggered-animations) while MDN data gives 146; feature-detect instead of assuming. Playwright's WebKit 27.2 build reports support for triggers and `interpolate-size` that MDN data lists as not shipped in Safari, so a test build is not proof of a release.

Older Firefox (ESR) and iOS before 26 still need the fallback or a good resting state.

## 3. The core: one keyframe, two drivers

The browser drives the keyframes where scroll timelines exist. Elsewhere a paused animation is seeked with a negative delay, so there is one definition of the motion:

```css
.scrub { animation: var(--kf) 1s linear both paused; animation-delay: calc(var(--p, 1) * -1s); }
@supports (animation-timeline: view()) {
  .scrub { animation-play-state: running; animation-delay: 0s;
    animation-timeline: var(--tl, view()); animation-range: var(--range, cover 0% cover 100%); }
}
@media (prefers-reduced-motion: reduce) { .scrub { animation: none; } }
```

- Base CSS holds the **finished** state; `@keyframes` holds only where it came from. Reduced motion, no script and old browsers then all show a complete page.
- `--p` is written by `Lab.track()` on the element carrying `data-scrub="cover .2 .62"` (range, from, to). The numbers mirror `animation-range: cover 20% cover 62%`.
- `animation-timeline` must come **after** the `animation` shorthand, which resets it.
- Ranges: `cover` = first pixel in to last pixel out. `entry` = while it enters. `contain` on an element taller than the screen = while it fills the screen, which is exactly the pinned period.

## 4. Triggered, not linked

```js
const io = new IntersectionObserver((es) => { for (const e of es) {
  const below = !e.isIntersecting && e.boundingClientRect.top > innerHeight * .5;
  e.target.classList.toggle('below', below);
} }, { rootMargin: '0px 0px -12% 0px' });
```

Hide only what is *below* the line. Then scrolling up never shows blanks, a jump to an anchor is right, and the reveal can play again after the user returns to the top. `.below` is the only class that hides, and only script adds it.

CSS version (`#trigger`), inside `@supports (animation-trigger: --t play-forwards play-backwards)`:

```css
.row  { timeline-trigger: --t view() entry 60% exit 100% / entry 20% exit 100%; }   /* start range / stay-active range */
.cell { animation: arrive .5s both; animation-trigger: --t play-forwards play-backwards; }
```

## 5. Pinned scenes with sticky

```html
<div class="track"><div class="hold">...</div></div>
```
```css
.track { height: 260svh; view-timeline: --scene; }
.hold  { position: sticky; top: 0; height: 100svh; }
.part  { --kf: move; --tl: --scene; --range: contain 0% contain 100%; }
```

- Travel is `track - 100svh`. Give about 60-80svh per idea; leave the first and last 5-10% still so the scene is read before it moves and after it ends.
- Sticky needs no script, no spacer and no recalculation on resize. Prefer it to a library pin.
- **Steps with text** (`#pinned`): let the text scroll normally and hold only the picture. An observer with `rootMargin: '-55% 0px -45% 0px'` is a line at mid-screen; exactly one step crosses it, in either direction. Put the state on one attribute (`data-step`) and let CSS transitions do the rest.
- Phone: picture sticky in the top 40-46svh with an opaque background, text below it. Do not pin more than one screen's worth of text.
- Reduced motion: `.track { height: auto }` and `.hold { position: static }`, or people scroll through empty screens.

## 6. Turn, explode, camera, light

- **Turn** (`#rotate`): put the reason on the sides. Rotate from a three-quarter view (`-28deg`) back to the same view, so the start and end are both good stills. Do not put `overflow` other than `visible`, `opacity` below 1, `filter` or `clip-path` on the `preserve-3d` element: each flattens it. Put `perspective` and clipping on the parent.
- **Explode** (`#explode`): register `--explode`, animate it on the stage, and let each part be `translateY(calc(var(--explode) * var(--go) * var(--u)))`. `--go` must be unitless when `--u` is a length; length times length is invalid and silently does nothing. Parts leave along the assembly axis, one stays put, and labels fade in only in the last fifth.
- **Camera** (`#camera`): planes stay at fixed depths and one `.world` translates along z. Paler colour with distance gives depth before anything moves. Keep planes in the scene *behind* the destination or the end frame is empty. Rotate the world by 1-2deg at most.
- **Light** (`#light`): sky, ground and glow are three registered properties in one `@keyframes`. Keep text on its own opaque panel; text laid straight on a changing sky fails contrast somewhere in the middle.

## 7. Image sequence and video

| | Sequence | Video |
|---|---|---|
| Best for | product turns, transparency, exact frames | long or photographic moves |
| Weight | frames x file size: 48 at 50 KB is 2.4 MB | usually less for the same length; compare both |
| Memory | width x height x 4 bytes x frames once decoded (48 at 1200x1600 = 370 MB) | small |
| Risk | decode stalls, memory on phones | seek latency, codec and Range support |

**Sequence** (`#sequence`): load every 8th frame first, then every 4th, 2nd and the rest, and always draw the *nearest ready* frame. Start when the track is about 1.5 screens away. On phones halve the size and the count, or keep a sliding window of decoded bitmaps and call `close()` on the ones you drop. Show a poster until the first frame is ready.

**Video** (`#video`): normal files have a keyframe every few seconds, so seeking stutters. Make every frame one:

```bash
ffmpeg -i in.mov -an -vf "scale=1280:-2" -g 1 -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart scrub.mp4
ffmpeg -i in.mov -an -vf "scale=1280:-2" -g 1 -c:v libvpx-vp9 -crf 38 -b:v 0 -pix_fmt yuv420p scrub.webm
```

The file grows several times over. `-g 5` is a compromise when it is too large. The lab clip is 4 s at 512x288 and 12 fps: about 70 KB per format, both commands run here with `-g 1`.

- One seek at a time: set `currentTime` only when `!video.seeking`, and check again on `seeked`. Queued seeks are what makes scrubbing lag.
- Fetch the file and use a blob URL. Servers without Range support make `currentTime` snap to 0.
- iOS paints nothing until the video has played: `muted playsinline`, then `play().then(() => pause())`. (Known behaviour; not run on a device here.)
- Seek to `duration - .01` at most, or some browsers show a blank last frame.
- Reduced motion: an ordinary video with controls.

## 8. Horizontal story

`#horizontal`. Only for content with a left-to-right order. The row ends exactly at its right edge whatever its width:

```css
.hold { container-type: inline-size; overflow: clip; }
@keyframes move { to { transform: translateX(calc(-100% + 100cqw)); } }   /* .strip is width: max-content */
```

Provide buttons that scroll the *page* to each panel; keyboard users cannot otherwise bring an off-screen panel into view. If panels contain links, also scroll the page when a link inside receives focus. At 900 px and below, and with reduced motion, make it a native `overflow-x: auto` row with `scroll-snap-type: x proximity` and `tabindex="0"`.

## 9. Parallax and masks

- Parallax (`#parallax`): 3-4 layers, at most 5-10% of the frame height each way, oversize each layer by more than it moves (`inset: -14% 0`). The near layer goes the other way. Never on text.
- Mask (`#mask`): animate `clip-path: inset()` or `circle()`; the inner picture moves 15-25% the opposite way so it looks uncovered. Both keyframes need the same shape function. A clipped element keeps its layout box, so nothing shifts.

## 10. GSAP and Motion equivalents

Use GSAP when one pinned scene has over about five overlapping tweens, needs labels and snapping, or the team already has it. The first snippet was run with GSAP 3.15.1 in Chromium, down and up.

```js
gsap.registerPlugin(ScrollTrigger);
const mm = gsap.matchMedia();                       // ScrollTrigger.matchMedia() is deprecated since 3.11
mm.add({ move: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 901px)' }, (ctx) => {
  const { move, wide } = ctx.conditions;
  if (!move) return;
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.scene', start: 'top top', end: '+=180%', pin: true, scrub: true, invalidateOnRefresh: true } })
    .fromTo('.tin', { rotateY: -28 }, { rotateY: -388 });
  if (wide) {
    const strip = document.querySelector('.strip'), room = () => strip.scrollWidth - strip.parentElement.clientWidth;
    gsap.to(strip, { x: () => -room(), ease: 'none', scrollTrigger: { trigger: '.wide', start: 'top top', end: () => '+=' + room(), pin: true, scrub: true, invalidateOnRefresh: true } });
  }
});                                                 // everything is reverted when a query stops matching
```

| Lab | GSAP | Motion |
|---|---|---|
| `#scrub` | `scrollTrigger: { start: 'top bottom', end: 'bottom top', scrub: true }` | `scroll(animate(el, {...}, { ease: 'linear' }), { target: el, offset: ['start end', 'end start'] })` |
| `#reveal` | `ScrollTrigger.batch('.cell', { onEnter, onLeaveBack })` | `inView(el, () => {...; return () => {...} })` |
| `#rotate` `#explode` | `pin: true, scrub: true` with a timeline | sticky + `scroll(animation, { target: track })` |
| `#sequence` | tween `{ frame: N - 1 }`, `snap: 'frame'`, `onUpdate: draw` | `scroll((p) => draw(p), { target: track })` |

Motion's `scroll()` uses the native timeline where it can (https://motion.dev/docs/scroll, checked 2026-12-27). The Motion column was not run here.

- `scrub: true` is exact. `scrub: 0.5` trails by half a second, which hides coarse mouse wheels but feels loose on a touchpad. Do not combine a numeric scrub with Lenis: that is two smoothers.
- Create ScrollTriggers in page order, and call `ScrollTrigger.refresh()` after fonts and late images change the height.
- In React use `useGSAP(() => {...}, { scope })`, which reverts on unmount.

## 11. Pitfalls

| Symptom | Cause and fix |
|---|---|
| Sticky does not stick | An ancestor has `overflow: hidden`, `auto` or `scroll`. Use `overflow-x: clip` on the page. Or the parent is no taller than the sticky child |
| Sticky grid or flex child does not stick | It is stretched to the row height. `align-self: start`, or let the track be its parent |
| Page grows a sideways scrollbar | Moving strip not clipped; clip on `.hold`, not on an ancestor of the sticky element |
| Scene jumps when the phone toolbar collapses | `100vh` or live `innerHeight`. Use `svh` for held stages, never `dvh` in scroll maths |
| `view()` ignores the outer page | It binds to the nearest scroll container, and `overflow: hidden` creates one. Use `clip` or a named timeline on the track |
| Named timeline not found | It is visible only to descendants. Lift it with `timeline-scope` on a common ancestor |
| Range feels wrong on tall screens | `cover` includes the screen height. Use `entry` / `contain` keywords, or test at 390x844 and 3440x1440 |
| State is stuck half way after a fast jump | Progress was only updated while visible. Update once more when it leaves (`dirty` in `Lab.track`) |
| Anchor lands inside a pinned scene | Put ids on the section, not on elements in the sticky stage |
| Text in the held stage cut on short landscape phones | `100svh` is about 320 px there. Release the pin with `@media (max-height: 480px)`, as `#rotate` does |
| Back button returns to the wrong place | Height is set by script after load. Set track heights in CSS |
| Whole page smoothed, wheel or find-in-page feels wrong | Scroll-jacking. Remove it; smoothing is optional and never changes distance |
