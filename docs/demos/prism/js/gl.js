// Painter's-algorithm glass. For each pane, back to front:
//   shadow -> copy what is beneath -> lay covered windows' ink into that copy -> blur pyramid -> draw the pane from the copy.
// So a pane refracts the finished picture below it, including other panes and their text.
import * as S from './shaders.js';

const LEVELS = 4;
export const TIERS = [
  { name: 'Fine', dpr: 2, samples: 7 },
  { name: 'Good', dpr: 1.5, samples: 5 },
  { name: 'Light', dpr: 1, samples: 3 },
];

export function createRenderer(canvas, { onLost, onRestored } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let prog, buf, vao, tex, W = 0, H = 0, cw = 0, ch = 0, scale = 1, sceneDirty = true, lost = false, inks = new Map(), timer, pending = null, gpuMs = 0;

  function compile(vs, fs) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s); gl.deleteShader(s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i), name = info.name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }
  function init() {
    prog = { scene: compile(S.VERT, S.SCENE), copy: compile(S.VERT, S.COPY), down: compile(S.VERT, S.DOWN), final: compile(S.VERT, S.FINAL), ink: compile(S.VERT, S.INK), shadow: compile(S.VERT, S.SHADOW), glass: compile(S.VERT, S.GLASS) };
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.DITHER);
    timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); pending = null;
    tex = null; inks = new Map();
  }
  function target(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  function drop(o) { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } }
  function resize(w, h, s) {
    if (w === cw && h === ch && s === scale && tex) return;
    cw = w; ch = h; scale = s; W = Math.max(1, Math.round(w * s)); H = Math.max(1, Math.round(h * s));
    canvas.width = W; canvas.height = H;
    if (tex) [tex.scene, tex.layer, tex.back, ...tex.pyr].forEach(drop);
    tex = { scene: target(W, H), layer: target(W, H), back: target(W, H), pyr: [] };
    let a = W, b = H; for (let i = 0; i < LEVELS; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); tex.pyr.push(target(a, b)); }
    sceneDirty = true;
  }
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
  // Quad in CSS px (x, y, w, h), clamped by a scissor so only the region is shaded.
  function draw(P, T, q, s = scale, flip = 1) {
    gl.uniform4f(P.u.uQuad, q[0] * s, q[1] * s, q[2] * s, q[3] * s); gl.uniform2f(P.u.uRes, T ? T.w : W, T ? T.h : H); gl.uniform1f(P.u.uFlip, flip);
    if (P.u.uScale) gl.uniform1f(P.u.uScale, s);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const into = (T) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.f : null); gl.viewport(0, 0, T ? T.w : W, T ? T.h : H); };
  const use = (P) => { gl.useProgram(P.p); return P; };

  function region(r, m) { const x = Math.max(0, r.x - m), y = Math.max(0, r.y - m); return [x, y, Math.min(cw, r.x + r.w + m) - x, Math.min(ch, r.y + r.h + m) - y]; }
  function copyRegion(q) {
    const x0 = Math.floor(q[0] * scale), y0 = Math.floor(q[1] * scale), x1 = Math.min(W, Math.ceil((q[0] + q[2]) * scale)), y1 = Math.min(H, Math.ceil((q[1] + q[3]) * scale));
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tex.layer.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tex.back.f);
    gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  function pyramid(q, levels) {
    gl.disable(gl.BLEND); const P = use(prog.down); let src = tex.back, s = scale;
    for (let i = 0; i < levels; i++) { const T = tex.pyr[i]; s /= 2; into(T); bind(0, src.t, P.u.uTex); gl.uniform2f(P.u.uTexel, 1 / src.w, 1 / src.h); draw(P, T, q, s); src = T; }
  }
  function uploadInk(id, ink) {
    let e = inks.get(id); if (e && e.v === ink.version) return e;
    if (!e) { e = { t: gl.createTexture() }; inks.set(id, e); }
    e.v = ink.version; gl.bindTexture(gl.TEXTURE_2D, e.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return e;
  }

  function drawScene(sc) {
    into(tex.scene); gl.disable(gl.BLEND); const P = use(prog.scene), u = P.u;
    gl.uniform4f(u.uSun, sc.sun.x, sc.sun.y, sc.sun.r, sc.sun.alt); gl.uniform1f(u.uHor, sc.horizon); gl.uniform1f(u.uTime, sc.time); gl.uniform1f(u.uPitch, sc.pitch); gl.uniform1f(u.uHill, sc.hill ?? 1);
    for (const k in sc.colors) if (u[k]) gl.uniform3fv(u[k], sc.colors[k]);
    const rip = new Float32Array(32); sc.ripples.slice(-8).forEach((r, i) => rip.set([r.x, r.y, r.radius, r.amp], i * 4)); gl.uniform4fv(u.uRip, rip);
    gl.uniform2f(u.uRes, tex.scene.w, tex.scene.h);
    gl.uniform4f(u.uQuad, 0, 0, W, H); gl.uniform1f(u.uFlip, 1); gl.uniform1f(u.uScale, scale);
    gl.uniform2f(u.uRes, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const over = (a, b, m) => a.x - m < b.x + b.w && b.x - m < a.x + a.w && a.y - m < b.y + b.h && b.y - m < a.y + a.h;

  function shadow(p, F) {
    into(tex.layer); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); const P = use(prog.shadow), u = P.u, g = F.glass;
    gl.uniform4f(u.uRect, p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2); gl.uniform1f(u.uRad, p.r); gl.uniform1f(u.uLift, p.lift); gl.uniform1f(u.uAlpha, p.alpha ?? 1);
    gl.uniform1f(u.uDisp, g.disp * (p.dispK ?? 1)); gl.uniform1f(u.uSolid, g.solid); gl.uniform3f(u.uLight, F.light.x, F.light.y, F.light.z); gl.uniform3fv(u.uLightC, F.light.color); gl.uniform3fv(u.uTint, F.light.tint);
    gl.uniform1f(u.uDark, F.light.shadow); gl.uniform1f(u.uCaustic, F.light.caustic * (p.causticK ?? 1));
    draw(P, tex.layer, region(p, 40 + p.lift * 2.6)); gl.disable(gl.BLEND);
  }
  function glass(p, F, samples) {
    into(tex.layer); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const P = use(prog.glass), u = P.u, g = F.glass, L = F.light;
    bind(0, tex.back.t, u.uB); tex.pyr.forEach((t, i) => bind(i + 1, t.t, u['uP' + (i + 1)])); gl.uniform2f(u.uTexel, 1 / W, 1 / H);
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    gl.uniform4f(u.uRect, cx, cy, p.w / 2, p.h / 2); gl.uniform1f(u.uRad, Math.min(p.r, p.w / 2, p.h / 2));
    gl.uniform1f(u.uBevel, Math.min(p.bevel, p.w / 2, p.h / 2)); gl.uniform1f(u.uDepth, p.depth * g.depth); gl.uniform1f(u.uRound, p.round ?? g.round); gl.uniform1f(u.uGap, p.gap ?? (10 + p.lift * .55)); gl.uniform1f(u.uMag, p.mag ?? .07);
    gl.uniform1f(u.uIor, g.ior); gl.uniform1f(u.uDisp, g.disp * (p.dispK ?? 1)); gl.uniform1f(u.uFrost, p.frost ?? g.frost); gl.uniform1f(u.uSolid, p.lens ? 0 : g.solid); gl.uniform1f(u.uAlpha, p.alpha ?? 1); gl.uniform1f(u.uPress, p.press || 0); gl.uniform1f(u.uLens, p.lens || 0); gl.uniform1i(u.uSamples, samples);
    const e = p.etch; gl.uniform1f(u.uEtchA, e ? (p.etchA ?? 1) : 0); if (e) { gl.uniform4f(u.uEtch, p.x + e.x + e.w / 2, p.y + e.y + e.h / 2, e.w / 2, e.h / 2); gl.uniform1f(u.uEtchR, e.r); }
    const h = p.hole; gl.uniform4f(u.uHole, h ? p.x + h.x + h.w / 2 : 0, h ? p.y + h.y + h.h / 2 : 0, h ? h.w / 2 : 0, h ? h.h / 2 : 0); gl.uniform1f(u.uHoleR, h ? h.r : 0);
    const c = p.clip; gl.uniform4f(u.uClip, c ? c.x : -1e5, c ? c.y : -1e5, c ? c.x + c.w : 1e5, c ? c.y + c.h : 1e5);
    gl.uniform3f(u.uLight, L.x, L.y, L.z); gl.uniform3fv(u.uLightC, L.color); gl.uniform3fv(u.uSky, L.sky); gl.uniform3fv(u.uGround, L.ground); gl.uniform3fv(u.uSurf, F.surface); gl.uniform3fv(u.uEtchTint, F.etchTint); gl.uniform1f(u.uMilk, F.milk); gl.uniform3fv(u.uAbsorb, g.absorb); gl.uniform2f(u.uBand, F.band[0], F.band[1]);
    draw(P, tex.layer, region(p, 1)); gl.disable(gl.BLEND);
  }
  function layInk(low, i, k, F, q) {
    const a = F.layers[i]; if (!a.ink || (a.alpha ?? 1) < .02) return; const e = uploadInk(a.id, a.ink);
    into(tex.back); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const P = use(prog.ink), u = P.u; bind(0, e.t, u.uTex);
    gl.uniform4f(u.uInkRect, a.x, a.y, a.w, a.h); gl.uniform1f(u.uAlpha, a.inkA ?? a.alpha ?? 1);
    const m = [], r = []; for (let j = i + 1; j < k && r.length < 8; j++) { const b = F.layers[j]; if (b.bare || !over(a, b, 0) || (b.alpha ?? 1) < .5) continue; m.push(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2); r.push(b.r); }
    gl.uniform1i(u.uMasks, r.length); if (r.length) { gl.uniform4fv(u.uMask, m); gl.uniform1fv(u.uMaskR, r); }
    draw(P, tex.back, region(a, 0)); gl.disable(gl.BLEND);
  }

  function render(F, tier) {
    if (lost || !tex) return;
    if (timer && pending && gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) gpuMs = gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(pending); pending = null; }
    let q0 = null; if (timer && !pending) { q0 = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, q0); }
    gl.bindVertexArray(vao);
    if (sceneDirty) { drawScene(F.scene); sceneDirty = false; }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tex.scene.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tex.layer.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const live = new Set();
    F.layers.forEach((p, k) => {
      if (p.ink) live.add(p.id);
      if (p.bare || (p.alpha ?? 1) < .01 || p.w < 4 || p.h < 4) return;
      const q = region(p, 90);
      if (q[2] <= 0 || q[3] <= 0) return;
      shadow(p, F); copyRegion(q);
      for (let i = 0; i < k; i++) if (over(F.layers[i], p, 90)) layInk(q, i, k, F, q);
      pyramid(q, LEVELS); glass(p, F, TIERS[tier].samples);
      if (p.beads?.length) {
        const list = p.beads.map((b) => ({ ...b, x: p.x + b.x * (p.sx ?? 1), y: p.y + b.y * (p.sy ?? 1), w: b.w * (p.sx ?? 1), h: b.h * (p.sy ?? 1), alpha: (p.alpha ?? 1) * (p.beadA ?? 1) * (b.alpha ?? 1), clip: b.clip && { x: p.x + b.clip.x, y: p.y + b.clip.y, w: b.clip.w, h: b.clip.h } }));
        if ((p.beadA ?? 1) < .02) return;
        for (const b of list) if (!b.lens && !b.clip) shadow(b, F);
        copyRegion(q); if (list.some((b) => b.lens)) for (let i = 0; i < k; i++) { /* lens sits in a clear hole: the layer already holds bent ink */ }
        pyramid(q, 3); for (const b of list) glass(b, F, b.lens ? TIERS[tier].samples : 3);
      }
    });
    for (const [id, e] of inks) if (!live.has(id)) { gl.deleteTexture(e.t); inks.delete(id); }
    into(null); const P = use(prog.final); bind(0, tex.layer.t, P.u.uTex); gl.uniform2f(P.u.uTexel, 1 / W, 1 / H); gl.uniform4f(P.u.uQuad, 0, 0, W, H); gl.uniform2f(P.u.uRes, W, H); gl.uniform1f(P.u.uFlip, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (q0) { gl.endQuery(timer.TIME_ELAPSED_EXT); pending = q0; }
  }

  init();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; onLost?.(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; const [w, h, s] = [cw, ch, scale]; init(); cw = 0; resize(w, h, s); onRestored?.(); });
  return {
    resize, render, touchScene() { sceneDirty = true; }, get gpuMs() { return gpuMs; }, get lost() { return lost; }, get size() { return [W, H]; },
    dispose() { [tex?.scene, tex?.layer, tex?.back, ...(tex?.pyr || [])].forEach(drop); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
