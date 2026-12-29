// Calibre 79, seen from the back: +z faces the viewer, the crown is on the left.
// Tooth counts are a real 18,000 vph train: 84/12, 80/10, 75/10, 80/8, escape wheel 15.
import * as THREE from 'three';
import { TAU, clamp, contour, coinEdge, gearShape, lathe, latheOne, merge, move, plate, plateOne, sd, smooth } from './geo.js';
import { finish, shared } from './materials.js';

export const TRAIN = { barrel: 84, centrePinion: 12, centre: 80, thirdPinion: 10, third: 75, fourthPinion: 10, fourth: 80, escapePinion: 8, escape: 15, ratchet: 60, crownWheel: 36 };
const C = [0, 0], F = [0, -0.8], T = [-0.345, -0.472], B = [-0.33, 0.574], E = [0.425, -0.686], W = [0.92, -0.30], K = [-0.99, 0];
const PR = [0.45, 0.96];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), dirA = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const mod = (a, b, za, zb) => 2 * dist(a, b) / (za + zb);
// Rotation that drops a tooth of B into a gap of A when A sits at angle 0.
const mesh0 = (a, b, za, zb) => { const f = dirA(a, b); return f + Math.PI - Math.PI / zb + f * za / zb; };

// A generator: it yields between parts, so the page stays usable while the movement is made (see pace.js).
export function* buildMovement(q) {
  const g = new THREE.Group(), L = { plate: new THREE.Group(), train: new THREE.Group(), balance: new THREE.Group(), bridges: new THREE.Group() };
  Object.values(L).forEach((x) => g.add(x));
  const silver = [0.80, 0.77, 0.70], gilt = [0.96, 0.66, 0.30], steel = [0.76, 0.77, 0.79];
  const M = {
    perl: finish('perlage', { color: silver, ao: 1, env: 0.44 }), circ: finish('circ', { color: silver, ao: 0.8 }), stripe: finish('geneva', { color: [0.83, 0.80, 0.73], ao: -0.85, env: 0.60 }),
    angl: finish('pol', { color: [0.92, 0.89, 0.82], rough: 0.10 }), side: finish('pol', { color: silver, rough: 0.34, ao: 0.6, env: 0.55 }),
    gilt: finish('circ', { color: gilt, ao: 0.75, env: 0.72 }), giltPol: finish('pol', { color: gilt, rough: 0.13, ao: 0.5 }), gold: finish('pol', { color: [1, 0.74, 0.36], rough: 0.09 }),
    steel: finish('pol', { color: steel, rough: 0.12, ao: 0.4 }), snail: finish('snail', { color: steel, env: 0.60 }), blk: finish('pol', { color: steel, rough: 0.10, crown: 0.25 }),
    blued: finish('pol', { color: [0.055, 0.12, 0.46], rough: 0.15, crown: 1.2, env: 1.6 }), slot: new THREE.MeshBasicMaterial({ color: 0x05070c }),
    ruby: new THREE.MeshPhysicalMaterial({ color: 0xb3062f, roughness: 0.06, ior: 1.77, metalness: 0, emissive: 0x5c0014, emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.03 }),
    spring: finish('pol', { color: [0.30, 0.40, 0.66], rough: 0.2, env: 1.3 }),
  };
  const add = (parent, geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); if (cast) m.layers.enable(1); parent.add(m); return m; };
  const seg = q.high ? 192 : 112;

  yield;
  // ---- main plate, stem and crown
  const pl = lathe([[0.0001, 0, 0, 'circ'], [1.5, 0, 0.012, 'side'], [1.5, 0.12, 0.016, 'perl'], [0.0001, 0.12]], { seg, closed: false });
  for (const [k, geo] of Object.entries(pl)) add(L.plate, geo, { circ: M.circ, side: M.side, perl: M.perl, pol: M.angl }[k], true);
  const rings = [[W, 0.52], [B, 0.63], [E, 0.29]].map(([p, r]) => move(latheOne([[r, 0.12, 0, 'pol'], [r + 0.012, 0.128, 0.003], [r + 0.03, 0.12]], { seg: 96, closed: false }), p[0], p[1]));
  add(L.plate, merge(rings), M.angl);

  yield;
  // ---- gears
  const wheel = (z, m, zz, h, o = {}) => { const s = gearShape({ z, m, ...o }); const p = plate(s, { depth: h, bevel: o.bevel ?? 0.0045, seg: 1, curve: 20, z: zz }); return { top: p.top, rest: merge([p.side, p.bevel, p.bot]) }; };
  const arbor = (r, z0, z1) => latheOne([[r, z0, 0.004], [r, z1, 0.004], [r * 0.45, z1 + 0.012, 0.002], [0.0001, z1 + 0.012]], { seg: 20, closed: false });
  const mk = (p, parent = L.train) => { const x = new THREE.Group(); x.position.set(p[0], p[1], 0); parent.add(x); return x; };
  const parts = { barrel: mk(B), centre: mk(C), third: mk(T), fourth: mk(F), escape: mk(E) };
  const gear = (node, w, off, mt = M.gilt, me = M.giltPol, cast = false) => { w.top.rotateZ(off); w.rest.rotateZ(off); add(node, w.top, mt, cast); add(node, w.rest, me); };
  const m0 = mod(B, C, 84, 12), m1 = mod(C, T, 80, 10), m2 = mod(T, F, 75, 10), m3 = mod(F, E, 80, 8);
  gear(parts.barrel, wheel(84, m0, 0.15, 0.035, { spokes: 0 }), 0, M.gilt, M.giltPol, true); yield;
  const drum = lathe([[0.535, 0.185, 0, 'giltPol'], [0.535, 0.245, 0.01, 'gilt'], [0.0001, 0.245]], { seg: 96, closed: false }); for (const [k, geo] of Object.entries(drum)) add(parts.barrel, geo, M[k] || M.giltPol); yield;
  gear(parts.centre, wheel(12, m0, 0.14, 0.075, { spokes: 0, pinion: true }), mesh0(B, C, 84, 12), M.steel, M.steel); yield;
  gear(parts.centre, wheel(80, m1, 0.268, 0.03, { spokes: 5 }), 0, M.gilt, M.giltPol, true); yield;
  gear(parts.third, wheel(10, m1, 0.245, 0.075, { spokes: 0, pinion: true }), mesh0(C, T, 80, 10), M.steel, M.steel); yield;
  gear(parts.third, wheel(75, m2, 0.155, 0.028, { spokes: 5 }), 0, M.gilt, M.giltPol, true); yield;
  gear(parts.fourth, wheel(10, m2, 0.135, 0.07, { spokes: 0, pinion: true }), mesh0(T, F, 75, 10), M.steel, M.steel); yield;
  gear(parts.fourth, wheel(80, m3, 0.213, 0.026, { spokes: 5 }), 0, M.gilt, M.giltPol, true); yield;
  gear(parts.escape, wheel(8, m3, 0.195, 0.065, { spokes: 0, pinion: true, bevel: 0.003 }), mesh0(F, E, 80, 8), M.steel, M.steel); yield;
  [['centre', 0.03, 0.30], ['third', 0.024, 0.345], ['fourth', 0.02, 0.345], ['escape', 0.018, 0.345]].forEach(([k, r, h]) => add(parts[k], merge([arbor(r, 0.12, h), latheOne([[r * 2.4, k === 'third' ? 0.155 : 0.21, 0.004], [r * 2.4, (k === 'third' ? 0.19 : k === 'centre' ? 0.31 : 0.25), 0.008], [r, k === 'third' ? 0.195 : k === 'centre' ? 0.315 : 0.255]], { seg: 24, closed: false })]), M.steel));
  { // club-tooth escape wheel
    const s = new THREE.Shape(), R = 0.24, n = 15;
    for (let i = 0; i < n; i++) { const a = TAU * i / n, P = (r, d) => new THREE.Vector2(r * Math.cos(a + d), r * Math.sin(a + d)); [P(0.182, -0.19), P(0.19, -0.05), P(0.222, 0.045), P(R, 0.075), P(R - 0.006, 0.155), P(0.215, 0.125), P(0.185, 0.10)].forEach((v, j) => (i || j ? s.lineTo(v.x, v.y) : s.moveTo(v.x, v.y))); }
    s.closePath();
    for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = TAU * i / 4; h.absarc(0, 0, 0.158, a + 0.09, a + TAU / 4 - 0.09, false); h.absarc(0, 0, 0.058, a + TAU / 4 - 0.24, a + 0.24, true); h.closePath(); s.holes.push(h); }
    const p = plate(s, { depth: 0.022, bevel: 0.0035, seg: 1, z: 0.155 }); add(parts.escape, p.top, M.steel); add(parts.escape, merge([p.side, p.bevel]), M.steel);
  }
  const lever = new THREE.Group(), la = dirA(E, W); lever.position.set(E[0] + Math.cos(la) * 0.277, E[1] + Math.sin(la) * 0.277, 0); lever.rotation.z = la; L.train.add(lever); yield;
  { const reach = dist(E, W) - 0.277;
    const f = sd.cut(0.006, sd.union(0.02, sd.circle(0, 0, 0.034), sd.limb(0, 0, 0.018, reach - 0.10, 0, 0.012), sd.limb(0, 0, 0.018, -0.045, 0.125, 0.017), sd.limb(0, 0, 0.018, -0.045, -0.125, 0.017), sd.circle(reach - 0.078, 0, 0.030)), sd.limb(reach - 0.068, 0, 0.012, reach, 0, 0.018));
    const p = plate(contour(f, { size: 0.42, n: 170, step: 0.007 }), { depth: 0.024, bevel: 0.004, seg: 1, z: 0.158 }); add(lever, p.top, M.steel); add(lever, merge([p.side, p.bevel]), M.steel);
    for (const s of [1, -1]) { const b = new THREE.BoxGeometry(0.028, 0.045, 0.03); b.rotateZ(s * 0.35); b.translate(-0.066, s * 0.128, 0.172); add(lever, b, M.ruby); }
    add(lever, arbor(0.013, 0.12, 0.30), M.steel); }

  yield;
  // ---- balance and hairspring
  const bal = new THREE.Group(); bal.position.set(W[0], W[1], 0); L.balance.add(bal);
  const rim = lathe([[0.462, 0.292, 0.008, 'pol'], [0.462, 0.348, 0.008, 'gilt'], [0.405, 0.348, 0.006, 'pol'], [0.405, 0.292, 0.006, 'pol']], { seg: 128 }); yield;
  add(bal, rim.gilt, M.gilt, true); add(bal, rim.pol, M.gold); yield;
  const arms = plate(contour(sd.union(0.03, sd.circle(0, 0, 0.075), ...[0, 1, 2].map((i) => sd.limb(0, 0, 0.026, 0.42 * Math.cos(TAU * i / 3), 0.42 * Math.sin(TAU * i / 3), 0.017))), { size: 0.5, n: 160, step: 0.012 }), { depth: 0.03, bevel: 0.006, seg: 2, z: 0.302 }); yield;
  add(bal, arms.top, M.gilt); add(bal, merge([arms.side, arms.bevel, arms.bot]), M.gold); yield;
  { const one = latheOne([[0.017, 0, 0], [0.017, 0.034, 0.005], [0.0001, 0.034]], { seg: 12, closed: false }), sc = []; for (let i = 0; i < 12; i++) { const a = TAU * (i + 0.5) / 12, x = one.clone(); x.rotateY(Math.PI / 2); x.translate(0.46, 0, 0.32); x.rotateZ(a); sc.push(x); } add(bal, merge(sc), M.gold); }
  add(bal, merge([arbor(0.016, 0.12, 0.44), latheOne([[0.075, 0.20, 0.004], [0.075, 0.222, 0.004], [0.016, 0.222]], { seg: 32, closed: false }), latheOne([[0.045, 0.33, 0], [0.045, 0.385, 0.006], [0.016, 0.385]], { seg: 32, closed: false })]), M.steel); yield;
  { const b = new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10); b.rotateX(Math.PI / 2); b.translate(-0.055 * Math.cos(-la) * 1, 0, 0.19); b.rotateZ(la); add(bal, b, M.ruby); }
  const spring = add(L.balance, hairspring(q.high ? 60 : 36), M.spring.clone()); spring.position.set(W[0], W[1], 0); spring.frustumCulled = false; yield;
  const uTheta = { value: 0 }; patchSpring(spring.material, M.spring, uTheta);

  yield;
  // ---- bridges
  const rimCut = (px, py) => Math.hypot(px, py) - 1.455, feet = (px, py) => 1.265 - Math.hypot(px, py); yield;
  const fBarrel = sd.cut(0.03, sd.union(0.10, sd.circle(...B, 0.63), sd.circle(...K, 0.40), sd.circle(...PR, 0.36), sd.limb(-0.35, 1.15, 0.26, ...PR, 0.33), sd.limb(-0.35, 1.2, 0.3, 0.2, 1.17, 0.3), sd.limb(-0.2, 0.25, 0.2, 0, 0, 0.135), sd.limb(-1.25, 0.35, 0.25, -0.5, 1.25, 0.3)), (x, y) => -rimCut(x, y));
  const fTrain = sd.cut(0.03, sd.union(0.09, sd.limb(-1.18, -0.86, 0.22, T[0], T[1], 0.105), sd.limb(-0.28, -1.36, 0.2, F[0], F[1], 0.10), sd.limb(0.66, -1.24, 0.2, E[0], E[1], 0.092), sd.limb(-1.05, -1.02, 0.13, -0.28, -1.38, 0.13), sd.limb(-0.28, -1.38, 0.13, 0.66, -1.26, 0.13)), (x, y) => -rimCut(x, y));
  const fCock = sd.cut(0.03, sd.union(0.08, sd.limb(1.12, 0.60, 0.235, 0.97, 0.12, 0.13), sd.limb(0.97, 0.12, 0.13, W[0], W[1], 0.125)), (x, y) => -rimCut(x, y));
  const zB = 0.365, hB = 0.10, topZ = zB + hB;
  const outlines = [];
  for (const [f, z, h] of [[fBarrel, zB, hB], [fTrain, zB, hB - 0.01], [fCock, zB + 0.045, hB - 0.015]]) {
    const s = contour(f, { n: q.high ? 230 : 150, step: 0.024 }); outlines.push(...s);
    yield; const p = plate(s, { depth: h, bevel: 0.024, seg: 3, z }); yield; add(L.bridges, p.top, M.stripe, true); add(L.bridges, p.bevel, M.angl); add(L.bridges, merge([p.side, p.bot]), M.side);
    yield; const ft = contour(sd.cut(0.004, f, (x, y) => -feet(x, y)), { n: 150, step: 0.03 }); yield; if (ft.length) add(L.bridges, plateOne(ft, { depth: z - 0.12 + 0.01, bevel: 0, z: 0.12 }), M.side);
  }
  yield;
  // jewels in gold chatons
  const jewel = (x, y, z, r, pivot = true) => {
    add(L.bridges, move(latheOne([[r * 1.62, z - 0.01, 0, 'pol'], [r * 1.62, z + 0.012, 0.008], [r * 1.12, z + 0.012, 0.004], [r * 1.0, z - 0.004]], { seg: 48, closed: false }), x, y), M.gold);
    add(L.bridges, move(latheOne([[r * 1.04, z - 0.004, 0], [r * 0.9, z + 0.012, 0.012], [r * 0.42, z + 0.006, 0.01], [r * 0.16, z - 0.012, 0.004], [0.0001, z - 0.012]], { seg: 48, closed: false }), x, y), M.ruby);
    if (pivot) add(L.bridges, move(latheOne([[r * 0.15, z - 0.02, 0], [r * 0.15, z + 0.004, 0.004], [0.0001, z + 0.006]], { seg: 16, closed: false }), x, y), M.steel);
  };
  jewel(...C, topZ, 0.05); yield; jewel(...T, topZ - 0.01, 0.042); jewel(...F, topZ - 0.01, 0.042); jewel(...E, topZ - 0.01, 0.036); jewel(...W, topZ + 0.066, 0.05);
  yield;
  // blued screws
  const screw = (x, y, z, r, a) => {
    add(L.bridges, move(latheOne([[r * 1.35, z + 0.0005, 0, 'pol'], [r * 1.2, z + 0.004, 0.002], [r * 1.05, z - 0.002]], { seg: 32, closed: false }), x, y), M.angl);
    const h = finishClone(M.blued), m = add(L.bridges, latheOne([[r, -0.01, 0], [r, 0.016, 0.006], [0.0001, 0.019]], { seg: 32, closed: false }), h); m.position.set(x, y, z);
    const s = new THREE.BoxGeometry(r * 1.86, r * 0.26, 0.004); const k = add(L.bridges, s, M.slot); k.position.set(x, y, z + 0.0185); k.rotation.z = a;
  };
  const finishClone = (m) => m;
  for (const [x, y, r, a] of [[-1.23, 0.52, 0.055, 0.4], [-0.60, 1.18, 0.055, 1.9], [0.34, 1.29, 0.05, 0.9], [-1.17, -0.80, 0.048, 2.2], [-0.62, -1.19, 0.048, 0.2], [0.18, -1.33, 0.045, 1.2], [0.67, -1.18, 0.045, 2.6]]) { screw(x, y, topZ - (y < 0 ? 0.01 : 0), r, a); yield; }
  screw(1.17, 0.68, topZ + 0.03, 0.06, 0.7);
  yield;
  // winding works on top of the barrel bridge
  const ratchet = new THREE.Group(), crownWheel = new THREE.Group(); ratchet.position.set(...B, 0); crownWheel.position.set(...K, 0); L.bridges.add(ratchet, crownWheel);
  const mw = mod(B, K, 60, 36);
  gear(ratchet, wheel(60, mw, topZ + 0.004, 0.042, { spokes: 0, bevel: 0.008 }), 0, M.snail, M.blk, true); yield;
  gear(crownWheel, wheel(36, mw, topZ + 0.004, 0.042, { spokes: 0, bevel: 0.008 }), mesh0(B, K, 60, 36), M.snail, M.blk, true); yield;
  const hubTop = (node, r) => { add(node, latheOne([[r, topZ + 0.04, 0], [r, topZ + 0.066, 0.01], [0.0001, topZ + 0.068]], { seg: 40, closed: false }), M.blued); const s = add(node, new THREE.BoxGeometry(r * 1.86, r * 0.22, 0.004), M.slot); s.position.z = topZ + 0.068; };
  hubTop(ratchet, 0.13); hubTop(crownWheel, 0.105); yield;
  const click = new THREE.Group(); { const a = 1.02, R = 60 * mw / 2; const x = B[0] + Math.cos(a) * (R + 0.09), y = B[1] + Math.sin(a) * (R + 0.09); click.position.set(x, y, 0); click.rotation.z = 2.25; yield;
    const p = plate(contour(sd.union(0.02, sd.circle(0, 0, 0.055), sd.limb(0, 0, 0.034, -0.02, 0.0, 0.03), sd.limb(0, 0, 0.032, 0.06, 0.115, 0.008)), { size: 0.2, n: 90, step: 0.01 }), { depth: 0.036, bevel: 0.007, seg: 2, z: topZ + 0.004 }); add(click, p.top, M.blk); add(click, merge([p.side, p.bevel]), M.blk);
    add(click, latheOne([[0.028, topZ + 0.03, 0], [0.028, topZ + 0.054, 0.006], [0.0001, topZ + 0.056]], { seg: 24, closed: false }), M.blued); L.bridges.add(click); }
  yield;
  // swan-neck regulator on the cock
  { const pts = [[1.05, 0.56], [1.10, 0.46], [1.125, 0.32], [1.09, 0.17], [1.02, 0.09], [0.975, 0.07]].map(([x, y]) => new THREE.Vector3(x, y, topZ + 0.05)); const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 8); t.deleteAttribute('uv'); add(L.bridges, t, M.blk);
    const idx = plate(contour(sd.union(0.02, sd.circle(0, 0, 0.098), sd.limb(0, 0, 0.03, 0.05, 0.36, 0.010)), { size: 0.42, n: 120, step: 0.012 }), { depth: 0.022, bevel: 0.005, seg: 2, z: topZ + 0.031 }); const h = new THREE.Group(); h.position.set(W[0], W[1], 0); add(h, idx.top, M.blk); add(h, merge([idx.side, idx.bevel]), M.blk); L.bridges.add(h); }
  yield;
  // reserve hand
  const reserve = new THREE.Group(); reserve.position.set(PR[0], PR[1] - 0.10, topZ + 0.012); L.bridges.add(reserve);
  add(reserve, plateOne(new THREE.Shape([[-0.016, -0.05], [0.016, -0.05], [0.009, 0.16], [0, 0.235], [-0.009, 0.16]].map((p) => new THREE.Vector2(...p))), { depth: 0.014, bevel: 0.003, seg: 1 }), M.blued);
  add(reserve, latheOne([[0.036, 0, 0], [0.036, 0.024, 0.006], [0.0001, 0.026]], { seg: 28, closed: false }), M.blued);
  yield;
  // engraving, filled with dark lacquer
  yield; const eng = engraving(q); yield; const em = new THREE.MeshStandardMaterial({ color: 0x14202e, roughness: 0.4, metalness: 0, alphaMap: eng, transparent: true, depthWrite: false }); em.polygonOffset = true; em.polygonOffsetFactor = -2; em.alphaTest = 0.02;
  const ep = new THREE.PlaneGeometry(3, 3); const em1 = add(L.bridges, ep, em); em1.position.z = topZ + 0.0015;

  yield;
  // ---- crown on its stem, turning about x
  const crown = new THREE.Group(); L.plate.add(crown); crown.position.z = 0.17;
  const toX = (geo) => geo.rotateY(-Math.PI / 2);
  add(crown, toX(latheOne([[0.05, 1.35, 0], [0.05, 1.98, 0], [0.09, 1.98, 0], [0.09, 2.0]], { seg: 24, closed: false })), M.steel);
  g.userData.crownMats = { body: null };
  const cr = lathe([[0.27, 1.985, 0, 'pol'], [0.30, 2.0, 0.008, 'pol']], { seg: 64, closed: false }); yield;
  const caseMesh = [];
  caseMesh.push(add(crown, toX(coinEdge({ r: 0.31, z0: 1.985, z1: 2.27, depth: 0.026, count: 36, bevel: 0.03, sub: 10 })), M.gold, true)); yield;
  caseMesh.push(add(crown, toX(latheOne([[0.12, 1.975, 0], [0.285, 1.985, 0]], { seg: 64, closed: false })), M.gold)); yield;
  caseMesh.push(add(crown, toX(latheOne([[0.29, 2.268, 0], [0.235, 2.305, 0.02], [0.20, 2.300, 0.006], [0.19, 2.312, 0.006], [0.0001, 2.335]], { seg: 96, closed: false })), M.gold)); yield;

  yield;
  // ---- occlusion baked from the bridge outlines
  yield; shared.uAoMap.value = yield* aoMap(outlines, [[...B, 60 * mw / 2], [...K, 36 * mw / 2], [...W, 0.1], [...C, 0.08], [...T, 0.07], [...F, 0.07], [...E, 0.06]]);

  const off0 = {};
  return {
    group: g, setApart(e, tall) { crown.position.y = tall ? 0 : 2.15 * e; }, layers: L, mats: M, crown, crownMeshes: caseMesh, W, crownX: -2.15,
    // ph: balance phase in radians, amp: amplitude in radians, wind: crown turns in radians, power 0..1
    set({ ph, amp, wind, power }) {
      const th = amp * Math.sin(ph), k = Math.round(ph / Math.PI), d = Math.sin(ph - k * Math.PI) * amp / 0.45;
      const beat = k + smooth(-1, 1, clamp(d, -1, 1)), f = beat * TAU / 300;
      bal.rotation.z = th; uTheta.value = th;
      parts.fourth.rotation.z = f; parts.third.rotation.z = -f * 10 / 75; parts.centre.rotation.z = f * 10 / 75 * 10 / 80; parts.barrel.rotation.z = -f * 10 / 75 * 10 / 80 * 12 / 84;
      parts.escape.rotation.z = -f * 10; lever.rotation.z = la + (k % 2 ? -1 : 1) * (smooth(-1, 1, clamp(d, -1, 1)) * 2 - 1) * 0.11;
      crown.rotation.x = wind; ratchet.rotation.z = Math.max(0, power) * TAU * 0.74; crownWheel.rotation.z = -ratchet.rotation.z * 60 / 36;
      const tooth = (ratchet.rotation.z * 60 / TAU) % 1; click.rotation.z = off0.click + Math.max(0, tooth) * 0.10;
      reserve.rotation.z = 1.15 - 2.3 * power;
    },
    init() { off0.click = click.rotation.z; },
    outlines,
  };
}

function hairspring(perTurn) {
  const turns = 12, S = turns * perTurn, r0 = 0.05, r1 = 0.272, h = 0.030, t = 0.0042, p = [], nn = [], a = [], idx = [];
  for (let i = 0; i <= S; i++) { const s = i / S; for (const [rr, z, nr, nz] of [[t, h, 0, 1], [-t, h, 0, 1], [-t, h, -1, 0], [-t, 0, -1, 0], [t, 0, 1, 0], [t, h, 1, 0]]) { p.push(rr, s, 0.392 + z); nn.push(nr, 0, nz); a.push(s); } }
  for (let i = 0; i < S; i++) for (const k of [0, 2, 4]) { const x = i * 6 + k; idx.push(x, x + 1, x + 6, x + 1, x + 7, x + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(idx);
  g.userData = { turns, r0, r1 }; return g;
}
// The spring winds and unwinds in the vertex shader: the inner end follows the balance, the outer end is pinned to the cock.
function patchSpring(m, src, uTheta) {
  m.side = THREE.DoubleSide; const base = src.onBeforeCompile; m.userData = src.userData;
  m.onBeforeCompile = (s) => {
    base(s); s.uniforms.uTheta = uTheta;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTheta;
      vec2 sp( float s ) { float a = s * ${(12 * TAU).toFixed(5)} + uTheta * ( 1.0 - s ) + 1.9; float r = mix( 0.05, 0.272, s ) - uTheta * 0.0075 * sin( s * 3.14159 ); return vec2( cos( a ), sin( a ) ) * r; }`)
      .replace('#include <beginnormal_vertex>', `float ss = position.y; vec2 c0 = sp( ss ), er = normalize( c0 ); vec3 objectNormal = vec3( er * normal.x, normal.z );\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3( tangent.xyz );\n#endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( c0 + er * position.x, position.z );');
  };
  m.customProgramCacheKey = () => 'aurum-spring';
}

function engraving() {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), u = S / 3, X = (x) => S / 2 + x * u, Y = (y) => S / 2 - y * u;
  c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const arc = (text, r, mid, size, track, weight = 500) => { c.font = `${weight} ${size * u}px "Ysabeau Office", sans-serif`; const w = [...text].map((ch) => c.measureText(ch).width / u + track), tot = w.reduce((a, b) => a + b, 0); let a = mid + tot / 2 / r; [...text].forEach((ch, i) => { a -= w[i] / 2 / r; c.save(); c.translate(X(Math.cos(a) * r), Y(Math.sin(a) * r)); c.rotate(-(a - Math.PI / 2)); c.fillText(ch, 0, 0); c.restore(); a -= w[i] / 2 / r; }); };
  arc('AURUM', 1.33, 2.41, 0.105, 0.034, 600); arc('CALIBRE 79', 1.34, 1.72, 0.062, 0.016, 600);
  const flat = (t, x, y, s, w = 600) => { c.font = `${w} ${s * u}px "Ysabeau Office", sans-serif`; c.fillText(t, X(x), Y(y)); };
  // reserve scale
  const px = PR[0], py = PR[1] - 0.10; c.lineWidth = 0.008 * u; c.beginPath(); c.arc(X(px), Y(py), 0.262 * u, -Math.PI / 2 - 1.15, -Math.PI / 2 + 1.15); c.stroke();
  for (let i = 0; i <= 13; i++) { const a = Math.PI / 2 + 1.15 - 2.3 * i / 13, l = i % 13 === 0 ? 0.05 : 0.026; c.beginPath(); c.moveTo(X(px + Math.cos(a) * 0.262), Y(py + Math.sin(a) * 0.262)); c.lineTo(X(px + Math.cos(a) * (0.262 + l)), Y(py + Math.sin(a) * (0.262 + l))); c.stroke(); }
  flat('0', px - 0.245, py + 0.035, 0.07); flat('52', px + 0.245, py + 0.035, 0.07);
  flat('+', 1.235, 0.40, 0.08); flat('−', 1.02, 0.36, 0.08);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; t.generateMipmaps = true; return t;
}

function* aoMap(shapes, tops) {
  const S = 256, W = 3.4, mk = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.fillStyle = '#fff'; draw(c); return Float32Array.from(c.getImageData(0, 0, S, S).data.filter((_, i) => i % 4 === 0), (v) => v / 255); };
  const X = (x) => (x / W + 0.5) * S, Y = (y) => (0.5 + y / W) * S;
  const blur = function* (a, r) { for (let pass = 0; pass < 3; pass++) for (const [sx, sy] of [[1, S], [S, 1]]) { yield; const o = new Float32Array(a.length); for (let j = 0; j < S; j++) { let sum = 0; for (let i = -r; i <= r; i++) sum += a[clamp(i, 0, S - 1) * sx + j * sy]; for (let i = 0; i < S; i++) { o[i * sx + j * sy] = sum / (2 * r + 1); sum += a[Math.min(S - 1, i + r + 1) * sx + j * sy] - a[Math.max(0, i - r) * sx + j * sy]; } } a = o; } return a; };
  const low = yield* blur(mk((c) => shapes.forEach((s) => { c.beginPath(); s.getPoints(4).forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y)))); c.fill(); })), 5);
  yield; const top = yield* blur(mk((c) => tops.forEach(([x, y, r]) => { c.beginPath(); c.arc(X(x + 0.012), Y(y - 0.02), r / W * S, 0, TAU); c.fill(); })), 2);
  yield; const d = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { d[i * 4] = 255 * (1 - 0.86 * smooth(0, 1, low[i])); d[i * 4 + 1] = 255 * (1 - 0.8 * top[i]); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
