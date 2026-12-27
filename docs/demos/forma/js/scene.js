// Turns a building and an hour into uniforms, for the path tracer and the live renderer alike.
import * as THREE from 'three';
import { sun, bakeSky } from './sky.js';
import { box, M } from './solid.js';
export const PAGE = [0.776, 0.816, 0.765]; // the drawing-board green of the page, sRGB: #c6d0c3
export const buildings = { wall: () => import('./buildings/wall.js'), library: () => import('./buildings/library.js'), shed: () => import('./buildings/shed.js'), baths: () => import('./buildings/baths.js') };
export function light(B, hour, opt = {}) {
  const s = sun(B.lat, opt.day ?? B.day, hour, B.north || 0), sky = bakeSky(s.dir, { haze: B.haze ?? 1, cloud: opt.cloud ?? B.cloud ?? 0 });
  const tex = new THREE.DataTexture(sky.data, sky.w, sky.h, THREE.RGBAFormat, THREE.FloatType); tex.wrapS = THREE.RepeatWrapping; tex.needsUpdate = true;
  let a = [0, 0, 0], w = 0; for (let j = 0; j < sky.h; j++) { const v = (j + 0.5) / sky.h, el = v * v * Math.PI / 2, k = Math.sin(el) * Math.cos(el) * v; for (let i = 0; i < sky.w; i += 4) { const q = (j * sky.w + i) * 4; for (let c = 0; c < 3; c++) a[c] += sky.data[q + c] * k; w += k; } }
  a = a.map((q) => q / w); const up = a.map((q, i) => q + sky.sun[i] * Math.max(0, s.dir[1]) / Math.PI);
  return { ...s, tex, sun: sky.sun, amb: a, up, ground: up.map((q, i) => q * [0.26, 0.24, 0.16][i]), page: (up[0] + up[1] + up[2]) / 3 * 0.6 };
}
export const cutPlane = (B, at) => B.cut.axis === 'x' ? { n: [-B.cut.keep, 0, 0], d: -B.cut.keep * at } : { n: [0, 0, -B.cut.keep], d: -B.cut.keep * at };
export const pageSolid = (B) => box(-400, B.block.base - 1, -400, 400, B.block.base, 400, M.board, { nocut: true });
export function aim(u, { pos, look, fov, shift = [0, 0], level = true }, aspect) {
  const p = new THREE.Vector3(...pos), l = new THREE.Vector3(...look), z = p.clone().sub(l).normalize(); let sy = shift[1];
  const t = Math.tan(fov * Math.PI / 360); if (level) { const d = Math.hypot(z.x, z.z); sy += -z.y / d / t; z.y = 0; z.normalize(); } // an architect's lens: level camera, shifted, so verticals stay vertical
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); u.camPos.value.copy(p); u.camX.value.copy(x); u.camY.value.copy(y); u.camZ.value.copy(z); u.tanF.value.set(t * aspect, t); u.shift.value.set(shift[0], sy);
}
