# Quiet and typographic styles

Structure and type do the work; there is little to hide behind. Choosing and mixing: `references/art-direction/directions.md`. Ratios in brackets are WCAG contrast computed from the OKLCH values given.

## Contents
1. Ultra-premium minimalism
4. Luxury editorial
5. Swiss typography and grids
23. Magazine layouts
27. Monochromatic
28. High-fashion commerce
29. Architectural

---

## 1. Ultra-premium minimalism

One thing on the page is worth looking at, and everything else gets out of its way. It is the hardest style here because each remaining element is judged alone.

- **Use when** there is a single excellent object, photograph or number, and few actions. **Avoid when** the asset is mediocre, the catalogue is large, or users compare options: emptiness then reads as missing content.
- **Type.** One family, two sizes, two weights at most. Hanken Grotesk 400 at 17px with a 34px heading; the ratio stays near 2 because a huge headline would compete with the object. Alternative with more temperature: Gowun Batang 400 at 30px. Tracking 0 at both sizes. Sentence case, and full stops on sentences only.
- **Colour.** Take the ground from the object's own shadow, not from "white": bg `oklch(.975 .003 100)`, ink `oklch(.21 .008 80)` [16.5], secondary `oklch(.50 .01 80)` [5.6]. The object holds the only chroma on the page. The buy button is ink, never an accent.
- **Composition.** Place the object off the centre line, at 38% or 62% of the width, and let one edge of the text align with a real edge of the object (a seam, a base, a spine). That alignment is what makes empty space look decided. One idea per viewport, and at least one viewport that breaks the quiet with a full-bleed macro detail.
- **Spacing.** Two distances only: tight (12px, things that belong together) and vast (20vh or more, things that do not). Medium gaps everywhere are what make a minimal page look unfinished.
- **Surfaces and light.** No cards, borders or shadows in the interface. The object's contact shadow is the only shadow and must agree with the light in the photograph.
- **Motion.** 500 to 700ms, `cubic-bezier(.2, 0, 0, 1)`, opacity and at most 8px. Images cross-fade; nothing slides in on scroll.
- **Interaction.** Fewer, larger gestures: drag to turn the object, press to see the underside. Show specification text in place, not in a modal.
- **Responsive.** The object keeps its size and is cropped by the screen edge on a phone; do not shrink it to fit. Text goes below, never over.
- **Make or break: optical alignment.** Trim the invisible space above capitals and below the baseline so text truly sits on the lines you drew. Without support the text drops a few pixels, which is acceptable.

```css
.name { font: 400 34px/1.15 "Hanken Grotesk Variable", sans-serif; text-box: trim-both cap alphabetic; }
.stage { display: grid; grid-template-columns: 38fr 62fr; align-items: end; min-height: 100svh; }
```

- **Fails as** white page, centred thin grey 300-weight text, a pill button and a stock vase. The AI version removes content without improving what is left, and adds an uppercase eyebrow to fill the gap. Check: delete the object; if the page still looks like something, the object was not doing the work.
- **Example.** *Hollow*, a maker of one cast-iron pan. First screen: the pan from directly above, cropped by the right edge so its handle runs out of frame. On the left, aligned to the pan's base, "24 cm. 1.9 kg. One lifetime of dinners." and, 12px below, "₹8,400, ships Thursday" as the buy control. Pressing the pan flips it to show the foundry mark.

---

## 4. Luxury editorial

The voice is a well-read host: long sentences, credited people, unhurried. Luxury here is time and authorship, not gold.

- **Use when** provenance, craft or place is the reason to pay (hotels, wine, restoration, publishing). **Avoid when** the reader came for a task, or there is no real writing and photography to publish.
- **Type.** A text serif with optical sizes carries everything: Newsreader (`opsz` 6 to 72) or Libre Caslon Display for titles over Libre Caslon Text for reading. Title `clamp(44px, 6.5vw, 104px)`, weight 300 to 400, line-height 1.02, tracking -0.015em; body 19/31px, measure 58 to 64ch. True small caps only if the font has them (`font-variant-caps: small-caps` synthesises ugly ones otherwise; check the file). Captions in the serif italic at 14px, not a grey sans.
- **Colour.** Paper `oklch(.965 .012 75)`, ink `oklch(.20 .015 40)` [16.4], oxblood `oklch(.38 .11 22)` [9.5] for links and one full-bleed plate per page. Draw the plate colour from the lead photograph.
- **Composition.** Text column off-centre with a wide outer margin that holds captions, credits and dates. Images alternate between a small one hung in the margin and one that owns a whole spread; three similar sizes in a row kills it.
- **Density.** Slow opening, dense middle, slow close. Let one section be a tightly set list (cellar, rooms, dates) so the page has working parts.
- **Materials.** Paper by colour only. Hairline rules `1px` in ink at 25%; double rule at the start of a chapter. Radius 0.
- **Light.** In the photographs: one window, visible fall-off. Reject flash and evenly lit stock.
- **Motion.** 700 to 900ms `cubic-bezier(.22, 1, .36, 1)`; plates open by a clip from the edge they are bound to. Text never animates; people are reading it.
- **Interactions.** Footnotes that open in the margin, a caption that lights the person it names in the photograph, a contents page rather than a mega menu.
- **Responsive.** Margin notes become indented asides directly after the paragraph they belong to. Keep the title at 44px or more and hyphenate it with `lang` set.
- **Make or break: the opening paragraph.** A drop cap whose cap height is exactly three lines. `initial-letter` is missing in Firefox (BCD 8.1.14, December 2026), so use the float:

```css
.lede { font: 400 19px/31px "Newsreader Variable", serif; font-optical-sizing: auto; text-wrap: pretty; hanging-punctuation: first; }
.lede::first-letter { float: left; font-size: 113px; line-height: 84px; padding: 6px 10px 0 0; font-weight: 300; }
```

- **Fails as** Playfair Display with one italic word, beige, a gold hairline and "Timeless elegance". The AI version has serif headlines over the same three feature cards. If the copy has no names, dates or places, the style has nothing to say.
- **Example.** *Casa Aldonza*, nine rooms in a former notary's house in Oaxaca. First screen: the house's 1911 deed photographed at an angle, filling the right seven columns; on the left the title "The notary kept everything", then the first paragraph of the house's history with a drop cap. In the outer margin, the nine rooms listed with tonight's price beside each name.

---

## 5. Swiss typography and grids

Objective information made beautiful by arrangement. The grid is an argument about what relates to what, not a decoration drawn in the background.

- **Use when** content is structured and factual: programmes, institutions, reports, timetables. **Avoid when** the subject needs warmth or the content is one paragraph; a grid with nothing to organise is a pose.
- **Grid first.** 12 columns, gutter equal to one line of body text (24px), and rows as well as columns: divide the viewport into 6 or 8 row fields and place blocks in fields. Leave whole fields empty. Everything flush left, ragged right; nothing centred, nothing justified.
- **Type.** One neo-grotesque in few sizes that relate by whole lines: 16/24, 24/24 (two-line titles set solid), 96/96, 192/168. Schibsted Grotesk 400 and 700, or Archivo (`wdth` 100) when you need condensed cuts for tables. Tracking 0 at text, -0.03em above 90px. Hierarchy comes from position and weight; if you reach for a fifth size, move the block instead.
- **Colour.** White `oklch(.99 0 0)`, black `oklch(.16 0 0)` [18.9], red `oklch(.57 .21 28)` [4.8 both ways]. Better: replace red with the one ink the subject owns. Use it as a field covering a third of the page or not at all, never as a sprinkle of small accents.
- **Spacing.** Whole lines only: 24, 48, 96px. Density varies by field: a packed table beside two empty ones.
- **Image.** One objective photograph or a geometric construction made from the content (bar lengths from real durations, circles from real quantities).
- **Depth and materials.** None. No radius, shadow or texture. Rules only where they separate tabular rows.
- **Motion.** Elements move along grid axes and stop on grid lines: 300ms `cubic-bezier(.7, 0, .2, 1)`, distance an exact number of columns. No fades: things enter from behind an edge.
- **Interactions.** Filter by re-sorting the grid in view, so people see the same items take new positions (View Transitions, or FLIP; see `references/motion/motion.md`).
- **Responsive.** 12 to 6 to 4 columns, with the baseline unchanged. Rotate the biggest line 90 degrees on a phone only if it is a number or a word already read elsewhere.
- **Make or break: one shared set of tracks.** Nested blocks must sit on the page's columns, which is what `subgrid` is for.

```css
.page { --u: 24px; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--u); padding: var(--u); font: 400 16px/var(--u) "Schibsted Grotesk Variable", sans-serif; }
.entry { display: grid; grid-column: 4 / -1; grid-template-columns: subgrid; }
.entry > time { grid-column: 1 / 3; } .entry > h3 { grid-column: 3 / 7; } .entry > p { grid-column: 7 / -1; }
```

- **Fails as** black, white and red with a big "01", numbered sections and visible grid lines. That is a costume of the posters, not the method. Toggle a column overlay: every left edge must land on one.
- **Example.** *Hafenrat*, a port authority's tide and berth bulletin. First screen: today's tide curve built from 24 vertical bars that occupy the 12 columns two by two, the high-water bar in signal red running the full height. "14:32" is set at 192px directly under that bar, in whatever column it falls, so the layout changes with the tide each day.

---

## 23. Magazine layouts

Pacing. A magazine is a sequence of spreads with different jobs (cover, contents, feature, department, back page), so design the sequence before any page.

- **Use when** there are several pieces of content with real differences in importance. **Avoid when** the content is a feed of equal items; that needs a list. Differs from luxury editorial (4): louder, faster, mixed voices, many entry points.
- **Flatplan first.** Sketch 8 to 12 spreads as thumbnails and give each a job and a volume from 1 to 5. No two neighbours share a layout. Section openers may use the whole screen; the page after them must be dense.
- **Type.** A stable system and one rotating display slot. Stable: Source Serif 4 at 18/28 (`opsz` auto) with Archivo Narrow 600 at 14px for decks, folios and captions. The display face changes per feature: Gloock, Anton, Young Serif, League Gothic. That rotation says "magazine" more than any grid does. Load only the current feature's face.
- **Headline craft.** Break lines by sense and by hand (`<br>` per breakpoint is legitimate here), let a headline interlock with the image, set the deck at 24px, and give bylines a real place.
- **Colour.** Paper `oklch(.97 .008 95)`, ink `oklch(.19 .01 80)` [16.9], spot `oklch(.55 .20 25)` [4.9]. Each feature brings its own pair of colours to its spreads; the system pages stay constant.
- **Composition.** Named lines so any block can be text, wide, or bleed without wrappers. Use sidebars, pull quotes placed before the passage they quote, and one infographic made for the story.
- **Density.** Alternate it by the flatplan's volumes: a 1 has under 20 words, a 5 is three columns of small items with 24px gutters.
- **Surface.** Print logic: bleed images, no radius, no shadows, captions touching their pictures (8px).
- **Motion.** Cuts, not fades: 0 to 200ms between spreads. A cover may move (a 3 second muted loop); body pages do not.
- **Interactions.** Contents as the main navigation, reading position remembered, next story teased by its own opening spread.
- **Responsive.** Redesign each opener for portrait, with its own crop (`<picture>` art direction). Pull quotes that interrupt a phone column every two screens should be cut by half.
- **Make or break:**

```css
.feature { display: grid; grid-template-columns: [bleed-start] minmax(20px, 1fr) [wide-start] minmax(0, 200px) [text-start] min(62ch, 100% - 40px) [text-end] minmax(0, 200px) [wide-end] minmax(20px, 1fr) [bleed-end]; }
.feature > * { grid-column: text; } .feature > .wide { grid-column: wide; } .feature > .bleed { grid-column: bleed; }
.cutout { float: right; width: 46%; shape-outside: url(cutout.png); shape-margin: 18px; shape-image-threshold: .5; } /* image needs alpha and same origin or CORS */
```

- **Fails as** a blog index: a big card, then a three-column card grid with category pills and "5 min read". The AI version has one template applied to every story.
- **Example.** *Rotor*, a quarterly on repairing things. First screen: a food mixer cut out against tomato red, its cable running off the page and back in to underline the headline "It was the capacitor", with body text wrapping the mixer's outline. Folio line: "Issue 9, Kitchens, 34 repairs".

---

## 27. Monochromatic

One hue, whole range. The constraint forces lightness, size and texture to carry all meaning, so hierarchy errors have nowhere to hide.

- **Use when** a brand owns a colour, a single mood matters, or imagery from many sources must agree. **Avoid when** states need distinct hues (alerts, medical, multi-series charts), or keep those outside the rule and say so.
- **Colour is the design.** Choose a hue with a wide usable range: green 155, blue 255, brown 50. Yellow loses its identity when dark, so shift its hue toward 60 as lightness drops. Chroma follows an arch: low at both ends, highest in the middle. Example at 155: `oklch(.94 .025 155)` ground, `oklch(.72 .06 156)`, `oklch(.45 .06 158)` [6.1 on ground], `oklch(.24 .045 160)` ink [13.7]. Drift the hue 5 to 10 degrees across the ramp or it looks like a tint slider.
- **Type.** Weight and width replace colour as the second signal. One family with range: Mona Sans (`wdth` 75 to 125, `wght` 200 to 900) or Anek Latin. Body 17px at 420, data labels 14px `wdth` 85 at 550, display 72px `wdth` 120 at 800.
- **Composition.** Alternate the ground: a light section, an ink section, a mid-tone section. Large flat fields are what make the hue felt. A screen that is 90% near-white with green text is just a green link.
- **Density.** Any; this is the rare style that suits both a poster and a table.
- **Images.** Duotone everything through the ramp so that black maps to ink and white to ground. CSS blend modes do it live; for exact values use an SVG `feComponentTransfer` table.
- **Depth.** Lighter is nearer, in both themes. No shadows needed; if one is required, use the ink step at 20%, never black.
- **Texture** separates chart series: solid, hatch, dots, outline. Label lines directly.
- **Motion.** Lightness itself is the motion property: selections flood from ground to ink in 220ms `ease-out`.
- **Interactions.** Inversion marks selection. Focus ring: ink step on light fields, ground step on dark.
- **Responsive.** On small screens let whole fields, not cards, mark the sections.
- **Make or break: photographs in the palette.**

```css
.duo { background: oklch(.94 .025 155); isolation: isolate; position: relative; }
.duo img { display: block; width: 100%; filter: grayscale(1) contrast(1.15); mix-blend-mode: multiply; }      /* whites become ground */
.duo::after { content: ""; position: absolute; inset: 0; background: oklch(.24 .045 160); mix-blend-mode: lighten; } /* blacks become ink */
```

- **Fails as** grey-on-grey minimalism, or a Tailwind ramp with 500 for buttons and 100 for backgrounds. An error shown only as "darker green" is a usability failure: add an icon and words.
- **Example.** *Understorey*, a forest carbon register. First screen: a full-width cross-section of canopy drawn as five flat green layers, each layer's height the real biomass in tonnes, labelled in the layer itself. Choosing a layer inverts it to ink and lists its species in the same green, in columns.

---

## 28. High-fashion commerce

The clothes are the interface and the shop is nearly silent. Attitude comes from casting, crop and sequence; the buying mechanics must be flawless because nothing else explains them.

- **Use when** the photography is original and strong and buyers know the category. **Avoid when** all you have is supplier packshots, or when size, price and delivery need persuasion.
- **Composition.** Pictures touch. A two-up grid with 0 to 2px gaps, aspect 3:4 (or 4:5), interrupted by a single full-bleed look; product names sit beneath or not at all until pointed at. Sequence like a show: look, detail, look, still life.
- **Type.** Small and sure. Interface text 14px, one weight (Instrument Sans 450, or Tenor Sans 400), no size above 20px in the shop. Then a single oversized wordmark or season name: Bodoni Moda (`opsz` 96) at 22vw, tracking -0.04em, cropped by the fold. Nothing in between.
- **Colour.** Ground `oklch(.955 .004 40)` so white garments keep an edge, ink `oklch(.17 .005 30)` [16.8], secondary `oklch(.48 .008 30)` [5.7]. No sale red: write "Was ₹24,000, now ₹16,000".
- **Spacing.** Zero between images, generous around decisions: the size selector gets 48px of air and 48px targets.
- **Surface and light.** Flat interface. In pictures choose one light for the season (hard noon sun, or a ring flash) and hold it.
- **Motion.** Second image on hover as a hard cut at 0ms; it is more confident than a fade. Page change: the clicked picture grows into the product page, 450ms `cubic-bezier(.3, 0, 0, 1)`.
- **Interactions.** Size first, then add; adding shows the garment and size in the bag line, not a toast. "Model is 178 cm, wears 38" sits next to the sizes. Hover content must also exist on touch: swipe the picture.
- **Responsive.** One full-width image per look on phones with a sticky 56px bar holding price, size and add. Do not shrink to a two-up of thumbnails on the first screens.
- **Make or break: packshots and layout stability.** Multiply removes white studio backgrounds; reserved aspect ratio stops the wall of images from jumping.

```css
.look { aspect-ratio: 3 / 4; background: oklch(.955 .004 40); display: grid; overflow: clip; }
.look > img { grid-area: 1 / 1; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; mix-blend-mode: multiply; }
.look > img + img { opacity: 0; mix-blend-mode: normal; }
@media (hover: hover) { .look:hover > img + img { opacity: 1; } }
.look:focus-within > img + img { opacity: 1; }
```

- **Fails as** a black and white Shopify theme: uppercase tracked menu, centred "NEW COLLECTION", rounded cards with a heart icon. It also fails by hiding price or shipping to look exclusive.
- **Example.** *Marrow*, knitwear from one mill. First screen: two photographs edge to edge, the same cardigan worn by a 70-year-old and turned inside out on a table. Across both, cropped at the bottom, the word "Inside" at 22vw. Bottom-left at 14px: "Cardigan 4, undyed, ₹18,500" and the sizes 1 2 3 4 as live controls.

---

## 29. Architectural

Buildings are read through plan, section, elevation and material. Use those drawings as the navigation and let measurements, not adjectives, carry authority.

- **Use when** the subject has space, structure or site: practices, property, exhibitions, furniture systems, infrastructure. **Avoid when** there are no drawings or site photographs; fake blueprints are embarrassing to the audience.
- **Composition.** Work like a drawing sheet: a large field for the drawing, a title block in one corner with the facts (project, place, year, scale, area), dimension strings outside the work. Mass and void: one heavy block against a lot of open sheet. Text aligns to structural grid lines in the drawing itself.
- **Type.** Technical but not mono by reflex. Familjen Grotesk 400/500 for text at 16/26; Jost 300 for large names (Jost at 64px+, tracking -0.02em, its geometry echoes drawn arcs). Labels in the drawing 13px, set at 0 or 90 degrees only.
- **Colour.** Tracing paper `oklch(.94 .006 210)`, graphite `oklch(.24 .015 230)` [13.8], secondary `oklch(.49 .015 225)` [5.2], section cut `oklch(.54 .18 32)` [4.6]. Poché (solid fill of cut walls) is the strongest graphic you have. Then take material colours by sampling real photographs: board-marked concrete, larch, Corten.
- **Line weights are hierarchy.** Cut 2px, visible edge 1px, beyond 0.5px at 60%, hidden dashed. Use the same four weights for interface rules.
- **Light.** One sun. State its hour ("21 June, 16:00") and cast every shadow at that angle: `box-shadow` offsets, renders and drawings alike.
- **Spacing.** Derive from a module, such as 900mm at the page's scale, and reuse it for margins and image widths.
- **Motion.** Slow camera logic: 800 to 1200ms `cubic-bezier(.6, 0, .1, 1)`. A drawing is drawn once; a section line sweeps the plan and changes the section view.
- **Interactions.** Hover or focus a room in the plan to reveal its photograph; drag the sun's hour; toggle plan, section, model at the same scale and position. Rooms are real links, listed as text beside the drawing.
- **Responsive.** Pan and zoom the drawing inside its own frame with a visible scale bar; the title block moves below it. Never scale a plan until labels are under 12px.
- **Make or break: strokes that keep their weight at any scale.**

```css
.plan :is(path, line, polyline) { fill: none; stroke: currentColor; vector-effect: non-scaling-stroke; stroke-width: 1; }
.plan .cut { fill: currentColor; stroke-width: 2; } .plan .beyond { stroke-width: .5; opacity: .6; } .plan .hidden { stroke-dasharray: 6 4; }
.plan a:is(:hover, :focus-visible) path { fill: oklch(.54 .18 32 / .16); }
```

- **Fails as** a blueprint: navy background, white grid, crosshairs and random coordinates. Also as greyscale thumbnails with a project title on hover, the default portfolio.
- **Example.** *Terraza Nueve*, a studio that converts parking structures. First screen: a long section through a car park at 1:100 running past both edges of the screen, cut slabs solid graphite. Scrolling horizontally along it passes six conversions, each in place on its own floor with ramp gradients labelled. Title block: "Six floors, 2016 to 2026, 14,200 m² not demolished".
