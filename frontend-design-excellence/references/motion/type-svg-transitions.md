# Type, SVG and transitions

Text splitting, variable type, line drawing, morphing, layout change, shared elements, page transitions. Tested blocks: `examples/recipes/motion-lab.html`. Values: `motion.md`.

## Contents
1. Browser support
2. Split text
3. Kinetic type
4. Path drawing
5. Morphing
6. Layout change (FLIP)
7. View transitions: shared element
8. View transitions: between pages
9. Entry, exit and height in CSS
10. Pick between FLIP, view transitions and a library

---

## 1. Browser support

MDN browser-compat-data 8.1.14 (17 Dec 2026), checked 2026-12-27.

| Feature | Chrome | Firefox | Safari |
|---|---|---|---|
| `document.startViewTransition()` | 111 | 144 | 18 |
| Cross-document `@view-transition` | 126 | 162 (8 Dec 2026) | 18.2 |
| `view-transition-class` | 125 | 144 | 18.2 |
| `view-transition-name: match-element` | 137 | 144 | 18.4 |
| `element.startViewTransition()` (scoped) | 147 | no | no |
| `@starting-style` | 117 | 129 | 17.5 |
| `transition-behavior: allow-discrete` | 117 | 129, partial | 17.4 |
| `linear()` easing | 113 | 112 | 17.2 |
| `interpolate-size`, `calc-size()` | 129 | no | no (`interpolate-size` in preview) |
| CSS `d: path()` | 52 | 97 | no |
| `clip-path: shape()` | 135 | 148 | 18.4 |

## 2. Split text

`#split`. Once per page, on the most important sentence. Never on body copy, navigation, or every heading.

- Split by **word** and stagger by **line**. Letters break kerning, ligatures, Arabic and Indic joining, and hyphenation. Split letters only for a short Latin word that is really a logo.
- Leave real spaces between the word boxes, so wrapping, selection and zoom still work.
- Assistive technology: keep one visually hidden copy of the sentence and set `aria-hidden="true"` on the moving copy. `aria-label` on a `<p>` or `<span>` is not reliable, because those roles do not take a name.
- Read lines from `offsetTop` at play time. Nothing needs rebuilding on resize.
- Masks cut descenders. Use `overflow: clip; overflow-clip-margin: .08em` plus `padding-bottom: .1em; margin-bottom: -.1em`.
- Values: 700-900 ms, `cubic-bezier(.22,1,.36,1)`, 100-120 ms between lines, 20-30 ms between words. Use `fill: 'backwards'` so nothing is hidden if the animation is cancelled.
- Wait for `document.fonts.ready` if a late font changes the line breaks.

GSAP (run with 3.15.1; it puts `aria-label` on the element and `aria-hidden` on the pieces, so use it on headings):

```js
SplitText.create('.line', { type: 'words,lines', mask: 'lines', autoSplit: true,
  onSplit: (s) => gsap.from(s.lines, { yPercent: 108, duration: .8, ease: 'power4.out', stagger: .11 }) });
```
`autoSplit` splits again when fonts load or the width changes; return the tween from `onSplit` so it is cleaned up and carried over.

## 3. Kinetic type

`#kinetic`. The movement must be the meaning of the word: heavier, wider, brighter, faster.

- Animate `font-variation-settings` with **every** axis listed in every keyframe; a missing axis jumps to its default. Outside animation use `font-weight` and `font-stretch`.
- Width changes push neighbours. Give each letter a fixed cell (`grid-template-columns: repeat(5, 1fr)`), or animate weight only.
- Stagger with per-letter ranges on one named timeline: `animation-range: cover calc(var(--n) * 7% + 8%) cover calc(var(--n) * 7% + 62%)`.
- Each frame lays out and rasterises glyphs again. Under about 12 letters at display size.
- Provide the word as hidden text and mark the letters `aria-hidden`.
- Subset the font but keep its axes. Archivo Latin with weight and width is 93 KB; weight alone is 35 KB.

## 4. Path drawing

`#draw`. `pathLength="1"` makes the numbers independent of the true length:

```css
.walk { fill: none; stroke-dasharray: 1; stroke-dashoffset: 0; }
@keyframes draw { from { stroke-dashoffset: 1; } }
```

- Show the whole route faintly underneath, so the drawn part reads as progress and the picture is complete without motion.
- `stroke-linecap: round` leaves a dot at zero length. Use `butt`, or fade the stroke in over the first 1%.
- `vector-effect: non-scaling-stroke` can upset `pathLength` maths (dashes are then measured in screen units); set stroke width for the viewBox instead.
- Filled logos: draw a centre line inside a `<mask>`, not the outline.
- GSAP: `gsap.from('#route', { drawSVG: 0, duration: 1 })`.

## 5. Morphing

`#morph`. Shapes with the same commands and the same number of points interpolate directly: draw them that way and no library is needed.

```js
const nums = (d) => d.match(/-?[\d.]+/g).map(Number), cmd = d0.split(/-?[\d.]+/);
const at = (a, b, t) => cmd.map((c, i) => c + (a[i] === undefined ? '' : a[i] + (b[i] - a[i]) * t)).join('');
```

- Author all shapes as `M` plus the same number of absolute `C` segments, start each at the matching point (the tip), and wind them the same way. A shape that turns inside out has the wrong start point or direction.
- Drive `t` with a spring. On interruption, take the numbers now on screen as the new start.
- Overshoot is good on geometry and wrong on colour: clamp `t` for the fill.
- CSS `d` is not in Safari, so set the attribute from script. For boxes and masks use `clip-path: polygon()` or `shape()` with equal point counts.
- Unrelated shapes: GSAP `morphSVG: '#leaf'` (9.6 KB gzip plus core). Crossfade if the two shapes have no relation; morphing claims they are the same thing.

## 6. Layout change (FLIP)

`#flip`. Measure, change, measure, animate from the difference:

```js
const first = parts.map((n) => n.getBoundingClientRect());        // includes a running transform, so interruption is smooth
parts.forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
mutate();
parts.forEach((n, i) => { const a = first[i], b = n.getBoundingClientRect();
  n.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' }); });
```

- Animate the parts (picture, label, price), not the whole card. Scale pictures; only translate text.
- Measure before cancelling. Read all, then write all.
- New items fade in after the others have moved; removed items fade out first.
- Reorder the DOM as well, so focus and reading order match the picture.
- GSAP: `const s = Flip.getState(els); mutate(); Flip.from(s, { duration: .48, ease: 'power3.out' })`. Motion: the `layout` prop.

## 7. View transitions: shared element

`#shared`. Name things only while the transition runs:

```js
document.documentElement.classList.add('vt-shared');               // CSS: html.vt-shared { view-transition-name: none }
thumb.style.viewTransitionName = 'shared-pic';
const t = document.startViewTransition(() => { thumb.style.viewTransitionName = ''; mutate(); big.style.viewTransitionName = 'shared-pic'; });
try { await t.finished; } finally { /* remove names and class, only if this is still the latest transition */ }
```

- The page is a picture while it runs. By default the whole document is captured and cannot be clicked. Setting the root name to `none` keeps the rest live; then name the changed panel too, or its new content appears at once.
- Two visible elements with one name cancel the transition. The error is a rejected `ready`, so it is easy to miss.
- Starting another transition skips the first. Guard the cleanup with a token, or a fast user loses the names.
- Different aspect ratio: `::view-transition-old(x), ::view-transition-new(x) { height: 100%; object-fit: cover; }`.
- Move focus inside `mutate`: to the new heading on open, to the original item on close.
- `prefers-reduced-motion`: call `mutate()` directly. Without support do the same; nothing else changes.
- The group animates width and height, which is laid out per frame. One to three named items, not a grid of fifty.

## 8. View transitions: between pages

`#page` with `motion-lab-page.html`. No script:

```css
/* both documents */
@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }
.hero-picture { view-transition-name: page-lantern; }              /* once per document */
```

- Same origin, both pages opt in, started from the page or by back/forward (https://developer.mozilla.org/en-US/docs/Web/CSS/@view-transition, checked 2026-12-27). Links opened from the address bar do not animate.
- Names for a list of items: set the name on the clicked item in `pageswap`, and on the matching item in `pagereveal`, then clear both.
- Keep it under about 400 ms. Navigation waits for nothing else: slow pages must show a normal load, not a frozen snapshot.
- Direction (forward, back, deeper): add a type in `pagereveal` with `event.viewTransition.types.add('back')` and style `:active-view-transition-type(back)`. Firefox has `types` since 147. Not run here.
- Check scroll position after back, and that the element is on screen at both ends. An item that is offscreen flies in from nowhere; drop its name.

## 9. Entry, exit and height in CSS

```css
.pop { transition: opacity .18s, transform .18s, display .18s allow-discrete, overlay .18s allow-discrete;
  opacity: 0; transform: translateY(6px); }
.pop:popover-open { opacity: 1; transform: none; @starting-style { opacity: 0; transform: translateY(6px); } }
```
`@starting-style` must come after, or be nested in, the rule it starts. If exit transitions are missing (Firefox support is partial) the popover simply closes.

Height to `auto` everywhere today: `display: grid; grid-template-rows: 0fr` to `1fr` with `min-height: 0; overflow: hidden` on the child. `interpolate-size: allow-keywords` is Chromium only for now.

## 10. Pick between them

| Case | Use |
|---|---|
| Reorder, filter, resize; must be interruptible; page stays live | FLIP or Motion `layout` |
| List to detail on one page, content is replaced | Same-document view transition |
| Multi-page site | Cross-document view transition |
| Finger drives the transition (swipe back, pull to close) | Springs on real elements. View transitions cannot be dragged simply |
| Old and new need different layouts of the same text | Crossfade text, move only the picture |
