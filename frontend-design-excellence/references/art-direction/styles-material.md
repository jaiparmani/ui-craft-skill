# Material and light styles

Styles whose character comes from what a surface is made of and how light meets it. Choosing and mixing: `references/art-direction/directions.md`. Deeper material recipes: `references/materials/`. Ratios in brackets are WCAG contrast computed from the OKLCH values given.

Translucent styles (8, 9, 10) share three duties: measure text contrast against the worst thing that can pass behind, provide an opaque version under `prefers-reduced-transparency` (Chrome 118; not Safari or Firefox by default, MDN BCD 8.1.14, December 2026) and offer an in-app setting where that matters.

## Contents
8. Glassmorphism
9. Liquid glass and refraction
10. Frosted and translucent
13. Cinematic
14. Dark luxury
15. Soft tactile
16. Organic and nature

---

## 8. Glassmorphism

A clear pane in front of a scene worth seeing. The scene is the design; the pane is only convincing because of its edge and what it does to things behind.

- **Use when** there is a rich, slow backdrop that means something (weather, map, artwork, live camera) and little text on the panes. **Avoid when** the backdrop is a gradient invented to justify the glass, or panes hold tables and forms.
- **Design the backdrop first**, at full quality, with colour variation at a scale larger than the blur radius (features of 80px and more). Fine detail blurs to grey mud.
- **Colour.** Tint the pane from the scene, not with white: over dusk blue `oklch(.30 .06 220)`, pane `oklch(.42 .07 220 / .38)`, text `oklch(.97 .01 200)` [12.3 on the scene], secondary `oklch(.84 .02 210)` [8.2]. Raise tint alpha until text passes over the lightest backdrop region, then stop.
- **Blur and saturation.** 12 to 20px with `saturate(1.4)`. More blur is style 10.
- **The edge.** Three parts: a lit rim that is bright at the top left and fades out, a faint inner line at the bottom, a soft contact shadow. A uniform 1px white border at 20% is the giveaway.
- **Depth.** One glass layer. Glass on glass multiplies cost and turns to milk; content inside a pane sits on it as plain ink.
- **Type.** Sturdy: Figtree 500 or Red Hat Display 500, 16px and above, weight one step up from normal. Large thin numerals only when 60px or bigger.
- **Composition.** Few panes, irregularly placed so the scene has an open area of at least half the screen. Each pane overlaps a feature of the scene that relates to it.
- **Spacing.** Padding 20 to 28px, radius 18 to 24px; text needs distance from the refracting edge.
- **Motion.** The scene moves slowly (20 to 60s cycles); the pane does not. Panes enter by focus: blur 0 to 16px with opacity over 320ms, not by sliding.
- **Interactions.** Moving a pane reveals its material better than any gradient, so let people drag or resize it. Pressed: tint alpha +.12.
- **Responsive.** Blur costs by area; on phones use one pane docked at the bottom, and no blur on scrolling lists.
- **Make or break: the masked rim.** Keep `backdrop-filter` off any ancestor that also has `opacity`, `filter` or `mask`, since these cut the pane off from the page behind it.

```css
.pane { position: relative; border-radius: 22px; background: oklch(.42 .07 220 / .38); -webkit-backdrop-filter: blur(16px) saturate(1.4); backdrop-filter: blur(16px) saturate(1.4); box-shadow: 0 12px 32px -12px oklch(.15 .05 230 / .6); }
.pane::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;
  background: linear-gradient(145deg, #fffc, #fff3 30%, #fff0 55%, #fff4); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
@media (prefers-reduced-transparency: reduce) { .pane { background: oklch(.34 .06 220); backdrop-filter: none; } }
```

- **Fails as** purple and pink blobs behind a white-bordered card with a credit card on it. That image is the AI version, exactly.
- **Example.** *Lee Shore*, a forecast for small-boat sailors. First screen: a real-time rendering of tonight's sea state seen from cockpit height, with the actual wave period. One pane, low and left, tilted to the horizon by one degree, reads "Force 5 by 21:00. Reef before the headland." Dragging it along the horizon moves time.

---

## 9. Liquid glass and refraction

Glass with thickness: it bends what is behind it, most at the rim. Movement is the point, since a still lens looks like a mistake.

- **Use when** controls float over continuously changing content (media, maps, camera) or the lens itself is the tool. **Avoid when** text runs beneath it for long, or as chrome on a static page. On Apple platforms use the system material; see `references/platforms/`.
- **Physics to respect.** The middle is nearly clear and undistorted. Displacement rises steeply in the last 15 to 25px. Highlights sit on the rim facing the light and a weaker one opposite. Chromatic split under 2px or none.
- **Composition.** Small shapes: capsules, discs, a loupe. Under 5% of the screen in total. When two come within about 12px they merge into one body.
- **Type and colour.** Icons and one or two words, 15 to 17px at 600 (Onest, Figtree). The glass has no colour of its own; foreground switches between near-black and near-white from sampled backdrop luminance, with hysteresis so that it does not flicker.
- **Motion.** Springy and viscous: stiffness 300, damping 22; stretch along velocity up to 12% and squash across it. Press swells it 4% and brightens the rim.
- **Interactions.** Drag the lens over content, slide a capsule between tabs, pull a control apart into two.
- **Spacing.** Keep 12px clear outside the rim so the bend has something to bend.
- **Responsive and cost.** One or two lenses. Fixed pixel sizes: rebuild the map on resize, never each frame.
- **Make or break: engine reality.** An SVG filter in `backdrop-filter` renders in Chromium (tested in 161). WebKit's request for it was still open (https://bugs.webkit.org/show_bug.cgi?id=245510) and Mozilla's graphics team describes it as unsupported (https://bugzilla.mozilla.org/show_bug.cgi?id=1808785), both checked 2026-12-27. `CSS.supports()` returns true in WebKit 27.2 regardless, so it cannot be used for detection. Ship the frosted version as the default and upgrade only on Chromium. For all engines, refract your own image or video in WebGL instead.

```js
// Rounded-rect lens: the rim's normal goes into red (x) and green (y); 128 means no shift.
export function lens(el, { rim = 22, scale = 48, blur = 1 } = {}) {
  if (!navigator.userAgentData?.brands.some((b) => b.brand === 'Chromium')) return; // keep the CSS fallback
  const w = el.offsetWidth, h = el.offsetHeight, r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), img = x.createImageData(w, h);
  for (let i = 0, py = 0; py < h; py++) for (let px = 0; px < w; px++, i += 4) {
    const dx = px + .5 - w / 2, dy = py + .5 - h / 2, qx = Math.abs(dx) - w / 2 + r, qy = Math.abs(dy) - h / 2 + r;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), depth = r - len - Math.min(Math.max(qx, qy), 0);
    const k = depth < 0 ? 0 : 127 * Math.max(0, 1 - depth / rim) ** 2;
    const nx = len ? ox / len : +(qx > qy), ny = len ? oy / len : +(qy >= qx);
    img.data.set([128 - k * nx * Math.sign(dx), 128 - k * ny * Math.sign(dy), 128, 255], i);
  }
  x.putImageData(img, 0, 0);
  const id = 'lens-' + Math.random().toString(36).slice(2);
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" width="${w}" height="${h}" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/><feDisplacementMap in="soft" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  el.style.backdropFilter = `url(#${id})`;
}
```

- **Fails as** a blurred pill with a white border named "liquid", uniform wobble across the whole shape, or a copy of a system tab bar. Text under the rim must never be the only place that text appears.
- **Example.** *Loupe*, a contact-sheet picker for film photographers. First screen: a full sheet of 36 frames, edge markings included. The only control is a 160px glass disc; under it the frame is sharp and doubled in size, and at the rim neighbouring frames curl round. Flick it to a frame and it settles; press and it leaves a red grease-pencil ring.

---

## 10. Frosted and translucent

Diffusion rather than clarity: vellum, sandblasted glass, shower door, tracing film. Shapes behind become soft colour and tell you something is there without letting you read it. The quiet, usable member of this family.

- **Use when** layers must keep a sense of place (sheets over maps, sidebars over documents) or when concealment has meaning. **Avoid when** nothing is behind; an opaque tint looks identical and costs nothing.
- **Opacity high, blur high.** 28 to 48px blur under a 72 to 86% tint. Then text contrast depends almost entirely on the tint and stays predictable: ground `oklch(.93 .012 215)`, ink `oklch(.25 .03 235)` [13.0], secondary `oklch(.47 .03 230)` [5.5].
- **Grain is the material.** Fine noise at 3 to 6%, fixed to the pane, not the page. It also hides banding, which large blurs cause on 8-bit displays.
- **Diffusion depends on distance.** Objects touching the film are sharp and saturated; those further back fade. Stage two or three depths behind the pane at different blurs; this single cue separates it from every default blur.
- **Type.** Calm and slightly soft: Rethink Sans 400/500, 16/25. Headings 28px at 500. No text on the unfrosted parts.
- **Composition.** Large sheets, edge to edge or bound to a side, overlapping like paper. Two sheets may overlap when their tints differ in lightness by at least 5%.
- **Spacing.** Generous inside (32px); radius 0 to 12px according to the real material: film is cut square, glass is ground round.
- **Colour.** Icy neutrals with one warm thing behind, coral `oklch(.53 .15 30)`, seen as a glow through the sheet.
- **Light.** From behind. Shadows fall toward the viewer as soft darkening where objects approach the film.
- **Motion.** 400ms `cubic-bezier(.3, 0, .1, 1)`. The signature is approach: blur 40px to 0 as a thing is chosen. Animate opacity between a blurred and a sharp copy; animating the blur radius on large areas drops frames.
- **Interactions.** Wipe to reveal, press an object against the film to preview, pull a sheet aside.
- **Responsive.** Replace live blur with pre-blurred images on low-end phones; nobody can tell.
- **Make or break: progressive blur at scroll edges** instead of a hard frosted bar:

```css
.edge { position: sticky; top: 0; height: 96px; pointer-events: none; }
.edge i { position: absolute; inset: 0; } /* three stacked layers, each reaching less far down */
.edge i:nth-child(1) { backdrop-filter: blur(2px); mask: linear-gradient(#000 60%, #0000); }
.edge i:nth-child(2) { backdrop-filter: blur(6px); mask: linear-gradient(#000 35%, #0000 75%); }
.edge i:nth-child(3) { backdrop-filter: blur(16px); mask: linear-gradient(#000 10%, #0000 45%); }
.film { background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"), oklch(.93 .012 215 / .8); backdrop-filter: blur(32px); }
```

- **Fails as** a blurred sticky header over a plain page, the default of thousands of templates.
- **Example.** *Cold Chain*, a courier service for vaccines. First screen: a sheet of frosted film covering the whole window with the shape of an insulated case pressed against it, sharp at the points of contact and vague elsewhere. Text on the film: "4.1 °C. Nairobi to Kisumu, 38 minutes left." Scrolling peels the sheet from the bottom.

---

## 13. Cinematic

Built from shots, cuts and light. The unit is the frame, so decide lens, blocking and grade before thinking about interface.

- **Use when** there is a story in time, real footage or a rendered scene, and people come to feel something first. **Avoid when** the visit is repeated or urgent, or the film would be stock drone clips.
- **Write a shot list.** Wide, medium, insert, wide. Each section is one shot with a purpose. The cut between two sections matters as much as their contents: match on shape, direction or colour.
- **Aspect ratio is a decision.** 2.39 for landscape and isolation, 1.85 for people, 4:3 for intimacy. Hold it inside the viewport; changing ratio at the turning point is an effect worth more than any transition.
- **Colour is a grade.** Shadows and highlights lean to different hues: night `oklch(.16 .02 240)`, practical light `oklch(.82 .10 70)` [10.9], titles `oklch(.94 .015 85)` [16.3], secondary `oklch(.68 .02 235)` [6.8]. Daylight films exist too: bleached noon is less expected than night.
- **Type as titles.** Small and well placed beats huge. Hubot Sans 500 or Marcellus 400 at 28 to 44px, tracking +0.02em, held on screen for 2 seconds or longer. Reserve one full-width title card.
- **Composition.** Subject on a third, look-room in front, foreground object out of focus. Text sits in the dark part that you planned when framing.
- **Light.** Motivated: name the source (sodium lamp, fridge, dawn). One key and a lot of falloff; let 60% of the frame go dark.
- **Depth.** Three planes with different focus. Lens blur on foreground, not vignette on everything.
- **Motion.** Camera moves 4 to 8 seconds, slow start and stop `cubic-bezier(.45, 0, .2, 1)`; cuts instantaneous. Drift under 3% scale. Sound off by default with a visible control.
- **Density and spacing.** One thought per shot, credits-style small print dense at the end.
- **Interactions.** Hold to continue, scrub time, change viewpoint; skip is always visible.
- **Responsive.** Re-frame for portrait from the original footage. A 2.39 strip on a phone with text beneath is also a good answer.
- **Make or break: a shaped scrim and a poster that carries the shot.** A flat black overlay kills the grade; darken only where the text sits, in the scene's shadow hue.

```css
.shot { position: relative; aspect-ratio: 2.39; max-height: 100svh; width: 100%; overflow: clip; background: oklch(.16 .02 240); color: oklch(.94 .015 85); }
.shot > :is(video, img) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shot::after { content: ""; position: absolute; inset: 0; background: radial-gradient(60% 90% at 12% 88%, oklch(.13 .03 240 / .85), oklch(.13 .03 240 / .4) 45%, #0000 72%); }
.shot > .title { position: absolute; left: 6%; bottom: 10%; z-index: 1; max-width: 26ch; }
```

- **Fails as** teal and orange, lens flare, letterbox bars on a stock video and a centred wide-tracked title. The AI version is a dark gradient labelled cinematic, with no image.
- **Example.** *Last Ferry*, a sleeper-boat operator in the Hebrides. First shot, held for five seconds: a car deck at 22:40 from inside a parked car, wipers crossing once, a crew member's torch waving you forward. Title at the lower left: "Boards until 22:50." When the ramp lifts the frame opens from 4:3 to 2.39 and the horizon appears.

---

## 14. Dark luxury

Low light, few materials, slow reveal: a private room, not a dark theme. What reads as expensive is how light moves on a surface.

- **Use when** the object is jewellery, spirits, watches, scent, instruments, private services. **Avoid when** information is dense, when buyers want reassurance through clarity, or because "dark looks premium".
- **Colour.** The dark has a hue, taken from a material: bottle green `oklch(.19 .025 155)`, not neutral black. Text `oklch(.90 .025 85)` [13.6], secondary `oklch(.67 .025 120)` [6.2], one metal `oklch(.74 .085 80)` [7.9]. Metal appears where metal would be: an edge, a clasp, a rule. Not in body text or buttons with gradients.
- **Materials.** Pick two with opposite reflectance: velvet and brass, lacquer and paper, smoked oak and glass.
- **Light.** One narrow, low source grazing the surface; the object emerges from it and most of its outline is lost. Lost edges are the luxury; a complete outline with a glow is a game launcher.
- **Type.** Restraint with one unusual voice: Cormorant 500 at 44 to 72px (it is delicate; below 24px on dark it breaks up), Albert Sans 400 at 16/28 for text with +0.01em, because light text on dark looks heavier and tighter. Alternatives: Italiana for a name only, Viaoda Libre for an ornamental brand.
- **Composition.** Vertical, slow, off-centre; the object cropped so it feels close. A price or "by appointment" is set plainly in text size.
- **Spacing.** Wide outer margins (12vw), text narrow (48ch).
- **Depth.** Lighter means nearer by 3 to 4% steps. No drop shadows; they do not exist in a dark room.
- **Motion.** 900 to 1400ms `cubic-bezier(.16, 1, .3, 1)`, one element at a time. Light sweeps over the object; the object stays still.
- **Interactions.** The pointer (or device tilt with permission) carries the lamp. Provide a lit view for inspection: people buying at this price want to see clearly.
- **Responsive.** Dark tones crush on phones in daylight; lift the ground to `.22` and check outdoors.
- **Make or break: specular light that follows a position**, on masked metal only, not a cursor spotlight on cards.

```css
@property --x { syntax: "<percentage>"; inherits: true; initial-value: 30%; }
.engraving { --x: 30%; background: radial-gradient(38% 160% at var(--x) 0%, oklch(.93 .06 88), oklch(.74 .085 80) 35%, oklch(.42 .055 72) 75%); mask: url(engraving.svg) center / contain no-repeat; transition: --x .9s cubic-bezier(.16, 1, .3, 1); }
.room { background: radial-gradient(70% 55% at 68% 38%, oklch(.27 .03 150), oklch(.19 .025 155) 70%); }
```

- **Fails as** black, gold gradient text, a serif headline with "Exclusivity, redefined". Remove the gold: if nothing is left, start again.
- **Example.** *Vetiver & Sons*, a perfumer that sells eleven scents by letter. First screen: a green-black drawer pulled a third of the way open, seen from above, with only the shoulders of eleven stoppers catching the light. Moving across them lights one and shows one line about it: "No. 6. Rain on a hot tin roof, Kannauj, June."

---

## 15. Soft tactile

You want to press it. Matte, rounded, slightly compressible things (silicone, dough, felt, soap), the usable successor to neumorphism.

- **Use when** the product is calm or playful and has few controls: sleep, children, habit, hearing, kitchen timers. **Avoid when** density, speed or authority matter.
- **Material brief.** State softness on a scale from soap (hard, slight sheen) to dough (deforms). It decides radius, highlight size and how much a press moves.
- **Colour.** Warm mid-light ground `oklch(.91 .012 60)`, ink `oklch(.30 .03 45)` [10.5], secondary `oklch(.46 .03 50)` [5.5], accent `oklch(.50 .13 35)` [4.9]. Objects differ from the ground in hue, not only by shadow: a control needs 3:1 against its surroundings in some part (fill, edge or icon), which same-colour neumorphism never has.
- **Light.** Large soft source from above. Shadow is tinted with the object's own colour bouncing onto the ground (oklch hue of the object, 25 to 35%), never grey.
- **Type.** Round but not infantile: Nunito 600 to 800, M PLUS Rounded 1c 500, or Fredoka (`wdth` 90) for large numerals. Body 17/26, headings 30px, tracking 0.
- **Composition.** A few objects on a surface, sized for a hand, different silhouettes for different functions. A tray of equal pills loses the tactility.
- **Spacing.** Objects 64 to 160px, gaps at least a quarter of the object so shadows can breathe.
- **Depth.** One height at rest, one when pressed. No nested raised panels.
- **Motion.** Squash and recover: scale `1.04, .92` on press in 90ms, back over 380ms with one small overshoot. Volume is conserved, so if it gets shorter it gets wider.
- **Interactions.** Press depth by duration, drag to stretch, drop to settle. Pair with soft haptics and low, short sounds.
- **Responsive.** Suits phones best. On desktop keep the objects the same size and give them more table.
- **Make or break: three light layers from one lamp.**

```css
.lump { --c: oklch(.72 .11 40); background: var(--c); border-radius: 46% 54% 50% 50% / 56% 56% 44% 44%;
  box-shadow: inset 0 10px 18px -8px oklch(from var(--c) calc(l + .16) calc(c * .6) h), inset 0 -14px 22px -10px oklch(from var(--c) calc(l - .12) c h), 0 18px 26px -12px oklch(from var(--c) calc(l - .25) c h / .45);
  transition: scale .38s cubic-bezier(.3, 1.7, .5, 1); }
.lump:active { scale: 1.04 .92; transition: scale .09s ease-out; }
```

- **Fails as** grey-on-grey neumorphism, or pastel cards with 32px radius and a 3D emoji-like blob. The AI version makes every container puffy, so nothing seems pressable.
- **Example.** *Lull*, a sound machine for shared bedrooms. First screen: three lumps on a linen-coloured surface: rain, fan, heartbeat. Push one into the surface and it gets louder the deeper it sinks, leaving a ring in the cloth. The time the sound will stop is written on the surface below: "until 02:15".

---

## 16. Organic and nature

Growth, irregularity and season. Pick a specific place and species; "nature" in general gives you leaves in the corners.

- **Use when** the subject lives: food, land, bodies, conservation, textiles. **Avoid when** it is greenwash on an unrelated product.
- **Start from observation.** Collect the region, month, weather and three organisms. Palette, shapes and rhythm all come from that sheet.
- **Colour.** Lichen paper `oklch(.95 .02 110)`, wet bark `oklch(.27 .04 145)` [12.9], secondary `oklch(.48 .035 130)` [5.6], clay `oklch(.50 .11 45)` [5.4], fern `oklch(.45 .09 145)` [6.2]. Natural palettes have many close hues and rarely one accent: use five neighbours, then one rare flower. Change the palette with the month.
- **Form.** Real outlines: trace a seed, a contour line, a river. Algorithmic growth (space colonisation, reaction-diffusion, L-systems) driven by data is better than hand-waved blobs. Keep text blocks straight; only containers and images are irregular.
- **Type.** Something with a hand in it: Literata (`opsz`) or Piazzolla for text at 18/29, Young Serif 400 at 56px for titles, Shantell Sans only for field labels. Avoid rounded geometric sans, which reads as wellness start-up.
- **Composition.** Follow a gradient found in the subject: soil to canopy, source to mouth, dawn to dusk. The scroll direction should mean that gradient.
- **Spacing.** Clustered, not even: groups, gaps, outliers, as plants grow.
- **Materials.** Pressed specimens, seed paper, clay slip, photographed on the real thing in daylight.
- **Light and depth.** Overcast or low sun through leaves; overlapping translucent shapes using `multiply`, no drop shadows.
- **Motion.** Slow and out of phase: sway 5 to 9s with different periods, growth 1200ms or more `cubic-bezier(.2, .6, .2, 1)`. Wind affects neighbours with a delay by distance.
- **Interactions.** Time as the control: drag through the year, water something, lift a stone.
- **Responsive.** Tall crops suit a soil-to-canopy story; on wide screens show the transect instead.
- **Make or break: irregular edges that do not look like `border-radius` blobs.** Displace a straight edge with low-frequency noise once, statically.

```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="torn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="7"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<style>.leafed { position: relative; padding: 48px; isolation: isolate; } .leafed::before { content: ""; position: absolute; inset: 12px; z-index: -1; background: oklch(.86 .05 120); filter: url(#torn); }</style>
```

- **Fails as** sage green, cream, a leaf icon, organic blobs and "Rooted in nature". If the plants could be from any continent, it is decoration.
- **Example.** *Paramo Seed Library*, high-altitude Andean plants. First screen: a transect of the mountain from 2,800 to 4,200 m as a continuous drawn slope, each species at its real elevation in this month's state (seed, leaf, flower). Dragging the snow line shows which germinate later. Titles sit on the slope at the angle of the ground.
