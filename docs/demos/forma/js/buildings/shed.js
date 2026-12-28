// Weaving Shed. In the monsoon a building is a roof first. One tiled roof, 34 m long, stands on timber frames;
// underneath, screens of laterite let the wind through and break the sun into small change.
import { M, box, terrain, steps, loft, tube, extrude } from '../solid.js';
import { person, stool, palm, grass, horizon, table } from '../props.js';

export const hours = [7, 9, 11, 13, 15.5, 17.8];
export const lat = 16.4, day = 330, hour = 15.5, haze = 2.2, hazeK = 0.0009;
const ground = (x, z) => { const s = Math.max(0, z - 13); return -0.62 - Math.min(2.6, s * s * 0.012) + 0.08 * Math.sin(x * 0.4 + 1) * Math.sin(z * 0.37) * Math.min(1, Math.max(0, Math.abs(x) - 19) / 3 + Math.max(0, Math.abs(z) - 9) / 3) + Math.min(1, Math.max(0, Math.hypot(x, z) - 90) / 500) * 60 * Math.max(0, -Math.sin(Math.atan2(z, x) + 0.25)) * (0.7 + 0.3 * Math.sin(Math.atan2(z, x) * 7)); };
export const block = { x0: -20.5, x1: 20.5, z0: -11, z1: 16.5, base: -3.6 };
export const cut = { axis: 'x', keep: 1, from: -20.7, to: 15.5, start: -4.6, stops: [[-20.7, 'Whole'], [-12.7, 'Dye room'], [-4.6, 'Looms'], [3.2, 'Passage'], [9.8, 'Store']] };
export const drawings = { plan: 1.3, axon: 2.9, long: ['z', -1, 0.6] };
const E0 = 8.2, R0 = 7.6; // eaves half-span, ridge height

export function build() {
  const S = [], E = [], put = (...a) => S.push(...a.flat()); const { x0, x1, z0, z1, base } = block, P = 0.62;
  // Laterite plinth with steps along the tank side.
  put(box(-17, -0.9, -6.6, 17, 0, 6.6, M.laterite), box(-16.98, 0, -6.58, 16.98, 0.03, 6.58, M.slate)); for (let i = 0; i < 3; i++) put(box(-6, -P + i * 0.155, 7.5 - i * 0.3, 6, -P + (i + 1) * 0.155, 7.8 - i * 0.3, M.laterite)); put(box(-6, -0.9, 6.6, 6, -P, 7.8, M.laterite));
  // Frames every 3.4 m: posts, tie, king post, rafters, struts to the deep eaves.
  const yAt = (z) => R0 - Math.abs(z) * 0.56, bays = steps(-15.3, 15.3, 3.4);
  const stick = (x, a, b, w, t) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l * w / 2, d[0] / l * w / 2]; put(extrude([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 'x', x - t / 2, x + t / 2, M.darkwood)); };
  for (const x of bays) {
    for (const s of [-1, 1]) { put(box(x - 0.13, 0.03, s * 5.2 - 0.13, x + 0.13, 0.33, s * 5.2 + 0.13, M.granite), box(x - 0.09, 0.33, s * 5.2 - 0.09, x + 0.09, yAt(5.2) - 0.36, s * 5.2 + 0.09, M.darkwood)); stick(x, [0, R0 - 0.3], [s * E0, yAt(E0) - 0.3], 0.2, 0.09); stick(x - 0.09, [s * 5.2, 2.7], [s * 7.3, yAt(7.3) - 0.4], 0.12, 0.07); stick(x, [s * 0.05, 4.35], [s * 2.6, yAt(2.6) - 0.4], 0.12, 0.07); }
    put(box(x - 0.14, 4.05, -5.35, x - 0.05, 4.3, 5.35, M.darkwood), box(x + 0.05, 4.05, -5.35, x + 0.14, 4.3, 5.35, M.darkwood), box(x - 0.05, 4.3, -0.07, x + 0.05, R0 - 0.35, 0.07, M.darkwood));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = s * (0.55 + i * 1.05), y = yAt(z) - 0.2; put(box(-17.8, y - 0.05, z - 0.04, 17.8, y + 0.07, z + 0.04, M.darkwood)); }
  // Tiled slopes with a gap at the ridge, and a small ridge roof over it that lets the hot air out.
  for (const s of [-1, 1]) { put(extrude([[s * 0.55, yAt(0.55) - 0.06], [s * E0, yAt(E0) - 0.06], [s * E0, yAt(E0) + 0.03], [s * 0.55, yAt(0.55) + 0.03]], 'x', -18.2, 18.2, M.tile, { seed: 0.5 })); put(extrude([[0, R0 + 0.62], [s * 1.35, R0 - 0.08], [s * 1.35, R0 + 0.0], [0, R0 + 0.72]], 'x', -18.2, 18.2, M.tile, { seed: 0.5 })); for (const x of bays) stick(x, [s * 0.5, yAt(0.5)], [s * 0.42, R0 + 0.42], 0.08, 0.07); }
  // Laterite walls and screens. A screen is two sets of thin fins crossing: 14 cm holes, 7 cm ribs.
  const T = 0.2, pier = (a, b, z) => put(box(a, 0.03, z - T, b, 2.7, z + T, M.laterite)), screen = (a, b, z) => { put(box(a, 0.03, z - T * 0.8, b, 0.55, z + T * 0.8, M.laterite), box(a, 2.5, z - T * 0.8, b, 2.7, z + T * 0.8, M.laterite)); const n = Math.round((b - a) / 0.21); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; put(box(u - 0.035, 0.55, z - 0.1, u + 0.035, 2.5, z + 0.1, M.laterite)); } for (let i = 1; i < 9; i++) put(box(a, 0.55 + i * 0.2167 - 0.035, z - 0.095, b, 0.55 + i * 0.2167 + 0.035, z + 0.095, M.laterite)); };
  for (const z of [-4.4, 4.4]) { const s = z > 0; for (const [a, b] of [[-8.3, -5.1], [-4.9, -1.7], [-1.5, 1.7]]) { if (s && a === -4.9) continue; screen(a, b, z); } for (const a of [-8.5, -5.1, -1.7, 1.7]) pier(a, a + 0.2, z); pier(-15.4, -14.2, z); pier(-11.6, -8.5, z); pier(4.9, 8.3, z); screen(8.3, 11.5, z); pier(11.5, 15.4, z); }
  for (const x of [-15.4, -8.7, 4.9, 15.0]) put(box(x, 0.03, -4.4, x + 0.4, 2.7, x === -8.7 || x === 4.9 ? -0.7 : 4.4, M.laterite)); for (const x of [-8.7, 4.9]) put(box(x, 0.03, 0.9, x + 0.4, 2.7, 4.4, M.laterite));
  // Looms: posts, beams, warp in colour.
  for (const [x, z] of [[-6.7, -2.3], [-6.7, 2.0], [-3.3, -2.3], [0.1, -2.3], [0.1, 2.0]]) {
    for (const a of [-0.75, 0.75]) for (const b of [-1.1, 0.35, 1.1]) put(box(x + a - 0.045, 0.03, z + b - 0.045, x + a + 0.045, b === 0.35 ? 1.75 : 0.95, z + b + 0.045, M.oak)); put(box(x - 0.8, 1.66, z + 0.29, x + 0.8, 1.78, z + 0.41, M.oak), box(x - 0.8, 0.5, z - 1.13, x + 0.8, 0.58, z - 1.07, M.oak), box(x - 0.8, 0.5, z + 1.07, x + 0.8, 0.58, z + 1.13, M.oak)); for (const a of [-0.72, 0.72]) put(box(x + a - 0.03, 0.5, z - 1.1, x + a + 0.03, 0.58, z + 1.1, M.oak));
    put(tube([x - 0.8, 0.86, z - 1.02], [x + 0.8, 0.86, z - 1.02], 0.07, 0.07, 16, M.oak), tube([x - 0.8, 0.86, z + 1.02], [x + 0.8, 0.86, z + 1.02], 0.08, 0.08, 16, M.oak), box(x - 0.6, 0.915, z - 1.0, x + 0.6, 0.921, z + 1.0, M.thread, { seed: (x * 3.7 + z * 1.3 + 40) % 1 }), box(x - 0.62, 0.72, z + 0.2, x + 0.62, 1.1, z + 0.24, M.oak)); put(stool(x, 0.03, z + 1.42));
  }
  // Dye room: three vats. Store: cloth on shelves. Passage: a long table.
  for (const z of [-2.8, -0.4, 2.0]) put(tube([-12.6, 0.03, z], [-12.6, 0.8, z], 0.62, 0.66, 32, M.tile), tube([-12.6, 0.8, z], [-12.6, 0.801, z], 0.58, 0.58, 32, M.steel));
  for (let r = 0; r < 5; r++) { put(box(5.9, 0.3 + r * 0.45, -4.15, 11.2, 0.33 + r * 0.45, -3.65, M.oak)); for (let i = 0; i < 12; i++) if ((i * 7 + r * 3) % 5) put(box(5.95 + i * 0.43, 0.33 + r * 0.45, -4.1, 6.3 + i * 0.43, 0.45 + r * 0.45 + ((i * 3 + r) % 4) * 0.06, -3.7, (i + r) % 3 ? M.cloth : M.thread, { seed: ((i * 5 + r * 11) % 17) / 17 })); } put(table(9.0, 0.03, 0.6, 3.4, 1.1), table(3.3, 0.03, 0, 0.9, 3.4));
  // Cloth hung to dry between the posts of the south veranda.
  for (const [a, b, k] of [[-11.7, -10.3, 0.3], [-10.1, -8.9, 0.75], [8.9, 10.2, 0.15]]) put(tube([a - 0.4, 2.35, 5.75], [b + 0.4, 2.35, 5.75], 0.02, 0.02, 8, M.oak), box(a, 0.75, 5.74, b, 2.36, 5.76, M.thread, { seed: k }));
  // The tank that takes the roof's water, with steps down into it.
  const t0 = 9.4, t1 = 14.6; for (let i = 0; i < 4; i++) { const k = i * 0.42, y = -0.9 - i * 0.3; put(box(-9 + k, y - 0.5, t0 + k, 9 - k, y, t0 + k + 0.42, M.laterite), box(-9 + k, y - 0.5, t1 - k - 0.42, 9 - k, y, t1 - k, M.laterite), box(-9 + k, y - 0.5, t0 + k + 0.42, -9 + k + 0.42, y, t1 - k - 0.42, M.laterite), box(9 - k - 0.42, y - 0.5, t0 + k + 0.42, 9 - k, y, t1 - k - 0.42, M.laterite)); }
  put(box(-7.32, -2.6, t0 + 1.68, 7.32, -2.4, t1 - 1.68, M.laterite), box(-9, -2.4, t0, 9, -1.32, t1, M.water)); for (const [a, b, c, d] of [[-9.4, t0 - 0.4, 9.4, t0], [-9.4, t1, 9.4, t1 + 0.4], [-9.4, t0, -9, t1], [9, t0, 9.4, t1]]) put(box(a, -2.6, b, c, -0.58, d, M.laterite));
  // Ground.
  const gx = [...new Set([...steps(x0, -17, 1.2), ...steps(-17, -9.4, 1.9), ...steps(-9.4, 9.4, 2.35), ...steps(9.4, 17, 1.9), ...steps(17, x1, 1.2)])], gz = [...new Set([...steps(z0, -6.6, 1.5), 6.6, ...steps(6.6, t0 - 0.4, 1.2), t1 + 0.4, z1])], inT = (x, z) => Math.abs(x) < 9.4 && z > t0 - 0.4 && z < t1 + 0.4, inP = (x, z) => Math.abs(x) < 17 && Math.abs(z) < 6.6;
  put(terrain(gx, gz, ground, base, (x, z) => Math.abs(z) < 9 && Math.abs(x) < 18 ? M.sand : M.grass, (x, z) => inT(x, z) || inP(x, z)), box(-17, base, -6.6, 17, -0.9, 6.6, M.earth), box(-9.4, base, t0 - 0.4, 9.4, -2.6, t1 + 0.4, M.earth));
  put(palm(-15.4, -0.8, 12.6, { h: 10.5, seed: 3 }), palm(13.6, -0.7, 11.6, { h: 9.2, seed: 8 }), palm(18.6, -0.6, -8.6, { h: 11, seed: 14 }), palm(-18.8, -0.6, -8.4, { h: 9.8, seed: 19 }));
  put(person(-6.7, 0.03, 3.35, Math.PI, { seed: 0.31, sit: true }), person(-3.3, 0.03, -0.95, Math.PI, { seed: 0.7, sit: true }), person(3.7, 0.03, 3.4, 2.6, { seed: 0.52 }), person(-2.8, 0.03, 5.6, 0.6, { seed: 0.12, h: 1.62 }), person(-4.2, -0.62, 8.35, 0.2, { seed: 0.44 }), person(9.6, 0.03, -2.5, 0.4, { seed: 0.62, h: 1.6 }));
  E.push(horizon(ground, x0, z0, x1, z1, 1600, M.grass)); for (let i = 0; i < 34; i++) { const a = i * 2.4 + 0.3, d = 25 + (i * 23 % 60), x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d; if (Math.abs(x) < 21 && z > -14 && z < 20) continue; E.push(...palm(x, ground(x, z), z, { h: 8.5 + (i * 7) % 5, seed: 40 + i, fronds: 15 })); }
  E.push(grass(9000, -34, -22, 34, 34, ground, { seed: 6, tall: 0.3, ok: (x, z) => Math.abs(x) > 18.2 || z < -9.2 || z > 15.2 }));
  return { solids: S, env: E, lamps: [], ground };
}
export const volume = { min: [-18.6, -0.6, -8.7], max: [18.6, 8.2, 9.3], step: [0.6, 0.6, 0.6] };
export const shots = {
  looms: { pos: [-8.15, 1.62, 0.1], look: [6, 2.7, -1.5], fov: 66, hour: 15.9, ev: 4.6 },
  veranda: { pos: [14.6, 1.6, 5.75], look: [-10, 1.75, 5.3], fov: 50, hour: 16.4, ev: 1.7 },
  tank: { pos: [-15.8, 0.75, 16.2], look: [1, 2.3, 1], fov: 48, hour: 16.6, ev: 1.35 },
  passage: { pos: [3.3, 1.55, -5.9], look: [3.1, 1.9, 6], fov: 62, hour: 14.4, ev: 4.2 },
};
export const portals = [];
export const model = { view: { pos: [-31, 19, 29], look: [-1.5, -0.2, 1.6], fov: 34, hour: 15.2, ev: 1.35 }, phone: { pos: [-31, 24, 27], look: [-0.6, -0.2, 1.6], fov: 55 } };
// Ways between the viewpoints that go through doors, not walls.
export const via = { hub: [-2.6, 1.7, 0.1], looms: [], veranda: [[9.5, 1.7, 6.3], [-3.0, 1.7, 5.9]], tank: [[-4, 1.7, 8.4], [-3.2, 1.7, 5]], passage: [[3.2, 1.7, -2.6], [2.0, 1.7, 0]] };
