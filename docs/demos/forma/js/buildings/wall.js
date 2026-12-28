// House on a Long Wall. One board-marked concrete wall, 42 m long. The rooms never touch the roof to it:
// a glazed slot runs between, and the sun comes down the wall every day of the year.
import { M, box, wall, terrain, steps, loft, tube } from '../solid.js';
import { person, chair, table, sofa, stool, pendant, olive, grass, horizon, books } from '../props.js';

export const hours = [7, 9.5, 11.5, 13.5, 16, 18.5];
export const lat = 38.4, day = 160, hour = 13.1;
const hills = (x, z) => { const d = Math.max(0, Math.hypot(x, z) - 30); return Math.min(1, d / 120) * (7 * Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013) + 4 * Math.sin(x * 0.023 + z * 0.017)) + Math.min(1, d / 700) * 34 * Math.max(0, Math.sin(Math.atan2(z, x) * 3.1 + 0.8)); };
const ground = (x, z) => { const s = z > 9.6 ? -0.055 * (z - 9.6) : z < -0.5 ? 0.02 * (-0.5 - z) : 0; return -0.06 + s + 0.1 * Math.sin(x * 0.5) * Math.cos(z * 0.43) * Math.min(1, Math.max(0, z > 0 ? (z - 10) / 3 : (-3 - z) / 3)) + hills(x, z); };
export const block = { x0: -23, x1: 21, z0: -8, z1: 16, base: -3 };
export const cut = { axis: 'x', keep: 1, from: -23.2, to: 18.2, start: -3.2, stops: [[-23.2, 'Whole'], [-13, 'Pool'], [-3.2, 'Living room'], [6.2, 'Patio'], [11.8, 'Bedroom']] };

export function build() {
  const S = [], E = [], put = (...a) => S.push(...a.flat());
  const { x0, x1, z0, z1, base } = block;
  // The wall: a front leaf with niches, a back leaf, one doorway, one notch at the head of the stair.
  put(wall('x', -21, 20, -0.35, 0, -0.9, 3.9, M.concrete, [[-5.3, -3.5, -0.12, 0.66], [0.9, 3.9, 0.8, 2.24], [4.95, 6.35, -0.02, 2.4], [14.4, 15.6, 3.2, 3.91], [9.4, 11.4, 0.42, 0.78]]));
  put(wall('x', -21, 20, -0.5, -0.35, -0.9, 3.9, M.concrete, [[4.95, 6.35, -0.02, 2.4], [14.4, 15.6, 3.2, 3.91]]));
  put(box(-21.3, -1.3, -0.75, 20.3, -0.9, 0.25, M.concrete));
  // shelf niche
  for (const y of [1.24, 1.72]) put(box(0.9, y, -0.33, 3.9, y + 0.03, -0.03, M.oak));
  put(books('x', 0.95, 2.7, 0.8, -0.3, -0.08, 3), books('x', 1.6, 3.8, 1.27, -0.3, -0.08, 8), books('x', 0.95, 2.2, 1.75, -0.3, -0.08, 5));
  put(tube([3.2, 0.8, -0.17], [3.2, 1.08, -0.17], 0.09, 0.05, 18, M.tile), tube([2.8, 1.75, -0.17], [2.8, 1.93, -0.17], 0.05, 0.085, 18, M.plaster));
  // hearth: three logs
  for (const [a, y] of [[-4.75, -0.06], [-4.35, -0.055], [-4.55, 0.05]]) put(tube([a - 0.25, y, -0.2], [a + 0.27, y + 0.01, -0.16], 0.055, 0.05, 9, M.bark));

  // Floors. The living room lies three steps lower.
  put(box(-0.9, -0.25, 0, 17.3, 0, 9.6, M.floor), box(-7.3, -0.82, 0, -0.9, -0.54, 6.75, M.floor), box(-7.3, -0.25, 6.75, -0.9, 0, 9.6, M.floor));
  put(box(-1.26, -0.54, 0, -0.9, -0.18, 6.4, M.floor), box(-1.62, -0.54, 0, -1.26, -0.36, 6.4, M.floor));
  put(box(-7.6, -0.82, 0, -7.3, 0, 9.6, M.concrete), box(-7.3, -0.54, 6.4, -0.9, 0, 6.75, M.concrete));
  put(box(-7.3, -0.54, 0, -5.45, -0.12, 0.52, M.concrete));
  // Roof slab, held 0.8 m off the wall; upstand beam; slot beams; slot glass.
  put(box(-7.6, 2.9, 0.8, 4.6, 3.2, 9.0, M.concrete), box(8.0, 2.9, 0.8, 17.6, 3.2, 9.0, M.concrete), box(4.6, 2.9, 7.0, 8.0, 3.2, 9.0, M.concrete));
  put(box(-7.6, 3.2, 0.8, 4.6, 3.72, 0.98, M.concrete), box(8.0, 3.2, 0.8, 17.6, 3.72, 0.98, M.concrete));
  for (const x of steps(-7.0, 3.8, 1.2)) put(box(x - 0.05, 3.28, 0, x + 0.05, 3.62, 0.8, M.concrete)); for (const x of steps(8.6, 17.0, 1.2)) if (x < 14.3 || x > 15.7) put(box(x - 0.05, 3.28, 0, x + 0.05, 3.62, 0.8, M.concrete));
  put(box(-7.6, 3.735, 0, 4.6, 3.755, 0.98, M.glass), box(8.0, 3.735, 0, 14.3, 3.755, 0.98, M.glass), box(15.7, 3.735, 0, 17.6, 3.755, 0.98, M.glass), box(14.3, 2.9, 0, 15.7, 3.2, 0.8, M.concrete), box(14.3, 3.2, 0.0, 14.4, 3.74, 0.98, M.concrete), box(15.6, 3.2, 0, 15.7, 3.74, 0.98, M.concrete));
  put(box(-7.4, 3.2, 1.2, 4.4, 3.26, 8.8, M.gravel), box(8.2, 3.2, 1.2, 17.4, 3.26, 8.8, M.gravel));
  // Loggia blades.
  for (const x of [-7.6, -3.55, 0.5, 4.35, 8.0, 11.2, 14.4, 17.3]) put(box(x, 0, 8.35, x + 0.3, 2.9, 9.0, M.concrete));
  // Cross walls.
  put(box(-7.6, 0, 5.3, -7.3, 2.9, 6.75, M.concrete), box(-7.6, 0, 0.0, -7.3, 3.74, 0.0001 + 0.3, M.concrete), box(-7.6, 2.5, 0.3, -7.3, 2.9, 5.3, M.concrete), box(-7.6, 2.9, 0.3, -7.3, 3.74, 0.8, M.concrete));
  put(box(4.3, 0, 0, 4.6, 2.9, 1.1, M.concrete), box(4.3, 2.9, 0, 4.6, 3.74, 0.8, M.concrete), box(8.0, 0, 0, 8.3, 2.9, 6.75, M.concrete), box(8.0, 2.9, 0, 8.3, 3.74, 0.8, M.concrete), box(17.3, 0, 0, 17.6, 2.9, 6.75, M.concrete), box(17.3, 2.9, 0, 17.6, 3.74, 0.8, M.concrete));
  put(box(12.6, 0, 1.2, 12.75, 2.9, 6.4, M.plaster), box(8.3, 0, 2.3, 9.0, 2.6, 6.38, M.oak));
  // Glazing: oak frames, one pane each, some leaves slid open.
  const screen = (axis, a, b, n, t, y0, y1, open = []) => {
    const w = (b - a) / n, P = (u0, v0, d0, u1, v1, d1, m) => put(axis === 'x' ? box(u0, v0, t + d0, u1, v1, t + d1, m) : box(t + d0, v0, u0, t + d1, v1, u1, m));
    P(a, y0, -0.07, b, y0 + 0.05, 0.07, M.oak); P(a, y1 - 0.07, -0.07, b, y1, 0.07, M.oak);
    for (let i = 0; i <= n; i++) P(Math.max(a, a + i * w - 0.03), y0 + 0.05, -0.06, Math.min(b, a + i * w + 0.03), y1 - 0.07, 0.06, M.oak);
    for (let i = 0; i < n; i++) if (!open.includes(i)) P(a + i * w + 0.03, y0 + 0.05, -0.006, a + (i + 1) * w - 0.03, y1 - 0.07, 0.006, M.glass);
  };
  screen('x', -7.3, -0.75, 4, 6.5, 0, 2.9, [2]); screen('x', -0.75, 4.3, 3, 6.5, 0, 2.9); screen('x', 8.3, 17.3, 6, 6.5, 0, 2.9, [4]);
  screen('z', 0.3, 5.3, 2, -7.45, 0, 2.5); screen('z', 1.1, 6.75, 3, 4.45, 0, 2.9, [0]);

  // Living and dining.
  put(sofa(-4.6, -0.54, 4.2, 2.6, Math.PI, 0.1), sofa(-6.55, -0.54, 2.5, 1.75, Math.PI / 2, 0.1));
  put(box(-5.6, -0.539, 1.2, -2.5, -0.525, 3.7, M.cloth, { seed: 0.77 }), box(-4.9, -0.2, 2.35, -3.7, -0.15, 3.0, M.oak), box(-4.8, -0.525, 2.45, -4.7, -0.2, 2.9, M.oak), box(-3.9, -0.525, 2.45, -3.8, -0.2, 2.9, M.oak));
  put(table(1.7, 0, 3.55, 3.2, 0.95)); for (const x of [0.65, 1.7, 2.75]) put(chair(x, 0, 2.85, 0), chair(x, 0, 4.25, Math.PI));
  put(pendant(1.0, 1.75, 3.55, 2.9), pendant(2.4, 1.75, 3.55, 2.9));
  put(tube([2.05, 0.74, 3.5], [2.05, 0.83, 3.5], 0.1, 0.17, 20, M.plaster), tube([1.2, 0.74, 3.7], [1.2, 0.98, 3.7], 0.05, 0.035, 16, M.tile));
  // Bedrooms.
  for (const x of [10.9, 15.0]) put(box(x - 0.9, 0.12, 1.5, x + 0.9, 0.3, 3.7, M.oak), loft([[x - 0.86, 0.3, 1.54], [x + 0.86, 0.3, 1.54], [x + 0.86, 0.3, 3.66], [x - 0.86, 0.3, 3.66]], [[x - 0.82, 0.52, 1.58], [x + 0.82, 0.52, 1.58], [x + 0.82, 0.52, 3.6], [x - 0.82, 0.52, 3.6]], M.cloth, { seed: 0.1 }), loft([[x - 0.72, 0.52, 1.62], [x - 0.08, 0.52, 1.62], [x - 0.08, 0.52, 2.02], [x - 0.72, 0.52, 2.02]], [[x - 0.66, 0.64, 1.68], [x - 0.14, 0.64, 1.68], [x - 0.14, 0.64, 1.96], [x - 0.66, 0.64, 1.96]], M.plaster), box(x - 0.9, 0.12, 1.42, x + 0.9, 0.95, 1.5, M.oak));
  // Pool, against the wall it reflects.
  put(box(-19.2, -1.9, 0, -8.9, -1.6, 3.6, M.concrete), box(-19.2, -1.6, 3.3, -8.9, 0, 3.6, M.concrete), box(-19.2, -1.6, 0, -18.9, 0, 3.3, M.concrete), box(-9.2, -1.6, 0, -8.9, 0, 3.3, M.concrete), box(-18.9, -1.6, 0.0, -9.2, -0.1, 3.3, M.water));
  put(box(-19.6, -0.25, 3.6, -7.6, 0, 9.6, M.floor), box(-8.9, -0.25, 0, -7.6, 0, 3.6, M.floor), box(-19.6, -0.25, 0, -19.2, 0, 3.6, M.floor));
  put(box(-17.5, 0, 4.1, -14.7, 0.4, 4.7, M.concrete));
  // Stair on the north face: stone treads built 0.3 m into the wall, up to the roof.
  for (let i = 0; i < 18; i++) put(box(9.36 + i * 0.29, 0.1 + i * 0.1778, -1.65, 9.36 + i * 0.29 + 0.31, 0.1779 + i * 0.1778, -0.45, M.concrete));
  put(box(14.4, 3.12, -1.65, 15.7, 3.2, -0.45, M.concrete), box(14.4, 3.2, -0.5, 15.6, 3.2005, 0, M.concrete));

  // Ground.
  const near = (x, z) => z > 0 && z < 9.6 && x > -19.6 && x < 17.6;
  const gx = [...new Set([...steps(x0, -21, 1), ...steps(-21, -19.6, 0.7), ...steps(-19.6, -7.6, 1.5), ...steps(-7.6, 17.6, 1.8), ...steps(17.6, 20, 1.2), x1])], gz = [...new Set([...steps(z0, -0.5, 1.25), 0, 9.6, ...steps(9.6, z1, 1.07)])];
  const wallAt = (x, z) => z > -0.5 && z < 0 && x > -21 && x < 20;
  put(terrain(gx, gz, ground, base, (x, z) => z < 0 && z > -3.2 && x > -6 && x < 17.6 ? M.gravel : M.grass, (x, z) => near(x, z) || wallAt(x, z)));
  put(box(-19.6, base, 0, -19.2, -0.25, 9.6, M.earth), box(-19.2, base, 0, -8.9, -1.9, 3.6, M.earth), box(-19.2, base, 3.6, -8.9, -0.25, 9.6, M.earth), box(-8.9, base, 0, -7.6, -0.25, 9.6, M.earth), box(-7.6, base, 0, -0.9, -0.82, 9.6, M.earth), box(-7.6, -0.82, 6.75, -0.9, -0.25, 9.6, M.earth), box(-0.9, base, 0, 17.6, -0.25, 9.6, M.earth), box(17.3, -0.25, 0, 17.6, 0, 9.6, M.floor), box(-21, base, -0.5, 20, -0.9, 0, M.earth));
  // Patio: a square of earth in the floor with one olive.
  put(box(5.3, 0, 2.8, 7.1, 0.03, 4.6, M.gravel));
  put(olive(6.2, 0, 3.7, { h: 4.4, r: 1.5, seed: 4, leaves: 9000, size: 0.055 }), olive(-11.5, 0, 12.6, { h: 4.6, r: 2.1, seed: 9, leaves: 9000, size: 0.06 }), olive(13.2, -0.3, 13.2, { h: 4.2, r: 1.9, seed: 21, leaves: 7000, size: 0.06 }), olive(-1.6, 0.0, -5.4, { h: 4.8, r: 2.1, seed: 33, leaves: 11000, size: 0.055 }));
  put(person(5.75, 0, -2.6, 0.2, { seed: 0.62 }), person(-8.4, 0, 6.2, 1.2, { seed: 0.22, h: 1.66 }), person(5.2, 0, 5.3, -2.4, { seed: 0.44, h: 1.78 }), person(2.75, 0, 4.2, Math.PI, { seed: 0.71, sit: true }));
  // Beyond the block.
  E.push(horizon(ground, x0, z0, x1, z1, 1500)); let k = 0;
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 4; j++) for (const s of [1, -1]) { const x = i * 9.5 + ((j * 37 + i * 13) % 5) * 0.7, z = s > 0 ? 24 + j * 10 : -17 - j * 10; k++; E.push(...olive(x, ground(x, z), z, { h: 3.8 + (k % 3) * 0.5, r: 1.9, seed: 50 + k, leaves: 700, size: 0.17 })); }
  E.push(grass(9000, -30, 10.2, 26, 30, ground, { seed: 3, ok: (x, z) => z > 9.8 }), grass(7000, -30, -20, 26, -3.4, ground, { seed: 8 }));
  return { solids: S, env: E, lamps: [[1.0, 1.75, 3.55, 0.09], [2.4, 1.75, 3.55, 0.09]], ground };
}
export const volume = { min: [-21, -0.9, -1.6], max: [19, 4.5, 11.4], step: [0.5, 0.45, 0.5] };
export const shots = {
  slot: { pos: [-7.0, 0.95, 3.7], look: [6, 1.35, 0.5], fov: 60, hour: 13.2, ev: 2.3, lamps: 6 },
  living: { pos: [3.7, 1.55, 5.6], look: [-7, 1.0, 1.6], fov: 56, hour: 11.2, ev: 2.3, lamps: 6 },
  pool: { pos: [-19.0, 1.5, 8.6], look: [-7, 1.45, 2.6], fov: 48, hour: 16.9, ev: 0.8 },
  north: { pos: [2.2, 1.6, -7.4], look: [11, 2.0, -0.5], fov: 50, hour: 7.4, ev: 1.0 },
};
export const portals = [[[-7.3, 3.7, 0], [11.6, 0, 0], [0, 0, 0.8]], [[8.3, 3.7, 0], [9, 0, 0], [0, 0, 0.8]], [[-7.45, 0, 0.3], [0, 0, 5], [0, 2.5, 0]], [[-7.3, 0, 6.5], [11.6, 0, 0], [0, 2.9, 0]]];
export const model = { view: { pos: [-27, 18.5, 24], look: [-1.6, -0.6, 2.2], fov: 34, hour: 14.8, ev: 1.25 }, phone: { pos: [-30, 24, 22], look: [-0.4, -0.4, 3], fov: 53 } };
// Ways between the viewpoints that go through doors, not walls.
export const via = { hub: [5.2, 1.6, 2.0], slot: [[-1.2, 1.4, 2.2], [3.5, 1.6, 2.0]], living: [[3.6, 1.6, 2.4]], pool: [[-5, 1.6, 7.7], [5.2, 1.6, 7.6]], north: [[5.6, 1.6, -2.6], [5.6, 1.6, 0.6]] };
