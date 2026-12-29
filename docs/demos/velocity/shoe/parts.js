// Turns the form into meshes. Each part is a plain BufferGeometry in shoe millimetres, so one deform shader can move them all together.
import * as THREE from 'three';
import * as F from './form.js';
const { clamp, lerp, smooth, bump, uOf, sOf, mad, norm, cross, sub, skin, upper, upperN, outline, yBottom, yPlate, yRim } = F;

// Grid of points to a geometry with smooth normals. wrapU closes the ring; flip turns the faces round.
export function* grid(nu, nv, fn, { wrapU = false, flip = false, uv } = {}) {
  const W = nu + 1, pos = new Float32Array(W * (nv + 1) * 3), uvs = new Float32Array(W * (nv + 1) * 2), uv1 = new Float32Array(W * (nv + 1) * 2), nor = new Float32Array(pos.length), idx = [];
  for (let j = 0; j <= nv; j++, yield) for (let i = 0; i <= nu; i++) {
    const a = i / nu, b = j / nv, k = j * W + i, p = fn(wrapU && i === nu ? 0 : a, b);
    pos.set(p, k * 3); uv1.set([a, b], k * 2);
    uvs.set(uv ? uv(a, b, p) : [a, b], k * 2);
    if (i < nu && j < nv) { const c = k + 1, d = k + W, e = d + 1; flip ? idx.push(k, d, c, c, d, e) : idx.push(k, c, d, c, e, d); }
  }
  const P = (i, j) => { const k = (j * W + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
  for (let j = 0; j <= nv; j++, yield) for (let i = 0; i <= nu; i++) {
    const i0 = wrapU ? (i + nu - 1) % nu : Math.max(0, i - 1), i1 = wrapU ? (i + 1) % nu : Math.min(nu, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nv, j + 1);
    let du = sub(P(i1, j), P(i0, j)), dv = sub(P(i, j1), P(i, j0));
    if (Math.hypot(...du) < 1e-4) du = sub(P(i1, j ? j - 1 : 1), P(i0, j ? j - 1 : 1));
    if (Math.hypot(...dv) < 1e-4) dv = sub(P(i, clamp(j + 2, 0, nv)), P(i, clamp(j - 2, 0, nv)));
    const c = cross(du, dv), at = (j * W + i) * 3; if (j && Math.hypot(...c) < 1e-5) { for (let a = 0; a < 3; a++) nor[at + a] = nor[at - W * 3 + a]; continue; } // collapsed end of a cap
    const n = norm(c); nor.set(flip ? n.map((v) => -v) : n, at);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); g.setIndex(idx);
  return g;
}
export function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const out = new THREE.BufferGeometry(), idx = new Uint32Array(ni);
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 2]]) {
    const a = new Float32Array(nv * size); let o = 0;
    for (const g of list) { const s = g.attributes[name] || g.attributes.uv; a.set(s.array, o); o += g.attributes.position.count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  let o = 0, b = 0; for (const g of list) { for (const i of g.index.array) idx[o++] = i + b; b += g.attributes.position.count; g.dispose(); }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
// Sweep a rounded flat section along a 3D path. up(t) gives the face normal, so laces lie on the surface instead of twisting.
export function* ribbon(pts, w, h, { up = () => [0, 1, 0], seg = 48, round = 10, taper = 0 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), len = c.getLength();
  const Q = Array.from({ length: seg + 1 }, (_, i) => { const t = i / seg, p = c.getPointAt(t).toArray(), d = c.getTangentAt(t).toArray(), s = norm(cross(d, up(t, p))); return { p, s, n: cross(s, d) }; });
  const body = yield* grid(round * 2, seg, (a, b) => {
    const q = Q[Math.round(b * seg)], th = a * Math.PI * 2, k = taper ? Math.min(1, 0.35 + Math.min(b, 1 - b) * taper) : 1;
    const cs = Math.cos(th), sn = Math.sin(th), x = Math.sign(cs) * Math.abs(cs) ** 0.7 * w / 2 * k, y = Math.sign(sn) * Math.abs(sn) ** 0.8 * h / 2;
    return [0, 1, 2].map((i) => q.p[i] + q.s[i] * x + q.n[i] * y);
  }, { wrapU: true, uv: (a, b) => [a * (w * 2 + h * 2), b * len] });
  return body;
}
// A raised film on the upper: domain a,b in 0..1 mapped to (u,v), thickness falling to nothing at its border.
function* film(nu, nv, map, h, { edge = 0.06, open = '', lift = 0.15 } = {}) {
  const e = (t) => smooth(0, 1, t);
  return yield* grid(nu, nv, (a, b) => {
    const [u, v] = map(a, b), fa = open.includes('u') ? 1 : e(Math.min(a, 1 - a) / edge * (nu / nv > 3 ? 4 : 1)), fb = Math.min(open.includes('0') ? 1 : e(b / edge), open.includes('1') ? 1 : e((1 - b) / edge));
    return skin(u, clamp(v), -0.6 + (h + 0.6 + lift) * Math.min(fa, fb));
  }, { uv: (a, b, p) => { const [u, v] = map(a, b); return [u * 640, v * 95]; } });
}
const thick = (u) => lerp(2.2, 8.5, F.collar(u));

// A generator: it yields after every row of points, so the page stays usable while the shoe is made (see pace.js).
export function* buildShoe(q = 1) {
  const n = (v) => Math.max(4, Math.round(v * q)), S = {};
  // --- upper: outer skin, rolled opening edge, then down the inside
  const NU = n(360);
  S.knit = yield* grid(NU, n(72), (u, v) => skin(u, v), { wrapU: true, uv: (u, v) => [u * 640, v * 95] });
  const edgeN = (u) => { const c = skin(u, 1), n0 = upperN(u, 0.995), t = thick(u); return { c, n0, t, d: norm(sub(skin(u, 1), skin(u, 0.97))) }; };
  S.lining = yield* grid(NU, n(44), (u, b) => {
    const { c, n0, t, d } = edgeN(u);
    if (b < 0.32) { const th = (b / 0.32) * Math.PI, m = mad(c, n0, -t / 2); return mad(mad(m, n0, Math.cos(th) * t / 2), d, Math.sin(th) * t * 0.42); }
    const v = 1 - (b - 0.32) / 0.68, tt = lerp(2.4, t, smooth(0.35, 0.95, v)); return mad(upper(u, v), upperN(u, clamp(v, 0, 0.995)), -tt);
  }, { wrapU: true, uv: (u, b) => [u * 640, b * 110] });
  // --- sockliner
  S.sock = yield* grid(n(160), n(20), (u, b) => { const [x, z] = outline(u, -9), cx = clamp(x, 42, 262), k = b; return [lerp(x, cx, k), 47 - 3 * smooth(60, 200, x) + 3 * (1 - k) ** 3, lerp(z, -4 * smooth(180, 280, x), k)]; }, { wrapU: true, uv: (u, b) => [u * 640, b * 40] });

  // --- tongue
  const crest = [F.spline([[0, 226], [0.18, 204], [0.45, 168], [0.72, 134], [0.88, 112], [1, 97]]), F.spline([[0, 66], [0.18, 78.5], [0.45, 93.5], [0.72, 111], [0.88, 125.5], [1, 144]])];
  const cAt = (t) => [crest[0](t), crest[1](t), 0];
  const cN = (t) => { const a = cAt(Math.max(0, t - 0.01)), b = cAt(Math.min(1, t + 0.01)), d = norm(sub(b, a)); return [d[1], -d[0], 0].map((v) => (d[0] < 0 ? v : -v)); };
  const endOf = (t) => Math.sqrt(clamp(1 - clamp((t - 0.9) / 0.1) ** 2.4));
  const tongueAt = (t, w, lift = 0) => { // w -1..1 across, lift along the normal
    const hw = lerp(19, 26, smooth(0, 0.6, t)) * (0.72 + 0.28 * endOf(t)), p = cAt(t), m = cN(t), z = Math.sin(w * 1.15) / Math.sin(1.15) * hw;
    return F.bend(mad([p[0], p[1], z], m, lift - 19 * (1 - Math.cos(w * 1.15)) * (hw / 25) ** 2));
  };
  S.tongueN = cN;
  const pad = (t) => 2.2 + 3.8 * smooth(0.72, 0.93, t);
  S.tongue = yield* grid(n(40), n(90), (a, b0) => { const b = lerp(b0, 1 - (1 - b0) ** 2, smooth(0.4, 0.9, b0)); // closed section: over the top, round the side, back underneath
    const th = a * Math.PI * 2, w = Math.cos(th), s = Math.sin(th), end = endOf(b), T = pad(b) * Math.max(0.06, end);
    return tongueAt(b, clamp(Math.sign(w) * Math.abs(w) ** 0.72, -1, 1), Math.sign(s) * Math.abs(s) ** 0.55 * T / 2 - 1);
  }, { wrapU: true, flip: true, uv: (a, b) => [a * 110, b * 150] });

  // --- films: eyestay, toe overlay, heel clip, side mark
  const memo = new Map(), vEdge = (u, mm) => { const k = Math.round(u * 1e5) * 1000 + Math.round(mm * 10); if (!memo.has(k)) memo.set(k, F.vFromEdge(u, mm)); return memo.get(k); };
  const stayW = (s) => lerp(15, 17.5, smooth(4, 7.5, Math.abs(s))) + 5 * smooth(7.6, 9, Math.abs(s));
  const stay = (a, b) => { const s = lerp(3.85, 14.15, a), u = s <= 9 ? uOf(s) : uOf(s - 18), ss = s <= 9 ? s : s - 18; return [u, lerp(vEdge(u, stayW(ss) * lerp(0.6, 1, smooth(0, 0.07, Math.min(a, 1 - a)))), 1, b)]; };
  S.stay = yield* film(n(260), n(16), stay, 1.0, { open: '1', edge: 0.1 });
  const toe = (a, b) => { const u = lerp(uOf(6.1), uOf(-6.1), a), k = Math.sin(a * Math.PI), top = 0.2 + 0.23 * smooth(0, 1, k) + 0.05 * k ** 8; return [u, lerp(0.02, top * smooth(-0.05, 0.12, Math.min(a, 1 - a) + 0.02), b)]; };
  S.toe = yield* film(n(200), n(26), toe, 1.0, { open: '0', edge: 0.1 });
  const clip = (a, b) => { const s = lerp(-3.35, 3.35, a), k = 1 - Math.abs(a * 2 - 1); return [uOf(s), lerp(0.02, 0.035 + 0.63 * smooth(-0.12, 0.8, k) ** 1.1, b)]; };
  S.clip = yield* film(n(150), n(40), (a, b) => { const [u, v] = clip(a, b); return [u, v]; }, 2.0, { open: '0', edge: 0.08 });
  // Side mark: three lanes going round a bend, drawn in arc length so the spacing stays even
  const marks = [];
  for (const side of [1, -1]) for (let k = 0; k < 3; k++) {
    const r = 0.21 - k * 0.062, cs = 5.35, cv = 0.44, tail = [2.62 + k * 0.17, 3.28 + k * 0.1], arc = r * 95 * Math.PI, S1 = 42;
    const c = (t) => { // lower straight, half circle, upper straight; returns station and height
      const a = 0.42, d = 0.68;
      if (t < a) { const q = t / a; return [lerp(tail[0], cs, q), cv - r + 0.0 * q]; }
      if (t < d) { const th = (t - a) / (d - a) * Math.PI - Math.PI / 2; return [cs + Math.cos(th) * r * 95 / S1, cv + Math.sin(th) * r]; }
      const q = (t - d) / (1 - d); return [lerp(cs, tail[1], q), cv + r + 0.05 * q * q];
    };
    marks.push(yield* film(n(150), n(8), (a, b) => {
      const p = c(a), q0 = c(Math.max(0, a - 0.004)), q1 = c(Math.min(1, a + 0.004)), dx = (q1[0] - q0[0]) * S1, dy = (q1[1] - q0[1]) * 95, l = Math.hypot(dx, dy) || 1, w = (b - 0.5) * lerp(0.5, 3.3, smooth(0, 0.3, Math.min(a, 1 - a) * 1.6 + 0.03));
      return [uOf(side * (p[0] - dy / l * w / S1)), p[1] + dx / l * w / 95];
    }, 0.6, { edge: 0.2 }));
    if (side < 0) { const g = marks.at(-1), ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < g.attributes.normal.array.length; i++) g.attributes.normal.array[i] *= -1; }
  }
  S.mark = merge(marks);

  // --- pull tab: a webbing loop over the heel
  const tab = [skin(0, 0.8, 0.8), skin(0, 0.93, 1.2), [1.5, 131, 0], [-1, 142, 0], [4, 146.5, 0], [10, 140, 0], [14, 126, 0], [18, 112, 0]];
  S.tab = yield* ribbon(tab, 13, 1.7, { up: () => [0, 0, 1], seg: n(60) });
  { // the section must be wide in z, so sweep again with the side as the frame
    S.tab.dispose(); const c = new THREE.CatmullRomCurve3(tab.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    S.tab = yield* grid(n(20), n(60), (a, b) => { const p = c.getPointAt(b), d = c.getTangentAt(b), th = a * Math.PI * 2, x = Math.sign(Math.cos(th)) * Math.abs(Math.cos(th)) ** 0.5 * 6.5, y = Math.sin(th) * 0.9; return [p.x - d.y * y, p.y + d.x * y, p.z + x]; }, { wrapU: true, uv: (a, b) => [a * 28, b * 90] });
  }

  // --- laces
  const L = [], holes = [], rows = 6, eye = (side, i) => { const s = lerp(7.35, 4.0, (i / (rows - 1)) ** 0.96), u = uOf(side * s); return { u, v: vEdge(u, 7.6) }; };
  const tOf = (x) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; crest[0](m) > x ? a = m : b = m; } return (a + b) / 2; };
  for (let i = 0; i < rows; i++) for (const side of [1, -1]) {
    const e = eye(side, i), p = skin(e.u, e.v, 1.3), m = upperN(e.u, e.v); holes.push({ p, m });
    if (i === rows - 1) continue;
    const f = eye(-side, i + 1), r = skin(f.u, f.v, 1.6), over = side > 0 ? 2.6 : 1.2, mid = [(p[0] + r[0]) / 2, 0, (p[2] + r[2]) / 2], t = tOf(mid[0]);
    const top = (w) => tongueAt(t + (w * side) * -0.0, 0, 0);
    const c = tongueAt(t, 0, pad(t) / 2 + over), q1 = [lerp(p[0], c[0], 0.5), 0, lerp(p[2], c[2], 0.5)], q2 = [lerp(r[0], c[0], 0.5), 0, lerp(r[2], c[2], 0.5)];
    q1[1] = lerp(p[1], c[1], 0.68); q2[1] = lerp(r[1], c[1], 0.68);
    L.push(yield* ribbon([mad(p, m, -3), mad(p, m, 0.6), q1, c, q2, mad(r, upperN(f.u, f.v), 0.6), mad(r, upperN(f.u, f.v), -3)], 6.4, 1.5, { seg: n(46), round: n(8), up: (k, pt) => { const nn = cN(tOf(pt[0])); return norm([nn[0], nn[1], (pt[2] - c[2]) * 0.035]); } }));
  }
  { // bow: knot, two loops, two tails
    const a = eye(1, 5), b = eye(-1, 5), t = tOf((skin(a.u, a.v)[0] + skin(b.u, b.v)[0]) / 2 - 3), k = tongueAt(t, 0, pad(t) / 2 + 3), nk = cN(t), along = norm(cross(nk, [0, 0, 1]));
    const at = (f, s, h) => [0, 1, 2].map((i) => k[i] + along[i] * f + nk[i] * h + (i === 2 ? s : 0));
    for (const [e, sd] of [[a, 1], [b, -1]]) { const p = skin(e.u, e.v, 1.3), m = upperN(e.u, e.v); L.push(yield* ribbon([mad(p, m, -3), mad(p, m, 0.8), [lerp(p[0], k[0], 0.55), lerp(p[1], k[1], 0.75), lerp(p[2], k[2], 0.55)], k], 6.2, 1.5, { seg: n(26), round: n(8), up: () => norm([nk[0], nk[1], sd * 0.4]) })); }
    for (const sd of [1, -1]) {
      L.push(yield* ribbon([at(0, 0, 0.5), at(3, 9 * sd, 3.5), at(9, 21 * sd, 2), at(14, 33 * sd, -9), at(9, 37.5 * sd, -16), at(3, 33 * sd, -11), at(0, 21 * sd, -0.5), at(-1, 9 * sd, 1.5), at(0, 0, 0)], 5.6, 1.4, { seg: n(80), round: n(8), up: () => norm([nk[0], nk[1], sd * 0.75]) }));
      L.push(yield* ribbon([at(0, 0, 0), at(-2, 8 * sd, 1.5), at(1, 19 * sd, -2), at(9, 28 * sd, -11), at(19, 34 * sd, -23), at(27, 36.5 * sd, -33)], 5.4, 1.3, { seg: n(50), round: n(8), up: () => norm([nk[0], nk[1], sd * 0.9]) }));
    }
    L.push(yield* ribbon([at(-4.2, 0, 1.4), at(0, 0.3, 3.2), at(4.2, 0, 1.4)], 9, 4.6, { seg: n(16), round: n(10), up: () => nk }));
  }
  S.lace = merge(L);
  const rings = []; for (const { p, m } of holes) { const t = norm(cross(m, [0, 1, 0.2])), b = cross(m, t); rings.push(yield* grid(n(20), n(10), (a, c) => { const th = a * Math.PI * 2, ph = c * Math.PI * 2, r = 3.3 + 0.95 * Math.cos(ph), y = 0.75 * Math.sin(ph) - 0.4; return [0, 1, 2].map((i) => p[i] + (t[i] * Math.cos(th) + b[i] * Math.sin(th)) * r + m[i] * y); }, { wrapU: true })); }
  S.eyelets = merge(rings);

  // --- stitching: small raised threads following the overlays
  const threads = [], thread = function* (path, step = 3.6) {
    let prev = null, acc = 0; const K = 900;
    for (let i = 0; i <= K; i++, yield) { const [u, v, h] = path(i / K), p = skin(u, v, h); if (prev) { acc += Math.hypot(...sub(p, prev)); if (acc > step) { acc = 0; const [u2, v2, h2] = path(Math.min(1, (i + 2) / K)); threads.push([p, norm(sub(skin(u2, v2, h2), p)), upperN(u, v)]); } } prev = p; }
  };
  for (const off of [0.16, 0.86]) yield* thread((a) => { const [u, v0] = stay(lerp(0.015, 0.985, a), 0), v = lerp(v0, 1, off); return [u, v, 1.25]; }, 3.4);
  yield* thread((a) => { const [u, v] = toe(lerp(0.03, 0.97, a), 0.84); return [u, v, 1.25]; }, 3.4);
  const stitches = []; for (const [p, d, m] of threads) { const s = cross(m, d); stitches.push(yield* grid(6, 4, (a, b) => { const th = a * Math.PI * 2, x = (b - 0.5) * 2.5, r = 0.5 * Math.sqrt(1 - ((b - 0.5) * 1.8) ** 2); return [0, 1, 2].map((i) => p[i] + d[i] * x + (s[i] * Math.cos(th) + m[i] * Math.sin(th)) * r); }, { wrapU: true })); }
  S.thread = merge(stitches);

  // --- midsole. Rings of the outline climb the wall; caps run to a spine line so there is no pole.
  const cut = (x, z) => smooth(84, 118, x) * smooth(168, 134, x) * (z > 0 ? 1 : 0.9);              // arch window
  const topLow = (x, z = 1) => yPlate(x) + 1.6 + 3.2 * cut(x, z), botHigh = (x, z) => yPlate(x) - 1.6 - 11 * cut(x, z);
  const spine = (x) => clamp(x, 40, 256), spineZ = (x) => -10 * smooth(170, 290, x);
  const wall = (u, off, y) => { const [x, z] = outline(u, off); return [x, y, z]; };
  const groove = (d, w) => -Math.exp(-((d / w) ** 2));
  const heelness = (x) => 1 - smooth(20, 150, x), foreness = smooth;
  const upWall = (u, v) => { // carrier foam wall: v 0 at the plate, 1 at the rim
    const [x, z] = outline(u), H = yRim(x) - topLow(x, z), y = topLow(x, z) + H * v, s = Math.abs(sOf(u));
    let o = -1.5 * cut(x, z) * (1 - v) + 2.2 * Math.sin(Math.PI * v ** 0.8) - 1.2 * v - 1.8 * bump(v, 1, 0.12);
    o += 3.2 * (1 - smooth(0, 60, x)) * bump(v, 0.55, 0.4);                         // tail
    // three compression lines leave the heel and dive forward
    for (let k = 0; k < 3; k++) { const c = 0.86 - k * 0.2 - smooth(10, 190 - k * 30, x) * (0.5 - k * 0.08); o += 1.9 * groove(v - c, 0.05) * smooth(212 - k * 34, 150 - k * 34, x) * smooth(0.0, 0.05, c); }
    o += 1.5 * groove(v - 0.42 - 0.2 * smooth(200, 300, x), 0.07) * smooth(196, 232, x);
    return wall(u, o, y);
  };
  const cap = (u, k, off, y, dome = 0) => { const [x, z] = outline(u, off), X = lerp(x, spine(x), k), Z = lerp(z, spineZ(x), k); return [X, y(X, Z) + dome * k, Z]; };
  const NS = n(420), foamUV = (u, b, p) => [p[0] + p[2] * 0.35, p[1] + p[2] * 0.8];
  S.foamTop = merge([
    yield* grid(NS, n(56), upWall, { wrapU: true, uv: foamUV }),
    yield* grid(NS, n(22), (u, b) => { // rim rolls over and dives in behind the upper
      const [x] = outline(u), r = 2.4; if (b < 0.4) { const th = b / 0.4 * Math.PI / 2, base = upWall(u, 1), i = outline(u, -3 - r); const w = Math.cos(th); return [lerp(i[0], base[0], w), yRim(x) + Math.sin(th) * r, lerp(i[1], base[2], w)]; }
      const k = (b - 0.4) / 0.6; const i = outline(u, -3 - r - 7 * k); return [i[0], yRim(x) + r - 9 * k ** 1.4, i[1]];
    }, { wrapU: true, uv: foamUV }),
    yield* grid(NS, n(14), (u, k) => { const [x] = outline(u); return cap(u, k, -12.4, (X) => lerp(yRim(x) - 6.6, 42 - 6 * smooth(100, 220, X) + 4 * smooth(240, 290, X), smooth(0, 0.3, k))); }, { wrapU: true, uv: (u, b, p) => [p[0], p[2]] }),
    yield* grid(NS, n(14), (u, k) => { const w0 = upWall(u, 0), c = cap(u, k, 0, (X, Z) => topLow(X, Z)); return [lerp(w0[0], c[0], smooth(0, 0.2, k)), c[1], lerp(w0[2], c[2], smooth(0, 0.2, k))]; }, { wrapU: true, flip: true, uv: (u, b, p) => [p[0], p[2]] }),
  ]);
  const lowOff = (x, z) => -8.5 * cut(x, z) ** 0.8;
  const lowWall = (u, v) => {
    const [x, z] = outline(u), lo = yBottom(x), hi = botHigh(x, z), H = Math.max(1.5, hi - lo), y = lo + H * v;
    let o = lowOff(x, z) + 2.6 * Math.sin(Math.PI * clamp(v * 0.9 + 0.1)) - 3.4 * (1 - v) ** 3 + 2.4 * smooth(70, 10, x) * v;
    o += 1.5 * groove(v - 0.5, 0.09) * (smooth(170, 215, x) + smooth(95, 50, x));
    return wall(u, o, y);
  };
  S.foamLow = merge([
    yield* grid(NS, n(36), lowWall, { wrapU: true, uv: foamUV }),
    yield* grid(NS, n(16), (u, k) => { const w0 = lowWall(u, 1), o = outline(u), c = cap(u, k, lowOff(o[0], o[1]), (X, Z) => Math.max(yBottom(X) + 1.5, botHigh(X, Z))); return [lerp(w0[0], c[0], smooth(0, 0.2, k)), lerp(w0[1], c[1], smooth(0, 0.2, k)), lerp(w0[2], c[2], smooth(0, 0.2, k))]; }, { wrapU: true, uv: (u, b, p) => [p[0], p[2]] }),
    yield* grid(NS, n(30), (u, k) => { // underside, with a guidance channel down the middle
      const w0 = lowWall(u, 0), o = outline(u), c = cap(u, k, lowOff(o[0], o[1]) - 3, (X, Z) => yBottom(X) + 6 * smooth(10, 3, Math.abs(Z + 2 - spineZ(X))) * smooth(24, 50, X) * smooth(215, 175, X)), t = smooth(0, 0.15, k); return [lerp(w0[0], c[0], t), lerp(w0[1], c[1], t), lerp(w0[2], c[2], t)]; }, { wrapU: true, flip: true, uv: (u, b, p) => [p[0], p[2]] }),
  ]);
  // --- plate: a stiff spoon between the foams, wings showing in the arch window
  const plateOff = (x, z) => -3.2 + 3.4 * cut(x, z);
  const faces = []; for (const sd of [1, -1]) faces.push(yield* grid(NS, n(12), (u, k) => { const o = outline(u); return cap(u, k, plateOff(o[0], o[1]), (X) => yPlate(X) + sd * (1.1 + 0.5 * cut(X, 1)) * Math.sqrt(clamp(k * 14))); }, { wrapU: true, flip: sd < 0, uv: (u, b, p) => [p[0], p[2]] }));
  S.plate = merge(faces);

  // --- outsole: two thin pads that wrap the edge, and lugs that follow the ground curve
  const half = (x, sd, inset) => { let a = 0, b = 0.5; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; outline(m)[0] < x ? a = m : b = m; } const u = sd > 0 ? a : 1 - a, p = outline(u, -inset); return p[1]; };
  const T = 2.0, edgeTab = new Map(), H2 = (x, sd) => { const k = Math.round(x * 2) * sd; if (!edgeTab.has(k)) edgeTab.set(k, half(Math.round(x * 2) / 2, sd, 3.2)); return edgeTab.get(k); };
  const pads = [], pad3 = function* (x0, x1, z0, z1, m = 40, w = 24) { // closed slab on the underside between z0(x) and z1(x)
    const f = (h) => (a, b) => { const x = lerp(typeof x0 === 'function' ? x0(a) : x0, typeof x1 === 'function' ? x1(a) : x1, 0.5 - 0.5 * Math.cos(Math.PI * b)), e = Math.min(1, Math.min(a, 1 - a) * 22, Math.min(b, 1 - b) * 40), lo = z0(x), hi = z1(x); return [x, yBottom(x) + 0.5 - (h ? (T + 0.5) * Math.sqrt(e) : 0), lerp(lo, hi, a)]; };
    pads.push(yield* grid(n(w), n(m), f(1), { flip: true, uv: (a, b, p) => [p[0], p[2]] }));
  };
  const mid = (x) => spineZ(x) - 2;
  yield* pad3((a) => 170 + 26 * bump(a, 0.5, 0.2) - 8 * a, 298.6, (x) => H2(x, -1), (x) => H2(x, 1), 90, 60);
  yield* pad3(1.6, (a) => 80 + 20 * a ** 1.5, (x) => lerp(mid(x) + 8, mid(x), smooth(30, 12, x)), (x) => H2(x, 1), 60, 30);
  yield* pad3(1.6, (a) => 74 - 12 * a ** 2 + 6 * (1 - a), (x) => H2(x, -1), (x) => lerp(mid(x) - 8, mid(x), smooth(30, 12, x)), 54, 30);
  S.outsole = merge(pads);
  const lugs = [], lug = (x, z, rot, sx, sz, h) => {
    const y = yBottom(x) - T, sl = Math.atan2(yBottom(x + 1) - yBottom(x - 1), 2), c = Math.cos(rot), s = Math.sin(rot), pr = [[-1, -0.55], [0.1, -1], [1, -0.55], [1, 0.55], [0.1, 1], [-1, 0.55]].map(([a, b]) => [a * sx, b * sz]);
    const g = new THREE.BufferGeometry(), P = [], I = [], ringAt = (k, dy) => pr.map(([a, b]) => { const X = (a * c - b * s) * k, Z = (a * s + b * c) * k; return [x + X * Math.cos(sl) + Math.sin(sl) * dy, y + X * Math.sin(sl) - dy, z + Z]; });
    const R = [ringAt(1.08, -0.6), ringAt(0.98, h * 0.75), ringAt(0.84, h)], tri = (a, b, d) => { const o = P.length / 3; P.push(...a, ...b, ...d); I.push(o, o + 1, o + 2); };
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(R[r][i], R[r][j], R[r + 1][i]); tri(R[r][j], R[r + 1][j], R[r + 1][i]); }
    for (let i = 1; i < 5; i++) tri(R[2][0], R[2][i], R[2][i + 1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((v, i) => (i % 3 === 0 ? [v, P[i + 2]] : [])), 2)); g.setAttribute('uv1', g.attributes.uv); lugs.push(g);
  };
  for (let r = 0, x = 180; x < 294; x += 9.2, r++) for (let z = -66 + (r % 2) * 5.6; z < 60; z += 11.2, yield) {
    const m = 5.6, a = H2(clamp(x + 3, 0, 299), -1) + m, b = H2(clamp(x + 3, 0, 299), 1) - m; if (z > a && z < b && H2(x, -1) + m < z && H2(x, 1) - m > z && x > 176 + 28 * bump(z - mid(x), 0, 20)) lug(x, z, (z - mid(x)) * 0.006, 3.4, 4.4, 1.9);
  }
  for (let r = 0, x = 9; x < 88; x += 9.2, r++) for (let z = -50 + (r % 2) * 5.6; z < 50; z += 11.2, yield) {
    const m = 5.6, X = clamp(x - 3, 2, 99), far = x > (z < 0 ? 66 : 78), gap = lerp(14, 5, smooth(34, 16, x)); if (!far && z > H2(X, -1) + m && z < H2(X, 1) - m && Math.abs(z - mid(x)) > gap) lug(x, z, 0, 3.4, 4.4, 1.9);
  }
  S.lugs = merge(lugs);

  // Contact shading baked per vertex from the form itself: where parts meet, light cannot reach.
  const near = (d, w, k) => 1 - k * Math.exp(-Math.max(0, d) / w), foamCol = {
    foamTop: (x, y, z, ny, u, b) => near(y - topLow(x, z), 3.2, 0.5) * (y > yRim(x) + 0.5 || ny > 0.4 ? near(yRim(x) + 3 - y, 1, 0) * (y < yRim(x) - 1 ? 0.35 : 1) : 1),
    foamLow: (x, y, z) => near(botHigh(x, z) - y, 3, 0.45) * near(y + 1, 7, 0.4),
    plate: (x, y, z) => 0.8, outsole: (x, y) => near(y + 3, 6, 0.35), lugs: () => 1, lace: () => 1, eyelets: () => 1, tab: () => 1,
    lining: (x, y) => clamp(0.22 + 0.78 * smooth(48, 112, y + 14 * smooth(120, 60, x))), sock: () => 0.62,
    tongue: (x, y, z) => near(y - 74, 16, 0.4),
  };
  for (const [k, g] of Object.entries(S)) {
    if (!g.isBufferGeometry) continue; const P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(P.count * 3), f = foamCol[k] || ((x, y) => near(y - yRim(x) - 1.6, 5, 0.6));
    for (let i = 0; i < P.count; i++) { c.fill(f(P.getX(i), P.getY(i), P.getZ(i), N.getY(i)), i * 3, i * 3 + 3); if (i % 256 === 0) yield; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  return S;
}
