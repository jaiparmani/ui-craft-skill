# World-led styles

Styles that borrow their structure from a place or an artefact: a scene you enter, a depth you move through, or a record people already know how to read. The last four are the safest route away from the generated look because the subject itself supplies the layout. Choosing and mixing: `references/art-direction/directions.md`. Ratios in brackets are WCAG contrast computed from the OKLCH values given.

## Contents
21. Immersive 3D
22. Spatial
31. Ledger and print
32. Field notebook
33. Signage and wayfinding
34. Vernacular and local

---

## 21. Immersive 3D

A scene is the page. Navigation is movement, and content lives on objects. The scene must let visitors do or see something a photograph could not.

- **Use when** the subject has volume, mechanism or place, and there is a real modelling and performance budget. **Avoid when** the content is text, the visit is a task, or the only idea is a floating shape.
- **Concept test.** Finish the sentence "you can ___ it". Open, drive, assemble, walk round, weigh, light. If the verb is "look at", render a video.
- **Art direction before code.** One reference frame, painted or composited, that fixes palette, lens and light. Stylise on purpose: clay, paper, wood blocks and dioramas hold up better than attempted realism with small budgets.
- **Light.** Baked where it can be, one real-time shadow-casting key, soft environment. Ground contact matters more than reflections.
- **Colour.** Give the void a colour: sand `oklch(.88 .03 75)` with ink `oklch(.23 .03 50)` [11.8], matched to fog so the floor meets the page without a seam. Black space with bloom is the default to avoid.
- **Type.** HTML over the canvas for anything to be read: Host Grotesk 500 at 16 to 20px, on a plate or on a region of the scene designed to be quiet. Extruded letters only when they are props.
- **Composition.** Author camera positions as compositions; interpolate between them on rails, and let users orbit within 20 to 40 degrees rather than freely.
- **Density and spacing.** One idea per camera stop, 5 to 7 stops.
- **Motion.** Camera moves 1.2 to 2s `cubic-bezier(.6, 0, .2, 1)`, damped follow for pointer input. Physical objects use physics; cameras never bounce.
- **Interactions.** One verb, taught by the first object. Every stop also reachable by a list of links and by keyboard.
- **Responsive.** Portrait has its own camera stops and field of view. Cap pixel ratio at 2, drop shadows first. Budgets, tiers and disposal: `references/three-dimensional/`.
- **Make or break: the poster is the page, the scene is the upgrade.** The first paint is an image rendered from the opening camera; swap after the first real frame.

```js
const host = document.querySelector('.scene'); // contains <img> poster and the content as normal links
const ok = !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData && !!document.createElement('canvas').getContext('webgl2');
if (ok) new IntersectionObserver(async ([e], io) => {
  if (!e.isIntersecting) return; io.disconnect();
  try { const { start } = await import('./scene.js'); await start(host); host.classList.add('live'); } // start() resolves after the first rendered frame
  catch (err) { console.warn('3D unavailable, keeping the poster', err); }
}, { rootMargin: '200px' }).observe(host);
```

- **Fails as** an iridescent torus knot, a particle sphere, a loading bar at 4% and headline text you cannot select.
- **Example.** *Kiln Row*, a pottery with a wood-fired climbing kiln. First screen: the five-chamber kiln as a clay-coloured model cut open lengthwise on its hillside. Dragging the fire up the slope lights each chamber at its true temperature and shows the glazes it makes; the pots on the shelves are the stock, and those sold leave gaps in the ash.

---

## 22. Spatial

Depth as information architecture: near means now, far means later or less relevant, behind means the same thing's other side. Works in flat windows and in headsets.

- **Use when** there are layers of context to move through (time, scale, rooms, levels of detail) or the target is a headset or large touch surface. **Avoid when** a flat list answers faster. Differs from 21: planes of ordinary interface in space, no modelled world required.
- **Define the z-axis in words** and use it for nothing else. "Depth is age" is a design; "cards float" is not.
- **Composition.** Three to five planes. Focus plane at full size, the rest smaller, dimmer and less saturated as air would make them. Nothing readable is placed at an angle over 20 degrees.
- **Type.** Even-coloured faces that survive scaling: Red Hat Text 500, 17px or more on the focus plane; labels on far planes keep their real size by counter-scaling, or are hidden. In headsets, follow the platform's minimum angular sizes; see `references/platforms/`.
- **Colour.** Atmosphere `oklch(.95 .01 250)`, ink `oklch(.24 .03 260)` [14.2]. Far planes mix toward the atmosphere colour by 25% per step; do not use opacity, which shows what is behind through the text.
- **Light and depth.** Shadow grows and softens with distance from the plane beneath; the light is fixed to the world.
- **Spacing.** Gaps shrink with distance. On touch, 60px targets on the focus plane.
- **Materials.** Panels thin and opaque enough to read; one material for all planes.
- **Motion.** Moving through is a camera dolly: every plane shares one 500ms `cubic-bezier(.3, 0, .1, 1)` transition driven by a single variable. Vestibular risk is high, so with reduced motion cross-fade planes in place.
- **Interactions.** Pinch or scroll to go through, Escape to step back, breadcrumbs that name the depth. Focus moves with the plane, and planes behind are `inert`.
- **Density.** Full on the focus plane, titles only behind.
- **Responsive.** On phones two planes at most: now and one behind.
- **Make or break: one camera variable, sizes solved from perspective.** At perspective `P`, a plane pushed back by `z` appears at `P / (P + z)`.

```css
@property --cam { syntax: "<number>"; inherits: true; initial-value: 0; }
.space { perspective: 1000px; display: grid; height: 100svh; overflow: clip; place-items: center; }
.world { display: grid; transform-style: preserve-3d; transition: --cam .5s cubic-bezier(.3, 0, .1, 1); } /* set --cam: 0, 1, 2 here */
.plane { --d: calc(var(--i) - var(--cam)); grid-area: 1 / 1; transform: translate3d(0, calc(var(--d) * -90px), calc(var(--d) * -320px)); }
.plane { background: color-mix(in oklch, oklch(.99 .003 250), oklch(.88 .015 250) calc(clamp(0, var(--d), 3) * 25%)); opacity: clamp(0, 1 + var(--d) * 2, 1); }
@media (prefers-reduced-motion: reduce) { .world { transition: none; } }
```

- **Fails as** tilted cards that follow the pointer, parallax for its own sake, a carousel in 3D. Test: rotate the order of planes at random; if nobody is confused, depth meant nothing.
- **Example.** *Strata*, building records for a heritage council. First screen: a street front drawn flat at full height in its present state; behind it, the same address in 1974, 1931 and 1888 as receding planes, edges visible above. Pushing through takes you to the earlier façade in the same position, with that year's permits and tenants pinned to the windows they concern.

---

## 31. Ledger and print

Passbooks, receipts, tickets, timetables, forms. People trust these because each line has a place, a date and a sum. Structure first; paper texture is optional.

- **Use when** the content is money, bookings, stock, logistics, dosage: anything recorded line by line. **Avoid when** the content has no entries, or when a paper look would hide that values are live.
- **Study the actual document.** Which columns, what is pre-printed and what is filled in, who signs, where the total goes, how corrections are made (struck through, initialled, never erased). Those habits are your interaction rules.
- **Two voices of type.** Pre-printed: IBM Plex Sans Condensed 500 at 13px, or Public Sans. Filled in: Courier Prime 400 at 17px or Martian Mono (`wdth` 75) at 14px. The gap between the form's voice and the entry's voice is what makes it a record. Never use the mono as flavour for headings.
- **Colour.** Security-tint paper `oklch(.955 .025 150)`, form ink blue `oklch(.34 .10 262)` [10.5], stamp `oklch(.48 .17 25)` [6.3], pre-printed grey-green `oklch(.47 .04 200)` [5.9]. Dark mode is a carbon copy: `oklch(.24 .035 265)` with `oklch(.90 .025 230)` [12.3] and stamp `oklch(.74 .12 25)` [6.8].
- **Composition.** One continuous sheet, ruled columns with a running balance in the right margin, the total as the closing line with a double rule. No cards. Radius 0 to 3px.
- **Spacing.** Everything sits on the ruled line: 28px, or 44px if rows are touch targets.
- **Marks.** Category as a stamp or a code in a narrow column. Serial numbers and dates only if real.
- **Light and depth.** Flat. A second sheet beneath, offset 3px, is enough to say "there is more".
- **Motion.** Entries are posted, not faded: the new line prints left to right in 240ms `steps(12)`, then the balance changes. A stamp lands in 120ms from scale 1.25, no bounce.
- **Interactions.** Write on the next empty line; tab across the columns; tear off to share or export; corrections leave a trace.
- **Responsive.** Drop to three columns (date, what, amount) with balance beneath the amount in the pre-printed voice. Narrow screens suit receipts naturally.
- **Make or break: ruling locked to the text, and a real perforation.**

```css
.sheet { --l: 28px; font: 400 17px/var(--l) "Courier Prime", monospace; color: oklch(.34 .10 262); padding-block: var(--l);
  background: repeating-linear-gradient(#0000 0 calc(var(--l) - 1px), oklch(.80 .05 200) 0 var(--l)) 0 -5px, oklch(.955 .025 150); }
.tear { --r: 5px; padding-bottom: calc(var(--l) + var(--r)); mask: radial-gradient(circle var(--r) at 50% 100%, #0000 97%, #000) 50% 100% / calc(var(--r) * 3) 100% repeat-x; }
.stamp { display: inline-block; rotate: -6deg; padding: 2px 10px; border: 2px solid; border-radius: 3px; color: oklch(.48 .17 25); mix-blend-mode: multiply; }
.sum { border-bottom: 3px double; font-variant-numeric: tabular-nums; text-align: end; }
```

- **Fails as** beige paper, a monospace headline and a rotated "PAID" on a normal card dashboard. The AI version ages the paper instead of ruling the columns.
- **Example.** *Milkround*, accounts for neighbourhood dairy deliveries. First screen: the month's card that used to hang by the door: 31 numbered boxes in two columns, litres written in each, days away crossed with a diagonal. The total writes itself on the bottom line. Tapping tomorrow's box and typing "0" cancels delivery, and the card shows it in your hand, the milkman's tick in his.

---

## 32. Field notebook

Someone was there, looked carefully and wrote it down. Data and comment share the page, so understanding is visible beside evidence.

- **Use when** people observe, learn or reflect over time: health, language, research, birding, therapy, revision. **Avoid when** the comments would be generated filler; annotations need a point of view.
- **Decide whose hand it is.** The user's, an expert's, or the product's. Give each a distinct pen and never put words in the user's hand that they did not write.
- **Type.** Text in Literata or Alegreya 400 at 18/28. The annotating hand (Kalam, Reenie Beanie or Gochi Hand, 22px minimum) for remarks under 8 words. Measurements in Overpass Mono 14px. If handwriting covers more than a tenth of the screen it is a costume.
- **Colour.** Page `oklch(.97 .01 90)`, graphite `oklch(.32 .01 260)` [11.6], pen `oklch(.46 .15 258)` [6.7], and one highlighter `oklch(.90 .14 100)` that only ever sits behind text. Highlight means one thing, for example "changed my mind".
- **Composition.** Asymmetric page: working column and wide margin. Sketch, measurement and remark overlap a little. Entries have unequal length and that is kept; do not fit them to cards.
- **Spacing.** Dot grid at 28px that matches the line height, or no grid at all.
- **Pointing.** Arrows and brackets connect a remark to the exact point it describes. That link is the value; a floating note is decoration.
- **Materials.** Taped-in photographs, pressed items, a stained corner once. Real scans over effects.
- **Light and depth.** Page flat; taped items lift 1 to 2px.
- **Motion.** Ink arrives in the order a hand makes it: 300 to 600ms per stroke, only for the annotation just added.
- **Interactions.** Write anywhere, circle to select, drag a remark and its arrow follows, turn back to the same week last year.
- **Responsive.** Margin remarks move into the flow immediately after their line, with a short bracket instead of a long arrow.
- **Make or break: strokes that look drawn.** Uneven path, round caps, overshoot at closure, drawn once:

```html
<p>Slept <span class="ring">4 h 10<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M62 4C30-1 4 8 4 21s22 17 48 16 45-8 44-19S70 2 44 6"/></svg></span> before the exam.</p>
<style>.ring { position: relative; white-space: nowrap; } .ring svg { position: absolute; inset: -6px -10px; width: calc(100% + 20px); height: calc(100% + 12px); overflow: visible; }
.ring path { fill: none; stroke: oklch(.46 .15 258); stroke-width: 2; stroke-linecap: round; vector-effect: non-scaling-stroke; }
@media (prefers-reduced-motion: no-preference) { .ring path { stroke-dasharray: 1; animation: ink .5s ease-in-out both; } } @keyframes ink { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }</style>
```

`pathLength` with `non-scaling-stroke` mis-measures dashes when the SVG is stretched; keep the ring near its natural proportions and check that the finished stroke has no gap.

- **Fails as** a kraft background, tape corners on every card and a handwriting font for headings.
- **Example.** *Second Season*, a log for people learning to garden. First screen: today's page. Left, a sketch of your own bed traced from your photograph; right, what was measured (soil 9 °C, 4 mm rain). Last year's remark, in your own words, is bracketed to the same corner: "Too early. Frost took these on the 14th." The seed packets for this week are taped below.

---

## 33. Signage and wayfinding

Read at speed, from far away, by someone carrying bags. Information is ordered by when it is needed: now, next, later.

- **Use when** people glance, move or wait: departures, queues, venues, operations, kitchens. **Avoid when** reading is slow and close, or decisions are nuanced.
- **Distance sets the type.** Letter height about 1/200 of viewing distance as a comfortable start: 5 m needs 25 mm. Convert for the real screen before choosing pixels. On phones, imagine arm's length while walking: 20px minimum, 56px for the answer.
- **Type.** Drawn for signs: Overpass 700 (from highway lettering), Barlow Semi Condensed 600, B612 where characters must not be confused. Mixed case, tracking +0.01em, light-on-dark one weight lighter than dark-on-light.
- **Colour.** Field `oklch(.27 .07 255)` with white [14.3] and yellow `oklch(.86 .16 92)` [9.9]; inverse plate yellow with black `oklch(.18 .01 90)` [12.3]. One colour per meaning over the whole system, always with a letter, number or shape: about 1 in 12 men has a colour vision deficiency.
- **Composition.** Full-width bands. Symbol, destination, qualifier, always in that order; arrows sit on the side they point to. The nearest event gets half the screen.
- **Spacing.** Clear space around a message equals its cap height. Few words: 3 to 5 lines per view.
- **Icons.** Solid, one grid, ISO 7001 conventions where they exist. Do not invent a new toilet.
- **Materials and depth.** Enamel, vinyl or LED chosen by where it lives. Flat; no shadows.
- **Motion.** Only when facts change: the row flips in 250ms and stays marked for 10 seconds. No ambient movement near a time.
- **Interactions.** Few: confirm, choose a direction, "I am here". Show what changed since the last look.
- **Density.** Low per band, consistent over the board.
- **Responsive.** The board and the phone show different amounts of the same order; drop "later" first, never "now".
- **Make or break: type sized by the band, so one component works on a wall and a watch.** Set `--chars` on each band to its text length.

```css
.board { display: grid; grid-template-rows: 3fr 1.4fr 1fr; block-size: 100svh; background: oklch(.27 .07 255); color: oklch(.98 0 0); }
.board > * { container-type: size; display: grid; align-content: center; padding-inline: 4vw; } .board > * + * { border-top: 4px solid oklch(.27 .07 255); background: oklch(.33 .07 255); }
.board b { font: 700 min(62cqb, calc(165cqi / var(--chars, 10)))/1 "Overpass Variable", sans-serif; font-variant-numeric: tabular-nums; white-space: nowrap; }
.board .now { background: oklch(.86 .16 92); color: oklch(.18 .01 90); }
```

- **Fails as** an airport-board theme on a page nobody glances at, or line-map graphics whose stations are marketing points.
- **Example.** *Ward 6*, a board for a hospital discharge lounge. First screen: a yellow band, half the height, "Mrs Adeyemi, transport at Door B in 6 min" with a left arrow because Door B is to the left of this screen. Beneath, the next two in blue; at the foot a thin band for waiting on pharmacy. Staff phones show the same bands with one action each. Names appear only as each patient has agreed.

---

## 34. Vernacular and local

Made of one place's own visual culture: shop signs, matchboxes, bus panels, market price cards, tiles. Made with its people's conventions, not decorated with their motifs.

- **Use when** the product serves or comes from a place, and someone from there can judge it. **Avoid when** you would be guessing, or when the subject is sacred or the imagery comes from someone else's struggle.
- **Research sheet.** Twenty photographs from the actual streets, with dates. Note letter shapes, how prices are written, which colours fade, who paints. Name the tradition and, where possible, commission or credit a practitioner.
- **Structure from local habits.** How people order, pay, bargain, address one another, count (₹1,23,456), name days and floors. This is worth more than any pattern: a khata's column for credit, a menu priced by plate and half-plate.
- **Type.** Scripts as equals: Yatra One, Modak or Rozha One for Devanagari display with Latin included, Mukta 400 at 17/29 or Anek Devanagari (`wdth` 75 to 125) for text. Devanagari needs about 10 to 15% more line height and no letter-spacing, which breaks the headline stroke.
- **Colour.** As painted: enamel red `oklch(.50 .17 25)` with cream `oklch(.95 .04 90)` [5.7], yellow `oklch(.87 .15 92)` for large letters on red [4.4], cream wall with ink `oklch(.24 .05 265)` [14.3] and leaf green `oklch(.45 .10 155)` [6.1]. Sample from the photographs, not from a festival stereotype.
- **Composition.** Follow the format: a shop board has the trade in the middle, proprietor at the lower right, phone number large. Fill the panel; empty space is not the local idea of quality everywhere.
- **Density and spacing.** Often high, with borders and panels organising it.
- **Materials.** Enamel on tin, lime wash, one-colour letterpress on thin paper; keep brush overlap and slightly uneven baselines in artwork, not in body text.
- **Light and depth.** Painted: hand-drawn block shadows in a second colour, one direction.
- **Motion.** Small and human, 200 to 300ms `ease-out`: a shutter rising at opening time, a price card turned over.
- **Interactions.** Voice notes, calling, sharing to the messaging app people use, cash as a first-class choice, works on a 3G connection.
- **Responsive.** Often phone first and only: design at 360px, then make the large version a wall.
- **Make or break: sign-painter's shadow that stays selectable text, script-aware rules, local numbers.**

```css
.board-lettering { font: 400 clamp(40px, 12vw, 120px)/1.15 "Yatra One", serif; color: oklch(.95 .04 90); -webkit-text-stroke: 4px oklch(.24 .05 265); paint-order: stroke fill; text-shadow: 2px 2px oklch(.24 .05 265), 4px 4px oklch(.24 .05 265), 6px 6px oklch(.24 .05 265); }
:lang(hi) { line-height: 1.7; letter-spacing: 0; } .price::before { content: "₹"; margin-inline-end: .1em; }
```

```js
new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(123456); // ₹1,23,456
```

- **Fails as** mandalas, paisley borders, a Latin font pretending to be another script, or a whole continent as one palette.
- **Example.** *Half Plate*, ordering for railway-side canteens in Bhopal. First screen: the canteen's own menu board, repainted: dishes in Hindi and English in two columns, half and full price for each, what has run out crossed in chalk. The painter's signature is in the lower corner with a phone number, because it is real. Tapping a price says the order aloud in Hindi for you to check.
