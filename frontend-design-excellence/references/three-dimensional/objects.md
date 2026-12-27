# Believable objects

How to build a product-like object from code that holds up close. Light and stage come from `three.md`; do those first.

## Contents
1. Find the real thing · 2. Form · 3. Edges · 4. Material values · 5. Contact shadow · 6. Fine detail · 7. Exploded and cutaway views · 8. Honesty

## 1. Find the real thing

Write down before modelling: real dimensions in millimetres, five to eight named parts, how it is made (turned, cast, folded, sewn, moulded), where two materials meet, and where it wears. Those facts produce detail; "more polygons" does not. Set 1 unit = 1 cm for hand-held things so that bevels and roughness have a scale.

Never reproduce a recognisable product or trade dress. Change the silhouette, the layout of parts and the name.

## 2. Form

| Made by | Geometry |
|---|---|
| Turning (watch case, bottle, knob, lens) | `LatheGeometry` from a profile with real steps, grooves and chamfers |
| Cutting from sheet (hand, gear, plate) | `Shape` with holes, `ExtrudeGeometry` with a small bevel |
| Bending (strap, cable, tube, handle) | Sweep a cross-section along a curve; vary its width and thickness along the way |
| Moulding, upholstery, shoes | A grid of points from functions of (u, v): sections interpolated along a spine; then offset copies for layers |
| Repeats (stitches, screws, links, keys) | `InstancedMesh`, with 1 to 2% random rotation and scale |

- Get the silhouette right from three angles in flat grey first. People recognise objects by outline.
- Real parts have gaps. Leave 0.1 to 0.3 mm of dark seam between parts instead of intersecting them.
- Use real thickness. A strap, sole or lid that is a single surface looks like paper at the rim.
- Parametric shapes: compute normals by finite differences of the function, not `computeVertexNormals`, which leaves a visible seam where the surface closes.

## 3. Edges

A perfectly sharp edge catches no light, and nothing real has one. **Every visible edge gets a bevel** of 0.1 to 0.5 mm in metal and 0.5 to 2 mm in plastic, wide enough to cover at least one pixel at the closest view. In a lathe profile, a chamfer needs doubled points, or smooth normals smear it:

```js
// lathe.js
import * as THREE from 'three';

// points: [radius, height, sharp?]. Sharp points are duplicated so that each face keeps its own normal.
export function turned(points, segments = 128) {
  const pos = [], nor = [], idx = [], runs = []; let run = [points[0]];
  for (let i = 1; i < points.length; i++) { run.push(points[i]); if (points[i][2] || i === points.length - 1) { runs.push(run); run = [points[i]]; } }
  for (const r of runs) {
    const n = r.map((p, i) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const base = pos.length / 3;
    r.forEach((p, i) => { for (let s = 0; s <= segments; s++) { const t = s / segments * Math.PI * 2, c = Math.cos(t), k = Math.sin(t); pos.push(p[0] * c, p[1], p[0] * k); nor.push(n[i][0] * c, n[i][1], n[i][0] * k); } });
    for (let i = 0; i < r.length - 1; i++) for (let s = 0; s < segments; s++) { const a = base + i * (segments + 1) + s, b = a + segments + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;                                                           // list points from bottom to top for outward faces
}
```

## 4. Material values

Starting points for `MeshPhysicalMaterial`. Colours are **linear** RGB: `new THREE.Color().setRGB(r, g, b)`.

| Material | Colour | Metalness | Roughness | Also |
|---|---|---|---|---|
| Steel | .77 .775 .785 | 1 | .08 polished, .28 brushed | brushed: `anisotropy` .7 along the grain |
| Yellow gold | 1.0 .735 .33 | 1 | .1 to .25 | |
| Red gold | 1.0 .60 .42 | 1 | .1 to .25 | |
| Aluminium, blasted | .91 .92 .92 | 1 | .42 | fine normal noise |
| Glossy plastic | any | 0 | .18 | `ior` 1.5 |
| Soft-touch plastic | any | 0 | .65 | `sheen` .3 |
| Lacquer, car paint | any | 0 to .4 | .5 | `clearcoat` 1, `clearcoatRoughness` .04 |
| Rubber | .02 to .05 | 0 | .8 | never pure black |
| Leather | brown, dark | 0 | .5 | grain normal map, edges lighter |
| Knit, felt | any | 0 | .95 | `sheen` 1, `sheenRoughness` .5, tinted lighter |
| Ceramic | .85 | 0 | .3 | `clearcoat` .8 |
| Clear glass | white | 0 | 0 to .03 | `transmission` 1, `ior` 1.5, real `thickness` |

- Nothing is pure black or pure white: stay within .02 and .9 linear.
- Roughness variation makes a surface real. A low-contrast roughness map (plus or minus .06) shows up exactly where light slides across it.
- Anisotropy needs tangents or UVs that follow the brushing: circular around turned parts, straight along flat ones.

## 5. Contact shadow

The cheapest thing that removes "floating". Two layers: small, dark and tight where it touches; wide and faint around it. Lifting the object fades the tight one and widens the other.

```js
// contact.js
import * as THREE from 'three';

// Ellipse shadow for roughly round or boxy footprints. For complex outlines render the object from above, flat white, and blur it.
export function contact(w, d, { color = 0x000000, tight = 0.55, wide = 0.28 } = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, t: { value: tight }, k: { value: wide }, lift: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=(uv-.5)*4.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 c; uniform float t,k,lift; varying vec2 u; void main(){ float r=length(u); float a=(1.-smoothstep(.75,1.12+lift,r))*t*(1.-lift)+(1.-smoothstep(.3,2.,r))*k; gl_FragColor=vec4(c,min(a,.9)); }' });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, d * 2), m); p.rotation.x = -Math.PI / 2; p.renderOrder = -1;
  p.lift = (v) => { m.uniforms.lift.value = Math.min(Math.max(v, 0), 0.9); };
  return p;                                                           // place just under the object
}
```

Tint the shadow with the ground colour. A black shadow on a coloured ground looks pasted.

## 6. Fine detail

- **Three scales**: the form, the parts, the surface. Most code-built objects have only the first. Add the third by function: stitching where panels join, printed marks where a user reads, texture where a hand grips.
- **Procedural lines must fade before they alias.** In a shader multiply a groove by `1. - smoothstep(.35, 1.1, fwidth(coord * frequency))`, and add the lost detail back as roughness.
- Text on objects: draw to a canvas at twice the final size, `colorSpace` sRGB, anisotropy 8, mipmaps on. Wait for `document.fonts.load()` first.
- Grain, knit and leather: a tiling height canvas turned into a normal map. Break the repeat with a second, larger, low-contrast layer.
- One imperfection that has a cause (polish on a worn edge, a slightly turned screw). Random scratches all over look like a filter.

## 7. Exploded and cutaway views

- Move parts along the axis they are assembled on, in assembly order, with a small overlap in time. Keep them aligned; scattering loses the explanation.
- Distances follow the size of the part. Leave the main body where it is.
- Label with HTML positioned from projected points, only for parts a buyer or student would ask about. Hide a label when its part is behind something.
- Drive it with one value from 0 to 1 that a slider, scroll and keys all set. It must look right at every value.
- Cutaway: `material.clippingPlanes` plus a cap plane drawn with the stencil buffer, or model the section on purpose.

## 8. Honesty

Call the result what it is: "a real-time model built in code". Do not write "photorealistic", show it as a photo, or claim a real product. If the brief demands photographic quality, say that it needs a scanned or professionally modelled asset, or photographs, and offer both routes.
