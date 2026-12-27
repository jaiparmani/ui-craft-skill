// The form of the shoe, in millimetres. x runs heel to toe, y up from the ground, z towards the outside of a right foot.
// Everything is one periodic control cage: stations walk around the foot, rings climb from the bite line to the opening edge.
// Because sole and upper share the same station parameter, every part lines up with every other part.
export const LEN = 300;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

// Natural cubic through knots: used for every side profile.
export function spline(pts) {
  const n = pts.length, x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), m = new Array(n).fill(0), c = [0], d = [0];
  for (let i = 1; i < n - 1; i++) {
    const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], r = 6 * ((y[i + 1] - y[i]) / h1 - (y[i] - y[i - 1]) / h0);
    const b = 2 * (h0 + h1) - h0 * c[i - 1]; c[i] = h1 / b; d[i] = (r - h0 * d[i - 1]) / b;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  return (v) => {
    let i = 0; while (i < n - 2 && v > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, s = 1 - t;
    return y[i] * s + y[i + 1] * t + ((s ** 3 - s) * m[i] + (t ** 3 - t) * m[i + 1]) * h * h / 6;
  };
}

// Cage: [x, y, z] per station (0 = back of heel, 9 = tip of toe), one side only. The other side is mirrored, then bent.
const CAGE = [
  /* bite line  */ [[15, 42, 0], [22, 42, 21], [48, 41, 33], [85, 39, 32], [125, 37, 33], [165, 34, 40], [205, 32, 47], [243, 34, 44], [274, 38, 29], [287, 40, 0]],
  /* low wall   */ [[5, 60, 0], [13, 60, 26], [46, 58, 38], [86, 56, 36], [126, 54, 38], [166, 50, 47], [207, 48, 54], [249, 48, 51], [284, 50, 33], [299, 52, 0]],
  /* girth      */ [[5, 80, 0], [13, 79, 24], [45, 75, 36], [87, 73, 35], [125, 74, 36], [164, 68, 45], [203, 62, 51], [242, 60, 47], [273, 60, 29], [287, 61, 0]],
  /* shoulder   */ [[14, 98, 0], [20, 96, 19], [46, 88, 33], [84, 84, 34], [122, 93, 31], [158, 85, 37], [194, 75, 40], [226, 69, 36], [252, 67, 21], [263, 67, 0]],
  /* below edge */ [[13, 112, 0], [19, 108, 17], [46, 96, 31], [80, 92, 32], [118, 109, 23], [150, 99, 25], [184, 84, 26], [209, 76, 22], [226, 73, 13], [233, 72.5, 0]],
  /* edge       */ [[7, 123, 0], [15, 117, 15], [44, 101, 28], [76, 96, 30], [110, 118, 17], [141, 107, 14.5], [173, 91, 13.5], [197, 81, 11.5], [208, 77.5, 7], [212, 76.5, 0]],
];
const SOLE = [[0, 0, 0], [8, 0, 26], [40, 0, 43], [85, 0, 38.5], [125, 0, 38], [165, 0, 46], [207, 0, 55], [250, 0, 52], [284, 0, 32], [300, 0, 0]];
export const ST = 9; // last station index
const N = 18;
const ring = (row) => [...row, ...row.slice(1, 9).reverse().map(([x, y, z]) => [x, y, -z])];

// Shared knots: chord length averaged over the rings, so no ring stretches the parameter for the others.
const KN = (() => {
  const all = [...CAGE, SOLE].map(ring), k = [0];
  for (let i = 0; i < N; i++) k.push(k[i] + all.reduce((s, r) => s + Math.sqrt(Math.hypot(...[0, 1, 2].map((a) => r[(i + 1) % N][a] - r[i][a]))), 0));
  return k.map((v) => v / k[N]);
})();

// C2 periodic interpolating cubic. C1 curves show as creases under a moving highlight, so this matters.
function periodic(row) {
  const h = KN.slice(1).map((v, i) => v - KN[i]), A = [], P = ring(row);
  for (let i = 0; i < N; i++) {
    const r = new Array(N).fill(0), p = (i + N - 1) % N, q = (i + 1) % N;
    r[p] += h[p]; r[i] += 2 * (h[p] + h[i]); r[q] += h[i];
    A.push([...r, ...[0, 1, 2].map((a) => 6 * ((P[q][a] - P[i][a]) / h[i] - (P[i][a] - P[p][a]) / h[p]))]);
  }
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k < N + 3; k++) A[r][k] -= f * A[c][k]; }
  const M = A.map((r, i) => [0, 1, 2].map((a) => r[N + a] / r[i]));
  return (u, out) => {
    u -= Math.floor(u); let i = 0; while (i < N - 1 && u > KN[i + 1]) i++;
    const j = (i + 1) % N, t = (u - KN[i]) / h[i], s = 1 - t, a = (s ** 3 - s) * h[i] * h[i] / 6, b = (t ** 3 - t) * h[i] * h[i] / 6;
    for (let k = 0; k < 3; k++) out[k] = P[i][k] * s + P[j][k] * t + M[i][k] * a + M[j][k] * b;
    return out;
  };
}
const RINGS = CAGE.map(periodic), OUT = periodic(SOLE);

// Station number (signed: + outside, - inside) to the 0..1 parameter and back.
export const uOf = (s) => { const a = Math.abs(s), i = Math.min(8, Math.floor(a)), u = lerp(KN[i], KN[i + 1], a - i); return s < 0 ? 1 - u : u; };
export const sOf = (u) => { u -= Math.floor(u); const m = u > 0.5, a = m ? 1 - u : u; let i = 0; while (i < 8 && a > KN[i + 1]) i++; return (m ? -1 : 1) * (i + (a - KN[i]) / (KN[i + 1] - KN[i])); };

// Left and right are not mirror images: the toe swings to the inside, the arch is cut in, the outer ankle dips lower.
export function bend(p) {
  const [x, y, z] = p;
  p[2] = z - 11 * smooth(150, 310, x) ** 1.3 + 2.5 * bump(x, 120, 60);
  if (z < 0) p[2] += 4.5 * bump(x, 118, 42) * clamp(-z / 30) * smooth(100, 60, y);
  else p[1] = y - 3.5 * bump(x, 74, 26) * smooth(70, 96, y);
  return p;
}

// Clamped cubic B-spline basis over the 6 rings: the surface stays inside the cage, so it cannot ripple.
const VK = [0, 0, 0, 0, 1 / 3, 2 / 3, 1, 1, 1, 1];
function basis(v) {
  v = clamp(v, 0, 1 - 1e-9); let k = 3; while (k < 5 && v >= VK[k + 1]) k++;
  const b = [1], L = [], R = [];
  for (let j = 1; j <= 3; j++) { L[j] = v - VK[k + 1 - j]; R[j] = VK[k + j] - v; let s = 0; for (let r = 0; r < j; r++) { const t = b[r] / (R[r + 1] + L[j - r]); b[r] = s + R[r + 1] * t; s = L[j - r] * t; } b[j] = s; }
  return [k - 3, b];
}
const tmp = [0, 0, 0];
export function upper(u, v) {
  const [k, b] = basis(v), o = [0, 0, 0];
  for (let j = 0; j < 4; j++) { RINGS[k + j](u, tmp); o[0] += tmp[0] * b[j]; o[1] += tmp[1] * b[j]; o[2] += tmp[2] * b[j]; }
  return bend(o);
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mad = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
export function upperN(u, v) {
  const e = 2e-3, v0 = Math.max(0, v - e * 3), v1 = Math.min(1, v + e * 3);
  return norm(cross(sub(upper(u + e, v), upper(u - e, v)), sub(upper(u, v1), upper(u, v0))));
}
// Collar padding: zero along the lace throat, full around the ankle.
export const collar = (u) => 1 - smooth(3.0, 3.95, Math.abs(sOf(u)));
// Upper including the soft padded swell under the collar. h lifts off the surface.
export function skin(u, v, h = 0) {
  const pad = collar(u) * (2.6 * bump(v, 0.84, 0.13) - 0.6 * bump(v, 0.62, 0.07));
  return mad(upper(u, v), upperN(u, v), h + pad);
}

// v at a given distance (mm) down from the opening edge, so overlay borders and eyelet rows keep an even width.
export function vFromEdge(u, mm) {
  let p = upper(u, 1), d = 0, v = 1; const st = 1 / 160;
  while (v > 0) { const q = upper(u, v - st), l = Math.hypot(...sub(q, p)); if (d + l >= mm) return v - st * (mm - d) / l; d += l; p = q; v -= st; }
  return 0;
}

// Side profiles of the sole.
export const yBottom = spline([[-4, 22], [0, 17], [10, 9.5], [28, 3], [55, 0], [120, 0], [190, 0.4], [225, 4], [255, 11.5], [280, 21], [300, 31.5]]);
export const yPlate = spline([[0, 33], [40, 28], [90, 25.5], [135, 23], [180, 18.5], [220, 18], [255, 23], [280, 30], [300, 38.5]]);
export const yRim = spline([[0, 57], [16, 54.5], [45, 50], [90, 47], [130, 45.5], [180, 41], [220, 38.5], [255, 40], [282, 45], [300, 50.5]]);
export function outline(u, off = 0) {
  const e = 1e-3, p = OUT(u, []), q = OUT(u + e, []), r = OUT(u - e, []);
  const tx = q[0] - r[0], tz = q[2] - r[2], l = Math.hypot(tx, tz) || 1;
  const o = bend([p[0] - tz / l * off, 0, p[2] + tx / l * off]);
  return [o[0], o[2]];
}
