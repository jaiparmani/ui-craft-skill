// Things that give scale: people, furniture, planting.
import { M, box, loft, tube, move, rng, norm, prism } from './solid.js';

const sq = (x, z, w, d, y) => [[x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d]];
const oval = (x, z, w, d, y, n = 10) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2831853; return [x + w * Math.cos(t), y, z + d * Math.sin(t)]; });
const round = (cx, cz, n) => ({ round: true, nf: (p, f) => Math.abs(f[1]) > 0.8 ? f : norm([p[0] - cx, 0, p[2] - cz]) });
// Scale figures: a coat, legs, a round head. Plain on purpose, like the card people in a model.
const ell = (x, y, z, a, b, c, m, seed) => { const q = ball(0, 0, 0, 1, m, 16), t = q.tri.map((v, i) => i % 3 === 0 ? x + v * a : i % 3 === 1 ? y + v * b : z + v * c); return { tri: t, m, solidSeed: seed, nrm: (p) => norm([(p[0] - x) / (a * a), (p[1] - y) / (b * b), (p[2] - z) / (c * c)]) }; };
export function person(x, y, z, turn = 0, { h = 1.72, seed = 0.3, sit = false, stride = 0.13, child = false } = {}) {
  const k = (child ? 1.15 : h) / 1.72, S = [], n = 18, leg = (seed * 7.7) % 1, c = Math.cos(turn), s = Math.sin(turn);
  const skin = (rings, sd) => { // a smooth stack of ovals: [y, centre z, half width, half depth, centre x]
    const t = [], P = (i, j) => { const [ry, rz, w, d, rx = 0] = rings[j], a = i / n * 6.2831853, ca = Math.cos(a), sa = Math.sin(a); return [rx + w * Math.sign(ca) * Math.abs(ca) ** 0.85, ry, rz + d * Math.sign(sa) * Math.abs(sa) ** 0.85]; };
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) t.push(...P(i, j), ...P(i, j + 1), ...P(i + 1, j + 1), ...P(i, j), ...P(i + 1, j + 1), ...P(i + 1, j));
    S.push({ tri: new Float32Array(t), m: M.figure, solidSeed: sd, nrm: (p, f) => { let r = rings[0]; for (const q of rings) if (q[0] <= p[1] + 1e-4) r = q; return norm([(p[0] - (r[4] || 0)) / (r[2] || 1), f[1], (p[2] - r[1]) / (r[3] || 1)]); } });
  };
  const limb = (a, b, r0, r1, sd) => S.push(tube(a, b, r0, r1, 12, M.figure, { seed: sd, nocut: true }));
  if (sit) {
    for (const q of [-1, 1]) { limb([q * 0.09, 0, 0.45], [q * 0.09, 0.47, 0.42], 0.045, 0.062, leg); limb([q * 0.09, 0.5, 0.45], [q * 0.08, 0.53, 0], 0.066, 0.085, leg); limb([q * 0.19, 0.98, 0.0], [q * 0.235, 0.74, 0.06], 0.048, 0.042, seed); limb([q * 0.235, 0.74, 0.06], [q * 0.1, 0.76, 0.33], 0.042, 0.03, seed); }
    skin([[0.43, 0, 0.165, 0.13], [0.6, -0.02, 0.155, 0.115], [0.8, -0.02, 0.17, 0.105], [0.98, 0, 0.195, 0.095], [1.03, 0.01, 0.13, 0.07], [1.07, 0.02, 0.055, 0.05], [1.14, 0.04, 0.05, 0.05]], seed); S.push(ell(0, 1.23, 0.055, 0.077, 0.115, 0.095, M.figure, 0.9), ell(0, 1.26, 0.035, 0.083, 0.1, 0.095, M.figure, 0.15));
  } else {
    limb([-0.08, 0, stride], [-0.075, 0.62, stride * 0.35], 0.04, 0.065, leg); limb([0.08, 0, -stride], [0.075, 0.62, -stride * 0.35], 0.04, 0.065, leg); S.push(ell(-0.08, 0.035, stride + 0.05, 0.045, 0.04, 0.125, M.figure, 0.1), ell(0.08, 0.035, -stride + 0.05, 0.045, 0.04, 0.125, M.figure, 0.1));
    skin([[0.56, 0, 0.0, 0.0], [0.56, 0, 0.185, 0.15], [0.85, 0, 0.165, 0.125], [1.08, 0, 0.15, 0.105], [1.28, 0, 0.18, 0.11], [1.39, 0, 0.185, 0.095], [1.44, 0.005, 0.12, 0.07], [1.48, 0.01, 0.055, 0.05], [1.54, 0.02, 0.05, 0.05]], seed);
    for (const q of [-1, 1]) { limb([q * 0.185, 1.37, 0], [q * 0.225, 1.1, -q * stride * 0.3], 0.05, 0.042, seed); limb([q * 0.225, 1.1, -q * stride * 0.3], [q * 0.215, 0.82, -q * stride * 0.8 + 0.06], 0.042, 0.03, seed); }
    S.push(ell(0, 1.61, 0.025, 0.077, 0.112, 0.095, M.figure, 0.9), ell(0, 1.64, 0.005, 0.083, 0.095, 0.095, M.figure, 0.15));
  }
  const P = (p) => { const a = p.map((q) => q * k); return [a[0] * c + a[2] * s + x, a[1] + y, -a[0] * s + a[2] * c + z]; }, Pi = (p) => { const a = p[0] - x, b = p[2] - z; return [(a * c - b * s) / k, (p[1] - y) / k, (a * s + b * c) / k]; }, N = (v) => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c], Ni = (v) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
  return S.map((q) => { const nn = q.nrm || q.nf, o = { ...q, at: [x, y, z], nocut: true }; if (q.tri) { const t = new Float32Array(q.tri.length); for (let i = 0; i < t.length; i += 3) t.set(P([q.tri[i], q.tri[i + 1], q.tri[i + 2]]), i); o.tri = t; o.nrm = (p, f) => N(nn(Pi(p), Ni(f))); } else { o.v = q.v.map(P); o.nf = (p, f) => N(nn(Pi(p), Ni(f))); } return o; });
}
export function chair(x, y, z, turn = 0, m = M.oak) {
  const S = [box(-0.22, 0.42, -0.22, 0.22, 0.45, 0.22, m)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) S.push(loft(sq(a * 0.2, b * 0.2, 0.014, 0.014, 0), sq(a * 0.19, b * 0.19, 0.018, 0.018, 0.42), m));
  for (const a of [-1, 1]) S.push(loft(sq(a * 0.19, -0.2, 0.014, 0.014, 0.45), sq(a * 0.19, -0.26, 0.012, 0.012, 0.8), m)); S.push(loft(sq(0, -0.245, 0.21, 0.011, 0.66), sq(0, -0.262, 0.21, 0.011, 0.8), m));
  return move(S, { x, y, z, turn });
}
export function table(x, y, z, l, w, turn = 0, m = M.oak, h = 0.74) {
  const S = [box(-l / 2, h - 0.045, -w / 2, l / 2, h, w / 2, m)];
  for (const a of [-1, 1]) { S.push(box(a * (l / 2 - 0.5) - 0.03, 0, -w / 2 + 0.08, a * (l / 2 - 0.5) + 0.03, h - 0.045, -w / 2 + 0.17, m), box(a * (l / 2 - 0.5) - 0.03, 0, w / 2 - 0.17, a * (l / 2 - 0.5) + 0.03, h - 0.045, w / 2 - 0.08, m), box(a * (l / 2 - 0.5) - 0.03, h - 0.14, -w / 2 + 0.17, a * (l / 2 - 0.5) + 0.03, h - 0.045, w / 2 - 0.17, m)); }
  S.push(box(-l / 2 + 0.53, h - 0.12, -0.02, l / 2 - 0.53, h - 0.05, 0.02, m)); return move(S, { x, y, z, turn });
}
export function sofa(x, y, z, l, turn = 0, seed = 0.2) {
  const n = Math.round(l / 0.85), S = [box(-l / 2, 0.1, -0.42, l / 2, 0.2, 0.42, M.oak)], w = (l - 0.06) / n, o = { seed };
  for (let i = 0; i < n; i++) { const a = -l / 2 + 0.03 + i * w; S.push(loft([[a + 0.01, 0.2, -0.38], [a + w - 0.01, 0.2, -0.38], [a + w - 0.01, 0.2, 0.41], [a + 0.01, 0.2, 0.41]], [[a + 0.035, 0.41, -0.36], [a + w - 0.035, 0.41, -0.36], [a + w - 0.035, 0.41, 0.385], [a + 0.035, 0.41, 0.385]], M.cloth, o), loft([[a + 0.02, 0.41, -0.41], [a + w - 0.02, 0.41, -0.41], [a + w - 0.02, 0.41, -0.2], [a + 0.02, 0.41, -0.2]], [[a + 0.05, 0.76, -0.43], [a + w - 0.05, 0.76, -0.43], [a + w - 0.05, 0.76, -0.32], [a + 0.05, 0.76, -0.32]], M.cloth, o)); }
  return move(S, { x, y, z, turn });
}
export const stool = (x, y, z, m = M.oak) => [tube([x, y + 0.4, z], [x, y + 0.45, z], 0.17, 0.17, 20, m), ...[0, 2.1, 4.2].map((t) => tube([x + 0.15 * Math.cos(t), y, z + 0.15 * Math.sin(t)], [x + 0.09 * Math.cos(t), y + 0.4, z + 0.09 * Math.sin(t)], 0.013, 0.016, 8, m))];
export const pendant = (x, y, z, top, r = 0.09) => [tube([x, y + r, z], [x, top, z], 0.005, 0.005, 5, M.steel, { nocut: true }), ball(x, y, z, r, M.lamp), tube([x, y + r * 0.5, z], [x, y + r * 1.5, z], r * 1.02, r * 0.5, 16, M.steel)];
export function ball(x, y, z, r, m, n = 12) {
  const t = [], P = (i, j) => { const a = i / n * 6.2831853, b = (j / (n / 2) - 0.5) * 3.14159265; return [x + r * Math.cos(b) * Math.cos(a), y + r * Math.sin(b), z + r * Math.cos(b) * Math.sin(a)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) t.push(...P(i, j), ...P(i, j + 1), ...P(i + 1, j + 1), ...P(i, j), ...P(i + 1, j + 1), ...P(i + 1, j));
  return { tri: new Float32Array(t), m, nrm: (p) => norm([p[0] - x, p[1] - y, p[2] - z]) };
}
export function olive(x, y, z, { h = 4.2, r = 1.9, seed = 1, leaves = 2600, size = 0.085 } = {}) {
  const R = rng(seed * 7919 + 13), S = [], tips = [], T = [];
  const grow = (p, d, len, rad, lvl) => {
    let q = p; const n = lvl ? 2 : 3;
    for (let i = 0; i < n; i++) { const e = norm([d[0] + (R() - 0.5) * 0.5, d[1] + (R() - 0.3) * 0.25, d[2] + (R() - 0.5) * 0.5]), w = [q[0] + e[0] * len / n, q[1] + e[1] * len / n, q[2] + e[2] * len / n], r2 = rad * 0.82; S.push(tube(q, w, rad, r2, 9, M.bark)); q = w; rad = r2; d = e; }
    if (lvl === 3) { tips.push(q); return; } const k = lvl ? 3 : 4, a0 = R() * 6.28;
    for (let i = 0; i < k; i++) { const a = a0 + i / k * 6.28 + R() * 0.7, t = 0.55 + R() * 0.35; grow(q, norm([d[0] * 0.5 + Math.cos(a) * t, d[1] * 0.45 + 0.25 + R() * 0.3, d[2] * 0.5 + Math.sin(a) * t]), len * (0.62 + R() * 0.16), rad * 0.66, lvl + 1); }
  };
  grow([x, y - 0.1, z], [0.08, 1, 0.05], h * 0.33, 0.055 * h * 0.75, 0);
  for (let i = 0; i < leaves; i++) {
    const c = tips[R() * tips.length | 0], g = () => (R() + R() + R() - 1.5) * r * 0.36, p = [c[0] + g(), c[1] + g() * 0.72, c[2] + g()], a = R() * 6.28, e = (R() - 0.35) * 1.5, L = size * (0.7 + R() * 0.8), u = [Math.cos(a) * Math.cos(e) * L, Math.sin(e) * L, Math.sin(a) * Math.cos(e) * L], b = R() * 6.28, w = norm([Math.cos(b), R() - 0.5, Math.sin(b)]).map((k) => k * L * 0.3);
    T.push(p[0] - u[0], p[1] - u[1], p[2] - u[2], p[0] + w[0], p[1] + w[1], p[2] + w[2], p[0] + u[0], p[1] + u[1], p[2] + u[2], p[0] - u[0], p[1] - u[1], p[2] - u[2], p[0] + u[0], p[1] + u[1], p[2] + u[2], p[0] - w[0], p[1] - w[1], p[2] - w[2]);
  }
  S.push({ tri: new Float32Array(T), m: M.leaf, veg: true }); return S.map((s) => ({ ...s, plant: true }));
}
export function palm(x, y, z, { h = 9, seed = 1, fronds = 17, len = 3.4, lean = 0.12 } = {}) {
  const R = rng(seed * 104729 + 7), S = [], T = [], a0 = R() * 6.28; let p = [x, y - 0.2, z];
  for (let i = 0; i < 9; i++) { const t = (i + 1) / 9, q = [x + Math.cos(a0) * lean * h * t * t, y + h * t, z + Math.sin(a0) * lean * h * t * t]; S.push(tube(p, q, 0.17 - 0.06 * i / 9, 0.17 - 0.06 * t, 12, M.bark)); p = q; }
  for (let f = 0; f < fronds; f++) {
    const a = f * 2.39996 + R() * 0.3, up = 1.15 - 1.6 * (f / fronds), n = 22; let c = [...p], e = up; const L = len * (0.85 + R() * 0.3);
    for (let i = 0; i < n; i++) {
      const s = L / n, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], q = [c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s], sd = [-Math.sin(a), 0, Math.cos(a)], w = 0.72 * Math.sin(Math.PI * Math.pow((i + 1.5) / (n + 2), 0.62)) * (0.9 + R() * 0.2);
      for (const g of [-1, 1]) { const tip = [q[0] + sd[0] * g * w + d[0] * w * 0.55, q[1] - w * 0.42 + d[1] * w * 0.4, q[2] + sd[2] * g * w + d[2] * w * 0.55], b2 = [c[0] + d[0] * s * 0.42, c[1] + d[1] * s * 0.42, c[2] + d[2] * s * 0.42]; T.push(...c, ...b2, ...tip); }
      const k = 0.02; T.push(c[0] + sd[0] * k, c[1], c[2] + sd[2] * k, c[0] - sd[0] * k, c[1], c[2] - sd[2] * k, ...q); c = q; e -= 0.085 + 0.05 * i / n;
    }
  }
  S.push({ tri: new Float32Array(T), m: M.frond, veg: true }); return S.map((s) => ({ ...s, plant: true }));
}
// Dry grass: single-triangle blades in tufts, scattered where `ok(x,z)` allows, at height `h(x,z)`.
export function grass(n, x0, z0, x1, z1, h, { seed = 5, tall = 0.35, ok = () => true, blades = 9 } = {}) {
  const R = rng(seed), T = [];
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!ok(x, z)) continue; const y = h(x, z), k = tall * (0.5 + R());
    for (let b = 0; b < blades; b++) { const a = R() * 6.28, r = R() * 0.09, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, l = k * (0.6 + R() * 0.6), w = 0.006, t = R() * 6.28, bend = 0.15 + R() * 0.45; T.push(px - Math.sin(t) * w, y - 0.02, pz + Math.cos(t) * w, px + Math.sin(t) * w, y - 0.02, pz - Math.cos(t) * w, px + Math.cos(t) * l * bend, y + l, pz + Math.sin(t) * l * bend); } }
  return { tri: new Float32Array(T), m: M.grass, plant: true, tuft: true };
}
// Land beyond the model block, out to the horizon: rings that widen with distance.
export function horizon(h, bx0, bz0, bx1, bz1, far, m = M.hill) {
  const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, hx = (bx1 - bx0) / 2, hz = (bz1 - bz0) / 2, n = 120, rings = 40, T = [];
  const P = (i, j) => { const t = i / n * 8, s = Math.floor(t) % 8, f = t - Math.floor(t); const c = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]], u = c[s][0] + (c[s + 1][0] - c[s][0]) * f, v = c[s][1] + (c[s + 1][1] - c[s][1]) * f, k = Math.pow(j / rings, 2.6) * far, x = cx + u * hx + u * k / Math.hypot(u, v), z = cz + v * hz + v * k / Math.hypot(u, v); return [x, h(x, z), z]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) T.push(...P(i, j), ...P(i + 1, j + 1), ...P(i + 1, j), ...P(i, j), ...P(i, j + 1), ...P(i + 1, j + 1));
  const e = 0.4; return { tri: new Float32Array(T), m, nocut: true, far: true, nrm: (p) => norm([(h(p[0] - e, p[2]) - h(p[0] + e, p[2])) / (2 * e), 1, (h(p[0], p[2] - e) - h(p[0], p[2] + e)) / (2 * e)]) };
}
export const books = (axis, a, b, y, t0, t1, seed = 1) => { const R = rng(seed * 31 + 5), out = []; let u = a; while (u < b - 0.12) { const w = Math.min(b - u, 0.2 + R() * 0.5), h = 0.2 + R() * 0.075; if (R() > 0.1) out.push(axis === 'x' ? box(u, y, t0, u + w - 0.004, y + h, t1 - R() * 0.03, M.books, { seed: R() }) : box(t0, y, u, t1 - R() * 0.03, y + h, u + w - 0.004, M.books, { seed: R() })); u += w; } return out; };
