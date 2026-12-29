// The 3D stage: camera, light, track floor, picking and springs. It renders only when something changed.
import * as THREE from 'three';
import { buildShoe } from './shoe/parts.js';
import { yBottom, clamp, lerp, smooth, bump, outline } from './shoe/form.js';
import { gently, pause } from './pace.js';
import { compile, environment, rehearse } from './warm.js';
import { material, depthMaterial, drawTiles, shared, hexOf, disposeAll } from './shoe/materials.js';
import { ZONES, FOAMS } from './shoe/data.js';

const RAD = Math.PI / 180, FOV = 24;
// where each part goes when the shoe comes apart (mm), and which story layer it belongs to
const LIFT = { knit: 118, lining: 118, stay: 118, toe: 118, clip: 118, mark: 118, thread: 118, lace: 118, eyelets: 118, tab: 118, tongue: 118, sock: 84, foamTop: 38, plate: 0, foamLow: -40, outsole: -78, lugs: -78 };
const LAYER = { sock: 0, foamTop: 1, foamLow: 1, plate: 2, outsole: 3, lugs: 3 };
export const VIEWS = { front: [-52, 16], side: [0, 7], rear: [38, 18], top: [-8, 68], sole: [-14, -66], low: [-24, 2], inside: [180, 10] };
const zoneOf = {}; ZONES.forEach((z, i) => z.parts.forEach((p) => { zoneOf[p] = i; }));

// Made in short slices (pace.js): on a slow phone the shoe takes over a second of work, and taps must not wait for it.
export async function createStage(canvas, { lite = false, reduced = false, onLost, onRestored } = {}) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 60, 9000);

  // --- light: a tent of soft boxes, a key, and a bounce that takes the colour of the ground behind the shoe
  const envMap = async () => {
    const s = new THREE.Scene(), box = (w, h, x, y, z, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color(0.34, 0.35, 0.37);
    box(9, 6, -1, 8, 2, 5.2); box(3, 8, -9, 3, 3, 3.4); box(1.4, 9, 9, 3, -2, 5.0); box(12, 1.2, 0, 2.5, 10, 2.2); box(12, 3, 0, 4, -10, 2.4); box(30, 30, 0, -6, 0, 0.22);
    return (await environment(gl, s, { blur: 0.02 })).texture;
  };
  await pause(); scene.environment = await envMap(); scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-230, 640, 330); key.castShadow = true; key.shadow.mapSize.setScalar(1024); key.shadow.radius = 6; key.shadow.bias = -0.0005; key.shadow.normalBias = 2.2; key.shadow.intensity = 0.62;
  Object.assign(key.shadow.camera, { left: -260, right: 260, top: 300, bottom: -260, near: 100, far: 1400 }); scene.add(key, key.target); key.target.position.set(0, 60, 0); shared.uKey.value.copy(key.position).normalize();
  const bounce = new THREE.HemisphereLight(0x000000, 0xffffff, 0.9); scene.add(bounce);

  // --- the shoe
  const root = new THREE.Group(), roll = new THREE.Group(), shoe = new THREE.Group(); root.add(roll); roll.add(shoe); scene.add(root); shoe.position.set(-150, 4, 0);
  const geo = await gently(buildShoe(lite ? 0.62 : 1)), mesh = {}, depth = depthMaterial(true);
  for (const k in geo) if (geo[k].isBufferGeometry) {
    const m = mesh[k] = new THREE.Mesh(geo[k]); m.name = k; m.castShadow = !['mark', 'thread', 'sock'].includes(k); m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = depth; shoe.add(m);
  }
  const probeGeo = await gently(buildShoe(0.3)), probe = new THREE.Group(), probes = [];
  for (const k in probeGeo) if (probeGeo[k].isBufferGeometry) { if (['thread', 'sock', 'lining'].includes(k)) { probeGeo[k].dispose(); continue; } const m = new THREE.Mesh(probeGeo[k], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.name = k; probes.push(m); probe.add(m); }
  probe.visible = false; shoe.add(probe);

  // --- ground: painted track lanes, a soft contact patch, and the cast shadow
  const lanes = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uO: { value: 1 }, uShift: { value: 0 } },
    vertexShader: 'varying vec2 p; varying float d; void main(){ p = position.xy; vec4 m = modelViewMatrix * vec4(position,1.); d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 p; varying float d; uniform float uO, uShift;
      float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float band(float x, float c, float w){ float a = fwidth(x) * 1.2; return smoothstep(w + a, w - a, abs(x - c)); }
      void main(){
        vec2 q = p + vec2(uShift, 0.); float line = 0.; for (int i = -3; i < 4; i++) line += band(q.y, -196. + float(i) * 610., 25.);
        float g = n(q / 3.2) * .6 + n(q / 1.5) * .4, wear = n(q / 60.) * .5 + n(q / 17.) * .5, det = smoothstep(3.2, .6, fwidth(q.x) + fwidth(q.y));
        line *= smoothstep(.12, .34, g + wear * .5 - (1. - det) * -.2);
        float dark = (.5 - g) * .55 * det + (wear - .5) * .10; vec3 c = mix(dark > 0. ? vec3(.10,.0,.0) : vec3(1.,.72,.6), vec3(.97), line);
        float a = max(line * .96, abs(dark) * .62); gl_FragColor = vec4(c, a * uO * smoothstep(2900., 1100., d)); }`,
  }));
  lanes.rotation.set(-Math.PI / 2, 0, 0); const laneTurn = new THREE.Group(); laneTurn.add(lanes); laneTurn.rotation.y = -34 * RAD; scene.add(laneTurn);
  await pause(); const blobTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.shadowColor = '#000'; x.shadowOffsetX = 2000; for (const [blur, a, off] of [[46, 0.55, -4], [16, 0.75, 6], [6, 0.7, 9]]) { x.shadowBlur = blur; x.globalAlpha = a; x.beginPath(); for (let i = 0; i < 120; i++) { const [px, pz] = outline(i / 120, -off * -1 - 6); x[i ? 'lineTo' : 'moveTo']((px + 56) / 412 * 512 - 2000, (pz + 103) / 206 * 256); } x.fill(); } const t = new THREE.CanvasTexture(c); return t; })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(412, 206), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, color: 0x000000 })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.6; const blobTurn = new THREE.Group(); blobTurn.add(blob); scene.add(blobTurn);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.ShadowMaterial({ opacity: 0.3, transparent: true, depthWrite: false })); catcher.rotation.x = -Math.PI / 2; catcher.position.y = 0.3; catcher.receiveShadow = true; scene.add(catcher);
  lanes.renderOrder = 0; blob.renderOrder = 1; catcher.renderOrder = 1;

  // --- colour and finish
  // The see-through heel clip draws the whole scene twice, with its own shaders. The shoe appears with a plainer clip, and `refine` swaps the real one in.
  let fit = null, plain = true; const wipes = new Map(), glow = new Map(), tmpC = new THREE.Color();
  const paint = (m, hex, quick) => { const u = m.userData.u; tmpC.set(hex); if (u.uB.value.equals(tmpC) && u.uWipe.value > 0) return; u.uA.value.copy(u.uB.value); u.uB.value.copy(tmpC); u.uWipe.value = quick || reduced ? 420 : -20; if (!quick && !reduced) wipes.set(u, 0); };
  function setFit(next) {
    const first = !fit; ZONES.forEach((z, i) => {
      const [f, c] = next[i], swap = first || fit[i][0] !== f; if (!swap && fit[i][1] === c) return;
      for (const p of z.parts) {
        if (p === 'eyelets') { if (first) { mesh[p].material = material('tint', 0, lite); paint(mesh[p].material, '#25292e', true); } continue; }
        const slot = p === 'foamLow' ? 'low' : '', mm = p === 'mark' ? material('clip', 2, true, 'mark') : material(z.id, f, z.id === 'clip' ? plain : lite, slot);
        let hex = hexOf(c); if (slot) hex = '#' + new THREE.Color(hex).lerp(new THREE.Color('#8d969b'), 0.16).getHexString();
        const fresh = mesh[p].material !== mm; mesh[p].material = mm; paint(mm, hex, first || (fresh && p !== 'mark'));
      }
      if (z.id === 'overlay') { mesh.lining.material = material('lining', 0, lite); paint(mesh.lining.material, '#' + new THREE.Color(hexOf(c)).lerp(new THREE.Color('#1d2126'), 0.55).getHexString(), first); }
      if (z.id === 'clip') { mesh.sock.material = material('lining', 0, lite, 'sock'); paint(mesh.sock.material, hexOf(c), first); }
    });
    fit = next.map((z) => [...z]); wake();
  }
  const pulse = (i) => { if (reduced || i < 0) return; for (const p of ZONES[i].parts) if (p !== 'eyelets') glow.set(mesh[p].material.userData.u, 1); wake(); };

  // --- pose. `user` is what the hands did, `pose` is what the scroll asked for.
  const user = { yaw: -34, pitch: 14, zoom: 1, vy: 0, vp: 0, goal: null, zGoal: 1 };
  let pose = { a: 1, yaw: 0, pitch: 7, zoom: 1, x: 0, y: 0, w: 100, h: 100, W: 340, H: 190, cy: 62, explode: 0, layer: -1, load: 0, loadX: 40, roll: 0, floor: 1, shadow: 1, ground: '#b23a26', shift: 0 };
  const nudge = { v: 0, d: 0 }, press = { on: false, depth: 0, v: 0, foam: FOAMS[0], t0: 0, peak: 0, done: true, hold: 0 }, groundC = new THREE.Color(), pulls = [0, 0, 0, 0];
  let vw = 1, vh = 1, dpr = 1, raf = 0, last = 0, dead = false, visible = true, onFrame = null, slow = 0, quick = 0, painted = false, ready = false; // ready: the page has given it a size
  const wake = () => { if (ready && !raf && !dead && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
  const wrapDeg = (d) => ((d + 540) % 360) - 180;

  function step(dt) { // returns true while something still moves
    let live = false;
    if (user.goal) {
      const [gy, gp] = user.goal, dy = wrapDeg(gy - user.yaw), dp = gp - user.pitch, k = reduced ? 1 : 1 - Math.exp(-dt * 7); user.yaw += dy * k; user.pitch += dp * k; user.vy = user.vp = 0;
      if (Math.abs(dy) + Math.abs(dp) < 0.08) { user.yaw = gy; user.pitch = gp; user.goal = null; } live = true;
    } else if (!drag && Math.abs(user.vy) + Math.abs(user.vp) > 1.5 && !reduced) { user.yaw += user.vy * dt; user.pitch = clamp(user.pitch + user.vp * dt, -78, 78); const f = Math.exp(-dt * 3.1); user.vy *= f; user.vp *= f; live = true; }
    const dz = user.zGoal - user.zoom; if (Math.abs(dz) > 0.002) { user.zoom += dz * (reduced ? 1 : 1 - Math.exp(-dt * 9)); live = true; } else user.zoom = user.zGoal;
    if (!drag && (Math.abs(nudge.d) > 0.05 || Math.abs(nudge.v) > 0.5)) { nudge.v += (-120 * nudge.d - 15 * nudge.v) * dt; nudge.d += nudge.v * dt; live = true; }
    for (const [u, t] of wipes) { const n = t + dt / 0.5; u.uWipe.value = lerp(-20, 420, n * n * (3 - 2 * n)); n >= 1 ? (u.uWipe.value = 420, wipes.delete(u)) : wipes.set(u, n); live = true; }
    for (const [u, t] of glow) { const n = t - dt / 0.55; u.uGlow.value = Math.max(0, n) ** 2 * 0.55; n <= 0 ? (u.uGlow.value = 0, glow.delete(u)) : glow.set(u, n); live = true; }
    // the foam is a damped spring; pressing moves its rest point
    const target = press.on ? press.foam.depth : 0;
    if (press.on || Math.abs(press.depth) > 0.02 || Math.abs(press.v) > 0.5) {
      const n = Math.ceil(dt / 0.002), h = dt / n, k = press.on ? 90 : press.foam.k * 3, c = press.on ? 19 : press.foam.c * 2.2;
      for (let i = 0; i < n; i++) { press.v += (k * (target - press.depth) - c * press.v) * h; press.depth += press.v * h; }
      if (press.on) press.peak = Math.max(press.peak, press.depth); live = true;
    } else if (press.depth) { press.depth = press.v = 0; }
    for (let i = 0; i < 4; i++) { const g = pose.layer === i ? 1 : 0, d = g - pulls[i]; if (Math.abs(d) > 0.003) { pulls[i] += d * (reduced ? 1 : 1 - Math.exp(-dt * 6)); live = true; } else pulls[i] = g; }
    return live;
  }
  function place() {
    const p = pose, a = p.a, yaw = lerp(p.yaw, p.yaw + wrapDeg(user.yaw - p.yaw), a) + nudge.d, pit = lerp(p.pitch, user.pitch, a), el = Math.max(pit, 4), tip = el - pit;
    const ex = p.explode, rl = p.roll * RAD;
    let low = 0; if (rl) { low = 1e9; for (let x = 0; x <= 300; x += 6) low = Math.min(low, Math.sin(rl) * (x - 150) + Math.cos(rl) * yBottom(x)); }
    const t = tip * RAD, y = yaw * RAD, lift = tip > 0.01 ? Math.sin(t) * (57 + 93 * Math.abs(Math.sin(y))) - 62 * (1 - Math.cos(t)) + Math.sin(t) * 8 : 0;
    root.position.set(0, 62 + Math.max(0, lift) + ex * 82, 0); root.rotation.set(-t, 0, 0); roll.rotation.set(0, y, 0); shoe.rotation.set(0, 0, rl); shoe.position.set(-150 * Math.cos(rl), 4 - 62 - low - 150 * Math.sin(rl) + 0, 0);
    if (rl) shoe.position.y = 4 - 62 - low - 150 * Math.sin(rl);
    for (const k in mesh) { const g = LAYER[k] ?? 0, dy = LIFT[k] * ex, dz = pulls[g] * 34 * ex; mesh[k].position.set(0, dy, dz); }
    for (const m of probes) m.position.copy(mesh[m.name].position);
    shared.uLoad.value.set(p.load, p.loadX); shared.uPress.value.w = press.depth; for (const k of Object.keys(LIFT)) if (LIFT[k] === 118) mesh[k].visible = true;
    const near = clamp(1 - (lift + ex * 60 + Math.max(0, p.air || 0) * 2) / 90) * (1 - Math.abs(p.roll) / 60);
    blobTurn.rotation.y = y; blob.material.opacity = 0.62 * near * p.shadow; blob.visible = near > 0.01; catcher.material.opacity = 0.3 * p.shadow * (1 - ex * 0.55);
    lanes.material.uniforms.uO.value = p.floor; lanes.material.uniforms.uShift.value = p.shift; lanes.visible = p.floor > 0.004;
    bounce.groundColor.copy(groundC.set(p.ground)); bounce.color.setRGB(0, 0, 0);
    // fit the shoe to its rectangle on the page, then slide the picture so the shoe sits in it
    // the camera keeps its distance and changes lens, so the perspective is the same on every screen
    const d = p.D || 860, wide = lerp(p.W * (0.62 + 0.38 * Math.abs(Math.cos(y))), p.W, 0.4), th = Math.max(wide * vh / p.w, p.H * vh / p.h) / (2 * d) / lerp(p.zoom, user.zoom, a);
    cam.aspect = vw / vh; cam.fov = 2 * Math.atan(th) / RAD; const e = el * RAD; cam.position.set(0, p.cy + Math.sin(e) * d, Math.cos(e) * d); cam.near = Math.max(60, d - 700); cam.far = d + 5200; cam.lookAt(0, p.cy, 0);
    cam.setViewOffset(vw, vh, vw / 2 - (p.x + p.w / 2), vh / 2 - (p.y + p.h / 2), vw, vh); cam.updateProjectionMatrix();
  }
  function tick(now) {
    raf = 0; if (dead) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, gap = last ? now - last : 0; last = now;
    const live = step(dt); place(); gl.render(scene, cam); onFrame?.({ depth: press.depth, v: press.v, on: press.on, dt }); if (!painted) { painted = true; canvas.dispatchEvent(new Event('painted')); }
    // adaptive quality from measured frame time while moving
    if (live && gap) { gap > 24 ? slow++ : gap < 13 ? quick++ : 0; if (slow > 14 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.82); slow = quick = 0; size(); } else if (quick > 180 && dpr < cap()) { dpr = Math.min(cap(), dpr * 1.12); slow = quick = 0; size(); } }
    if (live && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const cap = () => Math.min(devicePixelRatio || 1, lite ? 1.6 : 2, Math.sqrt((lite ? 1.7e6 : 5.6e6) / Math.max(1, vw * vh)));
  function size() { gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); wake(); }
  function resize(w, h) { if (w === vw && h === vh && painted) return; vw = w; vh = h; dpr = cap(); ready = true; size(); }

  // --- hands
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let drag = null;
  function hit(cx, cy) {
    const b = canvas.getBoundingClientRect(); ndc.set((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1); ray.setFromCamera(ndc, cam); probe.visible = true; scene.updateMatrixWorld(); const h = ray.intersectObjects(probes, false)[0]; probe.visible = false; if (!h) return null;
    const p = h.object.worldToLocal(h.point.clone()), n = h.face.normal.clone(); if (h.face.normal.dot(ray.ray.direction.clone().transformDirection(h.object.matrixWorld.clone().invert())) > 0) n.negate();
    return { part: h.object.name, zone: zoneOf[h.object.name] ?? 0, p, n };
  }
  const aim = (h) => { shared.uPress.value.set(h.p.x, h.p.y, h.p.z, press.depth); shared.uPressN.value.set(h.n.x, h.n.y, h.n.z, 20); };
  const side2 = new THREE.WebGLRenderTarget(4, 4); // stands in for the pictures drawn off screen: the shadow, and what shows through the clip
  const api = {
    // everything the first frame needs, done bit by bit: textures, bounds, shaders, uploads
    async prepare(fit) {
      for (const [i, z] of ZONES.entries()) await gently(drawTiles(z.id, fit[i][0])); await gently(drawTiles('lining', 0)); if (!painted) setFit(fit);
    },
    async warm() {
      for (const m of Object.values(mesh)) for (const t of [m.material.normalMap, m.material.map]) if (t) { await pause(); gl.initTexture(t); }
      await compile(gl, scene, cam, Object.values(mesh).concat(lanes, blob, catcher).map((m) => [m.geometry, m.material]));
      for (const side of [THREE.BackSide, THREE.DoubleSide]) { depth.side = side; await compile(gl, scene, cam, [[mesh.knit.geometry, depth]], side2); }
      if (!painted) { step(0); place(); await rehearse(gl, scene, cam, Object.values(mesh).concat(lanes, blob, catcher)); }
      if (gl.getContext().isContextLost()) throw new Error('the graphics context was lost');
    },
    // after the shoe is on screen: the clear clip, then every other finish, so choosing one never waits for a shader
    async refine() {
      const all = []; for (const z of ZONES) for (let f = 0; f < 3; f++) { await gently(drawTiles(z.id, f)); if (dead) return; const m = material(z.id, f, lite), slot = z.id === 'foam' ? material('foam', f, lite, 'low') : null; for (const x of [m, slot]) if (x) { all.push([mesh[z.parts[0]].geometry, x]); } }
      if (!lite) {
        const now = Object.values(mesh).concat(lanes, blob, catcher).filter((m) => m.name !== 'clip').map((m) => [m.geometry, m.material]);
        await compile(gl, scene, cam, [[mesh.clip.geometry, material('clip', fit[2][0], false)]]); if (dead) return; await compile(gl, scene, cam, now, side2); if (dead) return;
        await rehearse(gl, scene, cam, Object.values(mesh).concat(lanes, blob, catcher), side2, mesh.clip); if (dead) return;
        plain = false; const [f, c] = fit[2]; mesh.clip.material = material('clip', f, false); paint(mesh.clip.material, hexOf(c), true); wake();
      }
      await compile(gl, scene, cam, all); if (dead) return; if (!lite) await compile(gl, scene, cam, all.filter(([, m]) => !m.transmission), side2); side2.dispose(); api.refined = true;
    },
    setFit, pulse, wake, hit, resize, user, views: VIEWS, zoneOf,
    set onFrame(f) { onFrame = f; },
    setPose(p) { Object.assign(pose, p); wake(); },
    view(name) { user.goal = [...VIEWS[name]]; wake(); },
    turn(dy, dp) { const g = user.goal || [user.yaw, user.pitch]; user.goal = [g[0] + dy, clamp(g[1] + dp, -78, 78)]; wake(); },
    zoom(f) { user.zGoal = clamp(user.zGoal * f, 0.75, 2.6); wake(); },
    reset() { user.goal = [-34, 14]; user.zGoal = 1; wake(); },
    grab() { drag = true; user.goal = null; user.vy = user.vp = 0; },
    move(dx, dy, vx, vy, free) { if (free) { user.yaw = wrapDeg(user.yaw + dx * 0.42); user.pitch = clamp(user.pitch + dy * 0.34, -78, 78); user.vy = vx * 0.42; user.vp = vy * 0.34; } else { nudge.d = clamp(nudge.d + dx * 0.2 / (1 + Math.abs(nudge.d) / 18), -50, 50); nudge.v = 0; } wake(); },
    drop() { drag = null; wake(); },
    pressAt(h, foam) { press.foam = foam; press.on = true; press.peak = 0; aim(h); wake(); }, pressMove(h) { aim(h); wake(); },
    pressSpot(foam) { api.pressAt({ p: new THREE.Vector3(70, 36, 43), n: new THREE.Vector3(0.05, 0, 1).normalize() }, foam); },
    release() { press.on = false; wake(); return press.peak; }, get pressing() { return press.on; },
    project(part, x, y, z) { mesh[part].updateWorldMatrix(true, false); const v = new THREE.Vector3(x, y, z).applyMatrix4(mesh[part].matrixWorld).project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh]; },
    show(v) { visible = v; v ? wake() : (cancelAnimationFrame(raf), raf = 0); },
    get stats() { return { dpr, tris: gl.info.render.triangles, calls: gl.info.render.calls }; },
    // for capturing stills: the same scene, one flat mask per zone
    capture(mode, zone) { step(0); place(); const keep = {}; if (mode === 'mask') { lanes.visible = false; blob.visible = false; catcher.visible = false; for (const k in mesh) { keep[k] = mesh[k].material; mesh[k].material = new THREE.MeshBasicMaterial(zoneOf[k] === zone && k !== 'eyelets' ? { color: 0xffffff } : { color: 0x000000 }); } gl.toneMapping = THREE.NoToneMapping; }
      gl.render(scene, cam); const url = canvas.toDataURL('image/png'); if (mode === 'mask') { for (const k in keep) mesh[k].material = keep[k]; catcher.visible = true; gl.toneMapping = THREE.NeutralToneMapping; } return url; },
    destroy() { dead = true; cancelAnimationFrame(raf); for (const g of [...Object.values(geo), ...Object.values(probeGeo)]) g.dispose?.(); disposeAll(); scene.environment.dispose(); gl.dispose(); },
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; visible = false; onLost?.(); });
  canvas.addEventListener('webglcontextrestored', async () => { scene.environment = await envMap(); visible = true; onRestored?.(); wake(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  return api;
}
