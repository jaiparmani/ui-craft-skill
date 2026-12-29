# Interaction: Very Interactive, Iconic UI

Read this whenever the user asks for UI that is "interactive", "very interactive", "playful", "tactile", "alive", "fun to use", "iconic", "memorable", "toy-like", or "like Figma / Linear / Things / Teenage Engineering". Also read it for any Premium or Expressive page, and for any product screen where the user manipulates values (money, time, quantities, settings, layouts).

**Animated is not interactive.** A page where everything fades, staggers and rolls up on load is a video. An interactive page is one where *the user causes things*: they grab, drag, scrub, flick, type, hover and press, and the interface answers continuously, physically and right away. And an **iconic** interface is one with an interaction people name and remember: *slide to unlock*, *pull to refresh*, the iPod click wheel, *swipe right*, Figma's scrubbable number fields, Linear's ⌘K, the Things "magic plus" you drag to where the task goes, Stripe's checkout card that flips to its back as you type the CVC.

## Contents
1. The three laws of a very interactive UI
2. The interaction brief (adds to Step 1)
3. The verbs: what users can do, and the answer each deserves
4. Direct manipulation patterns (catalog)
5. Iconic interactions: how to design one
6. Feel: springs, velocity, rubber bands, detents
7. Feedback layers: visual, sound, haptic, text
8. Keyboard and power-user interaction
9. Recipes (vanilla JS, React/Motion, CSS)
10. Accessibility: every gesture has a plain path
11. Performance: under 16ms or it's not direct
12. The "interactive" template (AI tells)
13. Interaction audit (Step 5)
14. Less text: details on demand

---

## 1. The three laws of a very interactive UI

1. **Everything the eye lands on answers a poke.** The main object on screen (the chart, the product, the number, the map, the card) is not a picture of the thing; it *is* the control. Hover it, press it, drag it, scroll it: something meaningful changes. Decoration that cannot be touched is fine, but the *subject* must be touchable.
2. **Response is continuous, not triggered.** While the finger or cursor moves, the UI moves with it at 1:1 — no "click, wait, animation plays". Release hands over velocity to a spring. Things can be interrupted mid-flight and grabbed again.
3. **Every action is cheap, visible and reversible.** Live preview instead of "Apply"; changes visible in the result, not only in the control; undo everywhere (⌘Z and a toast with "Undo"). Users play when playing costs nothing.

Ask of every screen: *what can I do to it with my hands?* If the answer is "click buttons and fill fields", it is not interactive yet, however much it animates.

## 2. The interaction brief (adds to Step 1)

Write down, before code:

- **Subject** — the one object the user cares about (the dough, the trip, the budget, the chord, the room). This becomes the main control.
- **Core verb** — the one thing users do to the subject, as a physical verb: *stretch, tear, stack, spin, pour, pin, fold, tune, scrub*. Pick a verb from the material (a kitchen scale spins, a ledger stamps, a map pins, a mixing desk slides).
- **Signature interaction** — the core verb made memorable: what you'd name it in one or two words ("spin the scale", "pull to tear"). One per product. See §5.
- **Live link** — what updates *while* the user manipulates (numbers, chart, preview, sentence). Name at least three dependents.
- **Input map** — for each interaction: pointer (mouse), touch, keyboard, and the plain-button path. Fill all four columns.
- **Feel** — physics personality in three words (e.g. "heavy, damped, precise" → stiffness 260, damping 30) and the feedback layers you'll use (§7).
- **Undo story** — how every change is reversed.

## 3. The verbs: what users can do, and the answer each deserves

| User does | Minimum answer | Great answer |
|---|---|---|
| Hovers (fine pointer) | Cursor + color shift in ≤100ms | Preview what a click would do: highlight the rows a filter would keep, ghost the item where it would drop, show the value under the cursor on a chart |
| Presses (pointerdown) | Scale to ~0.97 / darken **on press, not on release** | Press depth matches importance; long-press reveals a second layer (peek, options) with a progress ring |
| Drags | Element follows 1:1 with a lifted shadow | Other items make room (FLIP), drop target previews the result, edges auto-scroll, rubber-band at limits, release flings with velocity |
| Scrubs a value | Number changes | The *thing* the number describes changes live (chart re-draws, sentence re-writes, image re-crops), with detents at meaningful values |
| Flicks | Moves | Travels with momentum, decays naturally, snaps to the nearest meaningful position |
| Types | Characters appear | Result filters/updates on every keystroke; the matched part highlights; Enter does the obvious thing |
| Scrolls | Content scrolls | Scroll *position* means something: a timeline, a progress, a reveal tied to what you're reading — never hijacked |
| Makes a mistake | Error text | The control explains itself in place (shake + message), keeps the input, offers the fix |
| Finishes something | Toast | A small earned celebration tied to the object (the stamp lands, the card files itself into the stack, the bar fills and *clicks*) — once, not every time |
| Does nothing (idle) | Nothing | A gentle hint on the subject *once* after a few seconds ("drag me" nudge of 4px), then never again |

## 4. Direct manipulation patterns (catalog)

Pick patterns whose verb fits the material. Use a few deeply, not all shallowly.

**Values and numbers**
- **Scrubbable numbers** (Bret Victor's *Tangle*, Figma, Blender): drag horizontally on any number to change it; Shift = ×10 step, Alt = fine. Cursor `ew-resize`. Arrow keys when focused. The best way to make a calculator, pricing page or settings screen feel alive.
- **Direct-edit charts**: drag a bar, a point on a line, or a budget slice to set its value; the totals rebalance live. Better than a form beside a chart.
- **Dials and knobs** (Teenage Engineering, synths, kitchen scales): rotary drag (angle from center), detents every step, velocity spin with friction.
- **Range brushing**: drag across a chart or timeline to select a range; handles to adjust; the rest of the page filters to it.
- **Sentence controls**: the summary is a sentence whose nouns and numbers are controls ("Feed **4** people, ready by **7:30 pm**").

**Objects and space**
- **Drag to reorder / move** with neighbors sliding aside (FLIP), a drop placeholder, and keyboard reorder (Alt+↑/↓ or Space to lift, arrows to move, Space to drop — the Atlassian/dnd-kit model).
- **Drag to create** (Things' magic plus, Figma frames): drag the add button to *where* the new item should go.
- **Throw / flick** cards into piles to file, archive or dismiss — with a button for each destination.
- **Pinch / wheel to zoom** a canvas or timeline, anchored at the pointer.
- **Spatial canvas**: pan by drag or space+drag, zoom at cursor, select by marquee.
- **Peel, tear, fold, stamp**: material verbs for completing, splitting or confirming (see `references/platforms/mobile-expressive.md` §4 for the phone versions).

**Lists and data**
- **Live filtering** with result counts on each filter *before* you click; filters as chips you can drag off to remove.
- **Inline edit**: click a cell or title to edit in place; Enter saves, Esc reverts; optimistic update + undo.
- **Swipe rows** for actions on touch (with visible buttons on pointer devices).
- **Hover cross-highlighting**: hovering a legend item, a table row or a map region highlights the same entity everywhere on the page.

**Navigation and command**
- **Command palette** (⌘K) with fuzzy search, recent items, and actions — not just navigation.
- **Shared-element transitions**: the item you click *becomes* the detail view (View Transitions API / Motion `layoutId`).
- **Peek on hover / long-press**: preview the target before committing.

**Feedback toys (use sparingly, one per page)**
- Press-and-hold to confirm a destructive action, with a filling ring.
- A physical toggle that flips with a spring and a click sound.
- A "pull" handle (pull to refresh, pull to reveal) with rubber-band resistance and a threshold tick.

## 5. Iconic interactions: how to design one

An iconic interaction is **the core verb, done on the subject, with a feel nobody else has, that people can name**. Recipe:

1. **Start from the material's own verb.** Not "a fancy slider" but "spin the kitchen scale", "pull the ticket stub", "stamp the ledger line", "tune the radio dial", "wind the watch". The verb gives you the gesture, the physics and the sound for free.
2. **Make it the main path, not an easter egg.** Slide-to-unlock *was* unlocking. If the signature is optional decoration, it isn't iconic.
3. **Give it a threshold.** The best ones have a moment where something *gives*: the stub rips, the switch snaps, the refresh triggers, the card commits. Resistance before, release after; a tick or haptic exactly at the threshold.
4. **Let it carry the user's momentum.** A flick should travel; a spin should keep spinning and settle with friction. Physics makes it feel owned.
5. **Make the result visible and lasting.** The stub lands in your pile; the stamp stays on the line. The UI remembers what you did.
6. **Name it.** If you can't name it in two or three words, it's too vague to be iconic.
7. **One per product.** Two signatures compete; everything else should be calm, standard and fast.

Iconic ≠ novel for its own sake. Test: *does it make the core job faster, clearer or more satisfying?* Pull-to-refresh did all three. A 3D cube menu does none.

## 6. Feel: springs, velocity, rubber bands, detents

- **Springs, not durations, for anything the user touched.** Interruptible, velocity-aware. Good defaults: snappy UI `stiffness 400, damping 30`; playful `180 / 14`; heavy object `260 / 34`. Motion: `transition={{ type: 'spring', stiffness, damping }}`. Vanilla: a 10-line spring integrator (§9).
- **Track velocity** over the last ~80ms of pointer samples; on release, pass it to the spring or to momentum decay (`v *= 0.95` per frame at 60fps; snap when `|v| < 0.05`). Project the landing point (`x + v * 0.2s`) to choose the snap target, as iOS does.
- **Rubber-banding** past limits: `offset = limit + (over * 0.55 * dim) / (dim + over * 0.55)` (the UIScrollView formula: it resists from the first pixel). Never hard-stop a drag.
- **Detents**: snap values to meaningful steps (whole grams, 5-minute marks, 0/25/50/75/100%) with a visible tick and `navigator.vibrate?.(8)` on supporting phones.
- **Press feedback on pointerdown**, release on pointerup; a 100ms press animation that waits for click feels laggy.
- **Lift on grab**: scale 1.03, a deeper shadow, slight rotation by drag velocity (`rotate = vx * 0.02deg`, clamped) — objects feel like they have mass.
- **Hover intent** on fine pointers: show rich previews after ~120ms, hide after ~200ms, so passing over doesn't flicker.

## 7. Feedback layers: visual, sound, haptic, text

Layer feedback by importance. Most actions get one layer; the threshold moment of the signature interaction gets all four.

| Layer | Use for | Notes |
|---|---|---|
| Visual | Every action | The object itself changes, not a spinner elsewhere |
| Text | State changes | `aria-live="polite"` region announces the result ("Hydration 72%, 360 g water") |
| Haptic | Thresholds, detents, success/fail | `navigator.vibrate` (Android web only; iOS Safari ignores it — design so it's a bonus). Native: see `references/platforms/mobile.md` §6 |
| Sound | Signature moment, physical toggles | Off by default or very quiet; Web Audio clicks (5–20ms) not mp3 jingles; a visible mute; respect the user's choice once |

## 8. Keyboard and power-user interaction

Very interactive includes the keyboard. Linear and Raycast feel alive because *everything* is a keystroke away.

- Every draggable has an arrow-key path; every scrubber is a focusable `role="slider"` with `aria-valuenow/min/max/valuetext`, arrows ±1, Shift+arrows ±10, Home/End.
- Single-key shortcuts for the top 3–5 actions (shown in tooltips and in a `?` overlay). Don't steal keys while focus is in a text field.
- ⌘Z / Ctrl+Z undo, ⇧⌘Z redo, Esc closes / cancels the current drag and springs back.
- ⌘K palette for apps with more than ~10 actions.
- Visible `:focus-visible` rings that follow the same spring as hover.

## 9. Recipes

### Vanilla spring (interruptible, velocity-aware)
```js
function spring({ stiffness = 300, damping = 28, mass = 1, onUpdate }) {
  let x = 0, v = 0, target = 0, raf = 0;
  const step = () => {
    const dt = 1 / 60, f = -stiffness * (x - target) - damping * v;
    v += (f / mass) * dt; x += v * dt; onUpdate(x);
    if (Math.abs(v) > 0.01 || Math.abs(x - target) > 0.01) raf = requestAnimationFrame(step);
    else { x = target; v = 0; onUpdate(x); raf = 0; }
  };
  return {
    set(val) { cancelAnimationFrame(raf); raf = 0; x = target = val; v = 0; onUpdate(x); }, // follow finger 1:1
    to(t, vel = v) { target = t; v = vel; if (!raf) raf = requestAnimationFrame(step); },  // release with velocity
    get value() { return x; }
  };
}
```

### Drag with velocity, rubber band and snap
```js
el.addEventListener('pointerdown', e => {
  el.setPointerCapture(e.pointerId);
  const start = e.clientX - sp.value, samples = [];
  const move = ev => {
    samples.push([ev.clientX, ev.timeStamp]); while (samples.length > 5) samples.shift();
    let x = ev.clientX - start;
    if (x < min) x = min - rubber(min - x, width); if (x > max) x = max + rubber(x - max, width);
    sp.set(x);
  };
  const up = () => {
    el.removeEventListener('pointermove', move);
    const [a, b] = [samples[0], samples.at(-1)];
    const v = a && b && b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) * 1000 : 0; // px/s
    const projected = sp.value + v * 0.2;
    sp.to(nearestSnap(projected), v);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up, { once: true });
  el.addEventListener('pointercancel', up, { once: true });
});
const rubber = (over, dim) => (over * 0.55 * dim) / (dim + over * 0.55);
```
Use `touch-action: none` on the dragged element only (or `pan-y` for horizontal drags inside a vertical page), never on `body`.

### Scrubbable number (Tangle / Figma style)
```js
function scrubbable(el, { get, set, step = 1, pxPerStep = 4, min, max }) {
  el.tabIndex = 0; el.setAttribute('role', 'slider');
  el.setAttribute('aria-valuemin', min); el.setAttribute('aria-valuemax', max);
  const sync = () => el.setAttribute('aria-valuenow', get());
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId); const x0 = e.clientX, v0 = get(); el.classList.add('scrubbing');
    const move = ev => {
      const mult = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
      set(clamp(v0 + Math.round((ev.clientX - x0) / pxPerStep) * step * mult, min, max)); sync();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', () => { el.removeEventListener('pointermove', move); el.classList.remove('scrubbing'); }, { once: true });
  });
  el.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); set(clamp(get() + d * step * (e.shiftKey ? 10 : 1), min, max)); sync(); }
  });
  sync();
}
```
CSS: `cursor: ew-resize; touch-action: none; text-decoration: underline dotted; font-variant-numeric: tabular-nums;` so it *looks* draggable.

### Rotary dial (angle from center, detents)
```js
const angle = (e, r) => Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
// on move: delta = normalize(angle(e, rect) - lastAngle); value += delta * unitsPerRadian;
// on each whole-step crossing: tick() → visual notch + navigator.vibrate?.(6)
// on release: keep angular velocity, decay with friction 0.92/frame, snap to nearest detent
```

### FLIP reorder (neighbors slide aside)
```js
function flip(container, mutate) {
  const items = [...container.children], first = new Map(items.map(n => [n, n.getBoundingClientRect()]));
  mutate();
  for (const n of container.children) {
    const a = first.get(n); if (!a) continue; const b = n.getBoundingClientRect();
    const dy = a.top - b.top; if (!dy) continue;
    n.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
```
Or `document.startViewTransition(mutate)` with `view-transition-name` per item where supported.

### React / Motion
```jsx
<motion.div drag="x" dragConstraints={{ left: -200, right: 0 }} dragElastic={0.18}
  dragTransition={{ bounceStiffness: 400, bounceDamping: 28, power: 0.3 }}
  whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }}
  onDragEnd={(_, info) => commit(info.velocity.x < -500 || info.offset.x < -120)} />
<Reorder.Group axis="y" values={items} onReorder={setItems}>…</Reorder.Group>
```
`useMotionValue` + `useTransform` to tie dependents (shadow, rotation, a number) to the drag without React re-renders.

### CSS that makes everything feel responsive
```css
.press { transition: transform 120ms var(--ease-out); }
.press:active { transform: scale(.97); }
@media (hover: hover) and (pointer: fine) { .lift:hover { transform: translateY(-2px); } }
.draggable { cursor: grab; touch-action: none; } .draggable:active { cursor: grabbing; }
:root { interpolate-size: allow-keywords; } /* animate height: auto where supported */
```

### Tiny Web Audio click (for the signature threshold only)
```js
let ac; function click(freq = 1800, dur = 0.012, gain = 0.06) {
  if (muted) return; ac ??= new AudioContext();
  const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
```

## 10. Accessibility: every gesture has a plain path

- **Every gesture has a button or key.** Drag to reorder → Move up/down buttons or Alt+arrows. Spin the dial → it's a `role="slider"` with arrows. Pull to tear → a "Tear stub" button. Hidden-only gestures fail.
- Pointer Events (not mouse + touch separately); `setPointerCapture`; handle `pointercancel`.
- Targets ≥ 44×44 CSS px on touch; hover is never the only way to discover something (`@media (hover: hover)` for hover-only flourishes).
- `prefers-reduced-motion: reduce` keeps **all interactivity** but swaps flights/springs/parallax for instant changes or short cross-fades. Reduced motion is not "less interactive".
- Announce results of manipulation in an `aria-live` region; name the dragged item and its new position.
- Never trap focus or the scroll; Esc cancels any drag in progress.

## 11. Performance: under 16ms or it's not direct

- During drag, write **only transform/opacity** (and CSS custom properties consumed by transform). No layout reads after writes in the same frame.
- Read layout (`getBoundingClientRect`) once at pointerdown; cache it.
- Coalesce work into one `requestAnimationFrame` per frame; never animate from `pointermove` directly with expensive DOM rebuilds — update text nodes, not innerHTML.
- `will-change: transform` only while dragging; remove after.
- For dependents that are expensive (charts), update at frame rate with a cheap preview (SVG path `d`, canvas), full re-render on release.
- Test with CPU throttled 4× in DevTools: the dragged object must still stick to the pointer.

## 12. The "interactive" template (AI tells)

When asked for "very interactive", generators reach for the same kit. It reads as generated immediately:

| Tell | Instead |
|---|---|
| Custom cursor follower dot + ring on every page | The system cursor; change it only to say what will happen (`grab`, `ew-resize`, `zoom-in`) |
| Every card tilts in 3D toward the mouse | Make the *subject* manipulable; cards stay still |
| Magnetic pull on every button | Magnetism, if at all, on the one primary CTA |
| Confetti on every click / success | One earned celebration tied to the object |
| Hover glow / spotlight following the cursor | Hover that previews the result of the click |
| Buttons that wobble, jiggle or bounce on load | Press feedback on pointerdown; still otherwise |
| Counters rolling up when they scroll into view | Numbers that change because the user changed something |
| Accordions and tabs as the "interactive" part | Direct manipulation of the main object |
| "Drag me" text with nothing physical to drag | A handle that looks grabbable and resists like a real thing |
| Gestures with no button or keyboard equivalent | Four-column input map (§2) |
| Ten small toys, no signature | One named signature interaction, the rest calm |

## 13. Interaction audit (Step 5)

Run this in a real browser, using the pointer, a touch emulation and the keyboard — screenshots alone can't judge interaction. Use the browser tools to drag (`left_click_drag`), press keys and screenshot mid-gesture.

- [ ] **Poke test:** click/drag/hover the five things your eye lands on first. Does the subject respond meaningfully? Count dead elements that look alive.
- [ ] **Live link:** while dragging/scrubbing, do at least three dependents update every frame?
- [ ] **Signature:** can you name it in ≤3 words? Is it on the main path? Does it have a threshold, momentum and a lasting result?
- [ ] **Interrupt test:** grab a flying/settling object mid-animation. It should stop and follow, not jump or finish first.
- [ ] **Limits:** drag past the ends: rubber band, not a wall.
- [ ] **Undo:** make three changes, press ⌘Z three times.
- [ ] **Keyboard only:** complete the core job without a mouse; focus is always visible.
- [ ] **Touch:** emulate a phone; targets ≥44px; no hover-only features; vertical scroll still works around horizontal drags.
- [ ] **Reduced motion:** everything still works, only instantly.
- [ ] **Template check:** count tells from §12. More than one → rework.
- [ ] **Console:** no errors during interaction (a thrown error in a pointermove handler kills the whole feel).

## 14. Less text: details on demand

Very interactive pages are **short and quiet**. Instead of explaining everything up front, show the thing and let people click for the detail. A wall of explanatory text is a tell: it means the interface couldn't explain itself.

**Word budget (first screen and each section)**
- Headline ≤ 8 words. Supporting line ≤ 20 words, or none.
- Each section shows **one sentence at most**; everything else is one click away.
- No instructions paragraph ("Drag any underlined number…"). The control's look says how to use it (dotted underline + `ew-resize` cursor, a grab handle, a dial with ticks). At most a 2–4 word hint next to the control ("Spin it"), and it disappears after the first use.
- Labels are nouns, buttons are verbs, both ≤ 3 words. Cut adjectives first, then whole sentences.
- If a paragraph explains a number, delete the paragraph and make the number clickable.

**What to put behind a click**

| Instead of showing | Show | Reveal on click / hover / focus |
|---|---|---|
| A paragraph explaining a metric | The number | A popover: what it means, how it's computed, one example |
| A feature list with descriptions | Feature names | The row expands (`<details>`) with one sentence and a picture |
| A long FAQ | Questions only | Answer expands in place; one open at a time |
| Specs table | 3 key specs | "All specs" disclosure or a sheet |
| Terms the user may not know | The term, dotted underline | Inline definition popover |
| Steps of a process | The step names on a line | Click a step → its detail replaces the panel (tabs/segmented) |
| Item cards with long copy | Title + one key fact | Card expands into its detail (shared element, `layoutId`, View Transitions) |
| Help text under every field | Nothing, or a short placeholder-free hint | `(?)` popover, or show help when the field is focused or invalid |
| Onboarding copy | The interface | A single coach mark on the signature control, once |

**Never hide** what people need to decide or act: price, the primary action, errors and warnings, legal or safety info, or the one sentence that says what the page is. Details on demand trims *explanation*, not *information needed to choose*.

**Make hidden details discoverable**: a chevron, a `+`, a dotted underline, "Details", or a visible count ("4 notes"). Clickable things look clickable; hidden-without-affordance is worse than wordy.

**Feel**: the detail grows out of what was clicked (height + opacity, 180–240ms, or a popover anchored to the trigger), the rest of the page stays put, and a second click, Esc or clicking outside closes it. Remember the last open item per visitor if useful.

**Recipes**
```html
<!-- Native disclosure: accessible, works without JS, animatable -->
<details class="more"><summary>Why 2% salt?</summary><p>Enough to tighten gluten and season; above 2.5% slows fermentation.</p></details>
<style>
  :root { interpolate-size: allow-keywords; }
  .more::details-content { block-size: 0; overflow: clip; transition: block-size 200ms, content-visibility 200ms allow-discrete; }
  .more[open]::details-content { block-size: auto; }
  .more summary { cursor: pointer; list-style: none; } .more summary::after { content: " +"; }
  .more[open] summary::after { content: " −"; }
</style>
<!-- Exclusive accordion: give each <details> the same name="faq" -->

<!-- Popover API: no JS, light-dismiss and Esc built in -->
<button popovertarget="def-hyd" class="term">hydration</button>
<div id="def-hyd" popover>Water as a % of flour weight. 70% is easy; 80% is slack.</div>
<style> .term { border-bottom: 1px dotted; } [popover] { max-width: 32ch; } </style>
```
React: Radix `Popover`/`Collapsible`/`Accordion`, or Motion `AnimatePresence` with `layout` for card → detail. Native: SwiftUI `DisclosureGroup`, `.popover`, sheets with detents; Compose `AnimatedVisibility`, `ModalBottomSheet`.

**Accessibility**: use `<details>`, `<button aria-expanded>` + `aria-controls`, or the Popover API; never hover-only (hover may preview, click/tap/focus must open); content stays in the DOM for search and screen readers; focus moves into a sheet or dialog and returns to the trigger on close.

**Text audit (add to Step 5)**: count the words visible on the first screen (aim ≤ 60 for a tool, ≤ 40 for a hero); find every paragraph longer than two lines and ask "could this be a click?"; check that every hidden detail has a visible affordance; read only the visible text aloud — someone should still understand what the page is for and what to do.
