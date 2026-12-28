// The model kernel. A building is a list of convex solids. Because every piece is convex,
// a cut is exact: clipping returns a closed solid with a real cut face, which the renderer
// fills, the path tracer lights and the drawings hatch. No Three.js in here, so Node can use it.
// Axes: x east, y up, z south. Metres.

export const M = {
  concrete: 0, floor: 1, plaster: 2, brick: 3, oak: 4, darkwood: 5, glass: 6, water: 7, earth: 8, grass: 9,
  granite: 10, laterite: 11, metal: 12, steel: 13, leaf: 14, bark: 15, cloth: 16, books: 17, lamp: 18, figure: 19,
  gravel: 20, tile: 21, board: 22, sand: 23, frond: 24, thread: 25, slate: 26, sea: 27, hill: 28, terrazzo: 29,
  // cut faces, coloured by the old wash convention: masonry carmine, timber yellow, metal blue, earth umber
  cutMasonry: 40, cutTimber: 41, cutMetal: 42, cutEarth: 43, cutGlass: 44, cutWater: 45, cutSoft: 46,
};
const CUT = {};
for (const k of ['concrete', 'floor', 'plaster', 'brick', 'granite', 'laterite', 'tile', 'slate', 'terrazzo']) CUT[M[k]] = M.cutMasonry;
for (const k of ['oak', 'darkwood', 'bark', 'books']) CUT[M[k]] = M.cutTimber;
for (const k of ['metal', 'steel']) CUT[M[k]] = M.cutMetal;
for (const k of ['earth', 'grass', 'gravel', 'sand', 'hill']) CUT[M[k]] = M.cutEarth;
CUT[M.glass] = M.cutGlass; CUT[M.water] = CUT[M.sea] = M.cutWater;
export const cutMat = (m) => CUT[m] ?? M.cutSoft;
export const cutRank = { 43: 0, 45: 1, 46: 2, 40: 3, 41: 4, 42: 5, 44: 6 };

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let serial = 0;
const solid = (v, f, m, o = {}) => ({ v, f, m, seed: o.seed ?? ((serial = (serial * 16807 + 11) % 2147483647) % 997) / 997, ...o });

export function box(x0, y0, z0, x1, y1, z1, m, o) {
  if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  return solid(v, [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], m, o);
}
// Convex hexahedron from a bottom and a top ring; rings run in the same direction. Orientation is fixed from the centroid.
export function loft(bottom, top, m, o) {
  const n = bottom.length, v = [...bottom, ...top], f = [[...Array(n).keys()], [...Array(n).keys()].map((i) => i + n)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([i, j, j + n, i + n]); }
  return orient(solid(v, f, m, o));
}
export function orient(s) {
  const c = [0, 0, 0]; for (const p of s.v) for (let i = 0; i < 3; i++) c[i] += p[i] / s.v.length;
  s.f = s.f.map((l) => { const n = faceNormal(s.v, l); return dot(n, sub(s.v[l[0]], c)) < 0 ? [...l].reverse() : l; });
  return s;
}
export function faceNormal(v, l) { // Newell, safe for slivers
  const n = [0, 0, 0];
  for (let i = 0; i < l.length; i++) { const a = v[l[i]], b = v[l[(i + 1) % l.length]]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  return norm(n);
}
// Extrude a convex polygon given in plan [x,z] between two heights.
export const prism = (poly, y0, y1, m, o) => loft(poly.map(([x, z]) => [x, y0, z]), poly.map(([x, z]) => [x, y1, z]), m, o);
// Extrude a convex polygon given in elevation: axis 'x' uses [z,y], axis 'z' uses [x,y].
export const extrude = (poly, axis, a, b, m, o) => axis === 'x'
  ? loft(poly.map(([z, y]) => [a, y, z]), poly.map(([z, y]) => [b, y, z]), m, o)
  : loft(poly.map(([x, y]) => [x, y, a]), poly.map(([x, y]) => [x, y, b]), m, o);
export function tube(a, b, ra, rb, n, m, o = {}) {
  const d = norm(sub(b, a)), u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), w = cross(d, u);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.283185; return [0, 1, 2].map((k) => c[k] + r * (u[k] * Math.cos(t) + w[k] * Math.sin(t))); });
  const s = loft(ring(a, ra), ring(b, rb), m, o);
  s.nf = (p, fn) => { if (Math.abs(dot(fn, d)) > 0.9) return fn; const q = sub(p, a), h = dot(q, d); return norm([q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h]); };
  s.round = true; return s;
}
export const cyl = (x, z, r, y0, y1, m, n = 24, o) => tube([x, y0, z], [x, y1, z], r, r, n, m, o);

// Straight wall along x or z with rectangular openings [from, to, sill, head]; returns boxes.
export function wall(axis, from, to, t0, t1, y0, y1, m, openings = []) {
  const out = [], put = (a, b, c, d) => { if (b - a > 1e-4 && d - c > 1e-4) out.push(axis === 'x' ? box(a, c, t0, b, d, t1, m, { seed: 0.5 }) : box(t0, c, a, t1, d, b, m, { seed: 0.5 })); };
  const xs = [...new Set([from, to, ...openings.flatMap((o) => [o[0], o[1]])])].filter((x) => x >= from && x <= to).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const mid = (xs[i] + xs[i + 1]) / 2; let y = y0;
    for (const o of openings.filter((q) => q[0] < mid && q[1] > mid).sort((a, b) => a[2] - b[2])) { put(xs[i], xs[i + 1], y, o[2]); y = o[3]; }
    put(xs[i], xs[i + 1], y, y1);
  }
  return out;
}
// Ring of convex wedges between an inner radius and either an outer radius or a square of half-size `sq`.
export function ring(cx, cz, r0, r1, y0, y1, m, { n = 72, from = 0, to = 1, sq = 0, seed = 0.5 } = {}) {
  const out = [], k = Math.max(1, Math.round(n * (to - from)));
  const outer = (t) => { const c = Math.cos(t), s = Math.sin(t); if (!sq) return [cx + r1 * c, cz + r1 * s]; const q = sq / Math.max(Math.abs(c), Math.abs(s)); return [cx + q * c, cz + q * s]; };
  for (let i = 0; i < k; i++) {
    const a = (from + (to - from) * i / k) * 6.283185307, b = (from + (to - from) * (i + 1) / k) * 6.283185307;
    const pi = (t) => [cx + r0 * Math.cos(t), cz + r0 * Math.sin(t)];
    const s = prism([pi(a), pi(b), outer(b), outer(a)], y0, y1, m, { seed });
    const mid = (a + b) / 2, rm = r0;
    s.nf = (p, fn) => { if (Math.abs(fn[1]) > 0.5) return fn; const q = norm([p[0] - cx, 0, p[2] - cz]), h = dot(q, fn); if (Math.abs(h) < 0.9) return fn; if (h > 0 && sq) return fn; return h < 0 ? [-q[0], 0, -q[2]] : q; };
    s.uvf = (p, fn) => { if (Math.abs(fn[1]) > 0.5) return null; const q = norm([p[0] - cx, 0, p[2] - cz]); if (Math.abs(dot(q, fn)) < 0.9) return null; let t = Math.atan2(p[2] - cz, p[0] - cx); while (t < mid - 3.14159) t += 6.283185; while (t > mid + 3.14159) t -= 6.283185; return [t * (dot(q, fn) < 0 ? rm : r1 || sq), p[1]]; };
    s.round = true; out.push(s);
  }
  return out;
}
// Ground: triangular prisms over a grid, following h(x,z), leaving out the cells `skip` returns true for.
export function terrain(xs, zs, h, base, m, skip = () => false) {
  const out = [], mt = typeof m === 'function' ? m : () => m;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1], mx = (a + b) / 2, mz = (c + d) / 2;
    if (skip(mx, mz)) continue;
    const e = 1e-4, H = (x, z) => h(x + Math.sign(mx - x) * e, z + Math.sign(mz - z) * e);
    const hs = [H(a, c), H(b, c), H(b, d), H(a, d)], mm = mt(mx, mz);
    if (Math.max(...hs) - Math.min(...hs) < 1e-3) { out.push(box(a, base, c, b, hs[0], d, mm, { seed: 0.5, soft: 1 })); continue; }
    for (const t of [[0, 1, 2], [0, 2, 3]]) { const P = [[a, c], [b, c], [b, d], [a, d]]; out.push(loft(t.map((k) => [P[k][0], base, P[k][1]]), t.map((k) => [P[k][0], hs[k], P[k][1]]), mm, { seed: 0.5, soft: 1 })); }
  }
  return out;
}
export const steps = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

export function move(list, { x = 0, y = 0, z = 0, turn = 0 }) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (p) => [p[0] * c + p[2] * s + x, p[1] + y, -p[0] * s + p[2] * c + z], N = (n) => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c], Pi = (p) => { const a = p[0] - x, b = p[2] - z; return [a * c - b * s, p[1] - y, a * s + b * c]; }, Ni = (n) => [n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c];
  return list.map((q) => q.tri ? { ...q, tri: Float32Array.from({ length: q.tri.length }, (_, i) => { const k = i - i % 3; return P([q.tri[k], q.tri[k + 1], q.tri[k + 2]])[i % 3]; }) }
    : { ...q, v: q.v.map(P), nf: q.nf && ((p, n) => N(q.nf(Pi(p), Ni(n)))), uvf: undefined });
}

// Keep the half n·p <= d. Returns the same solid, null, or a new closed one whose cut face carries the cut colour.
export function clip(s, n, d) {
  const h = s.v.map((p) => dot(n, p) - d); let lo = Infinity, hi = -Infinity;
  for (const q of h) { if (q < lo) lo = q; if (q > hi) hi = q; }
  if (hi <= 1e-6) return s; if (lo >= -1e-6) return null;
  const v = s.v.slice(), H = h.slice(), key = new Map(), f = [], fm = [], capEdges = [];
  const mid = (a, b) => { const k = a < b ? a * 4096 + b : b * 4096 + a; if (!key.has(k)) { const t = H[a] / (H[a] - H[b]); key.set(k, v.length); v.push(s.v[a].map((q, i) => q + (s.v[b][i] - q) * t)); H.push(0); } return key.get(k); };
  s.f.forEach((l, fi) => {
    const o = [];
    for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; if (h[a] <= 0) o.push(a); if ((h[a] < 0 && h[b] > 0) || (h[a] > 0 && h[b] < 0)) o.push(mid(a, b)); }
    if (o.length > 2) { f.push(o); fm.push(s.fm ? s.fm[fi] : s.m); }
  });
  const on = [...new Set(f.flat())].filter((i) => Math.abs(H[i]) < 1e-7);
  if (on.length > 2) {
    const c = [0, 0, 0]; on.forEach((i) => v[i].forEach((q, k) => { c[k] += q / on.length; }));
    const u = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), w = cross(n, u);
    on.sort((a, b) => { const p = sub(v[a], c), q = sub(v[b], c); return Math.atan2(dot(p, w), dot(p, u)) - Math.atan2(dot(q, w), dot(q, u)); });
    f.push(on); fm.push(cutMat(s.m));
  }
  return { ...s, v, f, fm };
}
// Only the cut faces, as polygons, for the live view and for the drawings.
export function slice(list, n, d) {
  const out = [];
  for (const s of list) { if (s.tri || s.nocut) continue; let lo = Infinity, hi = -Infinity; for (const p of s.v) { const q = dot(n, p) - d; if (q < lo) lo = q; if (q > hi) hi = q; } if (lo >= -1e-6 || hi <= 1e-6) continue;
    const c = clip(s, n, d); if (c && c !== s && c.fm) { const i = c.fm.lastIndexOf(cutMat(s.m)); out.push({ poly: c.f[i].map((k) => c.v[k]), m: c.fm[i], src: s.m }); } }
  return out;
}

// Flatten to triangles. 18 floats of geometry + uv + normals per triangle.
const oct = (n) => { const l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]); let x = n[0] / l, z = n[2] / l; if (n[1] < 0) { const a = x; x = (1 - Math.abs(z)) * (a >= 0 ? 1 : -1); z = (1 - Math.abs(a)) * (z >= 0 ? 1 : -1); } return [x, z]; };
export function triangles(list, cut) {
  const P = [], N = [], U = [], A = []; // position, normal, uv, [material, seed]
  const add = (a, b, c, na, nb, nc, ua, ub, uc, m, s) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); U.push(...ua, ...ub, ...uc); A.push(m, s); };
  for (let s of list) {
    if (cut && s.at && dot(cut.n, s.at) > cut.d) continue;
    if (s.tri) {
      const t = s.tri; for (let i = 0; i < t.length; i += 9) {
        const a = [t[i], t[i + 1], t[i + 2]], b = [t[i + 3], t[i + 4], t[i + 5]], c = [t[i + 6], t[i + 7], t[i + 8]];
        if (cut && !s.nocut && dot(cut.n, a) > cut.d) continue;
        let n = norm(cross(sub(b, a), sub(c, a)));
        const na = s.nrm ? s.nrm(a, n) : n, nb = s.nrm ? s.nrm(b, n) : n, nc = s.nrm ? s.nrm(c, n) : n;
        add(a, b, c, na, nb, nc, s.nrm ? [a[0], a[2]] : [0, 0], s.nrm ? [b[0], b[2]] : [1, 0], s.nrm ? [c[0], c[2]] : [1, 1], s.m, s.solidSeed ?? ((i / 9 | 0) * 0.61803) % 1);
      } continue;
    }
    if (cut && !s.nocut) { s = clip(s, cut.n, cut.d); if (!s) continue; }
    let long = 1; if (s.m === M.oak || s.m === M.darkwood) { const e = [0, 1, 2].map((k) => Math.max(...s.v.map((p) => p[k])) - Math.min(...s.v.map((p) => p[k]))); long = e.indexOf(Math.max(...e)); }
    s.f.forEach((l, fi) => {
      const n = faceNormal(s.v, l), m = s.fm ? s.fm[fi] : s.m; if (!(Math.abs(dot(n, n) - 1) < 0.01)) return;
      let t, b;
      if (s.m === M.oak || s.m === M.darkwood) { const ax = [0, 0, 0]; ax[long] = 1; t = Math.abs(dot(ax, n)) > 0.9 ? norm(cross(n, [0.3, 1, 0.2])) : norm(sub(ax, n.map((q) => q * dot(ax, n)))); b = cross(n, t); }
      else if (Math.abs(n[1]) > 0.95) { t = [1, 0, 0]; b = [0, 0, 1]; } else { t = norm(cross([0, 1, 0], n)); b = cross(n, t); if (b[1] < 0) { b = b.map((q) => -q); } }
      const pts = l.map((i) => s.v[i]), uv = pts.map((p) => (s.uvf && s.uvf(p, n)) || [dot(p, t), Math.abs(n[1]) > 0.95 || s.m === M.oak || s.m === M.darkwood ? dot(p, b) : dot(p, b)]), ns = pts.map((p) => s.nf && m < 40 ? s.nf(p, n) : n);
      for (let i = 1; i < pts.length - 1; i++) add(pts[0], pts[i], pts[i + 1], ns[0], ns[i], ns[i + 1], uv[0], uv[i], uv[i + 1], m, s.seed);
    });
  }
  return { count: A.length / 2, pos: new Float32Array(P), nrm: new Float32Array(N), uv: new Float32Array(U), attr: new Float32Array(A), oct };
}
