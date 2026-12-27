// Geometry helpers. Every hard edge in the watch gets a real bevel here, because a bevel is what catches the light.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from '../../../vendor/three-addons.min.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const build = (pos, nor, idx) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (idx) g.setIndex(idx);
  return g;
};

// Profile corners are [r, z, fillet, material of the segment that starts here].
// Fillets become arcs with their own smooth normals and take the material 'pol' unless told otherwise.
function runs(points, closed, filletMat = 'pol') {
  const n = points.length, out = [];
  const at = (i) => points[(i + n) % n];
  const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const ends = points.map((p, i) => {
    if ((!closed && (i === 0 || i === n - 1)) || !p[2]) return { a: p, b: p };
    const d0 = dir(p, at(i - 1)), d1 = dir(p, at(i + 1)), f = p[2];
    return { a: [p[0] + d0[0] * f, p[1] + d0[1] * f], b: [p[0] + d1[0] * f, p[1] + d1[1] * f], arc: true };
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, A = ends[i].b, B = ends[j].a, d = dir(points[i], points[j]), nn = [d[1], -d[0]];
    if (Math.hypot(B[0] - A[0], B[1] - A[1]) > 1e-5) out.push({ mat: points[i][3] || 'pol', v: [[...A, ...nn], [...B, ...nn]] });
    if (ends[j].arc) {
      const d2 = dir(points[j], points[(j + 1) % n]), n2 = [d2[1], -d2[0]], S = 4, v = [];
      for (let k = 0; k <= S; k++) {
        const t = k / S, u = 1 - t, P = points[j], a = ends[j].a, b = ends[j].b;
        const nx = nn[0] * u + n2[0] * t, ny = nn[1] * u + n2[1] * t, l = Math.hypot(nx, ny) || 1;
        v.push([u * u * a[0] + 2 * u * t * P[0] + t * t * b[0], u * u * a[1] + 2 * u * t * P[1] + t * t * b[1], nx / l, ny / l]);
      }
      out.push({ mat: filletMat, v });
    }
  }
  return out;
}

// Surface of revolution about z. Walk the profile counter-clockwise (outer wall upwards). Returns { material: geometry }.
export function lathe(points, { seg = 160, closed = true, arc = TAU, start = 0 } = {}) {
  const bins = {};
  for (const run of runs(points, closed)) {
    const b = (bins[run.mat] ??= { p: [], n: [], i: [] }), base = b.p.length / 3, m = run.v.length;
    for (let s = 0; s <= seg; s++) {
      const a = start + arc * s / seg, c = Math.cos(a), q = Math.sin(a);
      for (const [r, z, nr, nz] of run.v) { b.p.push(r * c, r * q, z); b.n.push(nr * c, nr * q, nz); }
    }
    for (let s = 0; s < seg; s++) for (let k = 0; k < m - 1; k++) {
      const a = base + s * m + k, d = a + m;
      b.i.push(a, d, d + 1, a, d + 1, a + 1);
    }
  }
  return Object.fromEntries(Object.entries(bins).map(([k, b]) => [k, build(b.p, b.n, b.i)]));
}
export const latheOne = (points, o) => mergeGeometries(Object.values(lathe(points, o)));

// Coin edge: a ring wall whose radius is scalloped `count` times. The valleys are sharp and the lands are round.
export function coinEdge({ r, z0, z1, depth, count, bevel, sub = 8 }) {
  const S = count * sub, prof = [];
  const zs = [[0, 0], [0.5, 0.55], [1, 1]];
  for (const [t, w] of zs) prof.push([z0 + bevel * t, w]);
  for (const [t, w] of [...zs].reverse()) prof.push([z1 - bevel * t, w]);
  const R = (a, w) => { const x = Math.abs(((a * count / TAU) % 1 + 1) % 1 - 0.5) * 2; return r - bevel * 0.8 * (1 - w) - depth * w * (1 - Math.sqrt(Math.max(0, 1 - x * x * 0.96))); };
  const p = [], n = [], idx = [], M = prof.length;
  for (let s = 0; s <= S; s++) {
    const a = TAU * s / S, c = Math.cos(a), q = Math.sin(a), e = TAU / S * 0.45;
    prof.forEach(([z, w], k) => {
      const rr = R(a, w), dr = (R(a + e, w) - R(a - e, w)) / (2 * e);
      const k0 = Math.max(0, k - 1), k1 = Math.min(M - 1, k + 1), dz = prof[k1][0] - prof[k0][0], drz = R(a, prof[k1][1]) - R(a, prof[k0][1]);
      const v = new THREE.Vector3(-q * rr + c * dr, c * rr + q * dr, 0).cross(new THREE.Vector3(c * drz, q * drz, dz)).normalize();
      p.push(rr * c, rr * q, z); n.push(v.x, v.y, v.z);
    });
  }
  for (let s = 0; s < S; s++) for (let k = 0; k < M - 1; k++) { const a = s * M + k, d = a + M; idx.push(a, d, d + 1, a, d + 1, a + 1); }
  return build(p, n, idx);
}

// Extrude a flat outline and split it into top, side, bevel and bottom so each can carry its own finish.
export function plate(shape, { depth, bevel = 0.012, seg = 2, curve = 12, crease = 0.62, z = 0 }) {
  const raw = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve, steps: 1 });
  raw.translate(0, 0, bevel + z); raw.deleteAttribute('uv');
  const g = toCreasedNormals(raw, crease), P = g.attributes.position.array, N = g.attributes.normal.array;
  const bins = { top: [[], []], bot: [[], []], side: [[], []], bevel: [[], []] };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.length; i += 9) {
    a.fromArray(P, i); b.fromArray(P, i + 3).sub(a); c.fromArray(P, i + 6).sub(a); b.cross(c); const l = b.length(); if (l < 1e-12) continue;
    const nz = b.z / l, k = nz > 0.985 ? 'top' : nz < -0.985 ? 'bot' : Math.abs(nz) < 0.03 ? 'side' : 'bevel';
    for (let j = 0; j < 9; j++) { bins[k][0].push(P[i + j]); bins[k][1].push(k === 'top' ? (j % 3 === 2 ? 1 : 0) : N[i + j]); }
  }
  return Object.fromEntries(Object.entries(bins).filter(([, v]) => v[0].length).map(([k, v]) => [k, build(...v)]));
}

export const merge = (list) => { const l = list.filter(Boolean).map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }); return l.length > 1 ? mergeGeometries(l) : l[0]; };
export const plateOne = (s, o) => merge(Object.values(plate(s, o)));

// Mirror without turning the surface inside out.
export function mirrored(geo, axis) {
  const g = (geo.index ? geo.toNonIndexed() : geo.clone()), k = 'xyz'.indexOf(axis);
  for (const name of ['position', 'normal']) {
    const a = g.attributes[name].array;
    for (let i = k; i < a.length; i += 3) a[i] *= -1;
    for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
  }
  return g;
}

// Horological gear: straight flanks, rounded (ogival) tips, crossed-out rim. Module m, z teeth, one tooth centred on angle 0.
export function gearShape({ z, m, spokes = 5, rim = 0.8, hub = 0.17, arm = 0.022, pinion = false, bore = 0 }) {
  const rp = z * m / 2, pitch = TAU / z, pts = [];
  const half = pinion ? [[-0.36, -1.35], [-0.2, -1.1], [-0.19, 0], [-0.16, 0.45], [-0.08, 0.75], [0, 0.84]] : [[-0.33, -1.3], [-0.24, -1.12], [-0.235, 0], [-0.2, 0.55], [-0.115, 1.0], [0, 1.2]];
  const prof = [...half, ...half.slice(0, -1).reverse().map(([a, h]) => [-a, h])];
  for (let i = 0; i < z; i++) for (const [a, h] of prof) { const t = (i + a) * pitch, r = rp + h * m; pts.push(new THREE.Vector2(r * Math.cos(t), r * Math.sin(t))); }
  const s = new THREE.Shape(pts);
  if (spokes) {
    const ro = (rp - 1.3 * m) * rim, ri = hub * rp + 0.02;
    for (let i = 0; i < spokes; i++) {
      const a0 = TAU * i / spokes, a1 = TAU * (i + 1) / spokes, h = new THREE.Path();
      const go = Math.asin(arm / ro), gi = Math.asin(Math.min(0.95, arm / ri));
      h.absarc(0, 0, ro, a0 + go, a1 - go, false); h.absarc(0, 0, ri, a1 - gi, a0 + gi, true); h.closePath(); s.holes.push(h);
    }
  }
  if (bore) { const h = new THREE.Path(); h.absarc(0, 0, bore, 0, TAU, true); s.holes.push(h); }
  return s;
}

// Signed-distance outline -> smooth closed contours (marching squares). Bridges are drawn as unions of rounded limbs this way.
export const sd = {
  circle: (x, y, r) => (px, py) => Math.hypot(px - x, py - y) - r,
  limb: (x0, y0, r0, x1, y1, r1) => (px, py) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)); return Math.hypot(px - x0 - dx * t, py - y0 - dy * t) - lerp(r0, r1, t); },
  half: (nx, ny, d) => (px, py) => px * nx + py * ny - d,
  union: (k, ...f) => (x, y) => f.reduce((a, g) => { const b = g(x, y); if (a === null) return b; const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); }, null),
  cut: (k, a, ...f) => (x, y) => f.reduce((d, g) => { const b = -g(x, y), h = clamp(0.5 - 0.5 * (b - d) / k); return lerp(b, d, h) + k * h * (1 - h); }, a(x, y)),
};
export function contour(f, { size = 1.65, n = 200, step = 0.028 } = {}) {
  const h = size * 2 / n, v = [], next = new Map(), pt = new Map();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(f(-size + i * h, -size + j * h));
  const V = (i, j) => v[j * (n + 1) + i];
  const edge = (i, j, hor) => {
    const key = `${i},${j},${hor}`;
    if (!pt.has(key)) { const a = V(i, j), b = hor ? V(i + 1, j) : V(i, j + 1), t = a / (a - b); pt.set(key, [-size + (i + (hor ? t : 0)) * h, -size + (j + (hor ? 0 : t)) * h]); }
    return key;
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = (V(i, j) < 0) | (V(i + 1, j) < 0) << 1 | (V(i + 1, j + 1) < 0) << 2 | (V(i, j + 1) < 0) << 3;
    if (!c || c === 15) continue;
    const B = () => edge(i, j, true), T = () => edge(i, j + 1, true), L = () => edge(i, j, false), R = () => edge(i + 1, j, false);
    const go = (a, b) => next.set(a, b);
    // inside stays on the left of the direction of travel
    ({ 1: () => go(B(), L()), 2: () => go(R(), B()), 3: () => go(R(), L()), 4: () => go(T(), R()), 5: () => { go(B(), L()); go(T(), R()); }, 6: () => go(T(), B()), 7: () => go(T(), L()),
      8: () => go(L(), T()), 9: () => go(B(), T()), 10: () => { go(L(), T()); go(R(), B()); }, 11: () => go(R(), T()), 12: () => go(L(), R()), 13: () => go(B(), R()), 14: () => go(L(), B()) })[c]();
  }
  const loops = [];
  while (next.size) {
    let k = next.keys().next().value; const loop = [];
    while (next.has(k)) { loop.push(pt.get(k)); const q = next.get(k); next.delete(k); k = q; }
    if (loop.length < 12) continue;
    let len = 0; const acc = [0];
    for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); acc.push(len); }
    const m = Math.max(16, Math.round(len / step)); let out = [];
    for (let i = 0, s = 0; i < m; i++) { const d = len * i / m; while (acc[s + 1] < d) s++; const a = loop[s], b = loop[(s + 1) % loop.length], t = (d - acc[s]) / (acc[s + 1] - acc[s] || 1); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }
    for (let pass = 0; pass < 2; pass++) out = out.map((p, i) => { const a = out[(i + m - 1) % m], b = out[(i + 1) % m]; return [(a[0] + b[0]) * 0.25 + p[0] * 0.5, (a[1] + b[1]) * 0.25 + p[1] * 0.5]; });
    const area = out.reduce((s, p, i) => { const q = out[(i + 1) % m]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    loops.push({ pts: out, area });
  }
  const outer = loops.filter((l) => l.area > 0), inner = loops.filter((l) => l.area < 0);
  const has = (poly, [x, y]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
  return outer.map((l) => {
    const s = new THREE.Shape(l.pts.map((p) => new THREE.Vector2(...p)));
    s.holes = inner.filter((h) => has(l.pts, h.pts[0])).map((h) => new THREE.Path(h.pts.map((p) => new THREE.Vector2(...p))));
    return s;
  });
}

// Faceted baton: a long prism with a ridge down the middle and hipped ends. Lies along y, base at z = 0.
export function facet(w0, w1, l, side, ridge, hip = 0.5) {
  const h0 = hip * w0, h1 = hip * w1;
  const b = [[-w0 / 2, 0, 0], [w0 / 2, 0, 0], [w1 / 2, l, 0], [-w1 / 2, l, 0]], t = b.map(([x, y]) => [x, y, side]), r = [[0, h0, side + ridge], [0, l - h1, side + ridge]];
  const quad = (a, c, d, e) => [a, c, d, a, d, e], f = [
    ...quad(b[0], b[1], t[1], t[0]), ...quad(b[1], b[2], t[2], t[1]), ...quad(b[2], b[3], t[3], t[2]), ...quad(b[3], b[0], t[0], t[3]),
    ...quad(t[1], t[2], r[1], r[0]), ...quad(t[3], t[0], r[0], r[1]), t[0], t[1], r[0], t[2], t[3], r[1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); return g;
}
export const move = (g, x = 0, y = 0, z = 0, rz = 0) => { if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
