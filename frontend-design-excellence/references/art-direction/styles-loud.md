# Loud and nostalgic styles

High character, easily turned into costume. For each, know the source well enough to choose what to leave out. Choosing and mixing: `references/art-direction/directions.md`. Ratios in brackets are WCAG contrast computed from the OKLCH values given.

## Contents
6. Neo-brutalism
7. Digital brutalism
17. Retro-futurism
18. Cyberpunk and sci-fi
19. Y2K and nostalgic
24. Playful illustrated
26. Experimental typography

---

## 6. Neo-brutalism

Cheerful bluntness: flat colour, thick outlines, hard shadows. Closer to screen-printed packaging and children's books than to concrete.

- **Use when** the product is friendly, opinionated and simple to operate: creator tools, events, classrooms, community. **Avoid when** content is dense (outlines around everything become noise) or the occasion is grave.
- **One line weight.** 2px or 3px everywhere, including icons and illustrations. That consistency is the whole craft; mixing 1px, 2px and 4px makes it look broken rather than bold.
- **Colour.** Avoid the pink, yellow and cyan starter set. Take four inks from one printed thing and let areas be big: ground `oklch(.94 .035 95)`, ink `oklch(.17 .02 280)` [16.1], persimmon `oklch(.69 .18 42)`, green `oklch(.78 .14 152)`, lilac `oklch(.78 .10 305)`. Text on the colours is always ink [6.4, 10.1, 9.3]; the colours fail as text on the ground.
- **Type.** Chunky with quirks. Bricolage Grotesque (`opsz` 96, `wdth` 85, 800) at 64 to 120px, line-height .95, tracking -0.02em; the same family at `opsz` 14, 500, 17/25 for text. Dela Gothic One works for short titles.
- **Shape.** Choose radius 0 or a clear 12px; the shadow is a solid offset shape, 4 to 6px, in ink, all falling the same way.
- **Composition.** Blocks of unequal size that collide and share borders. Overlap by exactly the line weight so lines merge. Rotate one item by 2 or 3 degrees, not all of them.
- **Hierarchy through fill.** Only things you can press have the offset shadow. If static cards have it too, affordance is gone.
- **Spacing.** 20 to 28px inside blocks, 0 between those that share an edge.
- **Motion.** Snappy, mechanical: 80 to 120ms `steps(3)` or `ease-out`. Press moves the thing onto its shadow.
- **Interactions.** Stickers that can be dragged, labels that flip, big native-feeling toggles.
- **Responsive.** Keep line weight, reduce the offset to 3px, let blocks run to the screen edge and drop their side borders.
- **Make or break: the press closes the gap exactly**, and focus is not confused with the outline:

```css
.btn { --d: 5px; font: 800 17px/1 "Bricolage Grotesque Variable", sans-serif; padding: 16px 20px; color: oklch(.17 .02 280); background: oklch(.78 .14 152); border: 3px solid; border-radius: 0; box-shadow: var(--d) var(--d) 0 oklch(.17 .02 280); transition: translate .1s, box-shadow .1s; }
.btn:active { translate: var(--d) var(--d); box-shadow: 0 0 0 oklch(.17 .02 280); }
.btn:focus-visible { outline: 3px dashed oklch(.17 .02 280); outline-offset: 8px; }
```

- **Fails as** a yellow page, pink card, black 8px shadows and a star shape in the corner: the generator's favourite "fun" theme.
- **Example.** *Swap Shed*, a tool library run by a street. First screen: the shed's pegboard, one flat green field with outlined tools hanging in place; missing ones leave their silhouette with a name and date, "Drill: Omar, back Sunday". Taking a tool drags it off the board into your basket and leaves your outline behind.

---

## 7. Digital brutalism

The web as raw material: default elements, visible structure, nothing concealed. Its virtue is honesty and speed; its beauty comes from exact, unexpected use of ordinary things.

- **Use when** the audience is fluent and the content is strong: archives, research, small publishers, music, tools for programmers. **Avoid when** trust depends on polish (health, payments for strangers) or users are anxious.
- **Rule.** Use what the browser gives, and spend all design effort on order, naming and one structural surprise. Not ugliness on purpose: every deviation from the default needs a reason you can say.
- **Type.** System or one plain face, few sizes: `system-ui` or `ui-serif` at 16/22, or Sometype Mono 400 for one voice throughout. Headings may be the same size as text, in bold. Large type is allowed only for the thing people came for.
- **Colour.** White, black, link blue `oklch(.45 .29 264)` [8.4], visited purple `oklch(.36 .18 303)` [11.9]. Links look like links, including visited ones, which almost nobody offers now and which is useful in an archive. One system colour as a full background is enough of an event.
- **Composition.** Document order, dense lists, tables with real borders, `<details>` for depth, multiple columns. Long pages with a real index beat pagination.
- **Spacing.** Browser defaults or multiples of the line; margins small (8px). Let the text run wide in lists but cap prose at 70ch.
- **Materials, light, depth.** None. No shadow, radius, gradient or custom scroll bar.
- **Motion.** None, or raw: jumps, instant state, an honest progress number. 0ms.
- **Interactions.** Native controls, keyboard by default, URLs that can be read and edited, a printed file size beside each download, view source worth reading.
- **Responsive.** Mostly free: do not set widths. Check tables (wrap in a scroller) and long unbroken strings (`overflow-wrap: anywhere`).
- **Make or break: it must be excellent HTML.** Semantic structure is the visual design.

```css
:root { color-scheme: light dark; font: 16px/22px system-ui, sans-serif; }
body { margin: 8px; } a:visited { color: VisitedText; } :target { background: Mark; color: MarkText; }
.index { columns: 22ch auto; column-gap: 16px; column-rule: 1px solid; padding: 0; list-style: none; } .index li { break-inside: avoid; }
details[open] > summary { position: sticky; top: 0; background: Canvas; }
```

- **Fails as** neo-brutalism in monochrome, or as deliberately broken usability: hidden navigation, tiny targets, overlapping text. The AI version styles 90 lines of CSS to imitate no CSS.
- **Example.** *Hum*, an archive of 4,112 recordings of electrical substations. First screen is the archive: every recording as a link in columns, sorted by fundamental frequency, the text size of each set by its loudness. Playing one turns the page background grey and writes the elapsed time into the document title. Filters are a sentence in the URL: `/50hz/after-2015/rain`.

---

## 17. Retro-futurism

Yesterday's confident picture of tomorrow. Choose the decade and place: 1930s streamline, 1958 atomic, 1967 space-age plastic, 1977 modular synthesiser and Soviet cosmonautics lead to different designs.

- **Use when** optimism, exploration or engineering romance fits, and a little irony is welcome. **Avoid when** the product needs to seem current, or the reference would be only a font.
- **Source sheet first.** Three artefacts from that decade and place (a brochure, a cockpit, a stamp). Copy their construction rules, not their pictures: how many inks, how corners are drawn, how a caption sits.
- **Colour.** Print inks on warm stock: cream `oklch(.92 .04 85)`, brown `oklch(.28 .04 45)` [11.6], teal `oklch(.43 .07 200)` [6.2 with cream, both ways], orange `oklch(.64 .17 45)` for shapes only [2.8 as text on cream, so never text]. Limit to four, and let overprinting create the fifth.
- **Type.** By decade: Limelight or Josefin Sans 300 (1930s), Jost 500 and Righteous (1960s), Michroma 400 at +0.05em or Krona One for 1970s instrument panels. Body stays readable: Jost 400 at 17/27. Orbitron is the cliché; leave it.
- **Composition.** Big arcs and horizon lines, one vehicle or structure at heroic angle, text in a calm block beneath like a brochure.
- **Shape.** Superellipses for the 60s and 70s (`corner-shape: superellipse(1.5)` as an enhancement: Chrome 139 and Safari 27.3 per BCD 8.1.14; elsewhere it stays an ordinary round corner).
- **Materials.** Offset print grain and slight misregistration (1px) in illustration, moulded plastic or enamel in objects. Never both on one element.
- **Light and depth.** Airbrushed gradients with visible grain, on objects only; the page is flat paper.
- **Spacing.** Brochure margins, 8% of width; captions close to drawings.
- **Motion.** Mechanical and hopeful: dials sweep past and settle, doors iris open, 600 to 900ms `cubic-bezier(.5, 0, .1, 1)`. Rotations around a visible axis.
- **Interactions.** Big selector dials, punched cards, flight-plan paths you draw.
- **Responsive.** Recompose the arc for portrait: horizon low, vehicle rising, text above.
- **Make or break: airbrush grain and overprint.**

```css
.sky { background: radial-gradient(120% 90% at 50% 110%, oklch(.64 .17 45), oklch(.80 .11 70) 38%, oklch(.92 .04 85) 64%); position: relative; isolation: isolate; }
.sky::after { content: ""; position: absolute; inset: 0; mix-blend-mode: soft-light; opacity: .7; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E"); }
.rings { background: repeating-radial-gradient(circle at 50% 100%, oklch(.43 .07 200) 0 14px, #0000 14px 40px); mix-blend-mode: multiply; }
```

- **Fails as** a synthwave sunset with grid floor and purple sky; that is 2010s nostalgia for a 1980s that did not exist.
- **Example.** *Municipal Orbit*, a booking site for a city's planetarium. First screen: a 1963-style municipal poster: the planetarium drawn as a departing vessel over real local rooftops, the city's bus lines curving up into orbits. The orbits are tonight's shows; each planet's position is its start time on the arc, and choosing one sends a small bus along it to the seat map.

---

## 18. Cyberpunk and sci-fi

Interfaces with a job inside a fiction. They convince when someone in that world could use them: every readout has a unit, an operator and a reason.

- **Use when** the content is a game, film, event, or real telemetry that benefits from drama. **Avoid when** users have to read for long, or the theme only excuses unreadable type.
- **Write the world in four lines.** Who built this machine, who operates it, what has gone wrong, what is scarce. A salvage crew's patched console and a state surveillance system look nothing alike.
- **Colour.** Skip magenta with cyan. Pick one emission colour with a physical source: sodium amber `oklch(.84 .15 85)` on oily teal-black `oklch(.20 .02 195)` [10.9], text `oklch(.90 .02 180)` [13.5], secondary `oklch(.67 .03 195)` [6.1], alarm `oklch(.68 .19 28)` [5.7] seen once. Daylight sci-fi (white labs, dust, orange suits) is a fresher choice.
- **Type.** Working faces: B612 Mono for readouts, Saira (`wdth` 75, 500) for labels at 14px or more, Chakra Petch or Tektur for a title only. Non-Latin scripts only when written by someone who reads them.
- **Composition.** One focal instrument at 50% or more of the screen; supporting readouts cluster by task at its edge. Empty space is allowed: real consoles are not collages.
- **Density.** High in clusters, with 13px as the smallest text, and only values that change or matter.
- **Materials.** Screens inside something: scratched polycarbonate, tape labels, welded frames. Tape and handwriting carry more story than glow.
- **Light and depth.** Emission lights the housing around it. Glow radius tight (under 12px) and only on the emitter.
- **Motion.** Data-driven and slightly imperfect: trace persistence, 60ms steps, a boot that takes under 1.2 seconds and can be skipped. Glitch means a fault, once. Under 3 flashes a second always.
- **Interactions.** Tune, scan, route, decrypt by a real rule; command line with autocomplete; sound cues tied to state.
- **Responsive.** On a phone it is a handheld from the same world, not a shrunken bridge: one instrument, thumb controls.
- **Make or break: phosphor persistence instead of scan-line overlays.** Paint a translucent ground over the last frame:

```js
const cv = document.querySelector('canvas'), g = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const signal = (x, t) => Math.sin(x * .03 + t * .002) * 40 * Math.exp(-(((x - cv.width / 2) / 160) ** 2)); // replace with real samples
(function frame(t = 0) {
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'oklch(.20 .02 195 / .12)'; g.fillRect(0, 0, cv.width, cv.height);
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'oklch(.84 .15 85 / .8)'; g.lineWidth = 1.5; g.beginPath();
  for (let x = 0; x <= cv.width; x += 3) g.lineTo(x, cv.height / 2 + signal(x, t)); g.stroke();
  if (!still) requestAnimationFrame(frame);
})();
```

- **Fails as** neon pink and cyan, clipped-corner boxes, "SYSTEM ONLINE", fake coordinates and a hexagon grid.
- **Example.** *Deadreckon*, a site for a tabletop game about cable-repair ships after satellites fail. First screen: the sounding desk of a repair ship. A cross-section of seabed scrolls under a fixed amber cursor with a break in the cable 41 km ahead. The three things taped to the desk with handwriting are the navigation: "rules", "crew", "buy the box, 64".

---

## 19. Y2K and nostalgic

Remembering a specific machine, site or shelf. The years 1997 to 2004 held several looks: iMac translucency, chrome and blobs, portal pages, rave flyers, Java phones, burned CDs. Choose one.

- **Use when** the audience shares the memory or the product is music, fashion, games, zines. **Avoid when** it is used to seem young, or accuracy cannot be reached.
- **Pick the year, device and connection speed.** "2001, a teenager's bedroom, 56k" gives rules: 800px layouts, GIF palettes, Winamp-sized windows. Then break one rule with something only possible now.
- **Colour.** Ice `oklch(.91 .02 235)`, ink `oklch(.24 .06 265)` [12.7], translucent blue `oklch(.50 .17 255)` [4.7], hot pink `oklch(.55 .20 350)` [4.2, so 24px text or larger]. Silver is a gradient with a horizon, not grey.
- **Type.** Pixel faces at whole multiples of their design size only, unsmoothed look intact: Silkscreen at 8, 16, 24px; Pixelify Sans at 24px+. Wide techno: Michroma, Syncopate 700, Unbounded 600. Readable text in Instrument Sans 16/24 rather than 10px Verdana cosplay.
- **Materials.** Chrome: sky above, sharp dark horizon, ground bounce below. Translucent candy plastic: you see internals through it, brighter at the edges.
- **Composition.** Windows, skins, toolbars, badges, counters: packed and collaged, with one oversized object. Let things overlap and be movable.
- **Density and spacing.** Tight 4 to 8px gaps inside widgets, chaos kept to one layer.
- **Light and depth.** Glossy highlight on the top half with a hard lower edge; bevels 1 to 2px.
- **Motion.** Frame-limited: `steps()` at 8 to 12 fps for sprites, elastic windows, a marquee with a pause control. Avoid smooth 60fps easing on pixel art.
- **Interactions.** Skins to switch, a guestbook that works, drag windows, stickers saved to the user's page.
- **Responsive.** Become the phone of the time or a stack of windows with a taskbar; keep 44px touch targets behind small-looking buttons.
- **Make or break: chrome needs a hard horizon**, and pixels need whole-number scaling:

```css
.chrome { font: 700 clamp(40px, 11vw, 150px)/1 "Syncopate", sans-serif; color: #0000; -webkit-background-clip: text; background-clip: text;
  background-image: linear-gradient(oklch(.62 .10 250), oklch(.97 .02 230) 46%, oklch(.28 .05 265) 50%, oklch(.55 .05 40) 62%, oklch(.96 .02 80) 92%); -webkit-text-stroke: 1px oklch(.35 .06 260); }
.sprite { image-rendering: pixelated; width: calc(32px * 3); height: calc(32px * 3); animation: walk .6s steps(6) infinite; background: url(walk.png) 0 0 / calc(192px * 3) 100%; }
@keyframes walk { to { background-position-x: calc(-192px * 3); } }
@media (prefers-reduced-motion: reduce) { .sprite { animation: none; } }
```

- **Fails as** a lilac gradient, stars with four points, a smiley and "vibes". The AI version mixes 1995, 2001 and 2007.
- **Example.** *Burned*, mixtapes you can post to a friend. First screen: a CD-R on a desk, tracklist in your own marker handwriting on the disc. Typing writes round the ring. Below it the burning window shows each song filling a real ring of the disc by its length; if the mix is longer than 74 minutes it does not fit, and that limit is the product.

---

## 24. Playful illustrated

A drawn world with characters who do things. Illustration is the interface's actor, not a spot picture beside text.

- **Use when** learning, families, food, habits or an intimidating subject needs a friend. **Avoid when** you cannot commission or draw a consistent set; three mismatched stock pictures are worse than none. Do not joke when users are losing money or time.
- **Drawing rules before drawings.** One line quality (brush, crayon, cut paper), one way of drawing hands and eyes, a palette of six, a perspective (flat, or one fixed angle), and what never appears. Write them on one page; give them to every image source. Sourcing and licences: `references/assets/`.
- **Character.** Give them a want and a flaw. "A mole who is proud of his tunnels and bad with maps" generates copy, empty states and animations; "cute mascot" generates a wave.
- **Colour.** Ground `oklch(.95 .035 80)`, ink aubergine `oklch(.27 .06 300)` [13.2] in place of black, berry `oklch(.52 .19 5)` [5.3], leaf `oklch(.50 .11 155)` [4.9]. Fill shapes slightly off their outlines.
- **Type.** A face that could belong to the hand: Grandstander 700 (titles 48px), Playpen Sans or Shantell Sans 500 (`BNCE` 10, `INFM` 40) for speech, and a sober partner for instructions, Atkinson Hyperlegible Next 17/27.
- **Composition.** The scene fills the screen and controls are things in it. Horizon, foreground and a place for text planned in the drawing.
- **Spacing.** Loose, with small discoveries at the edges.
- **Materials.** Paper tooth and overlapping gouache in the art; the working interface stays flat and clear.
- **Light and depth.** Flat layers, 3 or 4 planes, a drawn shadow shape.
- **Motion.** On twos: 12 fps. Anticipation, action, settle. Idle loops of 4 to 8 seconds with irregular rests, such as a blink. Success gets a gesture under a second.
- **Interactions.** Characters react to what was done, not to the pointer: look at the field with an error, hold the thing you saved.
- **Responsive.** Separate compositions from the same layers, with the character nearer on phones.
- **Make or break: line boil**, three seeds of the same distortion switched at drawing rate, so a static SVG looks hand-animated:

```html
<svg viewBox="0 0 200 120" role="img" aria-label="A mole beside its hill"><defs>
  <filter id="b0"><feTurbulence baseFrequency=".02" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>
  <filter id="b1"><feTurbulence baseFrequency=".02" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>
  <filter id="b2"><feTurbulence baseFrequency=".02" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter></defs>
  <g class="boil" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M10 100q50-70 100 0M130 100v-24q14-22 28 0v24"/></g></svg>
<style>.boil { filter: url(#b0); } @media (prefers-reduced-motion: no-preference) { .boil { animation: boil .45s step-end infinite; } }
@keyframes boil { 0% { filter: url(#b0) } 33% { filter: url(#b1) } 66% { filter: url(#b2) } }</style>
```

- **Fails as** faceless people with long limbs, generated 3D mascots with glossy eyes, or confetti for every tap.
- **Example.** *Mould Club*, a children's guide to fermenting. First screen: a cutaway kitchen shelf of jars, each with an inhabitant at work. Kefir is asleep until fed. The page follows your real jar: on day three the cabbage character has rolled up its sleeves and says "Press me down, I'm floating", with a photo check.

---

## 26. Experimental typography

Letters are the image. The reader should be able to read it, then notice how it was done. Pick one operation and take it to its limit.

- **Use when** the message is short and strong, the audience is cultural, or there is no imagery. **Avoid when** text is long, translated into scripts the font lacks, or must be read under stress.
- **Choose one operation**: width as time, weight as volume, slicing, repetition, scale to the point of abstraction, type as map or chart, letters as containers for each other. Two operations cancel each other.
- **Let the meaning choose it.** "Pressure" squeezes; "archive" stacks. An effect that would suit any word is a filter.
- **Type.** Axes are the instrument: Anybody (`wdth` 50 to 150, `wght` 100 to 900), Roboto Flex (`wdth` 25 to 151, `wght` 100 to 1000, `XTRA`, `YTUC`), Big Shoulders, Handjet (`ELSH`, `ELGR` change its pixels), Climate Crisis (`YEAR` 1979 to 2050). Support in one plain size, 16/24, in the same family if possible.
- **Colour.** Two. Acid `oklch(.90 .17 112)` and ink `oklch(.20 .03 280)` [13.8]. Images only inside letters.
- **Composition.** The word sets the page: it bleeds, turns corners, becomes columns. Leave one large quiet region and one small, ordinary line of information within reach.
- **Spacing.** Line-height .72 to .85 for capitals; tracking tuned by hand for each size; check accents and descenders for collisions.
- **Materials and depth.** Optional ink spread or a photocopy pass; otherwise flat.
- **Motion.** Axis animation in 400 to 900ms, or bound to scroll, pointer or sound. Animating width reflows, so fix the line box and animate inside it. One moving line at a time.
- **Interactions.** Type to change the poster, drag a letter's width, speak to change its weight.
- **Responsive.** Re-set the line breaks per breakpoint; a word may be split over lines on a phone if it can still be read aloud.
- **Accessibility.** Keep real text in the DOM once; duplicated or split letters get `aria-hidden` with the full phrase beside them.
- **Make or break: every line justified by its width axis**, with scaling only for what the axis cannot reach:

```js
// <h1 class="fit"><span>slow</span><span>tide</span></h1>  .fit { font: 800 20vw/.8 "Anybody Variable"; overflow: clip } .fit span { display: block; width: max-content }
export async function fit(root) {
  await document.fonts.ready;
  for (const line of root.children) { let lo = 50, hi = 150;           // the font's wdth range
    for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; line.style.fontStretch = mid + '%';
      line.getBoundingClientRect().width > root.clientWidth ? hi = mid : lo = mid; }
    line.style.fontStretch = lo + '%';
    const rest = root.clientWidth / line.getBoundingClientRect().width; // short words run out of axis: finish with size
    line.style.fontSize = parseFloat(getComputedStyle(line).fontSize) * rest + 'px'; }
}
```

- **Fails as** outlined giant words behind a photo, letters that scatter on hover, a headline that is only big. The AI version sets Space Grotesk at 15vw and stops.
- **Example.** *Slow Tide*, a festival of long concerts. First screen: the running order as one block of type, each artist's name stretched to the length of the set, so a six-hour piece is one name across four lines and a 20 minute piece is a sliver. "Now" moves through the letters as a line that thickens them as it passes.
