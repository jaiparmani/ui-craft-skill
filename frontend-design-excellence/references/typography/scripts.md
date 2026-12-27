# Multilingual layout

Latin typography: `typography/typography.md`. Measurements here: Chromium and WebKit via Playwright, macOS, 2026-12-27; Firefox and device browsers not tested. Have a native reader check real copy.

## Contents
1. Set up language and fonts
2. Hindi and Devanagari
3. Splitting and truncating text
4. Other Indic scripts
5. Arabic and Hebrew (RTL)
6. Chinese, Japanese, Korean
7. Text expansion

## 1. Set up language and fonts

`lang` drives shaping, hyphenation, line breaking, screen reader voice and Han glyph shapes. Set it on `<html>` and on every run in another language; set `dir="rtl"` in HTML, not CSS.

```css
:root { --font: "Public Sans", "Public Sans Fallback", system-ui, sans-serif; --lh: 1.55; }
:lang(hi), :lang(mr), :lang(ne) { --font: "Public Sans", "Mukta", "Noto Sans Devanagari", sans-serif; --lh: 1.7; }
:lang(ar), :lang(fa), :lang(ur) { --font: "Noto Sans Arabic", sans-serif; --lh: 1.7; }
:lang(ja) { --font: system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif; --lh: 1.75; }
body, :lang(hi), :lang(mr), :lang(ne), :lang(ar), :lang(fa), :lang(ur), :lang(ja) { font-family: var(--font); line-height: var(--lh); }
:lang(hi), :lang(mr), :lang(ne), :lang(ar), :lang(fa), :lang(ur) { letter-spacing: 0; text-transform: none; font-style: normal; }
```
The Latin face goes first so Latin letters and digits use it; the script face catches the rest. `unicode-range` (already in Fontsource CSS) downloads a script's file only when the page contains it. Urdu is normally set in Nastaliq (`Noto Nastaliq Urdu`), which needs far more line height (about 2 to 2.5; test).

## 2. Hindi and Devanagari

Letters hang from the headline (shirorekha); vowel signs and marks stack above and below (ऊँ, र्कि, कृ, पूँ).

**Line height.** Ink of stacked forms measured about 1.18em (Noto Sans, Mukta, Tiro). Under `overflow: hidden` with two lines at 36px:

| line-height | Result |
|---|---|
| 1.0 | matras cut in all three; lines collide |
| 1.2 | top marks cut in Noto and Tiro |
| 1.35 | just fits, marks touch the box edge |
| 1.5 to 1.7 | clean |

Use **1.6-1.8 for body, 1.35-1.5 for headings**, never below 1.35 in clipped boxes, buttons or inputs. `line-height: normal` varies widely (Noto 1.31, Tiro 1.33, Mukta 1.66), so set it explicitly. Prefer `min-height` plus padding to fixed control heights.

**Never:**
- letter-spacing: it breaks the headline into pieces and separates clusters (seen in both engines). Remove Latin eyebrow and heading tracking under `:lang(hi)`.
- all caps: the script has no case. Carry label hierarchy with weight, size or colour.
- synthetic italic or unloaded bold.
- splitting by character (section 3).
- `text-box` cap/alphabetic trim.

**Size.** Devanagari reads smaller than Latin at the same size. Body 16px minimum, 17-18px comfortable; nothing under 13px. Compare side by side and adjust with `size-adjust` on the Devanagari `@font-face` rather than per element.

**Weight.** Match by eye on a mixed line: the same number can look heavier or lighter across families. Load Devanagari at every weight used, or the browser fakes bold and fills counters. Use a family with both scripts (Mukta, Hind, Anek, Noto) when headings mix languages.

| Font (OFL, Fontsource) | Weights | Suits |
|---|---|---|
| `mukta` | 200-800 static | UI and body |
| `hind` | 300-700 static | compact UI |
| `noto-sans-devanagari` | variable, wdth 62.5-100 | safest coverage, tight columns |
| `anek-devanagari` | variable, wdth 75-125 | expressive headlines across Indian scripts |
| `baloo-2` | variable 400-800 | friendly, display |
| `tiro-devanagari-hindi` | 400 plus italic | long reading, literary; no bold |

`tiro-devanagari-marathi` and `-sanskrit` carry those languages' letterform preferences; always set the right `lang`.

**Numerals and money.** Modern Hindi interfaces usually use 0-9; Devanagari digits are a choice to confirm. Grouping is Indian either way.

```js
new Intl.NumberFormat("hi-IN").format(1234567.5);          // "12,34,567.5"
new Intl.NumberFormat("hi-IN-u-nu-deva").format(1234567.5); // "१२,३४,५६७.५"
new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(12500000); // "₹1,25,00,000.00"
```
Accept both digit sets in inputs or reject with a clear message. ₹ is in the Latin-ext or Devanagari file, not basic Latin.

**Mixed Hindi-English lines** are normal. Give the container the Hindi line height even when only part is Hindi, so lines do not jump; align icons and badges to the baseline or centre of the box, not to Latin cap height; do not uppercase the line (it changes only the English words). Mark long English runs `lang="en"` for screen readers.

## 3. Splitting and truncating text

`str.slice`, `[...str]` and per-letter spans separate vowel signs from consonants (dotted circles, wrong order) and unjoin Arabic.

```js
const graphemes = (s, lang) => Array.from(new Intl.Segmenter(lang, { granularity: "grapheme" }).segment(s), x => x.segment);
graphemes("हिन्दी", "hi");    // ["हि", "न्दी"]
graphemes("क्षत्रिय", "hi");   // ["क्ष", "त्रि", "य"]  (older engines may split after the virama)
const truncate = (s, n, lang) => { const g = graphemes(s, lang); return g.length > n ? g.slice(0, n).join("") + "…" : s; };
```
Widely available (Chrome 87, Safari 14.1, Firefox 125; web-features 3.51.0, 2026-12-27). Prefer CSS `text-overflow: ellipsis` or `-webkit-line-clamp`, with the full text reachable. For animation:

- Devanagari: animate by **word**; graphemes only if the effect needs it, then check that the headline still joins.
- Arabic script: animate by **word or line only**. Each span gets isolated letter forms. Reveal with a clip-path wipe from the right.
- Keep the whole string for assistive technology: `aria-label` on the heading, `aria-hidden` on the spans.
- Masks need the descender and matra padding in `typography/typography.md` §6, larger here (`.3em` top and bottom).

## 4. Other Indic scripts

Bengali and Gurmukhi have headlines and behave much like Devanagari. Tamil, Telugu, Kannada, Malayalam and Odia have none, run wide (Tamil, Malayalam) and Telugu/Kannada stack deep below. Start at line height 1.7, allow 30%+ more width, no tracking, and use `noto-sans-<script>` or the matching `anek-<script>`. Test each script; do not extrapolate from Hindi.

## 5. Arabic and Hebrew (RTL)

```css
.card { margin-inline-start: 1rem; padding-inline: 1rem 2rem; border-inline-start: 4px solid; text-align: start; }
.badge { position: absolute; inset-inline-end: .5rem; }
[dir="rtl"] .icon-directional { scale: -1 1; }
```
Use logical properties everywhere. Flex and grid rows reverse by themselves; absolute `left/right`, `translateX`, gradients, shadows, slide-in direction, carousels and canvas drawing do not.

**Bidi isolation.** Wrap every inserted name, number, code or URL: `<bdi>{name}</bdi>`; `dir="auto"` on user text and inputs; `dir="ltr"` on phone numbers, email, code. In plain strings use U+2068 ... U+2069.

| Mirror | Do not mirror |
|---|---|
| back and forward arrows, chevrons, breadcrumbs | media play, rewind, timeline of audio or video |
| progress bars, sliders, step indicators | clocks, check marks, logos, photos |
| reply, send, undo, list bullets | symmetric icons, physical objects (cup, camera), numbers |

**Joined letters.** Never split by letter. Letter-spacing kept the joins in Chromium but **broke them in WebKit**; set it to 0. No italics, no caps. To stretch a heading, choose a wider font or size rather than tracking.

**Line height.** Fully vocalised text (harakat) in Noto Sans Arabic measured about 1.42em of ink: cut at 1.2 and 1.35, marks near the edge at 1.5, safe at **1.7**. Unvocalised body: 1.6. `line-height: normal` is about 2.1 for that font, so fixed-height controls need checking. Body 17-18px.

**Numerals** follow locale, not direction: with current ICU `ar-EG` and `ar-SA` give Arabic-Indic digits, `ar` and `ar-AE` give 0-9, `fa-IR` gives Persian digits, `he` 0-9. Choose with `-u-nu-arab` or `-u-nu-latn`. Whether chart time axes run right to left varies by audience and product: ask.

Fonts: `noto-sans-arabic`, `ibm-plex-sans-arabic`; Hebrew: `noto-sans-hebrew` (all OFL on Fontsource).

## 6. Chinese, Japanese, Korean

- **Line breaking.** `line-break: strict` for Japanese punctuation rules; `word-break: keep-all` for Korean (breaks at spaces) with `overflow-wrap: anywhere` for long strings. `word-break: auto-phrase` for Japanese headings is Chromium only (119); otherwise insert `<wbr>` with BudouX.
- **Measure** 25-40 full-width characters (`max-width: 35ic`; CJK has about half as many characters per line as Latin). Line height 1.7-1.9 body.
- **No italics** (fake slant). Emphasise with weight, colour, or `text-emphasis`.
- **Spacing** between CJK and Latin: `text-autospace: normal` (Chrome 140, Safari 18.4, Firefox 145; MDN compat data 8.1.14, 2026-12-27). Do not type spaces by hand.
- **Han unification:** the same code point draws differently in `zh-Hans`, `zh-Hant`, `ja`, `ko`. Wrong `lang` gives the wrong shapes.
- **File size:** a full CJK family is megabytes per weight. Use system fonts for body; if a web font carries the identity, load one or two weights with `unicode-range` slices (Fontsource `noto-sans-jp` and similar do this) and `font-display: swap`. Never subset to today's copy when content is dynamic.
- Avoid weights under 300 and heavy bold at small sizes: dense characters fill in.

## 7. Text expansion

Plan for translated strings to grow: paragraphs often 30% or more, and labels under 10 characters 200-300% (IBM figures quoted at https://www.w3.org/International/articles/article-text-size, 2026-12-27); CJK often shrinks in width but needs height. So: no fixed widths on buttons, tabs or table headers; `min-width` not `width`; let labels wrap; `hyphens: auto` with correct `lang`; never concatenate fragments (use ICU MessageFormat for plurals and gender). Before shipping, pseudo-localise:

```js
const pseudo = s => "[" + s.replace(/[aeiou]/g, m => m + m) + " ~~~]"; // UI strings only, not markup
```
Screenshot at 320px in each shipped language, including errors, empty states and the longest button.
