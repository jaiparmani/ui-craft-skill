// Four Chimneys Library. A square brick room, 62 degrees north, where the sun never climbs above the trees for long.
// Four plaster funnels reach up for it: two open to the south for sun, two to the north for steady light to read by.
import { M, box, wall, terrain, steps, loft, tube } from '../solid.js';
import { person, chair, table, stool, ball, olive, grass, horizon, books } from '../props.js';

export const hours = [7.5, 10, 12, 14, 16, 17.7];
export const lat = 62.4, day = 258, hour = 13, hazeK = 0.00022;
const mount = (x, z) => { const a = Math.atan2(z, x); return Math.abs(Math.sin(a * 5.3 + 1)) * 0.5 + Math.abs(Math.sin(a * 11.7 + 0.4)) * 0.3 + Math.abs(Math.sin(a * 23.1)) * 0.12 + 0.35; };
const ground = (x, z) => { const d = Math.hypot(x, z), west = Math.max(0, -x - 12.5); let y = -0.06 - Math.min(7.5, west * west * 0.02 + west * 0.05); y += 0.05 * Math.sin(x * 0.9) * Math.sin(z * 0.7) * Math.min(1, Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 11) / 4); if (x > 0 || Math.abs(z) > 30) y += Math.max(0, d - 22) * 0.05 * Math.max(0, x / (d + 1) + 0.25); return y + Math.max(0, Math.min(1, (d - 700) / 1500)) * 620 * mount(x, z); };
export const block = { x0: -17, x1: 14, z0: -14, z1: 14.5, base: -3.4 };
export const cut = { axis: 'z', keep: -1, from: 14.6, to: -9.2, start: 4.45, stops: [[14.6, 'Whole'], [8.4, 'South wall'], [4.45, 'South chimneys'], [0.6, 'Column'], [-4.45, 'North chimneys']] };
const Q = 8.9, W = 0.5, C = 4.45;

export function build() {
  const S = [], E = [], L = [], put = (...a) => S.push(...a.flat()); const { x0, x1, z0, z1, base } = block;
  // Brick walls with deep openings: seats below, slots at the gallery.
  const seat = (a) => [a - 1.25, a + 1.25, 0.42, 2.45], slot = (a) => [a - 0.45, a + 0.45, 4.0, 5.15];
  put(wall('x', -Q - W, Q + W, Q, Q + W, -0.7, 6.0, M.brick, [seat(-C), seat(C), slot(-6.6), slot(-2.3), slot(2.3), slot(6.6)]));
  put(wall('x', -Q - W, Q + W, -Q - W, -Q, -0.7, 6.0, M.brick, [seat(C), slot(-6.6), slot(-2.3), slot(2.3), slot(6.6)]));
  put(wall('z', -Q, Q, -Q - W, -Q, -0.7, 6.0, M.brick, [[-2.6, 2.6, 0, 2.7], slot(-6.3), slot(6.3)]), wall('z', -Q, Q, Q, Q + W, -0.7, 6.0, M.brick, [[-0.95, 0.95, 0, 2.45], slot(-6.3), slot(6.3)]));
  put(box(-Q - 0.7, -1.1, -Q - 0.7, Q + 0.7, -0.7, Q + 0.7, M.concrete)); for (const [a, b, c, d] of [[-Q - W - 0.03, -Q - W - 0.03, Q + W + 0.03, -Q + 0.02], [-Q - W - 0.03, Q - 0.02, Q + W + 0.03, Q + W + 0.03], [-Q - W - 0.03, -Q + 0.02, -Q + 0.02, Q - 0.02], [Q - 0.02, -Q + 0.02, Q + W + 0.03, Q - 0.02]]) put(box(a, 6.0, b, c, 6.06, d, M.metal));
  // Glazing in the seats and slots, set to the outer face so the depth is all inside.
  const pane = (axis, a, b, t, y0, y1, n = 1) => { const P = (u0, v0, d0, u1, v1, d1, m) => put(axis === 'x' ? box(u0, v0, t + d0, u1, v1, t + d1, m) : box(t + d0, v0, u0, t + d1, v1, u1, m)); P(a, y0, -0.05, b, y0 + 0.06, 0.05, M.oak); P(a, y1 - 0.06, -0.05, b, y1, 0.05, M.oak); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; P(Math.max(a, u - 0.03), y0 + 0.06, -0.05, Math.min(b, u + 0.03), y1 - 0.06, 0.05, M.oak); } P(a + 0.03, y0 + 0.06, -0.006, b - 0.03, y1 - 0.06, 0.006, M.glass); };
  for (const a of [-C, C]) { pane('x', a - 1.25, a + 1.25, Q + 0.4, 0.42, 2.45, 2); put(box(a - 1.25, 0.42, Q - 0.42, a + 1.25, 0.47, Q + 0.35, M.oak)); } pane('x', C - 1.25, C + 1.25, -Q - 0.4, 0.42, 2.45, 2);
  for (const a of [-6.6, -2.3, 2.3, 6.6]) { pane('x', a - 0.45, a + 0.45, Q + 0.4, 4.0, 5.15); pane('x', a - 0.45, a + 0.45, -Q - 0.4, 4.0, 5.15); } for (const a of [-6.3, 6.3]) { pane('z', a - 0.45, a + 0.45, Q + 0.4, 4.0, 5.15); pane('z', a - 0.45, a + 0.45, -Q - 0.4, 4.0, 5.15); }
  pane('z', -2.6, 2.6, -Q - 0.4, 0, 2.7, 4); pane('z', -0.95, 0.95, Q + 0.4, 0, 2.45, 2);
  // Floor, gallery ring, balustrade that is also a shelf.
  put(box(-Q, -0.3, -Q, Q, 0, Q, M.slate)); const g = 6.4, y1 = 3.0, y0 = 2.74;
  put(box(-Q, y0, g, Q, y1, Q, M.concrete), box(-Q, y0, -Q, Q, y1, -g, M.concrete), box(-Q, y0, -g, -g, y1, g, M.concrete), box(g, y0, -g, Q, y1, g, M.concrete));
  put(box(-Q, y1, g, Q, y1 + 0.03, Q, M.oak), box(-Q, y1, -Q, Q, y1 + 0.03, -g, M.oak), box(-Q, y1, -g, -g, y1 + 0.03, g, M.oak), box(g, y1, -g, Q, y1 + 0.03, g, M.oak));
  const rail = (axis, a, b, t, s) => { const P = (u0, v0, d0, u1, v1, d1, m) => put(axis === 'x' ? box(u0, v0, t + d0 * s, u1, v1, t + d1 * s, m) : box(t + d0 * s, v0, u0, t + d1 * s, v1, u1, m)); P(a, y1 - 0.04, 0, b, 4.02, 0.035, M.oak); P(a, 3.98, 0.035, b, 4.02, 0.3, M.oak); P(a, 3.45, 0.035, b, 3.48, 0.28, M.oak); P(a, 3.03, 0.28, b, 3.1, 0.3, M.oak); };
  rail('x', -g, g, g, 1); rail('x', -g, 0.7, -g, -1); rail('x', 2.2, g, -g, -1); rail('z', -g, g, -g, -1); rail('z', -g, g, g, 1);
  // Columns: one cross-shaped in the middle, eight slender under the gallery edge.
  put(box(-0.16, 0, -0.45, 0.16, 5.4, 0.45, M.concrete), box(-0.45, 0, -0.159, 0.45, 5.4, 0.159, M.concrete)); for (const a of [-g + 0.12, g - 0.12]) for (const b of [-g + 0.12, 0, g - 0.12]) { put(box(a - 0.09, 0, b - 0.09, a + 0.09, y0, b + 0.09, M.concrete)); } 
  // Chimneys. Every face lies in a plane through the apex, so each is one flat slab.
  put(box(-Q, 5.4, -0.17, Q, 6.0, 0.17, M.plaster), box(-0.17, 5.4, -Q, 0.17, 6.0, -0.17, M.plaster), box(-0.17, 5.4, 0.17, 0.17, 6.0, Q, M.plaster));
  for (const cx of [-C, C]) for (const cz of [-C, C]) {
    const south = cz > 0, h = 4.28, ring = (hb, yb, ya, t) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const k = t(b), q = hb * (1 - k); return [cx + a * q, yb + (ya - yb) * k, cz + b * q]; });
    const hi = (b) => (south ? (b > 0 ? 0.46 : 0.7) : (b > 0 ? 0.7 : 0.46)), zero = () => 0;
    const layer = (ha, ya, hb, yb, m) => { const ib = ring(ha, 5.4, ya, zero), it = ring(ha, 5.4, ya, hi), ob = ring(hb, 5.4, yb, zero), ot = ring(hb, 5.4, yb, hi); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; put(loft([ib[i], ib[j], ob[j], ob[i]], [it[i], it[j], ot[j], ot[i]], m, { seed: 0.5 })); } return ot; };
    layer(h, 14.6, h + 0.25, 15.1, M.plaster); const top = layer(h + 0.25, 15.1, h + 0.33, 15.26, M.metal);
    const up = (p, d) => [p[0], p[1] + d, p[2]], mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t); put(loft(top.map((p) => up(p, 0.0)), top.map((p) => up(p, 0.025)), M.glass));
    for (const t of [0, 0.333, 0.667, 1]) { const a = mix(top[0], top[1], t), b = mix(top[3], top[2], t), k = t === 0 ? 0.03 : t === 1 ? -0.03 : 0; put(loft([[a[0] - 0.03 + k, a[1] + 0.025, a[2]], [a[0] + 0.03 + k, a[1] + 0.025, a[2]], [b[0] + 0.03 + k, b[1] + 0.025, b[2]], [b[0] - 0.03 + k, b[1] + 0.025, b[2]]], [[a[0] - 0.03 + k, a[1] + 0.09, a[2]], [a[0] + 0.03 + k, a[1] + 0.09, a[2]], [b[0] + 0.03 + k, b[1] + 0.09, b[2]], [b[0] - 0.03 + k, b[1] + 0.09, b[2]]], M.steel)); }
  }
  // Books: cases on every wall that is not a window, two storeys.
  let sd = 1; const shelf = (axis, a, b, t, s, y, rows) => { const P = (u0, v0, d0, u1, v1, d1, m) => put(axis === 'x' ? box(u0, v0, t + d0 * s, u1, v1, t + d1 * s, m) : box(t + d0 * s, v0, u0, t + d1 * s, v1, u1, m)); const H = rows * 0.36 + 0.1; for (const u of [a, b - 0.03]) P(u, y, 0, u + 0.03, y + H, 0.36, M.oak); const n = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 1; i < n; i++) P(a + (b - a) * i / n - 0.012, y, 0, a + (b - a) * i / n + 0.012, y + H, 0.35, M.oak);
    for (let r = 0; r <= rows; r++) P(a, y + 0.07 + r * 0.36, 0, b, y + 0.095 + r * 0.36, 0.35, M.oak); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) put(books(axis, a + (b - a) * i / n + 0.03, a + (b - a) * (i + 1) / n - 0.03, y + 0.095 + r * 0.36, s > 0 ? t + 0.05 : t - 0.3, s > 0 ? t + 0.3 : t - 0.05, sd++)); };
  for (const [a, b] of [[-Q + 0.4, -C - 1.4], [-C + 1.4, C - 1.4], [C + 1.4, Q - 0.4]]) shelf('x', a, b, Q, -1, 0, 6); for (const [a, b] of [[-Q + 0.4, C - 1.4], [C + 1.4, Q - 0.4]]) shelf('x', a, b, -Q, 1, 0, 6);
  for (const [a, b] of [[-Q + 0.4, -2.8], [2.8, Q - 0.4]]) shelf('z', a, b, -Q, 1, 0, 6); for (const [a, b] of [[-Q + 0.4, -1.3], [1.3, Q - 0.4]]) shelf('z', a, b, Q, -1, 0, 6);
  for (const [a, b] of [[-5.9, -3.0], [-1.6, 1.6], [3.0, 5.9]]) { shelf('x', a, b, Q, -1, 3.03, 5); shelf('x', a, b, -Q, 1, 3.03, 5); } shelf('z', -5.6, 5.6, -Q, 1, 3.03, 5); shelf('z', -5.6, 5.6, Q, -1, 3.03, 5);
  // Stair to the gallery.
  for (let i = 0; i < 17; i++) put(box(-3.2 + i * 0.27, i * 0.1782 - 0.0, -6.36, -3.2 + i * 0.27 + 0.29, (i + 1) * 0.1782, -5.1, M.oak)); put(box(1.36, y0, -6.4, 2.2, y1 + 0.03, -5.1, M.oak));
  for (let i = 0; i < 5; i++) { const x = -3.2 + i * 1.14; put(loft([[x, i * 0.7524, -5.1], [x + 1.14, (i + 1) * 0.7524, -5.1], [x + 1.14, (i + 1) * 0.7524, -5.06], [x, i * 0.7524, -5.06]].map((p) => [p[0], Math.min(p[1], 3.03), p[2]]), [[x, i * 0.7524 + 1, -5.1], [x + 1.14, (i + 1) * 0.7524 + 1, -5.1], [x + 1.14, (i + 1) * 0.7524 + 1, -5.06], [x, i * 0.7524 + 1, -5.06]].map((p) => [p[0], Math.min(p[1], 4.03), p[2]]), M.oak)); } put(box(2.16, 3.03, -6.4, 2.2, 4.03, -5.1, M.oak));
  // Tables under the lanterns, a lamp on each.
  for (const cx of [-3.3, 3.3]) for (const cz of [-2.6, 3.0]) { put(table(cx, 0, cz, 3.6, 1.15)); for (const q of [-1.15, 0, 1.15]) put(chair(cx + q, 0, cz - 0.82, 0), chair(cx + q, 0, cz + 0.82, Math.PI)); for (const q of [-0.9, 0.9]) { put(tube([cx + q, 0.74, cz], [cx + q, 1.12, cz], 0.012, 0.012, 8, M.steel), tube([cx + q, 0.74, cz], [cx + q, 0.755, cz], 0.09, 0.09, 16, M.steel), ball(cx + q, 1.15, cz, 0.075, M.lamp), tube([cx + q, 1.17, cz], [cx + q, 1.25, cz], 0.13, 0.05, 18, M.steel)); L.push([cx + q, 1.15, cz, 0.075]); } put(box(cx - 0.5, 0.74, cz + 0.2, cx - 0.28, 0.77, cz + 0.5, M.books, { seed: 0.3 }), box(cx + 0.2, 0.74, cz - 0.45, cx + 0.42, 0.79, cz - 0.15, M.books, { seed: 0.7 })); }
  put(stool(-6.1, 0, 6.9), stool(6.0, 0, -6.6));
  // Ground.
  const o = Q + W, gx = [...new Set([...steps(x0, -o, 1.9), ...steps(-o, o, 2.35), ...steps(o, x1, 1.55)])], gz = [...new Set([...steps(z0, -o, 1.55), ...steps(-o, o, 2.35), ...steps(o, z1, 1.7)])];
  put(terrain(gx, gz, ground, base, (x, z) => x > o && Math.abs(z) < 2 ? M.gravel : M.grass, (x, z) => Math.abs(x) < o && Math.abs(z) < o), box(-o, base, -o, o, -0.7, o, M.earth), box(-Q, -0.7, -Q, Q, -0.3, Q, M.earth));
  put(box(o, -0.2, -1.6, o + 1.8, 0.0, 1.6, M.granite));
  const birch = (x, z, s) => olive(x, ground(x, z), z, { h: 7.4, r: 1.7, seed: s, leaves: 2200, size: 0.1 }); put(birch(-13.4, -9.4, 5), birch(12.0, 6.4, 17), birch(11.6, -8.6, 23));
  put(person(-3.9, 0, 0.4, 0.6, { seed: 0.31 }), person(3.3, 0, 3.75, Math.PI, { seed: 0.12, sit: true }), person(-2.15, 0, -3.35, 0, { seed: 0.7, sit: true }), person(5.2, 3.03, -7.5, 2.6, { seed: 0.52 }), person(-7.3, 3.03, 2.2, 1.2, { seed: 0.61, h: 1.8 }), person(12.4, 0, 0.5, -1.4, { seed: 0.22 }), person(12.3, 0, 1.2, -1.5, { seed: 0.8, child: true }));
  E.push(horizon(ground, x0, z0, x1, z1, 3200, M.grass), box(-3200, -9, -3200, -19, -6.2, 3200, M.sea, { nocut: true })); let k = 0;
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 22 + (i * 17 % 40), x = Math.abs(Math.cos(a) * d) + (i % 3 ? 4 : -14), z = Math.sin(a) * d; if (ground(x, z) < -5 || Math.hypot(x, z) < 18) continue; k++; E.push(...olive(x, ground(x, z), z, { h: 7.5 + k % 3, r: 1.9, seed: 80 + k, leaves: 800, size: 0.19 })); }
  E.push(grass(5500, -20, -26, 34, 30, ground, { seed: 4, tall: 0.22, ok: (x, z) => Math.abs(x) > 11 || Math.abs(z) > 10 }));
  return { solids: S, env: E, lamps: L, ground };
}
export const volume = { min: [-10.4, -0.4, -10.4], max: [10.4, 12.4, 10.4], step: [0.65, 0.8, 0.65] };
export const shots = {
  room: { pos: [-5.2, 1.6, 7.3], look: [3.4, 4.1, -4.6], fov: 74, hour: 13.2, ev: 3.4, lamps: 9 },
  chimney: { pos: [0.9, 1.35, 1.9], look: [-3.9, 7.6, -4.4], fov: 74, hour: 12.2, ev: 2.6, level: false, lamps: 9 },
  gallery: { pos: [7.9, 4.6, 7.9], look: [-6, 3.6, -5], fov: 64, hour: 12.8, ev: 2.6, lamps: 9 },
  shore: { pos: [-20.5, 0.4, 17.5], look: [-1, 4.6, 0], fov: 46, hour: 15.6, ev: 1.2 },
};
export const portals = [-1, 1].flatMap((a) => [-1, 1].map((b) => { const c = [a * 4.45, b * 4.45], s = b > 0; return [[c[0] - 2.35, s ? 11.92 : 9.62, c[1] - (s ? 1.35 : 2.35)], [4.7, 0, 0], [0, s ? -2.35 : 2.35, 3.7]]; })).concat([[[-9.3, 0, -2.6], [0, 0, 5.2], [0, 2.7, 0]]]);
export const model = { view: { pos: [-24, 21, 34], look: [-1.2, 1.9, -0.6], fov: 32, hour: 14.4, ev: 1.45 }, phone: { pos: [-23, 23, 35], look: [-1.2, 1.6, -0.6], fov: 48 } };
// Ways between the viewpoints that go through doors, not walls.
export const via = { hub: [1.6, 2.0, 3.2], room: [], chimney: [], gallery: [[5.4, 4.9, 5.6]], shore: [[-14, 1.6, 0.65], [-7.5, 1.7, 0.65]] };
