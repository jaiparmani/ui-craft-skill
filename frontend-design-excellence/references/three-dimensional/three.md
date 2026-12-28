# Real-time 3D scenes

Three.js on the web: when it is worth it, how to light it, and a stage module that renders on demand, survives context loss and always has a fallback. Making the object itself believable: `objects.md`. Custom shaders and particles: `shaders.md`. Tiers and budgets: `references/performance/performance.md` §8.

## Contents
1. Decide · 2. Order of work · 3. The stage module · 4. Light · 5. Camera · 6. Scroll and input · 7. Loading models · 8. Performance · 9. Fallback and access · 10. Version traps · 11. Why it looks cheap

## 1. Decide

Use real-time 3D when the user gains something from **turning, opening, configuring, comparing sizes or simulating**. Otherwise a cheaper form wins:

| Need | Use |
|---|---|
| One beautiful angle | A rendered still (AVIF), or a photo |
| A fixed move, no user control | Video, or an image sequence on canvas if it is scrubbed |
| One object to rotate, no custom look | `<model-viewer>` |
| Tilt, fold, flip, card depth | CSS 3D transforms |
| A field, fluid, gradient, distortion | One full-screen shader, no scene (`shaders.md`) |
| Explore, configure, exploded view, live simulation | Three.js scene |

State in one sentence what the 3D lets the person do. "Looks premium" is not an answer; it costs about 180 KB compressed plus GPU, battery and a fallback.

## 2. Order of work

1. Object in grey, right proportions, right silhouette, at final camera and focal length.
2. Light (section 4) with one neutral metal ball and one matte ball beside the object. When both balls look photographed, delete them.
3. Materials. 4. Contact shadow. 5. Interaction. 6. Only then, page around it.

Look at the screenshot after each step. A weak silhouette cannot be repaired by materials, or weak light by post-processing.

## 3. The stage module

Renders only when something changed, so an idle page uses no GPU. Every animation calls `stage.run(ms)` or `stage.invalidate()`.

```js
// stage.js
import * as THREE from 'three';

export function createStage(canvas, { build, env, fov = 28, maxDpr = 2, onFail = () => {}, onReady = () => {} }) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { onFail('no-webgl'); return null; }                         // the poster stays visible
  renderer.toneMapping = THREE.ACESFilmicToneMapping;                 // AgX for softer highlights, Neutral for exact product colour
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, until = 0, last = 0, visible = true, lost = false, dead = false, envRT = null, update = null, dpr = maxDpr, losses = 0;

  const light = () => { envRT?.dispose(); envRT = env(renderer); scene.environment = envRT.texture; };
  const invalidate = () => { if (!raf && visible && !lost && !dead && !document.hidden) raf = requestAnimationFrame(frame); };
  const run = (ms) => { until = Math.max(until, performance.now() + ms); invalidate(); };
  function frame(now) {
    raf = 0; const dt = Math.min((now - (last || now)) / 1000, 1 / 20); last = now;
    const more = update?.(dt, now) === true;                          // return true while something still moves
    renderer.render(scene, camera);
    if (more || now < until) invalidate(); else last = 0;
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, dpr)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); stage.onResize?.(w, h);
    if (!lost) frame(performance.now());                              // same task as the resize: no blank flash
  }
  const stage = { THREE, renderer, scene, camera, invalidate, run, still, setDpr(v) { dpr = v; resize(); }, dispose };
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; invalidate(); }, { rootMargin: '10%' });
  const onLost = (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; if (++losses > 1) { dispose(); onFail('context-lost'); } };
  const onBack = () => { lost = false; light(); invalidate(); };      // three re-uploads meshes; baked targets must be redone
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack);
  document.addEventListener('visibilitychange', invalidate);
  function dispose() {
    if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', invalidate);
    canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack);
    scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
    envRT?.dispose(); renderer.dispose();
  }
  light(); update = build(stage); ro.observe(canvas); io.observe(canvas);
  renderer.compileAsync(scene, camera).then(() => { if (!dead) { invalidate(); onReady(); } });  // then fade the poster out
  return stage;
}
```

`build(stage)` adds meshes and returns `update(dt, now)`; it returns `true` while anything still moves. Under reduced motion, jump to the end state and keep direct manipulation.

## 4. Light

Metal, glass and gloss show their surroundings and nothing else. **Reflections are the light**: a black room with a few soft rectangles beats any number of point lights, and beats a downloaded HDRI because each highlight can be placed on purpose.

```js
// studio.js
import * as THREE from 'three';

const card = (w, h, pos, color, power, fall = 0.15) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { c: { value: new THREE.Color(...color).multiplyScalar(power) }, f: { value: fall } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 c; uniform float f; varying vec2 u; void main(){ vec2 e=smoothstep(0.,f,min(u,1.-u)); gl_FragColor=vec4(c*e.x*e.y,1.); }',
  }));
  m.position.set(...pos); m.lookAt(0, 0, 0); return m;
};

export function studio(renderer, { size = 256, room = 0x0b0c0d } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(room);
  s.add(card(12, 9, [0, 9, 3], [1, 0.985, 0.95], 3.4, 0.2));          // key: broad, overhead, slightly to the front
  s.add(card(14, 7, [0, 5, -11], [0.96, 0.98, 1], 1.5, 0.4));         // behind and above: this is what a flat top face shows the camera
  s.add(card(3, 10, [-10, 2, 1], [1, 1, 1], 4, 0.3));                 // tall strip on the left: the crisp line down a cylinder
  s.add(card(4, 9, [9, 1, 4], [0.88, 0.95, 1], 1.6, 0.4));            // wide, dim, cool on the right
  s.add(card(8, 1.6, [-2, -8, 3.5], [1, 0.9, 0.78], 1.8, 0.35));      // warm kicker from below
  s.add(card(9, 5, [-1, 2, 12], [1, 1, 1], 0.6, 0.45));               // dim card behind the lens: stops faces that look at you going black
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0, 0.1, 60, { size });
  pm.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;                                                          // dispose on teardown, bake again after context loss
}
```

- **Soft edges on every card.** A hard-edged rectangle in a reflection reads as a window or as CG.
- **Trace the black parts.** A face that stays black is reflecting an empty direction: mirror the camera's view about its normal and put a dim card there.
- **Dark flags matter as much as lights.** A polished edge needs black next to white. If metal looks like grey plastic, the room is too evenly bright: remove light.
- Rotate or slide a card with the interaction and the highlight travels along the form. That single moving highlight sells the shape more than rotating the object.
- Add one shadow-casting directional light only if parts must shade each other. Environment maps cast no shadows, so without a **contact shadow** (`objects.md` §5) everything floats.
- Match page and scene: sample the page's background into the room colour, and use the same light direction for CSS shadows.

## 5. Camera

- Product: `fov` 20 to 30 and further away. The default 50 to 75 bulges a small object and makes it look like a toy. Interiors 45 to 60, eye height 1.5 to 1.6 m.
- Fit by the object, not by a magic number, so that portrait phones do not crop it:

```js
// fit.js
export function fit(camera, radius, margin = 1.15) {
  const v = camera.fov * Math.PI / 360, h = Math.atan(Math.tan(v) * camera.aspect);
  return (radius * margin) / Math.sin(Math.min(v, h));               // distance from the object's centre
}
```

- To leave room for text, shift the picture with `camera.setViewOffset` instead of moving the object, so perspective stays the same.
- Limit orbit to angles you have looked at. Give each named view (front, side, open) a button; that is also the keyboard path.

## 6. Scroll and input

- Scroll sets a **target**; the scene eases to it: `x += (target - x) * (1 - Math.exp(-dt * 9))`. This is frame-rate independent, unlike `x += (target - x) * .1`.
- Keep the canvas `position: sticky` in a tall section and let the browser scroll. Text belongs in the HTML flow beside it.
- One-finger drag on a page fights scrolling. Use `touch-action: pan-y` and rotate horizontally only, or require a tap to enter.
- Drag tracks the pointer 1:1, release keeps the velocity, and everything can be grabbed again mid-motion.
- Raycast against simple invisible proxies with generous size, not thin render meshes. Each hotspot also exists as an HTML button positioned over the canvas.

## 7. Loading models

- glTF/GLB, meshopt compression, textures as KTX2 or WebP. Targets for a hero object: under 150k triangles, under 3 MB in all, 1 to 3 materials with 2K maps. Commands: `references/assets/assets.md`.
- Check a model's licence before use and record it. If there is no suitable model, build the object from geometry (`objects.md`) and do not call it photorealistic.
- Load after the page's main content and only when near the viewport. Show the poster until `onReady`, then cross-fade; the poster must match the first frame's framing.
- Decoders (Draco, Basis) are extra files: serve them yourself.

## 8. Performance

- **Draw calls first**: under 100 on phones. Merge static parts that share a material; `InstancedMesh` for repeats.
- **Pixels second**: cost grows with the square of the pixel ratio. Cap at 2 and drop to 1.5 or 1.25 before removing content.
- Bake what does not change: environment once, contact shadow only when the pose changes, `shadowMap.autoUpdate = false`.
- `transmission` renders the scene again. One transmissive object, small on screen, or fake it (`references/materials/glass.md`).
- Post-processing: usually none. Bloom only on things that emit light. Grain and vignette can be CSS.
- Never allocate in the frame loop. Reuse vectors.
- Measure frame time with nothing else running and on a real phone. Desktop headless numbers prove only that nothing is catastrophically slow, and say so in the report.

## 9. Fallback and access

- The poster (`<img>` with real `alt`) sits under the canvas and is what people get without WebGL, with save-data, after a second context loss, and while loading. Render it from the scene itself.
- Canvas is `role="img"` with a label, or `aria-hidden="true"` when HTML beside it says the same. Announce changes ("Blue strap") from the HTML control, not the canvas.
- All options, prices and facts are HTML. If the canvas vanished, the task could still be finished.
- Reduced motion: no idle rotation, no scroll-driven camera flight. Cut or cross-fade between the same views.

## 10. Version traps

Checked against three r188 (npm 0.188.0, December 2026). Read the migration guide for the version you install: https://github.com/mrdoob/three.js/wiki/Migration-Guide.
- `EffectComposer` belongs to `WebGLRenderer`. `WebGPURenderer` has its own node-based post-processing; do not mix examples of the two.
- Colours given as hex or CSS strings are converted to linear. Colour textures need `texture.colorSpace = THREE.SRGBColorSpace`; normal, roughness and AO maps must not have it.
- A custom `ShaderMaterial` that writes to the screen needs `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` at the end, or it looks dark beside built-in materials.
- Old tutorials' light intensities are wrong since physical units became the only mode. Judge by eye, not by copied numbers.

## 11. Why it looks cheap

| Symptom | Cause and repair |
|---|---|
| Grey plastic metal | Even, bright environment. Darken the room, add two strong soft cards |
| Floating | No contact shadow, or its softness does not grow with height |
| Toy-like | Field of view too wide; perfectly sharp edges; no small parts |
| "Default three.js" | Purple background, torus knot, rainbow lights, OrbitControls inertia with no purpose |
| Washed out | Colour space wrong, or tone mapping applied twice |
| Shimmering edges | Detail smaller than a pixel. Fade it out by screen size, or use mipmaps with anisotropy 8 |
| Impressive but pointless | The object does not answer a question. Go back to section 1 |
