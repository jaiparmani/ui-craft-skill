// WebGL2 solver and renderer. Particles live in float textures and move between regimes:
// lattice sites (solid), FLIP fluid (liquid), buoyant turbulent gas, discharge channels (plasma).
import * as S from './shaders.js';

const TW = 512;               // particle texture width; the row count sets how many are alive
const AREA = 36000;           // mass-grid cells, whatever the shape of the plate
const FILL = 0.55;             // share of the plate the liquid covers
export const TIERS = {
  full: { rows: 512, dpr: 2, relax: 44, phase: 8 },
  balanced: { rows: 288, dpr: 1.5, relax: 34, phase: 8 },
  light: { rows: 128, dpr: 1, relax: 22, phase: 6 },
};

export function support(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return { gl: null, why: 'WebGL 2 is not available in this browser.' };
  if (!gl.getExtension('EXT_color_buffer_float')) return { gl: null, why: 'This device cannot draw into floating-point textures.' };
  gl.getExtension('OES_texture_float_linear');
  return { gl };
}

export class Matter {
  constructor(gl, tier, sub) {
    this.gl = gl; this.sub = sub; this.tier = TIERS[tier]; this.rows = this.tier.rows;
    this.time = 0; this.clock = 0; this.frame = 0; this.bath = 0.5; this.polar = 0.35; this.agit = 1;
    this.grav = [0, -260]; this.kick = [0, 0];
    this.ptr = new Float32Array(20); this.ptb = new Float32Array(20); this.sh = new Float32Array(16); this.elec = [0, 0];
    this.stats = { solid: 0, gas: 0, ion: 0, energy: 0, probe: 0, ready: false };
    this.init();
  }

  init() {
    const gl = this.gl; this.progs = {};
    gl.getExtension('EXT_color_buffer_float'); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const P = (name, fs, vs = S.QUAD_VS) => { this.progs[name] = this.program(vs, fs, name); };
    P('p2g', S.P2G_FS, S.P2G_VS); P('blur', S.BLUR_FS); P('cell', S.CELL_FS); P('force', S.FORCE_FS); P('visc', S.VISC_FS);
    P('wave', S.WAVE_FS); P('rhs', S.RHS_FS); P('pres', S.PRES_FS); P('proj', S.PROJ_FS); P('phase', S.PHASE_FS); P('copy', S.COPY_FS); P('rescale', S.RESCALE_FS);
    P('update', S.UPDATE_FS); P('resample', S.RESAMPLE_FS); P('dens', S.DENS_FS, S.DENS_VS); P('ink', S.INK_FS, S.INK_VS); P('stats', S.STATS_FS); P('probe', S.PROBE_FS); P('comp', S.COMP_FS);
    this.link();
    this.lut = this.interference();
    const ext = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE); this.maxPoint = ext[1];
    this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, 32, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.fence = null;
  }

  // Compile everything first, then check: drivers can work in parallel.
  program(vs, fs, name) {
    const gl = this.gl, p = gl.createProgram();
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; };
    const a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p);
    return { p, a, b, name, u: {} };
  }
  link() {
    const gl = this.gl;
    for (const q of Object.values(this.progs)) {
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${q.name}: ${gl.getProgramInfoLog(q.p)} ${gl.getShaderInfoLog(q.a) || ''} ${gl.getShaderInfoLog(q.b) || ''}`);
      const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) || 0; let unit = 0;
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(q.p, i), k = info.name.replace('[0]', ''); q.u[k] = { loc: gl.getUniformLocation(q.p, info.name), type: info.type, unit: info.type === gl.SAMPLER_2D ? unit++ : -1 }; }
      gl.deleteShader(q.a); gl.deleteShader(q.b);
    }
  }

  tex(w, h, fmt, filter, data = null) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    const [i, f, ty] = { f32: [gl.RGBA32F, gl.RGBA, gl.FLOAT], f16: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] }[fmt];
    gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, data ? gl.FLOAT : ty, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  // A target is one framebuffer over 1 or 2 textures.
  target(w, h, fmt, n = 1, linear = false, data = []) {
    const gl = this.gl, t = { w, h, tex: [], fbo: gl.createFramebuffer() };
    for (let i = 0; i < n; i++) t.tex.push(this.tex(w, h, fmt, linear ? gl.LINEAR : gl.NEAREST, data[i]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    t.tex.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0));
    gl.drawBuffers(t.tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('float render target incomplete');
    return t;
  }
  free(...ts) { const gl = this.gl; for (const t of ts.flat()) if (t) { t.tex.forEach((x) => gl.deleteTexture(x)); gl.deleteFramebuffer(t.fbo); } }

  run(name, out, uni = {}, points = 0, blend = false) {
    const gl = this.gl, q = this.progs[name]; gl.useProgram(q.p);
    if (q.u.uOut) gl.uniform2f(q.u.uOut.loc, out.w, out.h);
    for (const k in q.u) {
      const u = q.u[k], v = uni[k] ?? this.common[k]; if (v === undefined) continue;
      if (u.unit >= 0) { gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.loc, u.unit); } else if (u.type === gl.INT) gl.uniform1i(u.loc, v);
      else if (u.type === gl.FLOAT) gl.uniform1f(u.loc, v); else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v); else gl.uniform4fv(u.loc, v);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fbo : null); gl.viewport(0, 0, out ? out.w : gl.canvas.width, out ? out.h : gl.canvas.height);
    if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else gl.disable(gl.BLEND);
    points ? gl.drawArrays(gl.POINTS, 0, points) : gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  get count() { return TW * this.rows; }
  get restPerCell() { return this.count / (FILL * (this.GW - 2) * (this.GH - 2)); }
  shape(w, h) { const a = Math.max(0.3, Math.min(4, w / h)); return [Math.round(Math.sqrt(AREA * a)) + 2, Math.round(Math.sqrt(AREA / a)) + 2]; }

  grids() {
    const g = [this.GW, this.GH], p = [this.GW * 2, this.GH * 2];
    this.mom = this.target(...g, 'f16', 2, true); this.bl = [this.target(...g, 'f16', 1, true), this.target(...g, 'f16', 1, true)];
    this.cell = this.target(...g, 'f16'); this.gv = [this.target(...g, 'f16', 1, true), this.target(...g, 'f16', 1, true)];
    this.wv = [this.target(...g, 'f16', 1, true), this.target(...g, 'f16', 1, true)];
    this.pr = [this.target(...g, 'f32'), this.target(...g, 'f32')];
    this.ph = [this.target(...p, 'f32', 2), this.target(...p, 'f32', 2)]; this.phL = this.target(...p, 'f16', 1, true);
  }

  // First run: a wave of melt, a little too cold, about to freeze.
  seed(w, h, dpr) {
    const gl = this.gl; [this.GW, this.GH] = this.shape(w, h); this.grids();
    const n = TW * this.rows, a = new Float32Array(n * 4), b = new Float32Array(n * 4), W = this.GW - 2, H = this.GH - 2;
    const top = (x) => FILL * H * (1 + 0.36 * Math.cos(x * 2.6 + 0.2) + 0.10 * Math.sin(x * 9));
    let area = 0; for (let i = 0; i < 200; i++) area += top((i + 0.5) / 200) / 200; const fix = FILL * H / area;
    const cdf = [0]; for (let i = 0; i < 256; i++) cdf.push(cdf[i] + top((i + 0.5) / 256));
    for (let i = 0; i < n; i++) {
      const r1 = (0.5 + i * 0.7548776662466927) % 1, r2 = (0.5 + i * 0.5698402909980532) % 1, t = r1 * cdf[256];
      let lo = 0, hi = 256; while (hi - lo > 1) { const m = (lo + hi) >> 1; cdf[m] <= t ? lo = m : hi = m; }
      const x = (lo + (t - cdf[lo]) / (cdf[lo + 1] - cdf[lo])) / 256;
      a[i * 4] = 1 + x * W; a[i * 4 + 1] = 1 + Math.min(H - 0.1, r2 * top(x) * fix); a[i * 4 + 2] = 0; a[i * 4 + 3] = Math.random() * 997 + 1;
      b[i * 4] = 40 * Math.sin(x * 3.1); b[i * 4 + 2] = this.bath;
    }
    this.pt = [this.target(TW, this.rows, 'f32', 2, false, [a, b]), this.target(TW, this.rows, 'f32', 2)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ph[0].fbo); gl.clearBufferfv(gl.COLOR, 0, [0, this.bath, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]);
    for (const t of [...this.gv, ...this.pr, ...this.wv, this.phL]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); }
    this.elec = [this.GW * 0.5, this.GH * 0.5]; this.size(w, h, dpr); this.common = {};
  }

  // Everything back into the melt: used when the substance changes and by Reset.
  remelt() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.ph[0].fbo); gl.clearBufferfv(gl.COLOR, 0, [0, this.bath, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); }
  reset() { const s = this.cssSize; this.free(this.pt, this.mom, this.bl, this.cell, this.gv, this.wv, this.pr, this.ph, this.phL); this.seed(...s); }

  size(w, h, dpr) {
    const c = this.gl.canvas; this.cssSize = [w, h, dpr]; const r = Math.min(dpr, this.tier.dpr); c.width = Math.max(2, Math.round(w * r)); c.height = Math.max(2, Math.round(h * r)); this.dpr = r;
    this.free(this.dens, this.densW, this.ink); const d = r > 1.2 ? 2 : 1.5, W = Math.round(c.width / d), H = Math.round(c.height / d);
    this.dens = [this.target(W, H, 'f16', 1, true), this.target(W, H, 'f16', 1, true)]; const w2 = Math.max(2, W >> 1), h2 = Math.max(2, H >> 1);
    this.densW = [this.target(w2, h2, 'f16', 1, true), this.target(w2, h2, 'f16', 1, true)]; this.ink = this.target(c.width, c.height, 'f16', 1, true);
    if (!this.st) this.st = [this.target(32, 32, 'f32'), this.target(2, 1, 'f32')];
  }

  // New plate shape: stretch what is there instead of starting again.
  resize(w, h, dpr) {
    const [gw, gh] = this.shape(w, h);
    if (Math.abs(gw - this.GW) > 1 || Math.abs(gh - this.GH) > 1) {
      const old = { mom: this.mom, bl: this.bl, cell: this.cell, gv: this.gv, wv: this.wv, pr: this.pr, ph: this.ph, phL: this.phL }, s = [gw / this.GW, gh / this.GH];
      this.GW = gw; this.GH = gh; this.grids();
      this.common = {}; const p = [gw * 2, gh * 2];
      // both phase textures share a framebuffer, so go through single targets
      const tmp = old.ph[0].tex.map((t) => { const x = this.target(...p, 'f32'); this.run('rescale', x, { uT: t, uS: p }); return x; });
      this.blitPhase(tmp); this.free(tmp);
      this.run('rescale', this.gv[0], { uT: old.gv[0].tex[0], uS: [gw, gh] });
      this.resample(this.rows, s); this.elec = [this.elec[0] * s[0], this.elec[1] * s[1]];
      this.free(...Object.values(old));
    }
    this.size(w, h, dpr);
  }
  blitPhase(src) {
    const gl = this.gl;
    src.forEach((s, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo); gl.bindTexture(gl.TEXTURE_2D, this.ph[0].tex[i]); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, s.w, s.h); });
  }
  resample(rows, scale = [1, 1]) {
    const next = [this.target(TW, rows, 'f32', 2), this.target(TW, rows, 'f32', 2)];
    this.run('resample', next[0], { uPos: this.pt[0].tex[0], uVel: this.pt[0].tex[1], uTW: TW, uOldN: this.count, uScale: scale }); this.free(this.pt); this.pt = next; this.rows = rows;
  }
  setTier(name) { this.tier = TIERS[name]; if (this.tier.rows !== this.rows) this.resample(this.tier.rows); this.size(...this.cssSize); }

  uniforms() {
    const s = this.sub, G = [this.GW, this.GH];
    this.common = { uG: G, uTW: TW, uDt: 1 / 60, uTime: this.time, uClock: this.clock, uFrame: this.frame, uBath: this.bath, uW: 1 / this.restPerCell,
      uPtr: this.ptr, uPtb: this.ptb, uSh: this.sh, uElec: this.elec, uKind: s.kind, uGrav: [this.grav[0] + this.kick[0], this.grav[1] + this.kick[1]] };
  }

  // One fixed step of 1/60 s.
  step() {
    const s = this.sub, G = [this.GW, this.GH], dt = 1 / 60; this.time += dt; this.clock += dt; this.frame++; if (this.time > 900) this.time -= 900;
    this.uniforms(); const pt = () => ({ uPos: this.pt[0].tex[0], uVel: this.pt[0].tex[1] });
    this.run('p2g', this.mom, pt(), this.count, true);
    const [mom, aux] = this.mom.tex;
    this.run('blur', this.bl[1], { uT: aux, uD: [1, 0] }); this.run('blur', this.bl[0], { uT: this.bl[1].tex[0], uD: [0, 1] });
    const P = [this.GW * 2, this.GH * 2];
    for (let i = 0; i < this.tier.phase; i++) {
      this.run('phase', this.ph[1], { uF: this.ph[0].tex[0], uM: this.ph[0].tex[1], uAux: aux, uP: P, uFirst: i === 0 ? 1 : 0, uFold: s.fold, uAni: s.aniso, uLat: s.latent, uGrow: s.growth * (8 / this.tier.phase), uNuc: s.nucleate, uAnn: s.annealing, uMob: s.mobility, uKb: 0.0052 * (8 / this.tier.phase), uHs: 1 / (60 * this.tier.phase) });
      this.ph.reverse();
    }
    this.run('copy', this.phL, { uT: this.ph[0].tex[0] });
    this.run('cell', this.cell, { uAux: aux, uPh: this.phL.tex[0], uGasRest: FILL * 0.98 });
    this.run('force', this.gv[1], { uMom: mom, uAux: aux, uBl: this.bl[0].tex[0], uCell: this.cell.tex[0], uCoh: s.cohesion, uDrag: s.drag, uStir: 0.55 }); this.gv.reverse();
    for (let i = 0; i < s.visc; i++) { this.run('visc', this.gv[1], { uV: this.gv[0].tex[0], uMom: mom, uCell: this.cell.tex[0], uK: 0.85 }); this.gv.reverse(); }
    this.run('rhs', this.pr[1], { uV: this.gv[0].tex[0], uCell: this.cell.tex[0], uPr: this.pr[0].tex[0] }); this.pr.reverse();
    const n = this.tier.relax; for (let i = 0; i < n; i++) { this.run('pres', this.pr[1], { uPr: this.pr[0].tex[0], uPar: i & 1, uOm: i > n - 3 ? 1 : 1.72 }); this.pr.reverse(); }
    this.run('proj', this.gv[1], { uPr: this.pr[0].tex[0], uV: this.gv[0].tex[0] }); this.gv.reverse();
    this.run('wave', this.wv[1], { uBl: this.bl[0].tex[0], uWv: this.wv[0].tex[0], uV: this.gv[0].tex[0], uCell: this.cell.tex[0], uDamp: s.ripple, uAgit: this.agit }); this.wv.reverse();
    this.run('update', this.pt[1], { ...pt(), uArms: s.arms, uGv: this.gv[0].tex[0], uBl: this.bl[0].tex[0], uPh: this.phL.tex[0], uF: this.ph[0].tex[0], uM: this.ph[0].tex[1], uFlip: s.flip, uL: s.spacing, uAgit: this.agit }); this.pt.reverse();
    this.kick[0] *= 0.8; this.kick[1] *= 0.8;
    for (let i = 0; i < 4; i++) if (this.sh[i * 4 + 3] > 0) { this.sh[i * 4 + 2] += dt; if (this.sh[i * 4 + 2] > 1.6) this.sh[i * 4 + 3] = 0; }
  }

  shock(x, y, power) { let k = 0; for (let i = 0; i < 4; i++) { if (this.sh[i * 4 + 3] <= 0) { k = i; break; } if (this.sh[i * 4 + 2] > this.sh[k * 4 + 2]) k = i; } this.sh.set([x, y, 0, power], k * 4); }

  render() {
    const gl = this.gl, s = this.sub, c = gl.canvas; this.uniforms(); const pt = { uPos: this.pt[0].tex[0], uVel: this.pt[0].tex[1] };
    const cellD = this.dens[0].w / (this.GW - 2), rad = 2.1 * cellD, w = cellD * cellD / this.restPerCell / (Math.PI * rad * rad / 3);
    this.run('dens', this.dens[0], { ...pt, uSize: Math.min(this.maxPoint, rad * 2), uW: w }, this.count, true);
    this.run('blur', this.dens[1], { uT: this.dens[0].tex[0], uD: [1, 0] }); this.run('blur', this.dens[0], { uT: this.dens[1].tex[0], uD: [0, 1] });
    this.run('blur', this.densW[1], { uT: this.dens[0].tex[0], uD: [2, 0] }); this.run('blur', this.densW[0], { uT: this.densW[1].tex[0], uD: [0, 2] });
    this.run('blur', this.densW[1], { uT: this.densW[0].tex[0], uD: [1.6, 0] }); this.run('blur', this.densW[0], { uT: this.densW[1].tex[0], uD: [0, 1.6] });
    const cell = c.width / (this.GW - 2), px = Math.max(1, cell * 0.24), cover = cell * cell / this.restPerCell;
    this.run('ink', this.ink, { ...pt, uPh: this.phL.tex[0], uPx: px, uW: Math.min(1.4, cover / (px * px) * 1.5) }, this.count, true);
    this.run('comp', null, { uWv: this.wv[0].tex[0], uD: this.dens[0].tex[0], uDw: this.densW[0].tex[0], uInk: this.ink.tex[0], uPh: this.phL.tex[0], uF: this.ph[0].tex[0], uM: this.ph[0].tex[1], uGv: this.gv[0].tex[0], uLut: this.lut,
      uRes: [c.width, c.height], uCell: cell, uPol: this.polar, uMetal: s.metal, uFlow: s.flowOrder, uDpr: this.dpr, uGam: s.gamma, uTint: s.tint, uInkC: s.ink, uHalo: s.halo, uVap: s.vapour });
  }

  // One small asynchronous read: phase shares and the temperature under the probe.
  measure(px, py) {
    const gl = this.gl;
    if (this.fence) {
      const r = gl.clientWaitSync(this.fence, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(this.fence); this.fence = null; const b = new Float32Array(8);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, b); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const m = 1 / FILL; Object.assign(this.stats, { probe: b[1], probeSolid: b[0], solid: Math.min(1, b[4] * m), gas: Math.min(1, b[5] * m), ion: Math.min(1, b[6] * m), energy: b[7] * m, ready: Number.isFinite(b[1]) });
    }
    this.uniforms();
    this.run('stats', this.st[0], { uAux: this.mom.tex[1], uPh: this.phL.tex[0], uGv: this.gv[0].tex[0] });
    this.run('probe', this.st[1], { uF: this.ph[0].tex[0], uS: this.st[0].tex[0], uX: [px, py] });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.st[1].fbo); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, 2, 1, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }

  // Colour a birefringent layer subtracts between parallel polarisers, for path differences 0 to 2400 nm.
  interference() {
    const n = 512, a = new Float32Array(n * 4), g = (x, m, s1, s2) => Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2);
    const M = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]], W = [0, 0, 0], bands = [];
    for (let l = 400; l <= 700; l += 6) { const X = 1.056 * g(l, 599.8, 37.9, 31) + 0.362 * g(l, 442, 16, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2), Y = 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1), Z = 1.217 * g(l, 437, 11.8, 36) + 0.681 * g(l, 459, 26, 13.8);
      const c = M.map((r) => r[0] * X + r[1] * Y + r[2] * Z); c.forEach((v, i) => { W[i] += v; }); bands.push([l, c]); }
    for (let i = 0; i < n; i++) { const G = i / n * 2400, s = [0, 0, 0]; for (const [l, c] of bands) { const q = Math.sin(Math.PI * G / l) ** 2; c.forEach((v, k) => { s[k] += v * q; }); } for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.max(0, Math.min(1, s[k] / W[k])); }
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, 1, 0, gl.RGBA, gl.FLOAT, a);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  dispose() {
    this.free(this.pt, this.mom, this.bl, this.cell, this.gv, this.wv, this.pr, this.ph, this.phL, this.dens, this.densW, this.ink, this.st);
    for (const q of Object.values(this.progs)) this.gl.deleteProgram(q.p); this.gl.deleteTexture(this.lut); this.gl.deleteBuffer(this.pbo); this.st = null;
  }
}
