# Metal, paper, fabric and controls

Making 2D surfaces feel made of something, in CSS, SVG and canvas. Glass: `glass.md`. Real 3D: `references/three-dimensional/objects.md`.

## Contents
1. Rules of light · 2. Which materials suit · 3. Metal · 4. Paper and print · 5. Fabric and leather · 6. Enamel, ceramic, plastic · 7. Light-emitting displays · 8. Controls you can feel · 9. Texture craft · 10. Check

## 1. Rules of light

1. **One lamp per screen.** Store its angle once (`--lamp`) and derive every highlight and shadow from it.
2. **An edge is two lines**: light where it faces the lamp, dark where it turns away. A single 1px border is a drawing of a box.
3. **Shadows are the ground's colour, darker**, tight at contact and wide with height. Never one grey blur for everything.
4. **Height has a meaning**: page 0, control 1, held object 2, dialog 3. Same height, same shadow.
5. **Texture is quiet.** At arm's length you should feel it, not see it. If a screenshot at 50% still shows it, halve it.
6. **Material changes behaviour.** Paper folds and slides, metal clicks, rubber gives, fabric lags. A texture on a normal web button is a costume.

## 2. Which materials suit

Take the material from the subject's real world (`references/foundations/brief.md`). One leading material, one supporting, one accent. Reading surfaces stay plain: texture sits at edges, controls and empty space, and body text keeps its contrast against the texture's *lightest and darkest* points.

## 3. Metal

What the eye uses: sharp alternation of light and dark, stretched along the finish. A soft two-stop grey gradient is plastic.

```css
/* surfaces.css */
.metal-turned { border-radius: 50%; background:                                       /* turned face: a bow-tie highlight around the centre */
    radial-gradient(closest-side, #0000 96%, #0006 98%, #fff6 100%),
    repeating-radial-gradient(circle, #ffffff12 0 .6px, #0000 .6px 1.8px),
    conic-gradient(from var(--turn, 20deg), #6f7478, #f2f4f5 9%, #8b9094 20%, #575c60 31%, #a9aeb1 43%, #6f7478 50%, #f2f4f5 59%, #8b9094 70%, #575c60 81%, #a9aeb1 93%, #6f7478); }
.metal-brushed { background: repeating-linear-gradient(90deg, #ffffff10 0 1px, #0000000c 1px 2px, #0000 2px 5px), linear-gradient(180deg, #d9dcdd, #a4a9ac 38%, #c6cacc 52%, #888d91); }
.engraved { color: #3a3f42; text-shadow: 0 1px 0 #ffffff8c; }                         /* cut into the metal: lit lower lip */
```

- When a knob turns, **the highlight stays with the lamp and the mark turns**. Rotate the pointer, not the face.
- Gold is not yellow: `#8a6a2f` in shadow, `#d9b366` in the middle, `#fff3d0` in the light, in narrow bands.
- Engraved small text needs real contrast in its fill; the lip does not count for WCAG.

## 4. Paper and print

- Paper is slightly warm or cool, never `#fff` with noise. Fibre at 2 to 4%, a barely lighter centre. Two sheets differ in tint, not only by shadow.
- Edges: cut (straight), torn (SVG path, short irregular steps, lighter inner fibre), folded (two tones with one sharp line).
- Print: ink darkens paper, so use `mix-blend-mode: multiply` on the *decorative* layers. Misregistration of 1 to 2px between two spot colours, halftone by `radial-gradient` dots with a hard edge.
- A curl or fold needs the back of the sheet, a moving shadow below and a highlight at the bend. If it cannot have all three, slide the sheet instead.

## 5. Fabric and leather

- Weave: two crossing `repeating-linear-gradient`s, 3 to 4px pitch, low contrast, plus a large soft light. Knit is rows of small V shapes in an SVG pattern.
- Leather: grain by blurred turbulence used as a **height**, lit with `feDiffuseLighting`, never colour noise.
- Seams explain construction: stitches follow edges at a constant distance, turn corners and stop somewhere. A dashed border with a radius is not stitching.

```html
<!-- leather.svg: rasterise once and tile it; do not run live over large areas -->
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".085" numOctaves="3" seed="4" stitchTiles="stitch"/><feGaussianBlur stdDeviation=".5"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0"/><feDiffuseLighting surfaceScale="5" lighting-color="#8f5c3c"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting></filter><rect width="240" height="240" filter="url(#g)"/></svg>
```

## 6. Enamel, ceramic, plastic

- Glossy: body colour plus **one** hard-edged reflection of a window or lamp, placed off centre and bent with the form. A blurred white blob in the middle is the 2008 button.
- Matte: broad soft gradient of the same hue, lighter by 6 to 10% toward the lamp, with a thin lighter rim.
- Moulded plastic shows a parting line and rounded inner corners. Inner radius = outer radius minus wall thickness.

## 7. Light-emitting displays

- Segments, dots or phosphor are light *behind* something: unlit segments remain faintly visible (4 to 8%), and lit ones spill a little on the bezel.
- Glow belongs to emitters only. Glowing text on ordinary buttons is the neon cliché.
- Persistence: a changed segment fades out in 80 to 120ms and lights instantly.
- Real value as text for screen readers; the drawn display is `aria-hidden`.

## 8. Controls you can feel

- **Travel, stop, click.** Pressing moves 1 to 3px along the light, the shadow shrinks by the same amount, the label moves with the cap. Down in about 60ms, up in 160 to 220ms.
- **Detents**: values pull toward steps and pass with a small jump. `navigator.vibrate(8)` where it exists (no iOS Safari), sound only if the user turned it on.
- **Drag feels like weight**: heavy objects lag and settle once, light ones follow exactly. Weight never delays the *value*, only the picture.
- Build on native controls. A knob is an `<input type="range">` with the drawing over it: keyboard, screen reader and form behaviour come free.

```html
<!-- knob.html -->
<label class="knob" style="--v:.4"><span>Tone</span><input type="range" min="0" max="1" step="0.01" value="0.4"><i class="metal-turned"><b></b></i><output>40</output></label>
<style>
.knob{position:relative;display:inline-grid;justify-items:center;gap:8px;touch-action:none;user-select:none;color:#1c2022;font:500 14px/1 system-ui}
.knob i{grid-row:2;grid-column:1;width:88px;height:88px;position:relative;box-shadow:0 2px 2px #0006,0 14px 18px -8px #0009}
.knob b{position:absolute;inset:0;rotate:calc(-135deg + var(--v)*270deg)} .knob b::after{content:"";position:absolute;left:calc(50% - 2px);top:7px;width:4px;height:20px;border-radius:2px;background:#d2401e;box-shadow:0 0 0 1px #0005}
.knob input{grid-row:2;grid-column:1;width:88px;height:88px;margin:0;opacity:0;cursor:ns-resize;z-index:1;touch-action:none}
.knob input:focus-visible+i{outline:3px solid #0a5ad0;outline-offset:5px}
</style>
<script type="module">
for (const k of document.querySelectorAll('.knob')) {
  const input = k.querySelector('input'), out = k.querySelector('output'); let from = null;
  const show = () => { k.style.setProperty('--v', input.value); out.value = Math.round(input.value * 100); };
  input.addEventListener('input', show);
  input.addEventListener('pointerdown', (e) => { e.preventDefault(); input.focus(); input.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, v: +input.value }; });
  input.addEventListener('pointermove', (e) => { if (!from) return; const d = (from.y - e.clientY) + (e.clientX - from.x);          // up or right increases
    input.value = from.v + d / (e.shiftKey ? 900 : 220); input.dispatchEvent(new Event('input', { bubbles: true })); });
  for (const n of ['pointerup', 'pointercancel']) input.addEventListener(n, () => { if (from) { from = null; input.dispatchEvent(new Event('change', { bubbles: true })); } });
  show();
}
</script>
```

## 9. Texture craft

- Generate at 1x and 2x, tile at 200 to 400px, and look at 3 x 3 tiles for a visible repeat.
- `feTurbulence` over a full page repaints slowly. Render it once to a small image (`background-image: url("data:image/svg+xml,…")` is cached as a raster in most cases) or ship a WebP.
- Noise is monochrome and centred on the surface colour. Coloured noise looks like a camera error.
- Dark mode is a different lamp, not inverted colours: less light, same objects, highlights shrink more than shadows.
- Forced colours drop backgrounds and shadows. Every control still needs a border or outline there.

## 10. Check

Grey-scale the screenshot: can you still tell what is raised, pressed and flat? Do all highlights agree on the lamp? Does the material change how something **behaves**, or only how it looks? Does everything still read with textures switched off?
