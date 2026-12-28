# Typography

Scripts other than Latin: `typography/scripts.md`. Base sizes and weights: `foundations/tokens.md`.

## Contents
1. Choosing type from the subject
2. Families (OFL, on Fontsource)
3. Pairing
4. Variable axes and optical size
5. Fluid scales and zoom
6. Display setting
7. Editorial composition
8. Measure and vertical rhythm
9. Numbers, money, time
10. Loading without layout shift
11. Readability settings
12. Licences

## 1. Choosing type from the subject

1. Name the subject's printed or signed world (ledger, race bib, seed packet, lab report, transit sign). Note what its letters do: width, contrast, terminals, figure style.
2. Write the job list: longest reading text, smallest text, numbers, scripts needed. These eliminate faces before taste does.
3. Pick the face that does the hardest job, then decide whether a second voice is needed at all.
4. Set real content (longest name, a price column, the actual headline, ₹ and other symbols) in three candidates and compare screenshots. Reject on failures: `Il1`, `0O`, missing glyphs, weak italic, no tabular figures.
5. Record the reason in the brief. "Looks clean" is not a reason.

Do not default to Inter, Geist, Space Grotesk, Satoshi, Instrument Serif or Playfair: they are the generated look (`foundations/ai-tells.md`). Use one when the brand already does.

## 2. Families

All OFL-1.1 and published as `@fontsource-variable/<id>` (Mukta: `@fontsource/mukta`), checked with `npm view` and `api.fontsource.org` on 2026-12-27. Axes besides `wght` in brackets. `tnum` = tabular figures available; `no ₹` = no U+20B9 in the Fontsource Latin or Latin-ext files.

| Voice | Family (id) | Suits | Watch |
|---|---|---|---|
| Plain, civic | `public-sans` | forms, government, finance | |
| Plain, civic | `source-sans-3` | long UI and documentation | 200-900 |
| Legibility first | `atkinson-hyperlegible-next` | low vision, health, kiosks | |
| Engineered | `ibm-plex-sans` [wdth 75-100] | technical products, data | 100-700 |
| News, product | `schibsted-grotesk` | media, dashboards with voice | 400-900 |
| Warm geometric | `hanken-grotesk` | consumer apps | no ₹ |
| Friendly | `figtree` | onboarding, education | 300-900 |
| Rounded | `nunito` | children, wellbeing | |
| Characterful | `bricolage-grotesque` [opsz 12-96, wdth 75-100] | culture, food, headlines | no italic |
| Width play | `archivo` [wdth 62-125] | sport, commerce, tables plus posters | |
| Width play | `anybody` [wdth 50-150] | events, music | display only |
| Parametric | `roboto-flex` [opsz 8-144, wdth 25-151, GRAD, slnt, others] | systems needing one family at every size | large file with all axes |
| Condensed poster | `big-shoulders-display` | scoreboards, wayfinding | no `tnum` |
| Reading serif | `newsreader` [opsz 6-72] | journalism, essays | |
| Reading serif | `source-serif-4` [opsz 8-60] | reports, docs | |
| Reading serif | `literata` [opsz 7-72] | books, long mobile reading | |
| Soft display serif | `fraunces` [opsz 9-144, SOFT, WONK] | food, craft | no `tnum`; overused if set soft and italic |
| Compact serif | `petrona` | captions, dense editorial | |
| Old style | `eb-garamond` | scholarship, heritage | small on screen; 18px+ |
| Caslon | `libre-caslon-text` | law, history, stationery | 400-700, no ₹ |
| Mono | `jetbrains-mono` | code | no ₹ |
| Mono | `commit-mono` | code, logs | no ₹ |
| Mono | `martian-mono` [wdth 75-112.5] | instrument labels | wide; no italic; no ₹ |
| Mono | `red-hat-mono` | IDs, receipts | no ₹ |
| Sans to mono to casual | `recursive` [MONO, CASL, slnt, CRSV] | developer tools with personality | |
| Handwritten | `shantell-sans` [BNCE, INFM, SPAC] | annotations | not body text |
| Handwritten | `caveat` | margin notes | short strings only |
| Devanagari + Latin | `mukta`, `anek-devanagari` [wdth 75-125] | see `typography/scripts.md` | |

For a mono column with ₹, set only the digits in the mono and the symbol in the text face, or use a sans with `tnum`.

## 3. Pairing

Contrast **role**, then give each role one voice. Pairs that differ only slightly look like a mistake.

| Roles | Contrast to use | Example |
|---|---|---|
| Headline vs reading | structure: serif vs sans, or display opsz vs text opsz | Bricolage Grotesque + Literata |
| Narrative vs data | proportional serif vs tabular sans or mono | Newsreader + IBM Plex Sans |
| Poster vs interface | width | Archivo at wdth 125 + Archivo at 100 |
| Product vs annotation | mechanical vs drawn | Public Sans + Caveat |

One family with two widths or optical sizes is the safest pair: metrics already match. When mixing two, equalise apparent size with `font-size-adjust: ex-height <value>` (Chrome 127, Safari 16.4; MDN compat data 8.1.14, 2026-12-27).

## 4. Variable axes and optical size

```css
@font-face { font-family: "Newsreader"; src: url("/fonts/newsreader-latin-opsz-normal.woff2") format("woff2");
  font-weight: 200 800; font-display: swap; }
h1 { font: 600 4rem/1.02 "Newsreader", serif; font-optical-sizing: auto; } /* opsz follows font-size */
.wide  { font-stretch: 125%; }   /* wdth: needs `font-stretch: 62% 125%` in @font-face */
.bold  { font-weight: 640; }     /* wght: any value in range */
:root  { --grad: 0; }
@media (prefers-color-scheme: dark) { :root { --grad: -50; } } /* thinner light-on-dark, no reflow */
body   { font-variation-settings: "GRAD" var(--grad); }  /* only fonts with GRAD, e.g. Roboto Flex */
.casual{ font-variation-settings: "CASL" 1, "MONO" 0; }
```

- Use `font-weight`, `font-stretch`, `font-style` and `font-optical-sizing` for registered axes. `font-variation-settings` is for custom axes: it does not merge, so a child that sets one axis resets the others. Compose with custom properties.
- Fontsource ships separate files per axis set (`wght`, `opsz`, `wdth`, `full`). The `wght` file has no `opsz`; pick the file that contains the axis you use.
- Animate `wght` or `wdth` only on short display lines in a fixed box: both reflow. `GRAD` does not.

## 5. Fluid scales and zoom

`vw` does not grow with browser zoom, so fluid text can fail WCAG 1.4.4 (200% resize; F94, https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html, 2026-12-27).

- Always `rem + vw` inside `clamp()`, never bare `vw`.
- Keep **max ≤ 2.5 × min**. At 500% zoom, even the minimum is then at least double the unzoomed maximum.

```js
// fluid(18, 40, 360, 1280) -> "clamp(1.125rem, 0.5870rem + 2.3913vw, 2.5rem)"
function fluid(minPx, maxPx, minVw, maxVw, root = 16) {
  if (maxPx > 2.5 * minPx) throw new Error("max > 2.5x min: step the size with a media query instead");
  const slope = (maxPx - minPx) / (maxVw - minVw);
  const rem = v => +(v / root).toFixed(4);
  return `clamp(${rem(minPx)}rem, ${rem(minPx - slope * minVw)}rem + ${(slope * 100).toFixed(4)}vw, ${rem(maxPx)}rem)`;
}
```

A poster headline needing 40px to 160px exceeds the ratio: it is large enough to pass in practice only if you test at 200% zoom and nothing clips. Body text stays fixed or nearly so (1rem to 1.125rem). Inside components, use `cqi` in place of `vw` with the same rules.

## 6. Display setting

| Size | Line height | Tracking (Latin only) |
|---|---|---|
| 12-14px | 1.45 | 0 to +0.01em; caps +0.05em |
| 16-20px | 1.5-1.6 | 0 |
| 24-40px | 1.15-1.25 | -0.005 to -0.015em |
| 48-96px | 1.0-1.1 | -0.015 to -0.03em |
| 120px+ | 0.9-1.0 | -0.02 to -0.04em, check pairs by eye |

A face with `opsz` already tightens at display sizes; apply less.

```css
h1, h2 { text-wrap: balance; }          /* Chrome 114, Firefox 121, Safari 17.5 */
p, li  { text-wrap: pretty; }           /* Chrome 117, Safari 26; no Firefox */
blockquote { hanging-punctuation: first last; } /* Safari only (26.5) */
.hang::before { content: "“"; position: absolute; translate: -100% 0; } /* everywhere else */
.hang { position: relative; }
.optical { margin-inline-start: -0.06em; } /* large round or diagonal initials; tune by screenshot */
```
Versions: MDN compat data 8.1.14, 2026-12-27. Use `.hang` or the property, not both.

**Descender clipping.** Tight `line-height` plus `overflow: hidden` (line masks, truncation, gradient text) cuts g, y, p and accents. Pad the mask and pull it back:

```css
.mask { display: block; overflow: hidden; padding-block: .12em .2em; margin-block: -.12em -.2em; }
h1 { line-height: .95; }
.gradient-text { background-clip: text; color: transparent; padding-block-end: .15em; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
```
Or use `overflow: clip; overflow-clip-margin: .2em` (check support before relying on it). Screenshot with "Ågjpqy" and the longest real headline.

## 7. Editorial composition

Choose by content; do not combine more than two.

| Composition | Use for | Core move |
|---|---|---|
| Hanging headline | essays, case studies | headings in a left column (3 of 12), text in 6, notes in 3 |
| Oversized figure | one number that matters | figure at 6-10x body, its sentence beside it, baseline aligned |
| Index or contents | catalogues, archives | tabular rows, leaders or columns, no cards |
| Poster | launches, events | one word set to the full width; everything else small and flush to one edge |
| Margin notes | reports, docs | `grid-template-columns: minmax(0,65ch) 14rem`; collapse inline on small screens |
| Specimen or spec sheet | products with real parameters | ruled table, large name, small dense data |

Initial letters: `initial-letter: 3` (Chrome 110, Safari 9 partial on iOS, no Firefox); float fallback.

## 8. Measure and vertical rhythm

```css
.prose { max-width: 66ch; line-height: 1.6; }
.prose > * + * { margin-block-start: 1lh; }  /* spacing in line units */
.prose h2 { margin-block: 2rlh .5rlh; }      /* root line units: consistent across sizes */
.icon { block-size: 1cap; inline-size: 1cap; }  /* icon as tall as capitals */
h1, .btn { text-box: trim-both cap alphabetic; } /* removes space above caps and below baseline */
```
`lh`, `rlh`, `cap` are widely available (Chrome 118+, Firefox 120+, Safari 17.2+). `text-box`: Chrome 133, Safari 18.2, Firefox 154 (web-features 3.51.0, 2026-12-27); older browsers keep the space, so the layout must survive both. Do not trim on Devanagari, Arabic or other tall scripts: marks fall outside cap/alphabetic edges. `ch` is the width of "0", not an average character: 66ch of a wide face holds about 75-80 characters; count one rendered line.

## 9. Numbers, money, time

```css
td.num, .timer { font-variant-numeric: tabular-nums lining-nums; text-align: end; }
.prose         { font-variant-numeric: oldstyle-nums proportional-nums; } /* if the face has onum */
.id            { font-variant-numeric: slashed-zero; }
.recipe .qty   { font-variant-numeric: diagonal-fractions; }  /* scope it: it also turns dates like 1/2 into fractions */
```
None of the Fontsource Latin files of the families above exposed the `zero` feature (fontkit, 2026-12-27), so check `slashed-zero` renders before promising it. Also check that `tnum` changes anything; Fraunces and Big Shoulders Display have none.

```js
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
inr.format(12500000);                               // "₹1,25,00,000"
new Intl.NumberFormat("en-IN", { notation: "compact" }).format(12500000); // lakh/crore suffix, "1.3Cr" in Chromium
const when = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const rel = new Intl.RelativeTimeFormat("en", { numeric: "auto" }); rel.format(-1, "day"); // "yesterday"
```
Construct formatters once. Use `formatToParts` to style the currency symbol; never build the string by hand. Wrap in `<time datetime>`; keep amounts together with `white-space: nowrap`. Put the minus sign and currency where the locale does, and pair colour with a sign for losses.

## 10. Loading without layout shift

- WOFF2 only, self-hosted, subset by script (`@fontsource*` CSS already uses `unicode-range`). ₹ lives in the `latin-ext` file: import it, or the symbol arrives late or from another font.
- Preload at most the one or two files used above the fold: `<link rel="preload" as="font" type="font/woff2" crossorigin href="...">`. `crossorigin` is required even same-origin.
- `font-display: swap` with a metric-matched fallback. `optional` when the brand face is not essential (no swap, may not show on first visit).

Generate the fallback face from the real files (`npm i fontkit`):

```js
// fallback.mjs : node fallback.mjs web.woff2 Arial.ttf "Public Sans Fallback" Arial 400 sample.txt
import fs from "node:fs";
import * as fontkit from "fontkit";
const [web, fb, family, localName, wght = "400", sampleFile] = process.argv.slice(2);
const sample = sampleFile ? fs.readFileSync(sampleFile, "utf8")
  : "the quick brown fox jumps over the lazy dog while people read long reports about rain, trains and money. 0123456789";
const w = fontkit.openSync(web), b = fontkit.openSync(fb);
// a variable font's default instance is often not 400: measure the weight you set
const at = w.variationAxes?.wght ? w.getVariation({ wght: +wght }) : w;
const avg = f => f.layout(sample).advanceWidth / sample.length / f.unitsPerEm;
const adj = avg(at) / avg(b);
const pct = v => (100 * v / w.unitsPerEm / adj).toFixed(2) + "%";
console.log(`@font-face {
  font-family: "${family}";
  src: local("${localName}");
  size-adjust: ${(adj * 100).toFixed(2)}%;
  ascent-override: ${pct(w.ascent)};
  descent-override: ${pct(Math.abs(w.descent))};
  line-gap-override: ${pct(w.lineGap)};
}`);
```
Then `font-family: "Public Sans", "Public Sans Fallback", sans-serif`. Generate one per family and main weight; use Times New Roman as the serif base.

Measured in Chromium with fonts delayed 800ms (Public Sans body, Newsreader 600 heading, 390px and 1280px): CLS 0.01-0.02 without overrides, 0.0000 with them **when `sample.txt` held text from the page**. With a generic sample a narrow column still reflowed (0.022), so pass real copy and measure.

Limits: `size-adjust` needs Safari 17; `ascent-override`, `descent-override`, `line-gap-override` need Safari 27.3 (Chrome 87, Firefox 89; MDN compat data 8.1.14, 2026-12-27). Android usually has no Arial: add a second fallback face on `local("Roboto")` with its own numbers.

## 11. Readability settings

- Size in `rem` so the user's browser default applies; do not set `html { font-size: 62.5% }` or a px root.
- WCAG 1.4.12: no loss when users set line height 1.5, paragraph spacing 2x, letter spacing 0.12em, word spacing 0.16em. Do not give text containers fixed heights.
- Body weight 400+, never thin grey. Left-aligned (`start`); justify only with hyphenation, a wide measure and a screenshot check.
- `font-synthesis: none` hides missing files as regular text; load real italics and bold first.

## 12. Licences

| Licence | Self-host | Modify or subset | Notes |
|---|---|---|---|
| OFL 1.1 | yes | yes | keep the copyright and licence text with the files; cannot sell the font on its own; derivatives stay OFL |
| Apache 2.0 | yes | yes | include licence and NOTICE; state changes |
| Commercial / foundry | only with a **web** licence | often forbidden | a desktop licence does not cover `@font-face`; app and e-book use are usually separate; check traffic limits |
| "Free for personal use", system fonts (San Francisco, Segoe) | no | no | use system fonts only via `font-family`, never copy the files |

Reserved Font Names: subsetting and most WOFF2 conversion count as modification under OFL, so a font with an RFN then needs a different name unless the data is unchanged apart from WOFF compression or the author permits it (https://openfontlicense.org/ofl-faq/ 2.2, 2.6, 5, 2026-12-27). Fontsource files are pre-subset; check the family's `LICENSE` for an RFN before subsetting further.
