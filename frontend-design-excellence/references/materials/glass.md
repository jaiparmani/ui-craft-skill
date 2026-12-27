# Glass

Engineering for transparent and refracting surfaces: which technique, how to keep text readable on any backdrop, and how to fall back. The look and when to choose it: `references/art-direction/styles-material.md` §8 to §10.

## Contents
1. Choose the technique · 2. Readable on any backdrop · 3. The CSS pane · 4. Real refraction in WebGL · 5. Glass in a 3D scene · 6. Light and shadow · 7. Cost · 8. Fallbacks · 9. Check

## 1. Choose the technique

| You need | Technique | Runs in |
|---|---|---|
| A layer that keeps a sense of place | `backdrop-filter` blur (section 3) | All current engines |
| Bend at the rim over live HTML | SVG displacement in `backdrop-filter`, code in `styles-material.md` §9 | Chromium only; treat as an enhancement |
| Bend over your own picture, video or map | WebGL pane that samples it (section 4) | WebGL2 |
| Panes that refract other panes and their text | WebGL compositor (end of section 4) | WebGL2, desktop class |
| A glass object that turns | `MeshPhysicalMaterial` transmission (section 5) | WebGL2 |
| iOS, macOS | The system material, never an imitation | `references/platforms/` |

A browser gives JavaScript no access to the pixels of HTML behind an element. So WebGL glass works only over content **you** draw. Plan the scene for that at the start; it cannot be added later.

## 2. Readable on any backdrop

The usual advice ("raise the tint until it passes") fails when the backdrop changes. Instead **squeeze the backdrop's brightness into a known band**, then choose ink for the end of that band.

`contrast(c)` maps 0..1 to `.5 ± .5c`, and `brightness(b)` multiplies. So `contrast(.4) brightness(.45)` turns *any* backdrop into sRGB .135 to .315, and white text on it has at least 8:1, whatever is behind.

```css
/* pane.css */
.pane-dark  { color: #fff;    -webkit-backdrop-filter: blur(18px) saturate(1.8) contrast(.4) brightness(.45); backdrop-filter: blur(18px) saturate(1.8) contrast(.4) brightness(.45); }
.pane-light { color: #14181a; -webkit-backdrop-filter: blur(18px) saturate(1.8) contrast(.3) brightness(1.5); backdrop-filter: blur(18px) saturate(1.8) contrast(.3) brightness(1.5); }
```

- Order matters: saturate first, squeeze after. Saturating last can push a channel out of the band.
- `.pane-light` gives .53 to .98, at least 4.9:1 for near-black text and less for grey secondary text. Use one ink on light glass and make hierarchy with size and weight.
- No filter support means no band. Give a solid colour first and add glass inside `@supports` (section 8).
- In a shader do the same per pixel: blur, take luminance `Y`, set it to `mix(lo, hi, smoothstep(0., 1., Y))`, keep the hue.
- Put text only on the squeezed zone. A clear, bending rim around an **etched** centre gives both the effect and the reading surface.

## 3. The CSS pane

```css
/* pane.css */
.pane { position: relative; border-radius: 20px; background: #1b2226; box-shadow: 0 1px 2px #0005, 0 18px 40px -18px #000a; }
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .pane { background: #10181c2e; } }
.pane::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;   /* rim lit from the scene's light */
  background: linear-gradient(var(--lamp, 145deg), #fffd, #fff4 28%, #fff0 55%, #fff5); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
@media (prefers-reduced-transparency: reduce), (forced-colors: active) { .pane { background: #1b2226; -webkit-backdrop-filter: none; backdrop-filter: none; } }
```

Traps, all common:
- An ancestor with `opacity` below 1, `filter`, `mask`, `mix-blend-mode` or its own `backdrop-filter` becomes the new backdrop root, and the pane loses what is behind it. Fade the pane itself, not its parent.
- A pane inside a pane blurs nothing useful. Put the second one beside the first in the DOM, not inside.
- Moving a large blurred pane is costlier than it looks. Keep the radius fixed and animate `transform` or `opacity`.
- At the viewport edge the blur mirrors or clamps; let the pane extend a few pixels outside.
- `prefers-reduced-transparency` is not supported everywhere, so also offer a setting where glass is the main surface.

## 4. Real refraction in WebGL

One pane over a picture you draw. This is a fragment body for `field()` in `references/three-dimensional/shaders.md` §2, plus `box` and `vn` from its §3. Replace `scene()` with a texture read.

```glsl
uniform vec4 uPane; uniform float uRad;                                              // centre x, y, half width, half height in CSS px
vec3 scene(vec2 p){ float s = line((p.y+18.*sin(p.x/70.))/16., .45); return mix(vec3(.86,.62,.28), vec3(.03,.10,.14), s)*(.6+.6*vn(p/220.)); }
vec3 soft(vec2 p, float r){ vec3 c=vec3(0.); for(int i=0;i<16;i++){ float a=float(i)*2.4, k=sqrt((float(i)+.5)/16.); c+=scene(p+r*k*vec2(cos(a),sin(a))); } return c/16.; }
void main(){
  vec2 p = gl_FragCoord.xy/uDpr; p.y = uRes.y/uDpr-p.y; vec3 c = scene(p);
  vec2 q = p-uPane.xy; float d = box(q,uPane.zw,uRad);
  c *= 1.-.45*(1.-smoothstep(-10.,34.,box(q-vec2(10.,16.),uPane.zw,uRad)));           // shadow falls away from the lamp, before the pane
  if (d < 1.) {
    float bevel = 20., s = max(-d,0.), t = clamp(s/bevel,0.,1.);
    vec2 e = vec2(.75,0.), g = vec2(box(q+e,uPane.zw,uRad)-box(q-e,uPane.zw,uRad), box(q+e.yx,uPane.zw,uRad)-box(q-e.yx,uPane.zw,uRad)); g /= max(length(g),1e-4);
    float slope = (1.-t)/sqrt(max(1.-(1.-t)*(1.-t),.03));                             // rolled edge: steep at the rim, flat inside
    vec3 N = normalize(vec3(g*slope,1.)), glass = vec3(0.);
    for (int i=0;i<3;i++){ float ior = 1.50+(float(i)-1.)*.025; vec3 r = refract(vec3(0,0,-1),N,1./ior);   // red bends least
      glass[i] = scene(p+r.xy/max(-r.z,.2)*30.)[i]; }
    float etched = smoothstep(bevel+2.,bevel+5.,s);                                   // flat centre: ground glass that holds text
    vec3 f = soft(p,16.); float Y = dot(f,vec3(.2126,.7152,.0722)); f *= mix(.03,.11,smoothstep(0.,1.,Y))/max(Y,.02);
    glass = mix(glass,f,etched);
    vec2 lamp = normalize(vec2(-.6,-.8)); float rim = 1.-smoothstep(.6,1.8,abs(s-1.));
    glass += rim*(.75*pow(max(dot(g,lamp),0.),1.5)+.30*pow(max(-dot(g,lamp),0.),3.));  // near rim bright, far rim fainter
    glass += (1.-etched)*.10*pow(max(-dot(g,lamp),0.),2.);                             // light that crossed the pane leaves at the far bevel
    c = mix(c,glass,clamp(.5-d,0.,1.));
  }
  o = vec4(dither(toScreen(c)),1.);
}
```

What makes it read as glass: the image is **still** in the middle and compressed at the rim; the two rims differ; colour splits only at the rim and by about one pixel; the shadow is lighter than a solid object's.

**Panes over panes** need a painter's order, back to front: draw the shadow, copy what is below, blur that copy into a small pyramid, draw the pane from the copy, continue with the next. Paint the text of covered windows into the copy from a canvas, so that panes above bend it, while the real HTML stays on top for the front window. Only shade each pane's own rectangle (scissor or a fitted quad). The PRISM demo in this repository (`docs/demos/prism/`) is a full implementation.

## 5. Glass in a 3D scene

- `MeshPhysicalMaterial({ transmission: 1, roughness: 0, ior: 1.5, thickness: <real wall in scene units> })`. Thickness 0 looks like a soap film.
- Transmissive objects do not see each other, and never see the page behind the canvas. Draw the background inside the scene.
- Glass is visible through its reflections and dark edges. In an even white room it vanishes: put black cards beside white ones.
- Watch crystal, screen cover, visor: skip transmission. Use a transparent, nearly black material with low roughness and a strong environment reflection; it costs one draw and looks the same.
- Thick coloured glass: `attenuationColor` with `attenuationDistance` near the object's own thickness. `dispersion` only for prisms and gems.

## 6. Light and shadow

- One lamp for the whole screen, held in one value. Rim angle, shadow direction and highlight all read it. Moving it should move all of them.
- Glass blocks little light: shadow alpha .15 to .3 with a darker line near the edge, tinted by the glass. A heavy black drop shadow turns it into plastic.
- Press: the pane comes closer, so its shadow tightens, the blur below falls and the rim brightens.

## 7. Cost

- Blur cost grows with area. One full-width sheet or a few small controls is fine; twenty blurred list rows are not. Blur the list's container once.
- Budget in phones: at most two `backdrop-filter` layers on screen at the same time, none inside a scrolling list. Measure on a device; these are cautious defaults, not published limits.
- WebGL: 3 to 7 samples for colour split, chosen by tier; redraw only when a pane or the scene moves.

## 8. Fallbacks

| Situation | Result |
|---|---|
| No `backdrop-filter` | Solid tinted surface, same rim |
| Reduced transparency, forced colours | Solid, system colours, a real border |
| No WebGL | A still of the scene with CSS panes |
| Low tier | Pre-blurred copy of the image, aligned with `background-attachment` or a transform |

The solid version is a design, not an error: check its hierarchy on its own.

## 9. Check

Put a white, a black and a saturated red image behind every pane and measure the text each time (`scripts/audit.mjs` cannot see through blur; take a screenshot and read the pixels). Then: does the layout still work solid? Is anything essential seen only through glass? Is there something worth seeing behind it?
