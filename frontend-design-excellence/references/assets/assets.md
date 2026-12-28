# Assets: images, icons, 3D, video

## Contents
1. Which visual
2. Photography direction
3. Image model prompts
4. No image tools
5. SVG illustration
6. Custom and open icons
7. 3D models and textures
8. Video backgrounds
9. Responsive images and cut-outs
10. Compression budgets
11. Licensing and credits
12. No broken URLs

## 1. Which visual

Ask what the reader must believe or understand at this point.

| Need | Use | Not |
|---|---|---|
| "This is a real thing, place or person" | photograph of the actual one | stock stand-in, generated likeness |
| "This is what I would get" | product photo, real screenshot, accurate 3D render | idealised mock with features that do not exist |
| "This is how it works" | diagram with real labels | isometric people around servers |
| "This feels like something" (editorial idea, empty state) | illustration in one house style | mixed packs |
| Words or a number carry it | type | a picture added to fill space |
| Nothing | nothing | gradient blob |

Real assets from the user first. Ask what exists (product shots, team, packaging, screenshots, logo files) before sourcing or making anything. One strong image beats six thumbnails.

## 2. Photography direction

Write the brief with these fields; it serves a photographer and an image model alike.

| Field | Decide |
|---|---|
| Purpose and slot | hero, card, detail; aspect ratios needed (16:9, 4:5, 1:1); where text will sit |
| Subject and action | which object or person, doing what |
| Light | source, direction, hardness, colour temperature ("one window from camera left, late afternoon, soft") |
| Lens and distance | 35mm context, 50-85mm natural product and portrait, 100mm macro detail; aperture for depth |
| Camera height and angle | eye level, 3/4, top-down (flat lay) |
| Surface and background | a named material from the subject's world |
| Colour | 2-3 colours that agree with the interface palette |
| Crop | full product with margin, or deliberate crop; negative space on which side |
| Honesty | real size, real colour, real contents |

**Series consistency:** fix light direction, lens, camera height, surface, horizon line and product scale; write them once as a "set bible" and vary only subject and prop. Shoot or generate a contact sheet and remove the outlier. Colour-correct together. Leave margin so 16:9 and 4:5 come from one frame; record a focal point per image.

## 3. Image model prompts

Order: use and ratio, subject, material detail, setting and surface, light, lens and viewpoint, colour, composition and empty space, exclusions. Describe what a camera would see; adjectives such as "stunning, premium, 8k" add nothing.

Strong (product):
> Product photograph, 4:5. A 250g kraft paper coffee bag with a folded top and a blank cream label, standing on a worn teak counter with a few spilled beans at its base. One soft window light from camera left, gentle shadow falling right. 70mm, slightly above label height, shallow depth with the bag fully sharp. Warm browns and muted green wall. Upper third empty. No text, no logos, no people.

Strong (editorial):
> Documentary photograph, 16:9. A tailor's work table seen from directly above: brass shears, a measuring tape curling off the edge, chalk marks on indigo cotton. Overcast daylight from the top of frame, soft short shadows. Sharp throughout. Left 40 percent is plain cloth for a headline. No hands, no lettering, no brand names.

Weak:
> Beautiful modern coffee, aesthetic, cinematic lighting, high quality, trending.

It names no object, surface, light direction, viewpoint or space, so each result differs and looks like stock.

**Keep a set consistent:** reuse the identical style block verbatim and change one subject line; use reference image or seed if the tool offers it; generate the whole set in one session and model version; record model, prompt, date per file. Never expect a model to reproduce a real product exactly: composite the real product photo into a generated scene, or photograph it.

**Text and hands:** check every image at 100%. Ask for no lettering and set type in HTML; keep hands out unless they are the subject, then count fingers and check grip and contact shadows. Also check reflections, repeated objects, clasps, cables and spokes. Regenerate rather than hide faults with blur.

**Disclosure and honesty:** never present a generated image as a real person, event, customer, premises or product result. Label it where a reader could be misled ("Illustration, generated"). In the EU, AI Act Article 50 transparency duties (including deepfake disclosure by deployers) apply from 2 August 2026; only machine-readable marking by systems already on the market had until 2 December 2026 (https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act, checked 2026-12-27; check with counsel). Do not strip provenance metadata (C2PA) deliberately. In the US, copyrightability of AI output depends on human authorship (Copyright Office, 29 January 2025: prompts alone do not qualify, https://www.copyright.gov/newsnet/2025/1060.html), so do not promise exclusive rights.

## 4. No image tools

Draw what is geometric or systematic; do not imitate what is photographic.

| Draw well in code | Do not fake |
|---|---|
| diagrams, charts, maps of schematic type | photographs of people, food, places |
| typographic posters, patterns, labels, tickets, packaging dielines | real products, logos of others |
| UI shown as real HTML with plausible data marked as sample | screenshots of software that does not exist, shown as real |
| canvas or CSS generative texture tied to data | testimonials, faces, avatars of invented customers |
| 3D stills of simple hard-surface objects (three.js, rendered once to AVIF) | organic forms, cloth, hair, hands |

Where a photo belongs and none exists, build the layout with an honest placeholder: a flat tinted block with the correct aspect ratio and a caption naming the shot ("Photo: counter at opening time, 4:5"), and list it in the report. A layout that only works with the missing photo is not finished.

## 5. SVG illustration

- Fix a small kit first: 3-5 colours from tokens, one stroke width per size, one corner rule, one light direction, one perspective (flat, or isometric, not both).
- Build from large shapes; 3 values (light, mid, dark) before detail. Silhouette must read at thumbnail size.
- Break mechanical regularity deliberately: unequal spacing, one rotated element, real proportions from a reference.
- Faces and people are where code illustration fails; prefer objects and hands-free scenes.
- `viewBox` without fixed size, `vector-effect="non-scaling-stroke"` where lines must keep weight, `<use>` for repeats, CSS variables for fills so themes work. Informative: `role="img"` with `<title>`; decorative: `aria-hidden="true"`.
- Run `npx svgo file.svg` and then look at the result; keep `viewBox`.

## 6. Custom and open icons

Custom icons on a 24 grid: 2px live-area margin (draw inside 20x20); stroke 1.5 or 2, one value for the set; round or square caps, one choice; radius 2; align strokes to whole or half pixels for the width (1.5 and 1 on .5 offsets where needed); optical keylines of about 20 circle, 18 square, 20x16 rectangle; same angle family (45 degrees). Test at 16, 20, 24 beside their labels. Use `stroke="currentColor"`, `fill="none"`.

Prefer one open set over hand-drawing; add missing glyphs to match its grid.

| Set | Licence (LICENSE file read 2026-12-27) | Character |
|---|---|---|
| Lucide | ISC, plus MIT for Feather-derived icons | even 2px line |
| Phosphor | MIT | six weights |
| Tabler | MIT | very large line set |
| Heroicons | MIT | small, 16/20/24 |
| Material Symbols | Apache 2.0 | variable fill, weight, grade, size |
| Octicons | MIT | dense developer UI |
| Simple Icons | CC0 artwork | brand marks; trademarks still apply |
| Remix Icon | Remix Icon License v1.0, January 2026 (https://github.com/Remix-Design/RemixIcon/blob/master/License) | not Apache/MIT; no logo use or resale as icons |

## 7. 3D models and textures

| Source | Licence (checked 2026-12-27) |
|---|---|
| Poly Haven (HDRIs, textures, models) | CC0; site text, logos, renders are not, and the API has its own terms. https://polyhaven.com/license |
| ambientCG (materials, HDRIs, models) | CC0, including preview renders. https://docs.ambientcg.com/license/ |
| Khronos glTF Sample Assets | per model; read each folder's licence |
| Sketchfab and marketplaces | per asset; CC BY needs credit, "editorial" or NC excludes commercial use |

Check the page of the exact asset, then record it in `ASSETS.md`.

```sh
npm i -D @gltf-transform/cli          # 4.5.1 used here
npx gltf-transform inspect in.glb     # triangles, texture sizes, draw calls
npx gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 1024
```
Ran here. The loader needs `MeshoptDecoder`. WebP shrinks download, not GPU memory; KTX2 (`--texture-compress ktx2`, or the `etc1s` colour / `uastc` normal commands) does both, needs KTX-Software 4.4.0+ installed and `KTX2Loader` with the Basis transcoder. Not run here. Budgets to start: under 2 MB and 100k triangles for a web hero; textures 1024, 2048 only for a close-up. Always ship a poster image and a non-WebGL path.

## 8. Video backgrounds

Use only when motion is the subject. 6-12s loop, no sound, no text baked in. Ran with ffmpeg 9.0.2 on a generated 1080p clip:

```sh
ffmpeg -i src.mp4 -an -vf "scale=1280:-2,fps=24" -c:v libsvtav1 -crf 40 -preset 6 -pix_fmt yuv420p -movflags +faststart bg-av1.mp4
ffmpeg -i src.mp4 -an -vf "scale=1280:-2,fps=24" -c:v libx265 -crf 30 -tag:v hvc1 -pix_fmt yuv420p -movflags +faststart bg-hevc.mp4
ffmpeg -i src.mp4 -an -vf "scale=1280:-2,fps=24" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -movflags +faststart bg-h264.mp4
ffmpeg -ss 0 -i bg-h264.mp4 -frames:v 1 -q:v 4 poster.jpg
ffmpeg -i src.mp4 -an -vf "crop=ih*9/16:ih,scale=720:-2,fps=24" -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart bg-portrait.mp4
# 6s source to a 5s seamless loop: cross-fade the tail into the head
ffmpeg -i src.mp4 -filter_complex "[0:v]split[a][b];[a]trim=1:6,setpts=PTS-STARTPTS[m];[b]trim=0:1,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=1:offset=4,format=yuv420p" -an -c:v libx264 -crf 26 loop.mp4
```
Sizes on the synthetic clip (AV1 358 KB, HEVC 473, H.264 689, VP9 at CRF 36 926) show only that order can differ by footage; compare your own at matched quality. Target under 2-3 MB desktop, 1 MB mobile.

```html
<video muted loop playsinline preload="none" poster="poster.jpg" aria-hidden="true">
  <source src="bg-av1.mp4" type='video/mp4; codecs="av01.0.05M.08"'>
  <source src="bg-hevc.mp4" type='video/mp4; codecs="hvc1"'>
  <source src="bg-h264.mp4" type="video/mp4">
</video>
<button type="button" id="vt">Pause background</button>
<script>
  const v = document.querySelector("video"), t = document.getElementById("vt");
  const set = on => { on ? v.play().catch(() => set(false)) : v.pause(); t.textContent = on ? "Pause background" : "Play background"; };
  const lite = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
  set(!lite); t.onclick = () => set(v.paused);
</script>
```
Safari plays AV1 only on devices with hardware decode, and HEVC is patchy outside Apple (https://caniuse.com/av1, https://caniuse.com/hevc, 2026-12-27), so H.264 stays last. Autoplaying motion over 5s needs a pause control (WCAG 2.2.2). If the video is the largest element, preload the poster.

## 9. Responsive images and cut-outs

```html
<link rel="preload" as="image" imagesrcset="hero-800.avif 800w, hero-1600.avif 1600w" imagesizes="100vw" type="image/avif" media="(min-width: 700px)">
<picture>
  <source media="(max-width: 699px)" type="image/avif" srcset="tall-480.avif 480w, tall-960.avif 960w" sizes="100vw">
  <source type="image/avif" srcset="hero-800.avif 800w, hero-1600.avif 1600w" sizes="100vw">
  <source type="image/webp" srcset="hero-800.webp 800w, hero-1600.webp 1600w" sizes="100vw">
  <img src="hero-1200.jpg" width="1600" height="900" alt="..." fetchpriority="high">
</picture>
```
```css
picture img { inline-size: 100%; block-size: 70svh; object-fit: cover; object-position: var(--focal, 50% 40%); }
```
- `sizes` must match the laid-out width (`(min-width: 900px) 33vw, 100vw`); wrong `sizes` silently downloads the wrong file.
- LCP image: in the HTML (not a CSS background or JS), `fetchpriority="high"`, never `loading="lazy"`. Everything below: `loading="lazy"`, and then `sizes="auto, 100vw"` is possible (Chrome 126, Firefox 150, partial Safari 27; https://github.com/mdn/browser-compat-data).
- Always `width` and `height`. Art direction (different crop) uses `media`; `object-position` carries a per-image focal point.

Encode with sharp (ran here):

```js
import sharp from "sharp";
for (const w of [480, 800, 1200, 1600]) {
  const base = sharp("src.jpg").rotate().resize({ width: w, withoutEnlargement: true });
  await base.clone().avif({ quality: 50 }).toFile(`hero-${w}.avif`);
  await base.clone().webp({ quality: 74 }).toFile(`hero-${w}.webp`);
  await base.clone().jpeg({ quality: 76, mozjpeg: true }).toFile(`hero-${w}.jpg`);
}
```
`withoutEnlargement` means a small source yields files narrower than their names; write `srcset` descriptors from real widths.

**Cut-outs:** WebP or AVIF with alpha, PNG only as source. Inspect the edge on both light and dark for halos; decontaminate fringe colour. A cut-out floats without a shadow. Ground it with a tight contact shadow plus a soft cast one, matching the photo's light direction:

```css
.product { position: relative; isolation: isolate; }
.product::after { content: ""; position: absolute; z-index: -1; inset: auto 12% -2% 12%; block-size: 6%;
  background: radial-gradient(closest-side, rgb(30 20 10 / .45), transparent); }
.product img { display: block; filter: drop-shadow(6px 14px 18px rgb(30 20 10 / .18)); }
```
`drop-shadow` follows the alpha; `box-shadow` draws a rectangle. Do not animate a large filtered image.

## 10. Compression budgets (starting points, judge by eye)

| Asset | Target |
|---|---|
| Hero image, desktop / phone | under 200 KB / 100 KB |
| Card image | 20-60 KB |
| Whole first view, images | under 500 KB |
| SVG illustration | under 30 KB |
| Icon | under 1 KB |

## 11. Licensing and credits

| Source | Allows | Excludes |
|---|---|---|
| Unsplash | free commercial use, no required credit | selling unmodified copies, building a competing service. https://unsplash.com/license |
| Pexels | free use and edits, credit optional | unaltered resale, showing people badly, implying endorsement, use as a trademark, re-uploading to stock sites. https://www.pexels.com/license/ |
| Paid stock | what the tier says | often print runs, templates, merchandise; read it |
| CC BY / BY-SA | commercial use with credit / same licence for adaptations | missing credit |
| CC NC, ND | NC: non-commercial only; ND: no adaptations (cropping can be a problem) | most product sites |

(CC list: https://creativecommons.org/share-your-work/cclicenses/, checked 2026-12-27.) A copyright licence does not give: **model release** (identifiable people), property release, or trademark permission. No "found on the web" images, no hotlinking.

Ship `ASSETS.md` beside the code:

```md
| File | What | Source URL | Author | Licence | Downloaded or generated | Changes | Credit shown |
|---|---|---|---|---|---|---|---|
| public/img/counter.jpg | hero photo | <asset page> | <name> | Unsplash License | YYYY-MM-DD | cropped, AVIF | not required |
| public/img/beans.avif | generated still | n/a | <model, version> | provider terms <URL> | YYYY-MM-DD | composited | "Generated image" |
```
Keep prompts with generated files. Unknown provenance means remove the asset.

## 12. No broken URLs

Never invent an image URL or stock photo ID. Download, commit locally, then check the built site, including lazy images and CSS backgrounds:

```js
// check-assets.mjs : node check-assets.mjs http://localhost:3000/ /about
// playwright resolved from FDE_PLAYWRIGHT or the current directory
import { createRequire } from "node:module";
const { chromium } = createRequire((process.env.FDE_PLAYWRIGHT || process.cwd()) + "/x.js")("playwright");
const [origin, ...paths] = process.argv.slice(2);
const browser = await chromium.launch();
let bad = 0;
for (const path of ["", ...paths]) for (const width of [390, 1440]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  const fail = msg => { bad++; console.log(width, path || "/", msg); };
  page.on("response", r => r.status() >= 400 && fail(`${r.status()} ${r.url()}`));
  page.on("requestfailed", r => r.failure()?.errorText !== "net::ERR_ABORTED" && fail(`failed ${r.url()}`));
  await page.goto(new URL(path, origin).href, { waitUntil: "load" });
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) { await page.mouse.wheel(0, 600); await page.waitForTimeout(120); }
  await page.waitForTimeout(800);
  const broken = await page.evaluate(() => [...document.images]
    .filter(i => i.checkVisibility() && i.complete && !i.naturalWidth).map(i => i.currentSrc || i.src || "(empty src)"));
  broken.forEach(u => fail(`broken image ${u}`));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} problem(s)` : "all assets loaded");
process.exit(bad ? 1 : 0);
```
It covers only the pages and widths given: also click through menus and states that load images, and open credit and licence links.
