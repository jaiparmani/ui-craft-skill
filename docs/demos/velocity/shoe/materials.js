// Procedural surfaces. Every tile is drawn from a height function in real millimetres, then turned into a normal map.
import * as THREE from 'three';
import { COLORS } from './data.js';
import { atOnce } from '../pace.js';

const cache = new Map(), fr = (v) => v - Math.floor(v), cl = (v) => Math.min(1, Math.max(0, v)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, p, s = 0) => { // tileable value noise with period p
  const X = Math.floor(x), Y = Math.floor(y), u = sm(0, 1, x - X), v = sm(0, 1, y - Y), w = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s);
  return (w(X, Y) * (1 - u) + w(X + 1, Y) * u) * (1 - v) + (w(X, Y + 1) * (1 - u) + w(X + 1, Y + 1) * u) * v;
};
const fbm = (x, y, p, o = 4, s = 0) => { let a = 0, k = 0.5; for (let i = 0; i < o; i++) { a += noise(x * p * 2 ** i, y * p * 2 ** i, p * 2 ** i, s + i) * k; k /= 2; } return a; };

// A generator that yields after every row of pixels. tile: size in mm. height(x,y) and shade(x,y,h) take 0..1 across the tile.
function* tile(name, mm, height, { strength = 1, shade, px = 256, tint = false } = {}) {
  if (cache.has(name)) return cache.get(name);
  const H = new Float32Array(px * px), mk = () => { const c = document.createElement('canvas'); c.width = c.height = px; return c; };
  for (let y = 0; y < px; y++, yield) for (let x = 0; x < px; x++) H[y * px + x] = height(x / px, y / px);
  const nc = mk(), nx = nc.getContext('2d'), nd = nx.createImageData(px, px), cc = mk(), cx = cc.getContext('2d'), cd = cx.createImageData(px, px);
  for (let y = 0; y < px; y++, yield) for (let x = 0; x < px; x++) {
    const i = y * px + x, g = (a, b) => H[((b + px) % px) * px + ((a + px) % px)], dx = (g(x - 1, y) - g(x + 1, y)) * strength * px / 64, dy = (g(x, y + 1) - g(x, y - 1)) * strength * px / 64, l = Math.hypot(dx, dy, 1);
    nd.data.set([127.5 + 127.5 * dx / l, 127.5 + 127.5 * dy / l, 127.5 + 127.5 / l, 255], i * 4);
    const s = shade ? shade(x / px, y / px, H[i]) : 1, v = Array.isArray(s) ? s : [s, s, s]; cd.data.set([v[0] * 255, v[1] * 255, v[2] * 255, 255], i * 4);
  }
  nx.putImageData(nd, 0, 0); cx.putImageData(cd, 0, 0);
  const t = (c, srgb) => { const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(1 / mm, 1 / mm); q.anisotropy = 8; if (srgb) q.colorSpace = THREE.SRGBColorSpace; return q; };
  const out = { normal: t(nc), map: shade ? t(cc, true) : null }; cache.set(name, out); return out;
}

const T = {
  knit: () => tile('knit', 11, (x, y) => { // columns of V stitches, six across
    const c = x * 6, r = y * 8, d = Math.abs(fr(c) - 0.5) * 2, v = fr(r + d * 0.75), yarn = Math.sin(v * Math.PI) ** 0.7 * (1 - 0.75 * sm(0.72, 1, d)) * (0.65 + 0.35 * sm(0, 0.2, d)); return yarn * 0.55 + 0.06 * noise(x * 64, y * 64, 64);
  }, { strength: 1.5, shade: (x, y, h) => 0.66 + 0.6 * h }),
  mesh: () => tile('mesh', 9, (x, y) => { const h = hex(x, y); return sm(0.30, 0.62, h) * 0.6 + 0.05 * noise(x * 80, y * 80, 80); }, { strength: 1.8, shade: (x, y) => { const h = hex(x, y); return 0.2 + 0.8 * sm(0.3, 0.46, h); } }),
  ripstop: () => tile('rip', 10, (x, y) => { const w = (Math.sin(x * Math.PI * 40) * Math.sin(y * Math.PI * 40)) * 0.1, g = Math.max(sm(0.86, 0.95, fr(x * 2)) * sm(1, 0.95, fr(x * 2)), sm(0.86, 0.95, fr(y * 2)) * sm(1, 0.95, fr(y * 2))); return 0.3 + w + g * 0.55; }, { strength: 1.1, shade: (x, y, h) => 0.9 + 0.14 * h }),
  suede: () => tile('suede', 26, (x, y) => fbm(x, y, 56, 2, 2) * 0.8, { strength: 0.42, px: 512, shade: (x, y, h) => 0.74 + 0.22 * fbm(x, y, 5, 3, 9) + 0.2 * h }),
  nubuck: () => tile('nubuck', 16, (x, y) => fbm(x, y, 48, 2, 4) * 0.5, { strength: 0.7, shade: (x, y, h) => 0.9 + 0.14 * fbm(x, y, 6, 3, 3) }),
  foam: (k) => tile('foam' + k, 30, (x, y) => 0.6 * cells(x, y, 34), { strength: 0.28, px: 512, shade: (x, y) => { // flecks of ground-up foam; denser foam carries more
    let s = 1; const n = 26; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = Math.floor(x * n) + i, Y = Math.floor(y * n) + j, a = ((X % n) + n) % n, b = ((Y % n) + n) % n; if (hash(a, b, 7) > [0.86, 0.76, 0.62][k]) continue; const dx = x * n - X - hash(a, b, 1), dy = y * n - Y - hash(a, b, 2), r = 0.05 + 0.13 * hash(a, b, 3); if (hash(a, b, 7) < [0.12, 0.2, 0.34][k] && Math.hypot(dx, dy * (0.7 + hash(a, b, 4) * 0.6)) < r) s = 0.62 + 0.25 * hash(a, b, 5); } return s; } }),
  carbon: () => tile('carbon', 12, (x, y) => tw(x, y).h * 0.5, { strength: 0.7, shade: (x, y) => { const t = tw(x, y); return t.a ? 0.62 + 0.38 * t.f : 0.28 + 0.2 * t.f; } }),
  glass: () => tile('glass', 10, (x, y) => tw(x, y, 10).h * 0.35, { strength: 0.6, shade: (x, y) => (tw(x, y, 10).a ? 0.95 : 0.8) }),
  grain: () => tile('grain', 9, (x, y) => fbm(x, y, 24, 2, 5) * 0.5, { strength: 0.6 }),
  weave: () => tile('weave', 4, (x, y) => { const a = fr(x * 3 + y * 3), b = fr(x * 3 - y * 3); return Math.sin(a * Math.PI) * 0.4 + Math.sin(b * Math.PI) * 0.4; }, { strength: 0.9, px: 128, shade: (x, y, h) => 0.72 + 0.4 * h }),
};
const hex = (x, y) => { const X = x * 6, Y = y * 7, r = Math.floor(Y), f = (yy) => { const o = (((yy % 2) + 2) % 2) * 0.5, cx = Math.floor(X - o) + 0.5 + o; return Math.min(Math.hypot(X - cx, (Y - yy - 0.5) * 0.9), Math.hypot(X - cx - 1, (Y - yy - 0.5) * 0.9), Math.hypot(X - cx + 1, (Y - yy - 0.5) * 0.9)); }; return Math.min(f(r), f(r - 1), f(r + 1)); };
const cells = (x, y, n) => { let d = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = Math.floor(x * n) + i, Y = Math.floor(y * n) + j, a = ((X % n) + n) % n, b = ((Y % n) + n) % n; d = Math.min(d, Math.hypot(x * n - X - hash(a, b, 11), y * n - Y - hash(a, b, 12))); } return cl(1 - d); };
const tw = (x, y, n = 8) => { const X = Math.floor(x * n), Y = Math.floor(y * n), a = ((X + Y) % 4 + 4) % 4 < 2, f = a ? Math.sin(fr(y * n) * Math.PI) : Math.sin(fr(x * n) * Math.PI); return { a, f, h: f }; };

// One deform for the whole shoe, so foam, plate and upper compress together without tearing apart.
export const shared = {
  uLoad: { value: new THREE.Vector2(0, 40) }, uPress: { value: new THREE.Vector4(0, 0, 0, 0) }, uPressN: { value: new THREE.Vector4(0, 0, 1, 16) }, uKey: { value: new THREE.Vector3(0, 1, 0) },
};
const DEFORM = `
uniform vec2 uLoad; uniform vec4 uPress; uniform vec4 uPressN; varying vec3 vShoe; varying float vDent;
vec3 loadShoe(vec3 p){
  float c = uLoad.x * exp(-pow((p.x - uLoad.y) / 95.0, 2.0));
  float t = clamp(p.y / 46.0, 0.0, 1.0);
  p.z *= 1.0 + 0.011 * c * exp(-pow((p.y - 20.0) / 15.0, 2.0));
  p.y -= c * t * t * (3.0 - 2.0 * t);
  return p;
}
vec3 pressShoe(vec3 p, inout vec3 n){
  vec3 d = p - uPress.xyz; float r2 = dot(d, d) / (uPressN.w * uPressN.w), g = uPress.w * exp(-r2) * smoothstep(55.0, 41.0, p.y); vDent = g;
  float ring = 0.16 * uPress.w * r2 * exp(-r2 * 0.7);          // foam pushed aside swells round the dent
  n = normalize(n + (-2.0 * d / (uPressN.w * uPressN.w)) * g * 0.85);
  return p - uPressN.xyz * g + n * ring;
}`;
// every part takes the dent, otherwise the upper pokes through foam pushed deeper than it sits
function patch(m, { soft = 0, press = true } = {}) {
  m.userData.u = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uWipe: { value: 400 }, uGlow: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DEFORM)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvec3 shoeP = position; ${press ? 'shoeP = pressShoe(shoeP, objectNormal);' : ''} shoeP = loadShoe(shoeP);`)
      .replace('#include <begin_vertex>', `vec3 transformed = shoeP; vShoe = position; ${press ? '' : 'vDent = 0.0;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA, uB, uKey; uniform float uWipe, uGlow; varying vec3 vShoe; varying float vDent;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n float w = smoothstep(uWipe + 9.0, uWipe - 9.0, vShoe.x + vShoe.y * 0.35); diffuseColor.rgb *= mix(uA, uB, w) * (1.0 - 0.055 * clamp(vDent, 0.0, 10.0));')
      .replace('#include <opaque_fragment>', `${soft ? `{ float wr = 0.5 + 0.5 * dot(normal, normalize((viewMatrix * vec4(uKey, 0.0)).xyz)); outgoingLight += pow(diffuseColor.rgb, vec3(1.25)) * ${soft.toFixed(2)} * wr * wr; }` : ''}
        outgoingLight += (vec3(0.25) + diffuseColor.rgb) * uGlow * (0.35 + 0.65 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `v${soft}${press}`;
  return m;
}
export function depthMaterial(press) {
  const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DEFORM).replace('#include <begin_vertex>', `vec3 dn = normal; vec3 transformed = position; ${press ? 'transformed = pressShoe(transformed, dn);' : ''} transformed = loadShoe(transformed); vShoe = position;`); };
  m.customProgramCacheKey = () => 'd' + press; return m;
}

const phys = (o, p) => patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o }), p);
const tex = (t, s = 1) => ({ normalMap: t.normal, normalScale: new THREE.Vector2(s, s), ...(t.map ? { map: t.map } : {}) });
const RIM = new THREE.Color('#ffffff');
const now = Object.fromEntries(Object.entries(T).map(([k, job]) => [k, (...a) => atOnce(job(...a))]));
// the textures each finish needs, so they can be drawn ahead of time without holding up the page
const NEEDS = { upper: [T.knit, T.mesh, T.ripstop], overlay: [T.suede, T.nubuck, T.grain], laces: [T.weave, T.weave, T.weave], foam: [0, 1, 2].map((k) => () => T.foam(k)), plate: [T.carbon, T.glass, T.grain], outsole: [T.grain, T.grain], lining: [T.nubuck] };
export function* drawTiles(zone, finish) { const job = NEEDS[zone]?.[finish]; if (job) yield* job(); }
// finish builders per zone; `lite` drops the transmission pass on small devices
const BUILD = {
  upper: [() => phys({ ...tex(now.knit()), roughness: 0.92, sheen: 0.35, sheenRoughness: 0.6, sheenColor: RIM }), () => phys({ ...tex(now.mesh()), roughness: 0.75, sheen: 0.2, sheenRoughness: 0.5, sheenColor: RIM }), () => phys({ ...tex(now.ripstop(), 0.8), roughness: 0.48, clearcoat: 0.15, clearcoatRoughness: 0.5 })],
  overlay: [() => phys({ ...tex(now.suede()), roughness: 1, sheen: 0.9, sheenRoughness: 0.42, sheenColor: RIM }), () => phys({ ...tex(now.nubuck()), roughness: 0.95, sheen: 0.5, sheenRoughness: 0.35, sheenColor: RIM }), () => phys({ roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.12, normalMap: now.grain().normal, normalScale: new THREE.Vector2(0.08, 0.08) })],
  clip: [(lite) => phys({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, ior: 1.5, side: THREE.FrontSide, ...(lite ? { transparent: true, opacity: 0.9 } : { transmission: 0.82, thickness: 5, attenuationDistance: 40 }) }), (lite) => phys({ roughness: 0.5, ior: 1.45, ...(lite ? { transparent: true, opacity: 0.93 } : { transmission: 0.62, thickness: 6 }) }), () => phys({ roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.25 })],
  laces: [() => phys({ ...tex(now.weave()), roughness: 0.85 }), () => phys({ ...tex(now.weave(), 0.5), roughness: 0.35, clearcoat: 0.25, clearcoatRoughness: 0.4 }), () => phys({ ...tex(now.weave(), 0.6), roughness: 0.28, metalness: 0.55 })],
  foam: [0, 1, 2].map((k) => () => phys({ ...tex(now.foam(k), [0.5, 0.7, 0.9][k]), roughness: [0.55, 0.66, 0.78][k] }, { soft: [0.3, 0.22, 0.14][k], press: true })),
  plate: [() => phys({ ...tex(now.carbon(), 0.5), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.7 }), () => phys({ ...tex(now.glass(), 0.6), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }), () => phys({ roughness: 0.5, normalMap: now.grain().normal, normalScale: new THREE.Vector2(0.2, 0.2) })],
  outsole: [() => phys({ side: THREE.DoubleSide, normalMap: now.grain().normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.88 }), () => phys({ side: THREE.DoubleSide, normalMap: now.grain().normal, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 }, { soft: 0.12 }), () => phys({ side: THREE.DoubleSide, roughness: 0.25, clearcoat: 0.7, clearcoatRoughness: 0.15 }, { soft: 0.3 })],
  lining: [() => phys({ ...tex(now.nubuck(), 1), roughness: 1, sheen: 0.2, sheenRoughness: 0.6, sheenColor: RIM })],
  tint: [() => phys({ roughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.2 })],
};
const mats = new Map();
export function material(zone, finish, lite, slot = '') { const k = `${zone}${finish}${slot}${zone === 'clip' && lite ? 'plain' : ''}`; if (!mats.has(k)) mats.set(k, BUILD[zone][finish](lite)); return mats.get(k); }
export const hexOf = (c) => COLORS[c].hex;
export function disposeAll() { for (const m of mats.values()) m.dispose(); mats.clear(); for (const t of cache.values()) { t.normal.dispose(); t.map?.dispose(); } cache.clear(); }
