# Product and object styles

For software people use and objects people buy. Choosing and mixing: `references/art-direction/directions.md`. Ratios in brackets are WCAG contrast computed from the OKLCH values given.

## Contents
2. Apple-inspired product storytelling
3. Precision SaaS
11. Skeuomorphism
12. Realistic physical interfaces
20. Bento and modular
25. Data-dense professional
30. Industrial product design

---

## 2. Apple-inspired product storytelling

What is worth borrowing is the argument: one claim per screen, proved by the object itself, in an order that builds. The surface (SF-like type, black stage, gradient text) belongs to Apple and is worn out.

- **Use when** a product has two to five features that can be seen, and you have renders, footage or a 3D model. **Avoid when** features are abstract or the audience arrives to check price and compatibility: give them a table and a link past the story.
- **Write the storyboard before the layout.** For each beat: claim (under 8 words), evidence (what the object does), camera (where we look from), exit (which edge or detail starts the next beat). If two beats have the same camera, cut one.
- **Type.** Confident and plain. Wix Madefor Display 600 or Onest 600 at `clamp(40px, 6vw, 88px)`, line-height 1.05, tracking -0.02em; supporting text 21/30 at 400; footnotes 13px with real substantiation. One size of headline throughout so the object provides the variety.
- **Colour.** Stage `oklch(.965 .004 220)`, ink `oklch(.20 .01 240)` [16.4], secondary `oklch(.49 .015 235)` [5.6], accent taken from the product's finish, e.g. anodised green `oklch(.46 .09 165)` [6.1]. Change the stage colour with the product's finish, not per section.
- **Composition.** The object keeps its position between beats while the page moves around it; continuity is the premium signal. Text sits where the object is not, on alternating sides only if the camera moves too.
- **Light.** One key from the upper left, a soft rim, a real contact shadow. The same rig in every render. Mixed lighting is the most common tell.
- **Depth.** From focal length and occlusion, not CSS shadows.
- **Motion.** Scrubbed to scroll within a sequence, 100 to 200vh per beat. Between sequences, 600ms `cubic-bezier(.3, 0, 0, 1)`. Native scroll always stays in control.
- **Interactions.** After the story, hand it over: choose the finish, open the hinge, turn the object, compare sizes to a hand.
- **Density.** One claim per screen in the story; then a dense, honest specification table.
- **Responsive.** On phones use a portrait camera and separate still frames per beat; a landscape sequence letterboxed into 390px loses the product.
- **Make or break: sticky stage, long track, and a complete page without support or with reduced motion.** `view()` timelines: Chrome 115, Safari 26, Firefox 159 (MDN BCD 8.1.14, December 2026). Recipes: `references/motion/motion.md`.

```css
.track { view-timeline: --beat block; }
@supports (animation-timeline: view()) { @media (prefers-reduced-motion: no-preference) {
  .track { height: 260vh; } .stage { position: sticky; top: 0; height: 100svh; }
  .lid { animation: open linear both; animation-timeline: --beat; animation-range: contain 10% contain 70%; }
} }
@keyframes open { from { transform: rotateX(0) } to { transform: rotateX(-104deg) } }
```

- **Fails as** black page, gradient-filled headline, "Pro. Beyond.", a phone floating at an angle and a bento of features. The AI version scrubs opacity on text because it has no asset. If you have no object, choose another style.
- **Example.** *Tern*, a folding cargo trailer for bicycles. First screen: the folded trailer standing on its end beside a doorway, at true relative scale, "Folds to 19 cm. Carries 60 kg." Scrolling unfolds it with the camera fixed at hip height until it holds a week's shopping, and the weight readout counts what is placed in it.

---

## 3. Precision SaaS

Trust through exactness: the same 28px row, the same 6px radius, the same words for the same thing. The look is quiet; the distinctiveness must come from the domain object you put in the middle.

- **Use when** people work in it daily: planning, code, support, operations. **Avoid when** it is a marketing page with nothing behind it, or a consumer product where coolness reads as indifference.
- **Find the native object first.** An issue tracker's object is the issue; a payroll tool's is the pay run; a lab tool's is the sample. Design that object at three sizes (row, panel, page) and let the application assemble itself from it. This is the departure that keeps the style from being a clone.
- **Type.** IBM Plex Sans (has `wdth` 75 to 100, useful in tables) or Public Sans. 14/20 base, 13/18 dense, 20/26 page title. Weights 400, 500, 600. `font-variant-numeric: tabular-nums` in data. Monospace only for things users copy.
- **Colour.** Warm the neutrals so they are not the usual blue-black: light bg `oklch(.985 .003 110)`, panel one step down, ink `oklch(.24 .012 110)` [15.7], secondary `oklch(.52 .015 110)` [5.3], accent `oklch(.50 .12 38)` [6.1]. Dark: `oklch(.215 .008 110)` with `oklch(.93 .006 100)` [14.2] and accent `oklch(.76 .11 60)` [7.9]. Accent means "selected or primary", nothing else.
- **Composition.** List, detail and context, resizable; the user's current object holds the largest area. Navigation is text. Leave out the decorative rail of icons.
- **Density.** 28 to 32px rows for pointer, 44px for touch; 4px grid; align text baselines across panes.
- **Surfaces.** Three levels: page, raised (menu), floating (dialog). Separate by lightness, then a 1px line, then shadow; use the first that works.
- **Motion.** 90 to 160ms `cubic-bezier(.2, 0, 0, 1)`, and 0ms for anything keyboard-driven or repeated fifty times a day.
- **Interactions.** Everything has a keyboard path; optimistic edits with undo; inline editing where the value lives; command menu listing real verbs. Details in `references/interaction/interaction.md`.
- **Responsive.** Not a shrunk desktop: the phone version does the two tasks people do away from their desk, usually triage and approve.
- **Make or break: concentric corners and one hairline that survives both themes.**

```css
.panel { --r: 10px; --pad: 4px; border-radius: var(--r); padding: var(--pad); box-shadow: 0 0 0 1px color-mix(in oklch, currentColor 12%, transparent); }
.panel > * { border-radius: calc(var(--r) - var(--pad)); }
.row { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto auto; align-items: center; min-height: 30px; column-gap: 8px; }
```

- **Fails as** the clone: near-black, violet glow, Inter, a perspective screenshot under a centred headline. Logo-swap test in `references/foundations/ai-tells.md` decides.
- **Example.** *Coldframe*, sample tracking for a biology lab. First screen: a −80 °C freezer drawn as its real racks and boxes, 9 by 9 wells per box, filled by age. Type "HEK" and matching wells hold while the rest recede. The selected vial opens at the right as a row of facts with its thaw count, which is the number that matters.

---

## 11. Skeuomorphism

Borrowed appearance that teaches use: the object's look tells you what it does. Different from 12, which borrows behaviour. Honest modern skeuomorphism draws the few cues that carry meaning, very well.

- **Use when** the real object is loved and its conventions help: instruments, notebooks, maps, cookery, watches. **Avoid when** users never touched the original, or the metaphor breaks (a page that cannot turn, a shelf with 4,000 items).
- **Choose the cues.** List what the object tells people (this end opens, this is full, this is mine) and render only those. Leather that says nothing is decoration.
- **Materials.** Two materials and one metal at most, each with a colour, a grain at real scale, and an edge. The edge sells it: a lit top bevel of 1px, a dark lower one, and wear where hands go. Photographed or path-traced textures beat CSS noise at large sizes; tile at 512px or above.
- **Colour.** Walnut `oklch(.36 .055 55)`, cream legend `oklch(.93 .03 85)` [9.0], brass `oklch(.78 .09 82)` [5.5]. Vary lightness across a surface by 3 to 6%, as a real lamp would.
- **Light.** One light, above and slightly left, for every element including icons and text. Raised text: highlight below the glyph; engraved: highlight on the lower edge, shadow at the upper.
- **Type.** What a manufacturer would have used: Jost 500 for 1930s dials, Overpass 600 for enamel plates, Besley 500 for boxes and labels. Legends 13 to 15px, tracked +0.04em because they are caps on plates, not headings.
- **Composition.** The object fills the screen and the interface is on it. Do not float a realistic object inside a flat dashboard with cards.
- **Spacing.** From the object: knobs need finger room (56px+), labels sit where the panel has space.
- **Motion.** Mass: 250 to 400ms, slight overshoot for sprung parts (`linear()` spring or a spring library), none for damped ones. Reflections stay with the light while parts turn.
- **Interactions.** Real gesture plus a plain one: turning a dial also accepts arrow keys, scroll and typed value.
- **Responsive.** Show a portion of the object (the dial, not the radio). A tiny whole object is a toy.
- **Make or break: rotate the cap, not the light.**

```html
<div class="knob"><i style="rotate: 40deg"></i></div>
<style>
.knob { width: 96px; aspect-ratio: 1; border-radius: 50%; position: relative;
  background: radial-gradient(circle at 50% 50%, #0000 62%, #0006 71%), conic-gradient(from -40deg, oklch(.86 .06 85), oklch(.58 .07 78) 25%, oklch(.80 .08 82) 50%, oklch(.52 .06 75) 75%, oklch(.86 .06 85));
  box-shadow: inset 0 1px 1px #fff8, inset 0 -2px 2px #0005, 0 1px 1px #0008, 0 10px 14px -4px #0007; }
.knob i { position: absolute; inset: 0; } /* only the pointer mark turns; the lit metal stays put */
.knob i::after { content: ""; position: absolute; left: calc(50% - 1.5px); top: 8px; width: 3px; height: 22px; border-radius: 2px; background: oklch(.25 .03 60); }
</style>
```

- **Fails as** 2010 stitching, or gradients on everything with shadows in three directions. The AI version has a glossy button and calls it tactile. Squint: does one lamp explain every highlight?
- **Example.** *Parlour*, an app for a public radio archive. First screen: the face of a 1950s receiver, its glass dial printed with years rather than frequencies. Dragging the needle passes through static into programmes from that year; the station names are the actual shows, and a "tone" knob switches transcript, summary and audio only.

---

## 12. Realistic physical interfaces

Controls that behave like mechanisms: travel, detent, latch, resistance. It can be drawn almost flat; the realism is in timing and state. Best for repeated, consequential or pleasurable operations.

- **Use when** the action has weight (arm, record, dose, lock), or the software drives hardware. **Avoid when** the control is a routine web form; a checkbox must stay a checkbox.
- **Mechanism sheet before styling.** For each control write: travel (px), force curve (linear, breakover, detent), rest states, what holds it, what it sounds like, what can go wrong. A toggle has breakover: nothing happens until 60% of the throw, then it snaps in 80ms.
- **Motion is the style.** Press down 60 to 80ms, linear; return 160 to 240ms with a spring (stiffness 500, damping 30). Detents: value steps with a 6px magnetic zone. Heavy levers follow the pointer at 0.7 of its distance until breakover. Pair with a haptic tick on native; `navigator.vibrate` is not available in Safari.
- **States visible without colour.** A latched button stays 2px lower and loses its shadow. Lamp states: off, on, blinking (under 3 flashes per second) plus a text legend.
- **Type.** Legends as if printed or engraved: Barlow Condensed 600 at 15px, B612 for cockpit-like displays (drawn for legibility on aircraft screens). Readouts in B612 Mono with fixed width.
- **Colour.** Housing `oklch(.27 .008 250)`, legend `oklch(.90 .01 90)` [11.2], secondary `oklch(.70 .01 250)` [5.6], amber lamp `oklch(.80 .15 72)` [7.9]. Red only for the control that harms.
- **Composition.** Group by operating sequence, left to right in the order you use them, with the irreversible one apart and guarded.
- **Spacing.** 56 to 72px controls, 16px or more between; the finger covers the control, so show its value above it.
- **Light and depth.** Shadow length equals height. Move the element down 3px and its shadow shortens by 3px, or the eye rejects it.
- **Interactions.** Hold to arm, drag to throw, release to cancel; each with a keyboard equivalent and `aria-pressed`, `role="slider"` or a native input beneath.
- **Responsive.** Keep physical sizes constant and drop controls, not dimensions.
- **Make or break: travel and shadow are one variable.**

```css
.key { --h: 6px; border: 0; padding: 18px 26px; border-radius: 8px; color: oklch(.22 .01 90); background: oklch(.88 .01 90);
  transform: translateY(calc(6px - var(--h))); transition: transform .2s cubic-bezier(.3, 1.5, .5, 1), box-shadow .2s;
  box-shadow: 0 var(--h) 0 oklch(.62 .012 90), 0 calc(var(--h) + 2px) calc(var(--h) * 1.5) #0009; }
.key:active { --h: 1px; transition-duration: .06s; transition-timing-function: linear; }
.key[aria-pressed="true"] { --h: 2px; }
```

- **Fails as** pretty knobs that only change a number. Also as animations that delay the result: the action fires at breakover, not when the spring settles.
- **Example.** *Sluice*, remote control for an irrigation co-operative. First screen: four gate levers in a row, each showing litres per second beside its slot. Pulling one down meets resistance, snaps, then sits at an angle while a water bar behind it rises at the canal's real speed (eleven minutes), so commanded and actual positions are both visible.

---

## 20. Bento and modular

A set of tiles whose sizes express importance and whose edges line up. It works when each tile is a small finished thing, and fails when tiles are cards for sentences.

- **Use when** there are 5 to 9 peers of genuinely different kinds (a map, a figure, a control, a quote), or the user arranges modules. **Avoid when** items are alike (use a list), sequential (use a story), or when it is the default for "features".
- **Content decides the span.** Rank the items, then give the first at least 40% of the area and let two be tiny. No two neighbours the same size. If all tiles could be equal, choose another style.
- **Give each tile a different job**: one is live, one is a photograph to its edges, one is only type at 80px, one is a control that affects another tile. A row of title, sentence and icon is the tell.
- **Colour.** Tray `oklch(.955 .006 85)`, ink `oklch(.23 .02 60)` [14.9], secondary `oklch(.49 .02 65)` [5.5]; tiles take colour from their content rather than all being white.
- **Type.** Tiles are small layouts, so scale type to the tile with container units. Figtree 500 at 15/22 for tile text, 600 at `clamp(28px, 14cqi, 96px)` for tiles that are type.
- **Spacing.** One gap (10 to 16px) everywhere, and inner padding at least 1.6 times the gap, so tiles hold together before the tray does.
- **Materials.** Decide what the tray is: a lunch box, a specimen drawer, a type case, a control rack. That decides radius (24px box, 2px drawer), depth (recessed or raised) and label style.
- **Depth.** Either tiles are raised from the tray or cut into it. Not both. Often neither: colour is enough.
- **Motion.** Tiles do not rise in one by one. Expanding a tile pushes its neighbours along the grid, 350ms `cubic-bezier(.3, 0, 0, 1)` using View Transitions with a name per tile.
- **Interactions.** Drag to rearrange with keyboard move commands; open a tile in place; one tile filters the others.
- **Responsive.** Two columns on phones with the ranking preserved, not a stack of equal full-width boxes. Reading order in the DOM must match visual order.
- **Make or break: areas by name, contents by container.**

```css
.tray { display: grid; gap: 12px; grid-template: "map map map now" 1fr "map map map dose" 1fr "log rain rain dose" 1fr / 1fr 1fr 1fr 1fr; min-height: 80svh; }
.tray > * { min-width: 0; container-type: size; border-radius: 6px; overflow: clip; }
.map { grid-area: map } .now { grid-area: now } .dose { grid-area: dose } .log { grid-area: log } .rain { grid-area: rain }
.now b { font-size: min(34cqi, 60cqb); line-height: 1; }
@media (max-width: 700px) { .tray { grid-template: "map map" 46svh "now dose" 180px "rain rain" 140px "log log" auto / 1fr 1fr; } .log { container-type: inline-size; } }
```

- **Fails as** the features section of every launch page: six rounded 24px cards, faint gradient, icon, two-line text, an abstract orb.
- **Example.** *Hive Three*, a monitor for one beekeeper's three hives. First screen is a frame drawer: the largest compartment is a photograph of the brood frame taken this morning with capped cells marked; a narrow one shows only "34.6°" at full height; one is a rain strip; one is the sugar-feed control, and changing it redraws the expected weight curve in its neighbour.

---

## 25. Data-dense professional

Experts prefer seeing forty numbers at once to clicking forty times. Density is a courtesy when alignment, naming and stability are perfect.

- **Use when** the same trained people compare, monitor or correct many values: trading, logistics, claims, laboratories. **Avoid when** users visit monthly; they need an answer and one chart.
- **Start with the scan path.** Which column is read first, what does an abnormal row look like, what is done next? Order columns by that, not by the database. Pin the identifier and the decision column.
- **Type.** 13/18 with tabular figures: IBM Plex Sans at `wdth` 85 for headers and 100 for cells, or Archivo Narrow 500 where width is scarce. Two sizes on the whole screen (13 and 18). Right-align quantities, left-align codes, align on decimals, put units in the header.
- **Colour.** Reserve it. bg `oklch(.985 .002 240)`, ink `oklch(.23 .01 250)` [16.2], secondary `oklch(.48 .012 250)` [6.3], negative `oklch(.50 .17 28)` [6.3], positive `oklch(.46 .10 160)` [6.5], warning `oklch(.54 .11 75)` [4.9]. Colour text or a cell edge, not whole rows; if a third of the screen is coloured, nothing is abnormal. Repeat meaning with a sign or shape.
- **Spacing.** Rows 24 to 28px, 8px cell padding, a wider gap every 5 rows or at group changes instead of zebra stripes. Offer a comfortable setting at 36px and use it by default for touch.
- **Composition.** Panes that tile the viewport and scroll inside, one master table with linked detail. No page title area taller than a row. No KPI cards: summary figures belong in the footer row of the column they summarise.
- **Depth.** None apart from sticky edges, which get a line when content is beneath.
- **Motion.** A changed value flashes its cell background for 400ms and settles; everything else is instant. Never animate row order while someone is reading; queue it and show "12 updates".
- **Interactions.** Arrow keys move the cell, Shift extends, copy produces clean TSV, column resize and hide persist, filters are typed (`qty > 500`), every aggregate opens its rows.
- **Responsive.** On phones, turn a row into two lines (identifier and decision; then three key values) and keep sort and filter. Horizontal scroll with a pinned first column is acceptable for reference tables.
- **Make or break: sticky headers and cheap long lists.** With `border-collapse: collapse` borders do not travel with sticky cells; use `separate`. Beyond about 2,000 rows virtualise, and keep `aria-rowcount`.

```css
.grid { overflow: auto; max-height: 100%; } .grid table { border-collapse: separate; border-spacing: 0; font: 400 13px/18px "IBM Plex Sans Variable", sans-serif; font-variant-numeric: tabular-nums; }
.grid th { position: sticky; top: 0; z-index: 2; background: oklch(.955 .004 240); font-stretch: 85%; text-align: start; box-shadow: inset 0 -1px oklch(.75 .01 240); }
.grid :is(th, td):first-child { position: sticky; left: 0; background: inherit; z-index: 1; } .grid tr { background: oklch(.985 .002 240); } .grid th:first-child { z-index: 3; background: oklch(.955 .004 240); }
.grid td { padding: 4px 8px; } .grid .n { text-align: end; }
```

- **Fails as** four KPI cards, a donut, an area chart with a gradient fill, and a "Recent activity" table of five rows with status pills. That is a picture of density.
- **Example.** *Berthline*, yard control for a container terminal. First screen: 60 moves in one table ordered by minutes until late, each with a tiny plan of the stack showing how many boxes must be lifted first. The second pane is the yard map at the same scroll position. "Reshuffles: 214 today" sits at the foot of its own column.

---

## 30. Industrial product design

The page is treated as a manufactured thing: casing, part lines, tolerances, printed legends, an obvious way to hold it. Dieter-Rams-era discipline without quoting any one brand's product.

- **Use when** the product is a device, tool or instrument, or software with a small fixed set of functions. **Avoid when** content is long-form or changes shape often.
- **Composition.** Lay out a front panel: one display, one primary control, secondary controls in a strict pitch. Alignment follows assembly: things are on axis or share an edge with a part line. Asymmetry has a reason, such as the thumb.
- **Spacing from a pitch.** Pick a unit (8px = 2 mm) and state it. Hole patterns, legends and columns all sit on it. Speaker holes, vents or registration marks may appear only where the object has them.
- **Type.** Small, consistent legends: Albert Sans 500 or Chivo 500 at 14px, lowercase, 8px from the control they name. Numbers at 14px too. One large numeral on the display, Chivo Mono 400 at 64px.
- **Colour.** Moulded casing `oklch(.89 .005 90)`, legend `oklch(.22 .006 90)` [12.4], secondary `oklch(.43 .006 90)` [5.8], and one function colour `oklch(.66 .19 45)` used on the single control that matters. Orange on casing is only 2.4:1, so put the dark legend on it [5.2] and outline it.
- **Materials.** Matt plastic, anodised aluminium, rubber. Shown by edge radius and shadow softness rather than texture: plastic 6px radius with a soft edge, metal 1.5px with a crisp highlight.
- **Light.** Overcast studio softbox; shadows short and wide, 8 to 12% opacity.
- **Motion.** Damped: 180ms `cubic-bezier(.3, 0, .2, 1)`, no bounce. An exploded view separates parts along the assembly axis only.
- **Interactions.** One control, one function; state readable at a glance from where the control sits. Specifications, spare parts and repair are part of the page: every part number is a link.
- **Responsive.** Portrait and landscape are two product variants: rearrange modules on the same pitch and keep their sizes.
- **Make or break: the part line.** Two lines, dark then light, make a seam; one grey line is only a border.

```css
.case { --p: 8px; background: oklch(.89 .005 90); border-radius: 14px; padding: calc(var(--p) * 3); display: grid; gap: calc(var(--p) * 4);
  box-shadow: inset 0 1px 0 oklch(.97 .004 90), inset 0 -1px 0 oklch(.74 .006 90), 0 18px 32px -16px oklch(.22 .006 90 / .3); }
.seam { height: 2px; margin-inline: calc(var(--p) * -3); background: linear-gradient(oklch(.70 .006 90) 50%, oklch(.96 .004 90) 50%); }
.vent { height: calc(var(--p) * 6); background: radial-gradient(circle, oklch(.40 .006 90) 1.6px, #0000 2px) 0 0 / var(--p) var(--p); }
```

- **Fails as** beige, a small orange dot and mono captions like "MODEL 01". The AI version labels things that have no function. Each legend must name something you can operate or replace.
- **Example.** *Ditto Two*, a label printer. First screen is the printer's top face at real size (press "actual size" to calibrate against a bank card): paper slot across the top, a 12-character display you can type into, one orange key marked "print". Pressing it feeds a real label out of the slot and down the page, and that strip of paper becomes the scrolling content.
