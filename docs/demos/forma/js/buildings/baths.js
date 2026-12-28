// Tide Baths. A square of granite, a round room cut out of it, and one hole in the roof.
// The stair and the changing cells are hidden in the thickness between the circle and the square.
import { M, box, wall, terrain, steps, loft, ring, prism, tube } from '../solid.js';
import { person, grass, horizon, stool } from '../props.js';

export const hours = [6.5, 9, 11, 13, 15, 18];
export const lat = 53.9, day = 172, hour = 13, hazeK = 0.0005, clouds = 0.7;
const ground = (x, z) => { const w = Math.max(0, -x - 9.5); let y = 2.05 - Math.min(4.6, w * w * 0.045 + w * 0.12) + Math.max(0, x - 9) * 0.05; y += 0.16 * Math.sin(x * 0.7 + z * 0.3) * Math.sin(z * 0.6) * Math.min(1, Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 8.6) / 2.5); return y + Math.min(1, Math.max(0, x - 30) / 400) * 70 * (0.6 + 0.4 * Math.sin(z * 0.011 + 1)) + (Math.hypot(x, z) > 40 ? 1.5 * Math.sin(x * 0.05) * Math.cos(z * 0.06) * Math.min(1, (Math.hypot(x, z) - 40) / 40) * (x > -12 ? 1 : 0) : 0); };
export const block = { x0: -16.5, x1: 13, z0: -12.5, z1: 12.5, base: -4 };
export const cut = { axis: 'z', keep: -1, from: 12.6, to: -7.6, start: 0.0, stops: [[12.6, 'Whole'], [6.4, 'Cells'], [3.6, 'Water room'], [0, 'Oculus'], [-6.2, 'Stair']] };
export const drawings = { plan: 1.2, axon: 3.0, long: ['x', 1, -1.6], west: true };
const H = 7.6, R = 4.9, T = 5.4, top = 6.0;

export function build() {
  const S = [], E = [], L = [], put = (...a) => S.push(...a.flat()); const { x0, x1, z0, z1, base } = block;
  const deg = (a) => ((a / 360) % 1 + 1) % 1;
  // The drum: a ring of granite, open west to the sea, east to the entrance and at four cells.
  const gaps = [[180, 21, 0, 2.3], [0, 9, 0, 2.3], [45, 9, 0, 2.2], [135, 9, 0, 2.2]], N = 120, arc = (a, b, y0, y1) => put(ring(0, 0, R, T, y0, y1, M.granite, { n: N, from: a / 360, to: b / 360 }));
  { const ed = []; for (const [c, w] of gaps) ed.push([c - w, c + w]); ed.push([351, 369]); arc(9, 36, 0, 2.3); arc(54, 126, 0, 2.3); arc(144, 159, 0, 2.3); arc(201, 351, 0, 2.3); arc(36, 54, 2.2, 2.3); arc(126, 144, 2.2, 2.3); arc(0, 360, 2.3, top); arc(0, 360, -2.4, 0); }
  // The square.
  put(wall('x', -H, H, H - 0.6, H, -1.2, top, M.granite, [[4.2, 6.0, 0.9, 1.7], [-6.0, -4.2, 0.9, 1.7]]), wall('x', -H, H, -H, -H + 0.6, -1.2, top, M.granite, []), wall('z', -H + 0.6, H - 0.6, -H, -H + 0.6, -1.2, top, M.granite, [[-1.9, 1.9, 0, 2.3]]), wall('z', -H + 0.6, H - 0.6, H - 0.6, H, -1.2, top, M.granite, [[-0.78, 0.78, 0, 2.3]]));
  // Deep sea window: side walls of the cut and a lintel.
  for (const s of [-1, 1]) put(prism([[-H + 0.6, s * 1.9], [-H + 0.6, s * 2.35], [-T * 0.9, s * 2.35], [-T * 0.915, s * 1.93]].map((p) => p), 0, 2.3, M.granite), prism([[T * 0.985, s * 0.8], [H - 0.6, s * 0.78], [H - 0.6, s * 1.2], [T * 0.97, s * 1.2]], 0, 2.3, M.granite));
  put(box(-H + 0.6, 2.3, -2.35, -4.95, 2.62, 2.35, M.granite), box(5.35, 2.3, -1.2, H - 0.6, 2.62, 1.2, M.granite)); put(box(-H + 0.12, 0, -1.9, -H + 0.2, 0.06, 1.9, M.oak), box(-H + 0.12, 2.24, -1.9, -H + 0.2, 2.3, 1.9, M.oak), box(-H + 0.12, 0.06, -1.9, -H + 0.2, 2.24, -1.84, M.oak), box(-H + 0.12, 0.06, 1.84, -H + 0.2, 2.24, 1.9, M.oak), box(-H + 0.155, 0.06, -1.84, -H + 0.167, 2.24, 1.84, M.glass));
  // Floors: terrazzo between circle and square, a ledge round the pool, five rings of steps down.
  put(ring(0, 0, 3.75, 5.4, -0.35, 0, M.terrazzo, { n: 96, sq: H - 0.6 })); for (let i = 0; i < 5; i++) put(ring(0, 0, 3.75 - (i + 1) * 0.36, 3.75 - i * 0.36, -2.4, -0.18 - i * 0.2, M.terrazzo, { n: 96 })); const disc = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 6.283185), r * Math.sin(i / n * 6.283185)]); put(prism(disc(1.97, 64), -2.4, -1.35, M.terrazzo));
  put(prism(disc(3.749, 96), -1.34, -0.09, M.water));
  // Roof: 0.9 m of concrete, an off-centre round hole that widens downward, turf on top.
  const ox = 1.5, oz = 0.9, n = 64, rr = 1.05, rb = 1.6; for (let i = 0; i < n; i++) { const a = i / n * 6.283185, b = (i + 1) / n * 6.283185, q = (t) => { const c = Math.cos(t), s = Math.sin(t), k = Math.min(c > 0 ? (H - 0.6 - ox) / c : (-H + 0.6 - ox) / c, s > 0 ? (H - 0.6 - oz) / s : (-H + 0.6 - oz) / s); return [ox + c * k, oz + s * k]; }, P = (r, t, y) => [ox + r * Math.cos(t), y, oz + r * Math.sin(t)], O = (t, y) => { const p = q(t); return [p[0], y, p[1]]; };
    const s = loft([P(rb, a, 5.1), P(rb, b, 5.1), O(b, 5.1), O(a, 5.1)], [P(rr, a, 6.0), P(rr, b, 6.0), O(b, 6.0), O(a, 6.0)], M.concrete, { seed: 0.5 }); s.nf = (p, f) => { if (Math.abs(f[1]) > 0.9) return f; const c = [ox - p[0], 0, oz - p[2]], l = Math.hypot(...c); return Math.abs(f[1]) > 0.3 && l < 1.7 ? [c[0] / l * 0.853, -0.521, c[2] / l * 0.853] : f; }; s.uvf = (p, f) => Math.abs(f[1]) < 0.9 && Math.abs(f[1]) > 0.3 ? [Math.atan2(p[2] - oz, p[0] - ox) * 1.3 + (b > 3.2 && p[2] - oz < 1e-6 && Math.atan2(p[2] - oz, p[0] - ox) < 0 ? 8.168 : 0), p[1]] : null; put(s); }
  put(ring(ox, oz, 1.05, 1.17, 6.0, 6.45, M.concrete, { n: 64 })); for (const [a, b, c, d] of [[-H, -H, H, -H + 0.35], [-H, H - 0.35, H, H], [-H, -H + 0.35, -H + 0.35, H - 0.35], [H - 0.35, -H + 0.35, H, H - 0.35]]) put(box(a, top, b, c, 6.42, d, M.granite));
  put(ring(ox, oz, 1.17, 5.7, 6.0, 6.28, M.grass, { n: 48, sq: 5.74 }), box(-H + 0.35, 6.0, -H + 0.35, ox - 5.74, 6.28, H - 0.35, M.grass), box(ox - 5.74, 6.0, -H + 0.35, H - 0.35, 6.28, oz - 5.74, M.grass), box(ox - 5.74, 6.0, oz + 5.74, H - 0.35, 6.28, H - 0.35, M.grass));
  // Stair in the thickness, along the north wall, up to the roof level.
  for (let i = 0; i < 20; i++) put(box(-5.0 + i * 0.29, i * 0.18, -H + 0.6, -5.0 + (i + 1) * 0.29 + 0.02, (i + 1) * 0.18, -H + 1.7, M.granite)); 
  // Cells: benches and hooks.
  for (const s of [-1, 1]) { put(box(s * 4.6, 0.38, H - 1.05, s * 6.9, 0.45, H - 0.6, M.oak), box(s * 4.6 + s * 0.2, 0, H - 1.0, s * 4.6 + s * 0.3, 0.38, H - 0.62, M.oak), box(s * 6.7, 0, H - 1.0, s * 6.8, 0.38, H - 0.62, M.oak)); }
  // A bench carved in the drum, and towels.
  put(ring(0, 0, 4.42, 4.9, 0, 0.42, M.oak, { n: 120, from: deg(225), to: deg(315) })); put(box(-0.9, 0.42, -4.78, -0.55, 0.52, -4.5, M.cloth, { seed: 0.1 }), box(1.5, 0.42, -4.6, 1.85, 0.5, -4.34, M.cloth, { seed: 0.95 }));
  // Ground.
  const g = [...new Set([...steps(x0, -H, 1.0), ...steps(-H, H, 1.9), ...steps(H, x1, 1.08)])], gz = [...new Set([...steps(z0, -H, 0.98), ...steps(-H, H, 1.9), ...steps(H, z1, 0.98)])], flat = (x, z) => { let y = ground(x, z); const e = Math.max(0, x - H); if (e > 0 && Math.abs(z) < 2) y = -0.05 + Math.min(2.2, Math.max(0, e - 2.2) * 0.62); if (x < -H && Math.abs(z) < 3) y = Math.min(y, -0.35); return y; };
  put(terrain(g, gz.flatMap((v, i) => [v]), ground, base, M.grass, (x, z) => (Math.abs(x) < H && Math.abs(z) < H) || (x > H && Math.abs(z) < 1.9) || (x < -H && Math.abs(z) < 3.8))); 
  put(box(-H, base, -H, H, -2.4, H, M.earth)); for (const [a, b, c, d] of [[-H, -H, H, -T], [-H, T, H, H], [-H, -T, -T, T], [T, -T, H, T]]) put(box(a, -2.4, b, c, -0.35, d, M.earth));
  // Entrance cut: ramp of granite steps going down from the field, between retaining walls.
  for (let i = 0; i < 9; i++) { const a = H + 1.6 + i * 0.42, b = i === 8 ? x1 : a + 0.42, y = 0.21 * (i + 1); put(box(a, y - 0.45, -1.9, b, y, 1.9, M.granite), box(a, base, -1.9, b, y - 0.45, 1.9, M.earth)); } put(box(H, -0.4, -1.9, H + 1.6, 0, 1.9, M.granite), box(H, base, -1.9, H + 1.6, -0.4, 1.9, M.earth)); for (const s of [-1, 1]) put(box(H, 0, s * 1.55, x1, 2.55, s * 1.9, M.granite));
  // Sea terrace and slip.
  put(box(-10.6, -0.7, -3.8, -H, -0.25, 3.8, M.granite), box(-10.6, base, -3.8, -H, -0.7, 3.8, M.earth)); for (let i = 0; i < 10; i++) { const a = -10.6 - (i + 1) * 0.42, y = -0.25 - (i + 1) * 0.2; put(box(a, y - 0.45, -3.8, a + 0.42, y, 3.8, M.granite), box(a, base, -3.8, a + 0.42, y - 0.45, 3.8, M.earth)); } put(box(x0, base, -3.8, -14.8, -2.35, 3.8, M.granite));
  put(person(-2.4, 0, -4.1, 0.6, { seed: 0.7 }), person(0.6, 0.0, 4.35, Math.PI + 0.3, { seed: 0.31 }), person(-9.6, -0.25, 1.4, -1.5, { seed: 0.12, h: 1.66 }), person(8.4, 0, 0.3, -1.6, { seed: 0.44 }), person(-9.5, -0.25, 0.5, -1.6, { seed: 0.52, child: true }));
  E.push(horizon(ground, x0, z0, x1, z1, 2200, M.grass), box(-3000, -8, -3000, 3000, -1.75, 3000, M.sea, { nocut: true })); E.push(grass(12000, -13, -34, 34, 34, ground, { seed: 12, tall: 0.3, ok: (x, z) => !(Math.abs(x) < 8 && Math.abs(z) < 8) && !(x > 7 && Math.abs(z) < 2.2) && !(x < -7 && Math.abs(z) < 4) && ground(x, z) > -1.4 }));
  return { solids: S, env: E, lamps: L, ground };
}
export const volume = { min: [-8.4, -1.4, -8.4], max: [8.4, 6.6, 8.4], step: [0.6, 0.6, 0.6] };
export const shots = {
  water: { pos: [4.15, 1.55, 1.35], look: [-5, 2.05, -0.9], fov: 74, hour: 13.4, ev: 6, fog: 0.05 },
  oculus: { pos: [-3.9, 1.2, -1.9], look: [1.6, 4.9, 0.9], fov: 76, hour: 11.4, ev: 5.4, level: false, fog: 0.04 },
  sea: { pos: [-4.1, 1.5, -0.7], look: [-20, 1.0, 0.6], fov: 58, hour: 18.6, ev: 2.6 },
  shore: { pos: [-15.5, 1.5, 15.5], look: [-3, 2.5, 0], fov: 46, hour: 17.4, ev: 1.1 },
};
export const portals = [[[0.4, 6.02, -0.2], [2.2, 0, 0], [0, 0, 2.2]], [[-7.5, 0, -1.9], [0, 0, 3.8], [0, 2.3, 0]]];
export const model = { view: { pos: [-19, 17, 27], look: [-1.4, 0.4, 0], fov: 33, hour: 13.6, ev: 1.2 }, phone: { pos: [-18, 20, 27], look: [-1.4, 0.2, 0], fov: 52 } };
// Ways between the viewpoints that go through doors, not walls.
export const via = { hub: [0, 1.9, 0], water: [], oculus: [], sea: [], shore: [[-10.5, 1.4, 2], [-6.6, 1.4, 0.3]] };
