import { Matter, support, TIERS } from './sim.js';
import { SUBSTANCES, kToReduced, reducedToK } from './substances.js';
import { Scale } from './scale.js';
import { Sound } from './audio.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('matter.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('matter.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const canvas = $('plate'), cell = $('cell'), probeEl = $('probe'), hint = $('hint'), live = $('live'), stateEl = $('state'), kelvin = $('kelvin'), qNow = $('qNow');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const byId = (id) => SUBSTANCES.find((s) => s.id === id) || SUBSTANCES[0];

let sub = byId(store.get('substance', 'ostrel')), sim = null, paused = false, raf = 0, last = 0, acc = 0, shown = false;
let bath = 0.5, quality = store.get('quality', 'auto'), autoTier = 'balanced', autoMode = 'live', ceiling = 'full';
let until = 0, quiet = 0, box = { w: 1, h: 1 }, dpr = 1;
const probe = { x: 0.5, y: 0.32, vx: 0, vy: 0 }, keys = new Set(), hold = { heat: false, cool: false }, touches = new Map();
const sound = new Sound(), ORDER = ['light', 'balanced', 'full'];
let said = -1e9;
const say = (t) => { said = performance.now(); live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); };

// ---------------------------------------------------------------- thermometer
const scale = new Scale($('rule'), $('names'), (k) => { kelvin.textContent = `${Math.round(k)} K`; store.set('kelvin', Math.round(k)); if (!sim) return showStill(); wake(4200); });
scale.onDetent = () => sound.ping(1900, 0.05, 0.06);
const target = () => kToReduced(scale.k, sub);

function choose(id, user) {
  sub = byId(id); $('note').textContent = sub.note; document.querySelector(`#rack [value=${sub.id}]`).checked = true; scale.substance(sub); scale.set(scale.k);
  if (!user) return; store.set('substance', sub.id); say(`${sub.name}. ${sub.note}`);
  if (sim) { bath = target(); sim.sub = sub; sim.bath = bath; sim.remelt(); hush = 0; wake(5000); } else showStill();
}
$('rack').addEventListener('change', (e) => choose(e.target.value, true));

// ---------------------------------------------------------------- without live simulation: captured stills
function showStill() {
  const ph = ['solid', 'liquid', 'gas', 'plasma'][Math.min(3, Math.floor(target()))]; const img = $('still');
  img.src = `assets/${sub.id}-${ph}.webp`; img.alt = `${sub.name} as a ${ph}, seen between polarisers.`; stateEl.textContent = ph[0].toUpperCase() + ph.slice(1); scale.column(scale.k);
}
function stills(why) { sim = null; cancelAnimationFrame(raf); root.classList.add('stills'); root.classList.remove('live'); const p = document.createElement('p'); p.textContent = why; $('plain').append(p); showStill(); }

// ---------------------------------------------------------------- quality: five tiers
const mode = () => quality === 'auto' ? (calm.matches ? 'reduced' : autoMode) : quality === 'reduced' || quality === 'static' ? quality : 'live';
const tier = () => quality in TIERS ? quality : autoTier;
const label = { full: 'Full', balanced: 'Balanced', light: 'Light', reduced: 'Reduced motion', static: 'Static' };
function applyQuality() { if (sim) { sim.setTier(tier()); sim.agit = mode() === 'live' ? 1 : 0; if (shown) sim.render(); } times.length = 0; showQuality(); wake(1200); }
function showQuality(fps) { const m = mode(); qNow.textContent = `Quality: ${(m === 'live' ? label[tier()] : label[m]).toLowerCase()}${fps && m === 'live' ? `, ${fps} fps` : ''}`; }
const times = [];
function watch(ms, now) {
  if (ms > 250) return; times.push(ms); if (times.length < 60) return;
  const m = [...times].sort((a, b) => a - b)[30]; times.length = 0; showQuality(Math.round(1000 / m));
  if (quality !== 'auto' || calm.matches) return; const i = ORDER.indexOf(autoTier);
  if (m > 21) { good = 0; if (i > 0) { ceiling = ORDER[i - 1]; autoTier = ceiling; applyQuality(); } else if (m > 110) { autoMode = 'static'; applyQuality(); } else if (m > 45) { autoMode = 'reduced'; applyQuality(); } }
  else if (++good >= 4 && i < ORDER.indexOf(ceiling)) { good = 0; autoTier = ORDER[i + 1]; applyQuality(); }
}
let good = 0;
$('quality').value = quality;
$('quality').addEventListener('change', (e) => { quality = e.target.value; autoMode = 'live'; ceiling = 'full'; store.set('quality', quality); applyQuality(); say(qNow.textContent); });
calm.addEventListener('change', applyQuality);

// ---------------------------------------------------------------- hands
const toCell = (x, y) => [1 + x * (sim.GW - 2), 1 + y * (sim.GH - 2)];
function setSlot(i, x, y, vx, vy, heat, rad) { const [a, b] = toCell(x, y); sim.ptr.set([a, b, vx * (sim.GW - 2), vy * (sim.GH - 2)], i * 4); sim.ptb.set([heat, rad, 1, 0], i * 4); }
function hands(dt) {
  for (let i = 0; i < 5; i++) sim.ptb[i * 4] = sim.ptb[i * 4 + 2] = 0;
  const cooling = touches.size > 1, dir = (keys.has('ArrowRight') - keys.has('ArrowLeft')), up = (keys.has('ArrowUp') - keys.has('ArrowDown'));
  if (dir || up) { const s = 0.42, a = box.w / box.h; probe.vx += (dir * s - probe.vx) * 0.25; probe.vy += (up * s * a - probe.vy) * 0.25; probe.x = clamp(probe.x + probe.vx * dt); probe.y = clamp(probe.y + probe.vy * dt); probe.keys = true; }
  else if (probe.keys) { probe.vx = probe.vy = 0; probe.keys = false; }
  let k = 0, state = '';
  const heatK = keys.has('h') || hold.heat, coolK = keys.has('c') || hold.cool; let q = heatK ? 5.4 : coolK ? -5 : 0;
  for (const t of touches.values()) {
    const sp = Math.hypot(t.vx * box.w, t.vy * box.h), slow = 1 - Math.min(1, Math.max(0, (sp - 120) / 420)), cold = cooling || t.cool || coolK;
    const h = cold ? -5 : 5.4 * slow; if (k < 5) setSlot(k++, t.x, t.y, t.vx, t.vy, h * Math.min(1, t.age / 0.12), 13); t.age += dt; state = cold ? 'cold' : slow > 0.3 ? 'hot' : state;
    t.vx *= 0.86; t.vy *= 0.86;
  }
  if (!touches.size) { setSlot(0, probe.x, probe.y, probe.vx, probe.vy, q, q ? 13 : 9); state = q > 0 ? 'hot' : q < 0 ? 'cold' : ''; if (!probe.keys) { probe.vx *= 0.8; probe.vy *= 0.8; } }
  sim.elec = toCell(probe.x, probe.y); probeEl.className = 'probe ' + state; return state || dir || up;
}
const clamp = (v) => Math.max(0.01, Math.min(0.99, v));
const place = () => { probeEl.style.transform = `translate(${probe.x * box.w}px,${(1 - probe.y) * box.h}px)`; if (!hint.hidden) { const right = probe.x * box.w + 190 > box.w; hint.style.transform = `translate(${probe.x * box.w + (right ? -160 : 34)}px,${(1 - probe.y) * box.h - 18}px)`; } };
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width), clamp(1 - (e.clientY - r.top) / r.height)]; };
function used() { if (!hint.hidden) { hint.hidden = true; store.set('used', true); } }

canvas.addEventListener('pointerdown', (e) => {
  if (!sim) return; e.preventDefault(); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); const [x, y] = spot(e);
  touches.set(e.pointerId, { x, y, vx: 0, vy: 0, t: e.timeStamp, t0: e.timeStamp, x0: x, y0: y, age: 0, cool: e.shiftKey || e.button === 2, trail: [] }); Object.assign(probe, { x, y, vx: 0, vy: 0 }); used(); closeTools(); wake(2600);
});
canvas.addEventListener('pointermove', (e) => {
  if (!sim) return; const [x, y] = spot(e), t = touches.get(e.pointerId), p = t || probe, dt = Math.max(0.004, (e.timeStamp - (p.t || 0)) / 1000);
  if (dt < 0.12) { p.vx += ((x - p.x) / dt - p.vx) * 0.5; p.vy += ((y - p.y) / dt - p.vy) * 0.5; } else p.vx = p.vy = 0;
  p.x = x; p.y = y; p.t = e.timeStamp; if (t) { t.trail.push([e.timeStamp, x, y]); if (t.trail.length > 12) t.trail.shift(); probe.x = x; probe.y = y; } wake(mode() === 'live' ? 2600 : 900);
});
const end = (e) => {
  const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); if (!sim || e.type === 'pointercancel') return;
  const a = t.trail.find((q) => e.timeStamp - q[0] < 90), dt = a ? Math.max(0.016, (e.timeStamp - a[0]) / 1000) : 1, vx = a ? (t.x - a[1]) * box.w / dt : 0, vy = a ? (t.y - a[2]) * box.h / dt : 0, sp = Math.hypot(vx, vy);
  if (sp > 900) strike(t.x, t.y, Math.min(1.5, 0.5 + sp / 3200)); else if (e.timeStamp - t.t0 < 260 && Math.hypot((t.x - t.x0) * box.w, (t.y - t.y0) * box.h) < 8) strike(t.x, t.y, 0.42);
  probe.vx = probe.vy = 0; wake(3200);
};
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
function strike(x, y, power) { sim.shock(...toCell(x, y), power); if (power > 0.6) { sound.ping(180, 0.12 * power, 0.5); navigator.vibrate?.(14); } }
let side = 1;
function shake() { if (!sim) return; side = -side; const m = mode() === 'live' ? 1 : 0.6; sim.kick[0] += side * 3300 * m; sim.kick[1] += 2700 * m; strike(probe.x, probe.y, 1); used(); wake(3600); }

const onKey = (e, down) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === ' ') { e.preventDefault(); if (down && !e.repeat) shake(); return; }
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'h', 'c'].includes(k)) return; e.preventDefault(); down ? keys.add(k) : keys.delete(k); used(); wake(2600);
};
canvas.addEventListener('keydown', (e) => onKey(e, true)); canvas.addEventListener('keyup', (e) => onKey(e, false)); canvas.addEventListener('blur', () => keys.clear());

// Heat and Cool act while held; a single click or key press gives one good second of it.
for (const [b, k] of [[$('bHeat'), 'heat'], [$('bCool'), 'cool']]) {
  let t0 = 0, timer = 0; const on = () => { clearTimeout(timer); t0 = performance.now(); hold[k] = true; b.classList.add('on'); used(); wake(3600); }, off = () => { if (!hold[k]) return; clearTimeout(timer); timer = setTimeout(() => { hold[k] = false; b.classList.remove('on'); wake(3200); }, Math.max(0, 900 - (performance.now() - t0))); };
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); on(); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) on(); }); b.addEventListener('keyup', off); b.addEventListener('blur', off);
  b.addEventListener('click', () => { if (!hold[k]) { on(); off(); } }); b.addEventListener('contextmenu', (e) => e.preventDefault());
}
$('bShake').addEventListener('click', shake);

// ---------------------------------------------------------------- tools
const toggle = (b, v) => b.setAttribute('aria-pressed', v);
$('bPause').addEventListener('click', () => { paused = !paused; toggle($('bPause'), paused); say(paused ? 'Paused' : 'Running'); if (!paused) wake(3000); });
$('bReset').addEventListener('click', () => { if (!sim) return; scale.set(200, true); bath = target(); sim.bath = bath; sim.reset(); Object.assign(probe, { x: 0.5, y: 0.32 }); if (paused) $('bPause').click(); hush = 0; wake(6000); say('Reset. Freezing again.'); });
$('polar').addEventListener('input', (e) => { polar(+e.target.value); store.set('polar', +e.target.value); });
function polar(d) { $('polar').value = d; $('polar').style.setProperty('--deg', d); $('polar').setAttribute('aria-valuetext', `${d} degrees`); if (sim) { sim.polar = d * Math.PI / 180; if (!raf || paused) sim.render(); } }
$('bSound').addEventListener('click', async () => { if (sound.on) { sound.stop(); toggle($('bSound'), false); } else { try { await sound.start(); toggle($('bSound'), true); sound.ping(780, 0.08); } catch { say('Sound is not available here.'); } } });
$('bSave').addEventListener('click', () => {
  if (!sim) return; sim.render(); const s = canvas.width / box.w, m = Math.round(28 * s), foot = Math.round(74 * s), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = canvas.width + m * 2; c.height = canvas.height + m + foot;
  g.fillStyle = '#e3e9e4'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, m, m); g.strokeStyle = '#16282a'; g.lineWidth = s; g.strokeRect(m, m, canvas.width, canvas.height);
  g.fillStyle = '#16282a'; g.font = `${26 * s}px Gidole, sans-serif`; g.textBaseline = 'middle'; const y = canvas.height + m + foot / 2; g.fillText(sub.name, m, y); g.textAlign = 'right'; g.fillText(`${stateEl.textContent}, ${Math.round(scale.k)} K`, m + canvas.width, y);
  c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `matter-${sub.id}-${Math.round(scale.k)}K.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Still saved'); }, 'image/png');
});
const more = $('bMore'), tools = $('tools');
const closeTools = (focus) => { if (!tools.classList.contains('open')) return; tools.classList.remove('open'); more.setAttribute('aria-expanded', 'false'); if (focus) more.focus(); };
more.addEventListener('click', () => { const o = tools.classList.toggle('open'); more.setAttribute('aria-expanded', o); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTools(true); });
document.addEventListener('pointerdown', (e) => { if (!tools.contains(e.target) && e.target !== more) closeTools(); });
const tiltBtn = $('bTilt'); let tilting = false;
if ('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches) tiltBtn.hidden = false;
const onTilt = (e) => { if (!sim || e.gamma === null) return; const a = (screen.orientation?.angle || 0) * Math.PI / 180, gx = Math.sin(e.gamma * Math.PI / 180), gy = -Math.sin(Math.max(-90, Math.min(90, e.beta)) * Math.PI / 180); sim.grav = [260 * (gx * Math.cos(a) - gy * Math.sin(a)), 260 * (gx * Math.sin(a) + gy * Math.cos(a))]; if (mode() === 'live') wake(1500); };
tiltBtn.addEventListener('click', async () => {
  if (tilting) { tilting = false; removeEventListener('deviceorientation', onTilt); if (sim) sim.grav = [0, -260]; toggle(tiltBtn, false); return wake(2000); }
  try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; tilting = true; addEventListener('deviceorientation', onTilt); toggle(tiltBtn, true); } catch { say('Tilt was not allowed.'); }
});

// ---------------------------------------------------------------- readings
let was = '', solidWas = 0, hush = 0;
function read() {
  sim.measure(...toCell(probe.x, probe.y)); const s = sim.stats; if (!s.ready) return;
  const grow = s.solid - solidWas; solidWas = s.solid; let w;
  if (s.ion > 0.45) w = 'Plasma'; else if (s.gas > 0.9) w = bath > 2.92 ? 'Ionising' : 'Gas'; else if (s.gas > 0.06) w = bath > 2 ? 'Boiling' : 'Condensing';
  else if (s.solid > 0.9 && bath < 1.02) w = 'Solid'; else if (bath >= 1) w = s.solid > 0.03 ? 'Melting' : 'Liquid'; else if (s.solid < 0.012 && bath > 0.8) w = 'Undercooled'; else w = grow > 0.0006 || s.solid < 0.5 ? 'Freezing' : 'Solid';
  if (w !== was) { was = w; stateEl.textContent = w; root.dataset.state = w.toLowerCase(); clearTimeout(hush); hush = setTimeout(() => say(`${sub.name}: ${was.toLowerCase()}, ${Math.round(scale.k)} kelvin`), Math.max(900, said + 4000 - performance.now())); }  // never talk over the answer to something the person just did
  root.dataset.solid = s.solid.toFixed(3); root.dataset.gas = s.gas.toFixed(3); root.dataset.probe = s.probe.toFixed(2);
  scale.needle(Math.abs(s.probe - bath) > 0.06 && (touches.size || hold.heat || hold.cool || keys.size || Math.abs(s.probe - bath) > 0.15) && s.gas < 0.5 ? reducedToK(Math.max(0, s.probe), sub) : null);
  sound.map({ solid: s.solid, gas: s.gas, ion: s.ion, energy: s.energy, growing: Math.max(0, grow), stir: Math.min(1, Math.hypot(probe.vx, probe.vy)), fold: SUBSTANCES.indexOf(sub) });
  quiet = s.energy < 1.6 && Math.abs(grow) < 0.0006 && s.gas < 0.02 && Math.abs(bath - target()) < 0.004 && (s.solid > 0.9 || performance.now() - until > 45000) ? quiet + 1 : 0;
}

// ---------------------------------------------------------------- the clock
let beat = 0, prep = 0;
function one(dt) { const t = target(), d = t - bath; bath += d * (1 - Math.exp(-dt * 3.4)); if (Math.abs(d) < 0.002) bath = t; sim.bath = bath; const busy = hands(dt); sim.step(); return busy; }
function frame(now) {
  raf = 0; if (!sim || document.hidden || !onScreen) return; const ms = Math.min(1000, now - last), m = mode(); last = now;
  if (prep > 0) { // settle out of sight, then show the finished plate once
    for (let i = 0; i < 10 && prep > 0; i++, prep--) { one(1 / 60); if (prep % 6 === 0) read(); } if (prep <= 0) { draw(); reveal(); until = now; } return next(); }
  if (paused) { place(); return; }
  if (m === 'static') { if (now < until || touches.size) { hands(1 / 60); one(1 / 60); one(1 / 60); one(1 / 60); if (++beat % 4 === 0) read(); place(); scale.column(reducedToK(bath, sub)); return next(); } draw(); return; }
  acc = Math.min(acc + ms / 1000, 2.2 / 60); let n = 0; const cap = ms > 24 && times.length > 10 ? 1 : 2, busy0 = acc;
  while (acc >= 0.9 / 60 && n < cap) { if (one(1 / 60)) until = Math.max(until, now + 1400); acc = Math.max(0, acc - 1 / 60); n++; }
  if (n) { draw(); if (!shown) reveal(); if (++beat % 6 === 0) read(); watch(ms * (busy0 ? 1 : 1), now); }
  place(); scale.column(reducedToK(bath, sub));
  if (m === 'reduced' && now > until && !touches.size && !hold.heat && !hold.cool && !keys.size) return;
  if (m === 'live' && quiet > 25 && now > until && !touches.size && !keys.size) { times.length = 0; return; }
  next();
}
const draw = () => sim.render();
const next = () => { if (!raf) raf = requestAnimationFrame(frame); };
function wake(ms = 2000) { until = Math.max(until, performance.now() + ms); quiet = 0; if (!raf && sim) { last = performance.now(); times.length = 0; next(); } }
function reveal() { shown = true; root.classList.add('live'); place(); if (!store.get('used', false)) setTimeout(() => { if (sim && !store.get('used', false) && !touches.size) { hint.hidden = false; place(); } }, mode() === 'live' ? 3800 : 200); }

let onScreen = true;
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(800); }).observe(cell);
document.addEventListener('visibilitychange', () => { sound.hush(document.hidden); if (!document.hidden) wake(800); });
let sizing = 0;
new ResizeObserver(() => { clearTimeout(sizing); sizing = setTimeout(() => { const w = cell.clientWidth, h = cell.clientHeight; if (!w || !h || (w === box.w && h === box.h && dpr === devicePixelRatio)) return; box = { w, h }; dpr = devicePixelRatio; if (sim) { sim.resize(w, h, dpr); sim.render(); place(); wake(600); } }, 120); }).observe(cell);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; sim = null; root.classList.remove('live'); root.classList.add('stills'); showStill(); });
canvas.addEventListener('webglcontextrestored', () => { root.classList.remove('stills'); shown = false; begin(); });

function begin() {
  const { gl, why } = support(canvas); if (!gl) return stills(why);
  box = { w: cell.clientWidth, h: cell.clientHeight }; dpr = devicePixelRatio;
  try { sim = new Matter(gl, tier(), sub); bath = target(); sim.bath = Math.min(bath, 3.9); sim.seed(box.w, box.h, dpr); } catch (e) { console.warn(e); return stills('This device could not start the live simulation.'); }
  sim.agit = mode() === 'live' ? 1 : 0; polar(store.get('polar', 20)); if (mode() !== 'live') prep = 330; showQuality(); wake(6000);
}
if (matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4) autoTier = 'light';
scale.k = store.get('kelvin', 200); kelvin.textContent = `${Math.round(scale.k)} K`; choose(sub.id); scale.column(scale.k); begin();
