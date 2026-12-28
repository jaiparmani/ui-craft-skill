# Shaders and particles

Full-screen shaders, simulations and GPU particles without a 3D library. Scenes with objects: `three.md`. Glass: `references/materials/glass.md`.

## Contents
1. Before writing one · 2. A complete harness · 3. Building blocks · 4. A field that means something · 5. Simulations that remember · 6. Particles · 7. Text and DOM as input · 8. Performance · 9. Debugging · 10. What to avoid

## 1. Before writing one

- Say what the shader **shows**: tension, tide, load, temperature, a voice. If no value from the product drives it, it is wallpaper; use CSS or an image.
- Find the physical reference and its three visible rules (ink: spreads faster along wet areas, darkens at its edge, dries lighter). Code the rules, not "noise that looks like ink".
- Name what a touch does to it, and what it looks like at rest. The rest state is what most people see.
- "Flowing purple gradient mesh" is the default output of every generator. Refuse it unless the brand is that.

## 2. A complete harness

WebGL2, no library, renders on demand, handles resize, visibility, context loss and compile errors.

```js
// field.js
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform float uT, uDpr; uniform vec4 uPtr; /* x, y in 0..1 from top left, pressed, energy */
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;

export function field(canvas, body, { maxDpr = 1.5, onFail = () => {}, uniforms = () => ({}) } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) { onFail('no-webgl2'); return null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let prog, loc = {}, raf = 0, t = 0, last = 0, seen = true, dead = false, playing = !still.matches; const ptr = [0.5, 0.5, 0, 0];
  function build() {
    prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + body]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog); loc = {};
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  }
  const u = (n) => (loc[n] ??= gl.getUniformLocation(prog, n));
  function draw(now) {
    raf = 0; if (dead || gl.isContextLost()) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now; if (playing) t += dt;
    ptr[3] *= Math.exp(-dt * 2.2); if (ptr[2]) ptr[3] = 1;
    gl.uniform2f(u('uRes'), canvas.width, canvas.height); gl.uniform1f(u('uT'), t); gl.uniform1f(u('uDpr'), canvas.width / canvas.clientWidth); gl.uniform4fv(u('uPtr'), ptr);
    for (const [k, v] of Object.entries(uniforms())) typeof v === 'number' ? gl.uniform1f(u(k), v) : gl[`uniform${v.length}fv`](u(k), v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (playing || ptr[3] > 0.01) ask(); else last = 0;
  }
  const ask = () => { if (!raf && !dead && seen && !document.hidden) raf = requestAnimationFrame(draw); };
  const size = () => { const d = Math.min(devicePixelRatio, maxDpr); canvas.width = Math.max(1, canvas.clientWidth * d); canvas.height = Math.max(1, canvas.clientHeight * d); gl.viewport(0, 0, canvas.width, canvas.height); draw(performance.now()); };
  const point = (e) => { const r = canvas.getBoundingClientRect(); ptr[0] = (e.clientX - r.x) / r.width; ptr[1] = (e.clientY - r.y) / r.height; ptr[2] = e.buttons ? 1 : 0; if (e.buttons || e.pointerType === 'mouse') ptr[3] = Math.max(ptr[3], 0.4); ask(); };
  const off = new AbortController(), on = (el, n, f) => el.addEventListener(n, f, { signal: off.signal });
  on(canvas, 'pointerdown', point); on(canvas, 'pointermove', point); on(canvas, 'pointerup', point); on(canvas, 'pointercancel', () => { ptr[2] = 0; });
  on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
  on(canvas, 'webglcontextrestored', () => { build(); size(); }); on(document, 'visibilitychange', () => { last = 0; ask(); });
  on(still, 'change', () => { playing = !still.matches; ask(); });
  try { build(); } catch (e) { off.abort(); onFail(e.message); return null; }
  const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; ask(); }); ro.observe(canvas); io.observe(canvas);
  return { redraw: ask, set playing(v) { playing = v; last = 0; ask(); }, get playing() { return playing; },
    dispose() { dead = true; cancelAnimationFrame(raf); off.abort(); ro.disconnect(); io.disconnect(); gl.deleteProgram(prog); } };
}
```

Movement that lasts over 5 seconds beside other content needs a visible pause button (WCAG 2.2.2): bind it to `playing`.

## 3. Building blocks

```glsl
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);                      // value noise
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }   // rounded rect distance
float fill(float d){ return clamp(.5-d/fwidth(d),0.,1.); }                           // crisp at any resolution
float line(float x, float w){ float a=fwidth(x), d=abs(fract(x-.5)-.5);              // repeating line, fades to its mean before it can alias
  return mix(clamp((w*.5-d)/a+.5,0.,1.), w, smoothstep(.35,.9,a)); }
vec3 toLinear(vec3 c){ return pow(c, vec3(2.2)); }
vec3 toScreen(vec3 c){ return pow(max(c,0.), vec3(1./2.2)); }
vec3 dither(vec3 c){ return c+(h21(gl_FragCoord.xy)-.5)/255.; }                      // last step; removes banding in dark gradients
```

- Mix light in linear space, convert once at the end, then dither. Two saturated colours mixed in sRGB go muddy in the middle.
- Bend coordinates, not colours: `p += .3 * vec2(fbm(p), fbm(p + 5.2))` before drawing lines gives flow; two to four octaves are enough.
- Contour lines, engraving, halftone, weave and stipple look drawn. Blurred noise blobs look generated.
- Work in CSS pixels (`gl_FragCoord.xy / uDpr`) so that line weight is the same on every screen.

## 4. A field that means something

A tide chart as an engraved sea: `uLevel` is real data, touch presses the water.

```glsl
uniform float uLevel;
void main(){
  vec2 px = gl_FragCoord.xy/uDpr, res = uRes/uDpr; px.y = res.y-px.y;               // top left origin, CSS pixels
  float shore = res.y*(.78-.5*uLevel), y = px.y-shore;
  vec2 q = px-uPtr.xy*res; float push = uPtr.w*26.*exp(-dot(q,q)/9000.);
  float swell = (4.+max(y,0.)*.05)*sin(px.x/(46.+max(y,0.)*.2)+uT*.7+fbm(px/160.+uT*.05)*5.);
  float ruled = line((y+swell+push)/9., mix(.18,.5,clamp(y/res.y*1.6,0.,1.)));
  vec3 paper = toLinear(vec3(.93,.90,.84)), ink = toLinear(vec3(.07,.20,.27));
  vec3 c = mix(paper, ink, ruled*step(0.,y+swell+push));
  o = vec4(dither(toScreen(c)),1.);
}
```

## 5. Simulations that remember

For ink, fluid, wax, heat or growth, state must persist between frames. Use two float textures and swap them (ping-pong).

- Needs `EXT_color_buffer_float` (or `_half_float`). If missing, use the static tier; do not fake it with 8-bit, which stalls at small values.
- Step at a **fixed** rate (`1/60` s, at most 4 steps per frame), so that a 120 Hz screen does not run twice as fast.
- Simulate at a quarter of the pixels or fewer, and draw at full size with bicubic or tent sampling. The surface detail comes from the drawing pass.
- Store what the material needs: height, wetness, temperature, velocity. Compute the normal from height when drawing and light it: that is what makes it a substance and not a colour.
- Diffusion is stable only while `rate * dt / cell² ≤ 0.25`. Clamp the inputs too; one `NaN` spreads over the texture in a second.
- Save a small downsampled copy if the user made something; restore it after context loss.
- The state outlives the resize: copy the old texture into the new size instead of clearing it.

## 6. Particles

- **Fewer, with jobs.** Each particle should stand for something (a run, a passenger, a note), and the total should be the real count when the page says so.
- Up to about 2,000: Canvas 2D is simpler. 5,000 to 200,000: positions in a buffer, movement computed in the vertex shader from `uT` and per-point seeds. State that depends on history: transform feedback or a position texture.
- Between arrangements, interpolate seeds: `mix(a, b, smoothstep(0., 1., uP * 1.6 - seed * .6))` staggers without JavaScript work.
- Size by distance, fade below one pixel by alpha instead of size. Soft round points: `alpha = smoothstep(.5, .4, length(gl_PointCoord - .5))`.
- Additive blending turns everything white in the middle and disappears on light pages. Prefer opaque ink on paper, or normal blending with sorted layers.

## 7. Text and DOM as input

- Draw text to a 2D canvas after `document.fonts.load('600 80px "Name"')`, upload it, and keep the real text in the HTML, transparent on top or visually equal below. Selection, translation and screen readers keep working.
- Canvas text ignores CSS features unless you set `ctx.letterSpacing` and `ctx.fontKerning`, and complex scripts need `ctx.direction`.
- Re-draw on resize, font change and language change. Cap the texture at `gl.MAX_TEXTURE_SIZE`; 4096 is a safe limit.

## 8. Performance

- Cost = pixels x samples. A full-screen shader with 40 noise calls is too slow on a phone at DPR 3. Start at a DPR cap of 1.5; soft pictures look the same at 1.
- Loops with constant bounds. Avoid `if` around texture reads in loops; use `mix`.
- `mediump` breaks hashes and large coordinates on phones. Keep `highp` and wrap time: `mod(uT, 1000.)`.
- Stop when idle, offscreen or hidden (the harness does). A pretty background running for ever is a battery bug.
- Hidden tabs and headless browsers may use software rendering: measure on a visible window.

## 9. Debugging

Output the intermediate value as grey first. Black screen: compile log, then `uRes` is zero, then `NaN` (divide by zero, `pow` or `log` of a negative, `normalize` of zero). Works on desktop only: precision, or `fwidth` at a discontinuity (a bright line at every `fract` wrap; compute the width before `fract`). Flipped: WebGL's origin is bottom left. Dark or washed out: two gamma conversions or none.

## 10. What to avoid

Mouse-follow blobs, chromatic aberration on body text, noise over everything, warping content people are reading, a shader behind a form, brightness that pulses faster than 3 times a second (seizure risk, WCAG 2.3.1), and a WebGL canvas for something `background: linear-gradient()` does.
