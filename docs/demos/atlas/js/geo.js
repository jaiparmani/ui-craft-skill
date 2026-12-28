// Equal-area map. Cells form a power diagram whose cell areas equal the portfolio weights (solved with damped Newton steps),
// so area really is weight. Sites never move while you edit: the same mix always draws the same map.

export function outline(w, h, pad = 1) {              // flat-poled oval, like the equal-area pseudocylindrical projections
  const pts = [], a = w / 2 - pad, b = h / 2 - pad, N = 28, tall = h > w;
  const long = tall ? b : a, short = tall ? a : b, r = Math.min(short, long * .56), f = long - r;
  for (let i = 0; i <= N; i++) { const t = -Math.PI / 2 + Math.PI * i / N; pts.push([f + r * Math.cos(t), short * Math.sin(t)]); }
  for (let i = 0; i <= N; i++) { const t = Math.PI / 2 + Math.PI * i / N; pts.push([-f + r * Math.cos(t), short * Math.sin(t)]); }
  return pts.map(([x, y]) => tall ? [w / 2 - y, h / 2 + x] : [w / 2 + x, h / 2 + y]);
}
export function area(p) { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
export function centroid(p) { let x = 0, y = 0, s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return Math.abs(s) < 1e-9 ? [p[0][0], p[0][1]] : [x / (3 * s), y / (3 * s)]; }
export function inside(p, x, y) { for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-9) return false; } return true; }
export function bounds(p) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }

function clip(pts, lab, nx, ny, c, id) {               // keep nx*x + ny*y <= c; lab[k] names the neighbour across edge k -> k+1
  const n = pts.length, P = [], E = [];
  for (let k = 0; k < n; k++) {
    const a = pts[k], b = pts[(k + 1) % n], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c, t = da / (da - db);
    if (da <= 0) { P.push(a); E.push(lab[k]); if (db > 0) { P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); E.push(id); } }
    else if (db <= 0) { P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); E.push(lab[k]); }
  }
  return [P, E];
}
function order(sites) { return sites.map((s, i) => sites.map((q, j) => [Math.hypot(q[0] - s[0], q[1] - s[1]), j]).filter((x) => x[1] !== i).sort((a, b) => a[0] - b[0])); }
export function power(sites, w, poly, ord = order(sites)) {
  return sites.map((s, i) => {
    let P = poly, E = poly.map(() => -1), far = Infinity;
    for (const [d, j] of ord[i]) {
      const off = (d * d + w[i] - w[j]) / (2 * d);
      if (off > far) continue;
      const q = sites[j], nx = (q[0] - s[0]) / d, ny = (q[1] - s[1]) / d;
      [P, E] = clip(P, E, nx, ny, nx * s[0] + ny * s[1] + off, j);
      if (P.length < 3) return { pts: [], lab: [] };
      far = 0; for (const p of P) far = Math.max(far, Math.hypot(p[0] - s[0], p[1] - s[1]));
    }
    return { pts: P, lab: E };
  });
}
function cg(rows, diag, b) {                            // Laplacian system, conjugate gradient, mean removed
  const n = b.length, x = new Float64Array(n), r = Float64Array.from(b), z = new Float64Array(n), p = new Float64Array(n), q = new Float64Array(n);
  let m = 0; for (const v of r) m += v; m /= n; for (let i = 0; i < n; i++) r[i] -= m;
  let rz = 0, r0 = 0; for (let i = 0; i < n; i++) { z[i] = r[i] / diag[i]; p[i] = z[i]; rz += r[i] * z[i]; r0 += r[i] * r[i]; }
  for (let k = 0; k < 4 * n + 20 && r0 > 0; k++) {
    let pq = 0; for (let i = 0; i < n; i++) { let s = diag[i] * p[i]; for (const [j, v] of rows[i]) s -= v * p[j]; q[i] = s; pq += p[i] * s; }
    if (!(pq > 0)) break; const a = rz / pq; let rr = 0;
    for (let i = 0; i < n; i++) { x[i] += a * p[i]; r[i] -= a * q[i]; rr += r[i] * r[i]; }
    if (rr < r0 * 1e-20) break;
    let nz = 0; for (let i = 0; i < n; i++) { z[i] = r[i] / diag[i]; nz += r[i] * z[i]; }
    const be = nz / rz; rz = nz; for (let i = 0; i < n; i++) p[i] = z[i] + be * p[i];
  }
  return x;
}
/** Finds the power weights that give each site exactly its target area. */
export function solve(sites, share, poly, tol = 1e-5, maxIter = 40, w0 = null) {
  const n = sites.length, A = area(poly), T = share.map((s) => s * A);
  if (n === 1) return { cells: [{ pts: poly, lab: poly.map(() => -1) }], w: [0], err: 0 };
  const areas = (c) => c.map((x) => x.pts.length ? area(x.pts) : 0), ord = order(sites);
  let w = w0 ? Float64Array.from(w0) : new Float64Array(n), cells = power(sites, w, poly, ord), ar = areas(cells);
  if (w0 && Math.min(...ar) <= 0) { w = new Float64Array(n); cells = power(sites, w, poly, ord); ar = areas(cells); }
  const floor = .5 * Math.min(...ar.filter((x) => x > 0), ...T), norm = (a) => Math.sqrt(a.reduce((s, x, i) => s + (x - T[i]) ** 2, 0)), worst = (a) => a.reduce((s, x, i) => Math.max(s, Math.abs(x - T[i])), 0) / A;
  let e = norm(ar);
  for (let k = 0; k < maxIter && worst(ar) > tol; k++) {
    const rows = [], diag = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const row = [], { pts, lab } = cells[i];
      for (let m = 0; m < pts.length; m++) { const j = lab[m]; if (j < 0) continue; const a = pts[m], b = pts[(m + 1) % pts.length], v = Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * Math.hypot(sites[i][0] - sites[j][0], sites[i][1] - sites[j][1])); row.push([j, v]); diag[i] += v; }
      rows.push(row); diag[i] ||= 1e-9;
    }
    const d = cg(rows, diag, T.map((x, i) => x - ar[i])); let t = 1, done = false;
    while (t > 1e-4) {
      const w2 = w.map((x, i) => x + t * d[i]), c2 = power(sites, w2, poly, ord), a2 = areas(c2), e2 = norm(a2);
      if (Math.min(...a2) > floor && e2 < (1 - t / 4) * e) { w = w2; cells = c2; ar = a2; e = e2; done = true; break; }
      t /= 2;
    }
    if (!done) break;
  }
  return { cells, w, err: worst(ar) };
}
const pull = (s, poly) => { if (inside(poly, s[0], s[1])) return s; const c = centroid(poly); let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; inside(poly, c[0] + (s[0] - c[0]) * m, c[1] + (s[1] - c[1]) * m) ? lo = m : hi = m; } lo *= .96; return [c[0] + (s[0] - c[0]) * lo, c[1] + (s[1] - c[1]) * lo]; };
/** Centroidal layout from meaningful seeds: neighbours stay neighbours. */
export function relax(seeds, share, poly, rounds = 30) {
  let s = seeds.map((x) => pull(x, poly)), w = null;
  for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1]) < .5) s[i] = [s[i][0] + (i % 3 - 1) * 1.3 + .4, s[i][1] + (i % 5 - 2) * .9 + .3];
  for (let k = 0; k < rounds; k++) { const r = solve(s, share, poly, 5e-3, 12, w); w = r.w; s = r.cells.map((c, i) => c.pts.length > 2 ? centroid(c.pts) : s[i]); }
  return s;
}
/** groups: [{key, members:[index]}]; seeds in 0..1; returns a reusable base for `draw`. */
export function plan(groups, seedG, seedH, weights, poly, rounds = 30) {
  const box = bounds(poly), at = ([x, y]) => [box[0] + x * (box[2] - box[0]), box[1] + y * (box[3] - box[1])], sum = (m) => m.reduce((a, i) => a + weights[i], 0), tot = sum(groups.flatMap((g) => g.members)), share = groups.map((g) => sum(g.members) / tot);
  const sg = relax(seedG.map(at), share, poly, rounds), cells = solve(sg, share, poly).cells;
  const inner = groups.map((g, k) => {
    const P = cells[k].pts, c = centroid(P), r = Math.sqrt(area(P)), t = sum(g.members), m = g.members.length;
    const raw = g.members.map((i) => at(seedH[i])), mx = raw.reduce((a, p) => a + p[0], 0) / m, my = raw.reduce((a, p) => a + p[1], 0) / m, sp = Math.max(1e-6, ...raw.map((p) => Math.hypot(p[0] - mx, p[1] - my)));
    const s = relax(raw.map((p, i) => [c[0] + (p[0] - mx) / sp * r * .42 + (i % 2 ? .7 : -.7), c[1] + (p[1] - my) / sp * r * .42 + (i % 3) * .5]), g.members.map((i) => weights[i] / t), P, rounds);
    return s.map((p) => [(p[0] - c[0]) / r, (p[1] - c[1]) / r]);
  });
  return { groups, sg, inner, poly };
}
/** Draws any set of weights on a base plan. Weights of zero leave the map. */
export function draw(base, weights) {
  const { groups, sg, inner, poly } = base, sums = groups.map((g) => g.members.reduce((a, i) => a + weights[i], 0)), tot = sums.reduce((a, b) => a + b, 0);
  const live = groups.map((_, k) => k).filter((k) => sums[k] / tot > 1e-5), G = solve(live.map((k) => sg[k]), live.map((k) => sums[k] / tot), poly);
  let err = G.err; const outG = [], outH = new Map();
  live.forEach((k, x) => {
    const P = G.cells[x].pts, c = centroid(P), r = Math.sqrt(Math.max(1e-6, area(P))), mem = groups[k].members; outG.push({ key: groups[k].key, members: mem, pts: P, lab: G.cells[x].lab, c, share: sums[k] / tot });
    const ix = mem.map((_, j) => j).filter((j) => weights[mem[j]] / sums[k] > 1e-5);
    const s = solve(ix.map((j) => pull([c[0] + inner[k][j][0] * r, c[1] + inner[k][j][1] * r], P)), ix.map((j) => weights[mem[j]] / sums[k]), P); err = Math.max(err, s.err * sums[k] / tot);
    ix.forEach((j, y) => { const pts = s.cells[y].pts; if (pts.length > 2) outH.set(mem[j], { pts, c: centroid(pts) }); });
  });
  return { groups: outG, cells: outH, err };
}

/** Classical multidimensional scaling of a correlation matrix to the unit square: things that move together land together. */
export function mds(C) {
  const n = C.length; if (n === 1) return [[.5, .5]];
  const D = C.map((r) => r.map((x) => 2 * (1 - x))), rm = D.map((r) => r.reduce((a, b) => a + b, 0) / n), gm = rm.reduce((a, b) => a + b, 0) / n, B = D.map((r, i) => r.map((x, j) => -.5 * (x - rm[i] - rm[j] + gm)));
  const vec = (skip) => { let v = B.map((_, i) => Math.sin(i * 2.4 + 1)); for (let k = 0; k < 300; k++) { if (skip) { const d = v.reduce((a, x, i) => a + x * skip[i], 0); v = v.map((x, i) => x - d * skip[i]); } const u = B.map((r) => r.reduce((a, x, j) => a + x * v[j], 0)), l = Math.hypot(...u) || 1e-9; v = u.map((x) => x / l); } return v; };
  const x = vec(null), y = vec(x), sc = (v) => { const r = v.map((z, i) => [z, i]).sort((a, b) => a[0] - b[0]), o = []; r.forEach(([z, i], k) => { const lo = r[0][0], hi = r[n - 1][0]; o[i] = .08 + .84 * (.5 * (z - lo) / (hi - lo || 1) + .5 * k / (n - 1)); }); return o; };
  const X = sc(x), Y = sc(y); return X.map((a, i) => [a, Y[i]]);
}
