import * as THREE from 'three';
import { TAU, clamp, lerp, smooth } from './util.js';
import { setTaps, shared } from './materials.js';
import { Bench, studioEnv } from './studio.js';
import { LAYERS, buildWatch } from './watch.js';
import { APART, RADIUS, STACK, pose } from './story.js';
import { click } from './sound.js';
import { gently, pause } from './pace.js';
import { compile, rehearse } from './warm.js';

export async function start(page) {
  const { S, $, $$, root, say, turnCrown, stored, swing, beat, clock, progress, chrome, fades } = page;
  await Promise.race([Promise.all([document.fonts.load('500 40px "Ysabeau Office"', 'AURUM 0123'), document.fonts.load('600 40px "Ysabeau Office"', 'CALIBRE 79')]), new Promise((r) => setTimeout(r, 2500))]);
  const phone = Math.min(screen.width, screen.height) <= 500 || (matchMedia('(pointer: coarse)').matches && innerWidth < 700), force = new URLSearchParams(location.search).get('q');
  const q = { high: force ? force === 'high' : !(phone || (navigator.hardwareConcurrency || 8) <= 4) };
  const canvas = $('#gl'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  await pause(); setTaps(q.high ? 4 : 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.12, 90);
  const envSize = q.high ? 1024 : 256; let env = await studioEnv(renderer, envSize); scene.environment = env.texture;
  await pause(); const bench = new Bench(q.high ? 512 : 256); scene.add(bench.mesh);
  const watch = await gently(buildWatch(q)), mv = watch.mv; scene.add(watch.root); if (renderer.getContext().isContextLost()) throw new Error('the graphics context was lost');
  await pause(); const key = new THREE.DirectionalLight(0xfff6e8, 0.8), rim = new THREE.DirectionalLight(0xe6f0ff, 0.45); key.position.set(-4, 7, 7); rim.position.set(6, 2, 4); scene.add(key, rim);
  let dirty = 3, vw = 1, vh = 1, H = 1, ppu = 100, watchR = 200, tall = false, userLift = 0, picked = null; const wake = () => { dirty = 3; };
  const api = { wake, crownR: 40, style() { watch.style({ metal: S.metal, dial: S.dial }); wake(); } }; api.style();

  // ---- part labels
  const ul = $('#labels'), svg = $('#leaders'), labels = LAYERS.map(([k, name, note]) => {
    const li = document.createElement('li'), b = document.createElement('button'), ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', 'false'); li.append(b); ul.append(li); svg.append(ln);
    b.addEventListener('click', () => { picked = picked === k ? null : k; labels.forEach((x) => x.b.setAttribute('aria-pressed', x.k === picked)); $('#layer-note').textContent = picked ? note : 'Choose a part to lift it out.'; wake(); });
    return { k, li, b, ln, lift: 0, w: 0 };
  });

  // ---- turning by hand
  const user = { x: 0, y: 0, vx: 0, vy: 0, tx: null, on: false }, grabs = $$('.grab');
  const valued = (x = user.x) => { const deg = ((Math.round(x * 180 / Math.PI) + 180) % 360 + 360) % 360 - 180, side = Math.abs(deg) < 45 ? 'Front' : Math.abs(deg) > 135 ? 'Back' : deg > 0 ? 'Left side' : 'Right side'; grabs.forEach((t) => { t.setAttribute('aria-valuenow', deg); t.setAttribute('aria-valuetext', `${side}, ${deg} degrees`); }); $('#flip').textContent = Math.abs(deg) > 90 ? 'See the front' : 'See the back'; };
  const turnTo = (x) => { valued(x); user.vx = 0; if (S.reduced) { user.x = x; user.tx = null; } else user.tx = x; wake(); };
  grabs.forEach((el) => {
    let px, py, pt;
    el.addEventListener('pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); px = e.clientX; py = e.clientY; pt = e.timeStamp; user.on = true; user.tx = null; user.vx = user.vy = 0; });
    el.addEventListener('pointermove', (e) => {
      if (!user.on || !el.hasPointerCapture(e.pointerId)) return; const k = 1 / (watchR * 1.05), dx = (e.clientX - px) * k, dy = e.pointerType === 'touch' ? 0 : (e.clientY - py) * k, dt = Math.max(1, e.timeStamp - pt) / 1000; px = e.clientX; py = e.clientY; pt = e.timeStamp;
      user.x += dx; user.y = clamp(user.y + dy, -1.1, 1.1); user.vx = lerp(user.vx, dx / dt, 0.5); user.vy = lerp(user.vy, dy / dt, 0.5); wake();
    });
    const end = () => { if (user.on) { user.on = false; valued(); wake(); } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', (e) => { const d = { ArrowLeft: -15, ArrowRight: 15 }[e.key], v = { ArrowUp: -10, ArrowDown: 10 }[e.key]; if (d) turnTo((user.tx ?? user.x) + d * Math.PI / 180); else if (v) user.y = clamp(user.y + v * Math.PI / 180, -1.1, 1.1); else if (e.key === 'Home' || e.key === 'Escape') { turnTo(Math.round(user.x / TAU) * TAU); user.y = 0; } else return; e.preventDefault(); wake(); });
  });
  $$('[data-turn]').forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.turn, now = user.tx ?? user.x; if (n === 180) { const k = Math.round(now / Math.PI); turnTo((k % 2 ? k - 1 : k + 1) * Math.PI); } else turnTo(now + n * Math.PI / 180); }));
  valued();
  // the lamp leans with the pointer, so edges glint as they do when you tilt a watch
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }; if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { if (S.reduced) return; tilt.tx = (e.clientX / vw - 0.5) * 0.5; tilt.ty = (e.clientY / vh - 0.5) * 0.34; }, { passive: true });

  // ---- size and adaptive resolution
  const dprMax = () => Math.min(q.high ? 2 : 1.75, Math.max(devicePixelRatio, q.high ? 1.5 : 1)); let pr = dprMax();
  const resize = () => { page.measure(); [vw, vh] = page.size(); H = canvas.clientHeight || vh; renderer.setPixelRatio(pr); renderer.setSize(vw, H, false); cam.aspect = vw / H; cam.updateProjectionMatrix(); tall = vw / H <= 1; labels.forEach((l) => { l.w = 0; }); wake(); };
  resize(); new ResizeObserver(resize).observe(document.body); addEventListener('resize', resize);
  let slow = 0, fast = 0; const adapt = (dt) => { if (dt > 0.2) return; if (dt > 0.0235) { slow++; fast = 0; } else if (++fast % 4 === 0) slow = Math.max(0, slow - 1); if (slow > 24 && pr > 0.8) { pr = Math.max(0.8, pr * 0.85); slow = 0; resize(); } else if (fast > 900 && pr < dprMax()) { pr = Math.min(dprMax(), pr * 1.12); fast = 0; resize(); } };

  const Q = new THREE.Quaternion(), Qu = new THREE.Quaternion(), Eu = new THREE.Euler(), V = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const toScreen = (x, y, z, m) => { V.set(x, y, z).applyMatrix4(m).project(cam); return [(V.x * 0.5 + 0.5) * vw, (0.5 - V.y * 0.5) * H]; };

  function layout(P, w, secs, d) {
    const base = tall ? vw : Math.min(H, vw / 1.5), tan = Math.tan(cam.fov * Math.PI / 360); let size = P.size;
    if (tall) size *= lerp(0.62, 1, smooth(1.0, 1.75, H / vw));
    ppu = size * base; watchR = ppu * 1.95; const dist = H / (2 * ppu * tan);
    Q.setFromEuler(Eu.set(P.pitch, P.yaw, 0, 'XYZ')).premultiply(Qu.setFromAxisAngle(Z, P.roll)).premultiply(Qu.setFromEuler(Eu.set(user.y * w, user.x * w, 0, 'YXZ')));
    userLift = clamp((Math.abs(user.x) + Math.abs(user.y)) * 1.2) * w * 0.7; watch.root.quaternion.copy(Q);
    V.set(...P.f).applyQuaternion(Q); watch.root.position.set(P.x * vw / 2 / ppu - V.x, P.y * H / 2 / ppu - V.y, -dist - V.z);
    const e = P.e, spread = tall ? clamp(H * 0.60 / (10.2 * ppu), 0.5, 1.25) : 1; shared.uAoK.value = 1 - 0.75 * e; shared.uHandK.value = clamp(1 - e * 3);
    LAYERS.forEach(([k], n) => {
      const g = watch.layer[k], l = labels[n], want = picked === k && e > 0.6 ? 1 : 0; l.lift += (want - l.lift) * (S.reduced ? 1 : 0.16); if (Math.abs(want - l.lift) > 0.002) wake();
      const inside = !(k in APART), s = inside ? -1 : 1, late = Math.min(n, 9 - n) * 0.055; let z = STACK[k] * spread * smooth(0, 1, clamp((e - late) / 0.78));
      if (!inside) z += APART[k] * P.m * 11.5; g.visible = inside || P.m < 0.97; g.position.z = z * s;
      if (tall) g.position.x = -l.lift * 0.9 * s; else g.position.y = l.lift;
    });
    const st = watch.layer.strap; st.visible = P.s < 0.985; st.children[0].position.y = P.s * 9; st.children[1].position.y = -P.s * 9;
    watch.setTime(d.getHours(), d.getMinutes(), secs); mv.setApart(e, tall); mv.set({ ph, amp, wind: -S.crown, power: S.hours / 52 });
    watch.root.updateMatrixWorld(true); shared.uAoM.value.copy(mv.group.matrixWorld).invert(); scene.environmentRotation.set(tilt.y, tilt.x, 0);
    const u = bench.mesh.material.uniforms, wp = watch.root.position, k = dist / -wp.z; u.ext.value.set(vw / 2 / ppu, H / 2 / ppu); u.off.value.set(wp.x * k, wp.y * k); u.px.value = 1 / (ppu * pr); u.css.value = 1 / ppu; u.lift.value = clamp(P.lift + userLift); u.amt.value = 1 - 0.25 * e;
    const a = clamp((e - 0.86) / 0.14) * (P.m > 0.01 ? 0 : 1); svg.style.opacity = ul.style.opacity = a; ul.style.visibility = a < 0.05 ? 'hidden' : 'visible'; if (a > 0) placeLabels();
  }
  function crownHandle(on) {
    const el = $('#crown'); el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const [cx, cy] = toScreen(-2.15, 0, 0.17, mv.group.matrixWorld), h = Math.max(64, ppu * 0.95), w = Math.max(56, ppu * 0.62); api.crownR = ppu * 0.31;
    el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = `translate(${cx - w / 2}px,${cy - h / 2}px)`;
  }
  const line = (l, x1, y1, x2, y2) => { l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); };
  function placeLabels() {
    const pts = labels.map((l) => {
      const R = RADIUS[l.k], off = l.k === 'balance' ? [0.92, -0.3] : [0, 0]; let best = null;
      for (let n = 0; n < 40; n++) { const t = TAU * n / 40, p = toScreen(off[0] + Math.cos(t) * R, off[1] + Math.sin(t) * R, 0, watch.layer[l.k].matrixWorld); if (!best || (tall ? p[0] > best[0] : p[1] > best[1])) best = p; }
      l.w ||= l.b.offsetWidth; return { l, x: best[0], y: best[1] };
    });
    if (!tall) {
      const y = Math.min(H - 126, Math.max(...pts.map((p) => p.y)) + 34); let prev = -1e9, lim = vw - 12;
      const xs = pts.map((p) => { const x = Math.max(p.x - p.l.w / 2, prev); prev = x + p.l.w - 2; return x; }); for (let n = xs.length - 1; n >= 0; n--) { xs[n] = Math.min(xs[n], lim - pts[n].l.w); lim = xs[n] + 2; }
      pts.forEach((p, n) => { p.l.li.style.transform = `translate(${xs[n]}px,${y}px)`; line(p.l.ln, p.x, p.y + 3, clamp(p.x, xs[n] + 10, xs[n] + p.l.w - 10), y + 8); });
    } else {
      const h = 44, lx = Math.max(...pts.map((p) => p.x)) + 22; let prev = -1e9, lim = H - 58; const ys = pts.map((p) => { const y = Math.max(p.y - h / 2, prev); prev = y + h; return y; }); for (let n = ys.length - 1; n >= 0; n--) { ys[n] = Math.min(ys[n], lim - h); lim = ys[n]; }
      pts.forEach((p, n) => { const x = Math.min(lx, vw - 6 - p.l.w); p.l.li.style.transform = `translate(${x}px,${ys[n]}px)`; line(p.l.ln, p.x + 2, p.y, x + 4, ys[n] + h / 2); });
    }
  }
  const draw = (lift) => { bench.shadow(renderer, scene, watch.root.position, lift); renderer.render(scene, cam); };

  // ---- the loop: draws only when something changed
  let ph = 0.4, sim = 1, tNow = -1, last = performance.now(), shown = -1, beatT = 0, lost = false, amp = swing() * Math.PI / 180, facing = 1;
  function frame(now) {
    requestAnimationFrame(frame); if (lost || document.hidden) { last = now; return; }
    const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
    const p = progress(), target = S.reduced ? Math.round(p.t) : p.t; if (tNow < 0 || S.reduced) { if (tNow !== target) wake(); tNow = target; }
    const dT = target - tNow, moving = Math.abs(dT) > 0.0004; tNow = moving ? tNow + dT * (1 - Math.exp(-dt * 11)) : target; if (moving) dirty = 2;
    const T = tNow, i = Math.round(T), near = 1 - Math.abs(T - i);
    if (S.pending > 0) { const step = Math.min(S.pending, dt * 15); S.pending -= step; turnCrown(step / 24 * TAU); if (S.pending <= 1e-6 || S.hours >= 52) { S.pending = 0; stored(); } }

    const w = Math.max(smooth(0.45, 0.0, T), smooth(5.55, 6, T));   // how much the visitor's own turning counts here
    if (user.tx !== null) { const d = user.tx - user.x; user.vx += (d * 90 - user.vx * 17) * dt; user.x += user.vx * dt; if (Math.abs(d) < 0.002 && Math.abs(user.vx) < 0.01) { user.x = user.tx; user.tx = null; user.vx = 0; } dirty = 2; }
    else if (!user.on && Math.abs(user.vx) + Math.abs(user.vy) > 0.03) { const f = S.reduced ? 0 : Math.exp(-dt * 3.2); user.x += user.vx * dt * f; user.y = clamp(user.y + user.vy * dt * f, -1.1, 1.1); user.vx *= f; user.vy *= f; dirty = 2; if (Math.abs(user.vx) + Math.abs(user.vy) <= 0.03) valued(); }
    if (w === 0 && (user.x || user.y)) { user.x = user.y = user.vx = user.vy = 0; user.tx = null; valued(); }
    if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.0012) { const f = 1 - Math.exp(-dt * 7); tilt.x += (tilt.tx - tilt.x) * f; tilt.y += (tilt.ty - tilt.y) * f; dirty = Math.max(dirty, 1); }

    // the seconds hand moves in fifths, as the train behind it does
    const d = new Date(), secs = d.getSeconds() + d.getMilliseconds() / 1000, st = S.reduced ? 1 : 0.2, step = Math.floor(secs / st), into = secs - step * st, hand = S.reduced ? step : (step - 1) * st + st * smooth(0, 0.055, into); clock(d);
    if (step !== shown) { shown = step; dirty = Math.max(dirty, 2); } else if (into < 0.075) dirty = Math.max(dirty, 1);

    const P = pose(clamp(T, 0, 5.9999), tall, S.reduced ? 0 : (p.hold - 0.5) * (i === 4 || i === 3 ? 4 : 8) * near);
    const seen = !S.reduced && (P.e > 0.05 || P.m > 0.05 || facing < 0.1); if (seen) dirty = Math.max(dirty, 1);   // balance in view: every frame counts
    sim += ((S.slow && P.m > 0.5 ? 0.125 : 1) - sim) * (1 - Math.exp(-dt * 5)); const want = swing() * Math.PI / 180; amp += (want - amp) * (S.reduced ? 1 : 1 - Math.exp(-dt * 3.5)); if (Math.abs(want - amp) > 0.002) dirty = Math.max(dirty, 1);
    ph = S.reduced ? Math.PI / 2 : ph + dt * TAU * 2.5 * sim;
    if (i === 4 && !S.reduced && (beatT += dt) > 0.2) { beatT %= 0.2; beat(); if (near > 0.8) click(beat.n = -(beat.n || 4300) + 8000, 0.07, 0.008); }

    fades(p.t); root.classList.toggle('turnable', w > 0.6); root.classList.toggle('at-choose', i === 6); chrome(p.t); crownHandle(P.m > 0.985 && Math.abs(p.t - 4) < 0.05);
    if (dirty <= 0) return; dirty--; if (seen || moving || user.on) adapt(raw);
    layout(P, w, hand, d); facing = V.copy(Z).applyQuaternion(watch.root.quaternion).z; draw(P.lift + userLift);
    if (!root.classList.contains('live')) root.classList.add('live');
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; root.classList.remove('live'); });
  canvas.addEventListener('webglcontextrestored', async () => { env.dispose(); env = await studioEnv(renderer, envSize); scene.environment = env.texture; lost = false; wake(); });
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); }); addEventListener('scroll', wake, { passive: true });
  addEventListener('pagehide', (e) => { if (e.persisted) return; bench.dispose(); env.dispose(); scene.traverse((o) => o.geometry?.dispose()); renderer.dispose(); });

  // Renders one chapter to a WebP data URL. The still pictures in assets/ were made with this.
  api.still = (t, wd, hg, over = {}) => {
    const keep = [vw, H, tall, pr]; renderer.setPixelRatio(1); renderer.setSize(wd, hg, false); vw = wd; H = hg; pr = 1; cam.aspect = wd / hg; cam.updateProjectionMatrix(); tall = wd / hg <= 1;
    const P = { ...pose(Math.min(t, 5.9999), tall), ...over }; layout(P, 0, 36, new Date(2026, 0, 1, 10, 9, 36)); draw(P.lift); const u = canvas.toDataURL('image/webp', 0.88); [vw, H, tall, pr] = keep; resize(); return u;
  };
  api.info = () => ({ pr, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, high: q.high }); api.watch = watch; api.scene = scene; window.aurum = api;
  // everything the first frame needs, done bit by bit: shaders, bounds, uploads, the shadow under the watch
  await pause(); clock(new Date()); const P0 = pose(clamp(progress().t, 0, 5.9999), tall); layout(P0, 0, 0, new Date());
  const solids = [], first = new Map(); scene.traverse((o) => { if (o.isMesh) { solids.push(o); if (!first.has(o.material)) first.set(o.material, o.geometry); } });
  for (const o of solids) { await pause(); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); for (const t of [o.material.map, o.material.alphaMap]) if (t) { await pause(); renderer.initTexture(t); } }
  await compile(renderer, scene, cam, [...first].map(([m, g]) => [g, m])); await rehearse(renderer, scene, cam, solids);
  await bench.warm(renderer, scene, bench.mesh.geometry); await pause(); bench.shadow(renderer, scene, watch.root.position, P0.lift);
  page.ready(api); requestAnimationFrame((t) => { last = t; frame(t); });
}
