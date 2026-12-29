// Case, dial, hands, crystal and strap. One unit is one centimetre. The dial faces +z, the crown is at +x.
import * as THREE from 'three';
import { toCreasedNormals } from '../../../vendor/three-addons.min.js';
import { TAU, clamp, coinEdge, facet, lathe, latheOne, lerp, merge, mirrored, move, plate, plateOne, smooth } from './geo.js';
import { DIALS, METALS, finish, glass, shared } from './materials.js';
import { buildMovement } from './movement.js';

export const LAYERS = [
  // key, name, sentence shown when the label is chosen
  ['crystal', 'Crystal', 'Domed sapphire, coated on both faces against reflections.'],
  ['bezel', 'Bezel', 'One hundred and forty-four coin-edge teeth, with a polished slope above them.'],
  ['hands', 'Hands', 'Two facets each. One side is always light while the other is dark.'],
  ['dial', 'Dial', 'Engine-turned centre, sunburst field, and small seconds cut as fine circles.'],
  ['plate', 'Main plate', 'Overlapping polished spots keep dust from travelling. The crown stem lives here.'],
  ['train', 'Wheel train', 'Barrel 84, centre 80, third 75, fourth 80 teeth. The fourth turns once a minute.'],
  ['balance', 'Balance', 'Five beats a second. The seconds hand counts every one.'],
  ['bridges', 'Bridges', 'Striped on top, with a polished bevel on every edge.'],
  ['case', 'Case', 'Thirty-nine millimetres across. Brushed flanks, polished chamfers.'],
  ['back', 'Case back', 'A second sapphire, so you can watch the balance.'],
];

export function* buildWatch(q) {
  const root = new THREE.Group(), seg = q.high ? 256 : 144, L = {};
  for (const k of ['crystal', 'bezel', 'hands', 'dial', 'case', 'back', 'strap']) root.add(L[k] = new THREE.Group());
  const add = (parent, geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); if (cast) m.layers.enable(1); parent.add(m); return m; };
  const mv = yield* buildMovement(q); mv.group.rotation.y = Math.PI; mv.group.position.z = -0.03; root.add(mv.group); mv.init();

  const gold = {
    pol: finish('pol', { rough: 0.075 }), circ: finish('circ', {}), liny: finish('linz', {}), lin: finish('linz', {}), facetA: finish('pol', { rough: 0.10, crown: 0.10 }), facetB: finish('pol', { rough: 0.10, crown: 0.10 }),
  };
  const handMat = finish('pol', { rough: 0.13, crown: 0.16, env: 1.5 }), markMat = finish('pol', { rough: 0.09, crown: 0.12 });
  mv.crownMeshes.forEach((m) => { m.material = gold.pol; });

  yield;
  // ---- case
  const mid = lathe([[1.70, -0.52, 0.0, 'pol'], [1.905, -0.40, 0.035, 'circ'], [1.905, 0.05, 0.035, 'pol'], [1.80, 0.10, 0.01, 'circ'], [1.64, 0.10, 0.006, 'pol'], [1.64, -0.52, 0, 'pol']], { seg });
  add(L.case, mid.circ, gold.circ, true); add(L.case, mid.pol, gold.pol, true); yield;
  { // lugs: side profile extruded across, tapered, bevel polished, flat faces brushed
    const s = new THREE.Shape(); s.moveTo(1.28, 0.075); s.lineTo(1.72, 0.075); s.bezierCurveTo(2.02, 0.055, 2.30, -0.10, 2.43, -0.40); s.quadraticCurveTo(2.45, -0.55, 2.35, -0.565); s.quadraticCurveTo(2.27, -0.56, 2.20, -0.49); s.bezierCurveTo(2.06, -0.40, 1.80, -0.42, 1.28, -0.44); s.closePath();
    const W = 0.40, raw = new THREE.ExtrudeGeometry(s, { depth: W - 0.09, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelOffset: -0.045, bevelSegments: 3, curveSegments: 24 });
    raw.deleteAttribute('uv'); raw.translate(0, 0, 0.045);
    raw.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
    const p = raw.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), d = p.getX(i); p.setX(i, 1.03 + d * lerp(1, 0.62, (y - 1.28) / 1.17)); }
    yield; const g = toCreasedNormals(raw, 0.5), P = g.attributes.position.array, N = g.attributes.normal.array, bins = { flat: [[], []], bev: [[], []] };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < P.length; i += 9) { a.fromArray(P, i); b.fromArray(P, i + 3).sub(a); c.fromArray(P, i + 6).sub(a); b.cross(c); const l = b.length(); if (l < 1e-12) continue; const nx = Math.abs(b.x / l), k = nx > 0.955 || nx < 0.06 ? 'flat' : 'bev'; for (let j = 0; j < 9; j++) { bins[k][0].push(P[i + j]); bins[k][1].push(N[i + j]); } }
    for (const k of ['flat', 'bev']) {
      yield;
      const one = new THREE.BufferGeometry(); one.setAttribute('position', new THREE.Float32BufferAttribute(bins[k][0], 3)); one.setAttribute('normal', new THREE.Float32BufferAttribute(bins[k][1], 3));
      const x = mirrored(one, 'x'), all = merge([one, x, mirrored(one, 'y'), mirrored(x, 'y')]); add(L.case, all, k === 'flat' ? gold.lin : gold.pol, true);
    }
  }
  yield;
  // crown shoulders keep the crown from looking glued on
  add(L.case, latheOne([[0.17, 1.86, 0], [0.17, 1.94, 0.01], [0.07, 1.945]], { seg: 48, closed: false }).rotateY(Math.PI / 2).translate(0, 0, -0.17), gold.pol); yield;

  yield;
  // ---- bezel and flange
  add(L.bezel, coinEdge({ r: 1.965, z0: 0.085, z1: 0.215, depth: 0.03, count: 144, bevel: 0.022, sub: q.high ? 10 : 6 }), gold.pol, true); yield;
  add(L.bezel, latheOne([[1.80, 0.082, 0], [1.945, 0.086, 0]], { seg, closed: false }), gold.pol); yield;
  add(L.bezel, latheOne([[1.95, 0.214, 0], [1.925, 0.232, 0.01], [1.905, 0.232, 0.006], [1.88, 0.262, 0.02], [1.735, 0.318, 0.03], [1.70, 0.30, 0.008], [1.70, 0.10]], { seg, closed: false }), gold.pol, true); yield;
  const flange = finish('circ', { color: [0.80, 0.80, 0.79] }); add(L.bezel, latheOne([[1.70, 0.205, 0], [1.665, 0.205, 0.006], [1.615, 0.022]].map((p) => [...p, 0, 'circ'].slice(0, 4)), { seg, closed: false }), flange);

  yield;
  // ---- crystal
  const gl = glass(), edge = finish('pol', { color: [0.80, 0.88, 0.90], rough: 0.05, transparent: true, opacity: 0.42, depthWrite: false });
  { const g = new THREE.SphereGeometry(18.3, 96, 24, 0, TAU, 0, Math.asin(1.655 / 18.3)); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.40 - 18.3); add(L.crystal, g, gl).renderOrder = 20; }
  const ge = add(L.crystal, latheOne([[1.695, 0.20, 0], [1.695, 0.292, 0.008], [1.655, 0.325, 0.006], [1.62, 0.327]], { seg, closed: false }), edge); ge.renderOrder = 19; yield;

  yield;
  // ---- dial
  const dialMat = finish('dial', { env: 0.86 }), dialFlat = new THREE.Shape(); dialFlat.absarc(0, 0, 1.62, 0, TAU, false);
  { const h = new THREE.Path(); h.absarc(0, -0.8, 0.425, 0, TAU, true); dialFlat.holes.push(h); }
  const disc = (shape, z, m, cast) => { const g = new THREE.ShapeGeometry(shape, 128); g.translate(0, 0, z); return add(L.dial, g, m, cast); };
  disc(dialFlat, 0.02, dialMat, true); { const s = new THREE.Shape(); s.absarc(0, -0.8, 0.41, 0, TAU, false); disc(s, -0.008, dialMat); } yield;
  add(L.dial, latheOne([[1.62, -0.005, 0, 'circ'], [1.62, 0.02]], { seg, closed: false }), finish('circ', { color: [0.8, 0.76, 0.66] })); yield;
  { const s = new THREE.Shape(); s.absarc(0, 0, 1.62, 0, TAU, false); const back = new THREE.ShapeGeometry(s, 96); back.rotateY(Math.PI); back.translate(0, 0, -0.012); add(L.dial, back, finish('circ', { color: [0.82, 0.74, 0.58] })); }
  const sunk = add(L.dial, move(latheOne([[0.436, 0.0205, 0], [0.428, 0.026, 0.004], [0.418, 0.022, 0.003], [0.408, -0.008]], { seg: 128, closed: false }), 0, -0.8), markMat); yield;
  const mk = [];
  for (let i = 0; i < 12; i++) {
    if (i === 6) continue; const l = i % 3 ? 0.30 : 0.34, w = 0.062, a = -TAU * i / 12;
    for (const dx of i === 0 ? [-0.045, 0.045] : [0]) { const f = facet(w, w * 1.18, l, 0.028, 0.030, 0.55); f.translate(dx, 1.38 - l, 0.02); f.rotateZ(a); mk.push(f); }
  }
  const markers = add(L.dial, merge(mk), markMat); yield;
  yield;
  // printed minute track as geometry: no texture, so no blur in the macro
  const ink = new THREE.MeshStandardMaterial({ color: 0x16202b, roughness: 0.55, metalness: 0 });
  const tick = (list, r0, r1, w, n, skip, cx = 0, cy = 0) => { for (let i = 0; i < n; i++) { if (skip(i)) continue; const p = new THREE.PlaneGeometry(w, r1 - r0); p.deleteAttribute('uv'); p.translate(0, (r0 + r1) / 2, 0); p.rotateZ(-TAU * i / n); p.translate(cx, cy, 0); list.push(p); } };
  const tk = []; tick(tk, 1.455, 1.545, 0.020, 12, () => false); tick(tk, 1.475, 1.545, 0.0085, 60, (i) => i % 5 === 0); tick(tk, 1.515, 1.545, 0.0055, 300, (i) => i % 5 === 0);
  const trk = add(L.dial, merge(tk).translate(0, 0, 0.0222), ink); yield;
  const ts = []; tick(ts, 0.335, 0.385, 0.0085, 12, () => false, 0, -0.8); tick(ts, 0.355, 0.385, 0.005, 60, (i) => i % 5 === 0, 0, -0.8); add(L.dial, merge(ts).translate(0, 0, -0.0062), ink); yield;
  const print = printTexture(), pm = new THREE.MeshStandardMaterial({ color: 0x16202b, roughness: 0.5, metalness: 0, alphaMap: print, transparent: true, depthWrite: false }); const pp = new THREE.PlaneGeometry(1.6, 1.6); pp.translate(0, -0.1, 0.0225); add(L.dial, pp, pm).renderOrder = 2;

  yield;
  // ---- hands
  const dauphine = (len, w, tail, h, z) => {
    const y0 = 0.10, A = [0, -tail, z], R = [w / 2, y0, z], P = [0, len, z], Q = [-w / 2, y0, z], H = [0, y0, z + h], At = [0, -tail, z + h * 0.35], Pt = [0, len, z + h * 0.3], d = -0.014, dn = (v) => [v[0], v[1], v[2] + d];
    const quad = (a, b, c, e) => [a, b, c, a, c, e], f = [R, Pt, H, At, R, H, Pt, Q, H, Q, At, H, A, R, At, R, P, Pt, P, Q, Pt, Q, A, At, ...quad(dn(A), dn(R), R, A), ...quad(dn(R), dn(P), P, R), ...quad(dn(P), dn(Q), Q, P), ...quad(dn(Q), dn(A), A, Q), dn(A), dn(P), dn(R), dn(A), dn(Q), dn(P)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); return g;
  };
  const hub = (r, z0, z1) => latheOne([[r, z0, 0], [r, z1, 0.006], [r * 0.35, z1 + 0.004, 0.004], [r * 0.35, z1 - 0.004], [0.0001, z1 - 0.004]], { seg: 48, closed: false });
  const hour = new THREE.Group(), minute = new THREE.Group(), second = new THREE.Group(); second.position.y = -0.8; L.hands.add(hour, minute, second);
  add(hour, merge([dauphine(0.90, 0.165, 0.20, 0.034, 0.072), hub(0.062, 0.05, 0.098)]), handMat, true); yield;
  add(minute, merge([dauphine(1.345, 0.125, 0.24, 0.030, 0.122), hub(0.046, 0.1, 0.152)]), handMat, true); yield;
  add(second, merge([facet(0.017, 0.0085, 0.44, 0.005, 0.004, 0.3).translate(0, -0.11, 0.034), hub(0.026, 0.0, 0.046)]), handMat);

  yield;
  // ---- back
  const bk = lathe([[1.36, -0.565, 0, 'pol'], [1.40, -0.632, 0.010, 'circ'], [1.64, -0.632, 0.02, 'pol'], [1.73, -0.545, 0.01, 'pol'], [1.73, -0.50, 0, 'pol'], [1.36, -0.50, 0, 'pol']], { seg }); yield;
  add(L.back, bk.circ, gold.circ, true); add(L.back, bk.pol, gold.pol, true); yield;
  { const s = new THREE.CircleGeometry(1.37, 96); s.rotateY(Math.PI); s.translate(0, 0, -0.585); const m = add(L.back, s, glass({ k: 0.2 })); m.renderOrder = 20; }
  { const n = 6, gs = []; for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(0.10, 0.075, 0.02); b.translate(0, 1.685, -0.60); b.rotateZ(TAU * i / n); gs.push(b); } const m = add(L.back, merge(gs), new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.6 })); m.visible = false; }

  { // engraved ring, read from the back
    const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), u = S / 3.4; c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${0.088 * u}px "Ysabeau Office", sans-serif`;
    const text = 'AURUM 79   HAND WOUND   52 HOURS   39 MM   18,000 AN HOUR   '; [...text].forEach((ch, i) => { const a = TAU * i / text.length; c.save(); c.translate(S / 2 + Math.sin(a) * 1.515 * u, S / 2 - Math.cos(a) * 1.515 * u); c.rotate(a); c.fillText(ch, 0, 0); c.restore(); });
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; const g = new THREE.PlaneGeometry(3.4, 3.4); g.rotateY(Math.PI); g.translate(0, 0, -0.6335);
    add(L.back, g, new THREE.MeshStandardMaterial({ color: 0x24170a, roughness: 0.6, metalness: 0, alphaMap: t, transparent: true, depthWrite: false })).renderOrder = 3;
  }

  yield;
  // ---- strap
  const leather = finish('leather', { color: [0.150, 0.066, 0.034], rough: 0.6, metal: 0, env: 1.15 }), thread = new THREE.MeshStandardMaterial({ color: 0xcdb994, roughness: 0.85 });
  for (const sgn of [1, -1]) { yield; const s = strap(q, sgn > 0 ? 7.2 : 8.4); yield; const G = new THREE.Group(); if (sgn < 0) G.rotation.z = Math.PI; add(G, s.body, leather, true); add(G, s.stitch, thread); if (sgn > 0) { const bz = s.end; const sh = new THREE.Shape(); rr(sh, -1.12, -0.32, 2.24, 0.98, 0.22); const ho = new THREE.Path(); rr(ho, -0.92, -0.14, 1.84, 0.62, 0.12); sh.holes.push(ho); const b = plate(sh, { depth: 0.16, bevel: 0.05, seg: 3 }); const BG = new THREE.Group(); BG.position.set(0, bz[0], bz[1] - 0.05); add(BG, b.top, gold.lin); add(BG, merge([b.bevel, b.side, b.bot]), gold.pol, true); G.add(BG); } L.strap.add(G); }

  const opts = { metal: 'yellow', dial: 'silver' };
  function style(o) {
    Object.assign(opts, o); const mt = METALS[opts.metal].color, d = DIALS[opts.dial];
    for (const k in gold) gold[k].color.setRGB(...mt); dialMat.color.setRGB(...d.color);
    markMat.color.setRGB(...mt); flange.color.setRGB(...(opts.dial === 'blue' ? [0.10, 0.17, 0.34] : [0.80, 0.80, 0.79]));
    if (d.blued) { handMat.color.setRGB(0.05, 0.115, 0.46); handMat.userData.u.uEnv.value = 1.35; } else { handMat.color.setRGB(...mt); handMat.userData.u.uEnv.value = 1; }
    ink.color.set(d.ink); pm.color.set(d.ink);
  }
  style({});

  const layer = { ...L, plate: mv.layers.plate, train: mv.layers.train, balance: mv.layers.balance, bridges: mv.layers.bridges };
  return {
    root, layer, mv, style, opts, hands: { hour, minute, second },
    setTime(h, m, s) { const ah = TAU * (h % 12 + m / 60 + s / 3600) / 12, am = TAU * (m + s / 60) / 60, as = TAU * s / 60; hour.rotation.z = -ah; minute.rotation.z = -am; second.rotation.z = -as; shared.uHands.value.set(ah, am, as, 0); },
  };
}

function rr(s, x, y, w, h, r) { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false); }

function strap(q, len) {
  // Follow a path that leaves the lugs downwards and then lies flat on the mat.
  const N = q.high ? 180 : 100, ds = len / N, path = []; let y = 1.99, z = -0.20;
  for (let i = 0; i <= N; i++) { const s = i * ds, a = -0.62 * (1 - smooth(0.1, 1.7, s)) + 0.03 * smooth(2.5, 7, s); path.push([y, z, a, s]); y += Math.cos(a) * ds; z += Math.sin(a) * ds; }
  const M = 40, p = [], idx = [], st = [];
  const half = (s) => { const end = len - s; let w = lerp(0.985, 0.80, smooth(0, 4.5, s)); if (end < 0.75) w *= Math.sqrt(clamp(1 - (1 - end / 0.75) ** 2 * 0.98)); return w; };
  const th = (s) => lerp(0.36, 0.17, smooth(0.1, 3.4, s));
  const pad = (u, s) => { const e = Math.abs(u); return th(s) * (0.55 + 0.45 * Math.sqrt(clamp(1 - ((e - 0.0) / 1) ** 4))) - (0.02 * Math.exp(-(((e - 0.86) / 0.035) ** 2))); };
  path.forEach(([yy, zz, a, s]) => {
    const w = half(s), ny = -Math.sin(a), nz = Math.cos(a);
    for (let k = 0; k <= M; k++) {
      const t = k / M; let x, h;
      if (t < 0.7) { const u = 1 - 2 * t / 0.7, e = Math.sign(u) * Math.pow(Math.abs(u), 0.8); x = e * w; h = pad(e, s) - th(s) * 0.5; if (Math.abs(u) > 0.999) h = 0; }
      else { const u = -1 + 2 * (t - 0.7) / 0.3; x = u * w * (Math.abs(u) > 0.999 ? 1 : 0.985); h = Math.abs(u) > 0.999 ? 0 : -th(s) * 0.5; }
      p.push(x, yy + ny * h, zz + nz * h);
    }
  });
  const R = M + 1; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * R + k; idx.push(a, a + 1, a + R + 1, a, a + R + 1, a + R); }
  for (let k = 1; k < M; k++) idx.push(0, k + 1, k);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  const cap = new THREE.CapsuleGeometry(0.0135, 0.088, 3, 6); cap.deleteAttribute('uv');
  for (let s = 0.22; s < len - 0.7; s += 0.155) { const i = Math.min(N, Math.round(s / ds)), [yy, zz, a] = path[i], w = half(s) * 0.86, h = pad(0.86, s) - th(s) * 0.5 + 0.008; for (const sx of [1, -1]) { const c = cap.clone(); c.rotateX(a); c.translate(sx * w, yy - Math.sin(a) * h, zz + Math.cos(a) * h); st.push(c); } }
  return { body: g, stitch: merge(st), end: [path[N][0], path[N][1]] };
}

function printTexture() {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), u = S / 1.6, X = (x) => S / 2 + x * u, Y = (y) => S / 2 - (y + 0.1) * u;
  c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const t = (s, x, y, h, w, ls = 0) => { c.font = `${w} ${h * u}px "Ysabeau Office", sans-serif`; c.letterSpacing = ls * u + 'px'; c.fillText(s, X(x + ls / 2), Y(y)); };
  t('AURUM', 0, 0.585, 0.135, 500, 0.035);
  [['60', 0], ['15', 1], ['30', 2], ['45', 3]].forEach(([s, i]) => { const a = i * Math.PI / 2; t(s, Math.sin(a) * 0.268, -0.8 + Math.cos(a) * 0.268, 0.088, 500); });
  const x = new THREE.CanvasTexture(cv); x.anisotropy = 8; return x;
}
