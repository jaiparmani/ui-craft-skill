import { $, $$, Spring, clamp, h, icon, lerp, reduced, say, store, svg } from './util.js';
import { createRenderer, TIERS } from './gl.js';
import { paintInk, uncovered } from './ink.js';
import { mood, describe } from './light.js';
import { GLASS0, scale } from './apps.js';

const root = document.documentElement, IDS = ['bench', 'notes', 'sums', 'clock', 'armonica', 'guide'];
const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const DAY = { surf: lin('#e6ece2'), etch: lin('#eef3ea') }, NIGHT = { surf: lin('#132c2c'), etch: lin('#0f2625') };
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const prefersSolid = () => matchMedia('(prefers-reduced-transparency: reduce)').matches || matchMedia('(prefers-contrast: more)').matches;
const rubber = (over, dim) => (over * dim) / (dim + over * .55);
const hit = (a, b, m = 0) => a.x - m < b.x + b.w && b.x - m < a.x + a.w && a.y - m < b.y + b.h && b.y - m < a.y + a.h;

export function createDesk() {
  const saved = store.get('desk', {}), ev = {}, panes = {}, beadPress = new Map(), ripples = [];
  const state = { sun: { x: .81, alt: innerWidth < 900 ? .78 : .55, ...saved.sun }, glass: { ...GLASS0, ...saved.glass }, solid: saved.solid ?? (prefersSolid() ? 1 : .3), keys: saved.keys ?? true, solidSet: 'solid' in saved };
  let W = innerWidth, H = innerHeight, hand = false, wide = false, tab = false, cur = null, z = 1, night = state.sun.alt < 0, tier = store.get('tier', 0), raf = 0, last = 0, wake = 0, drift = 0, time = 3, sceneKey = '', busy = [], preview = null, R = null, statNext = 0;
  const sx = new Spring(0, 60, 15), sy = new Spring(0, 60, 15), sr = new Spring(44), hor = new Spring(0, 120, 22), nt = new Spring(night ? 1 : 0, 260, 32), solid = new Spring(state.solid, 200, 28);
  const ghost = { s: ['x', 'y', 'w', 'h'].map(() => new Spring(0, 420, 38)), a: new Spring(0, 300, 34), el: h('div', { id: 'ghost' }) };
  const canvas = $('#glass'), mast = $('h1'), label = $('#label'), sun = h('button', { id: 'sun', type: 'button', role: 'slider', 'aria-label': 'Sun: arrow keys rake the light', 'aria-valuemin': -90, 'aria-valuemax': 90 });
  mast.parentElement.after(sun); label.after(ghost.el);

  const desk = {
    state, on(k, f) { (ev[k] ||= []).push(f); }, emit(k, v) { ev[k]?.forEach((f) => f(v)); if (k === 'status') paintStatus(); },
    open, fold, tidy, toast, save, setSun, setSolid, glassChanged() { save(); emitStatus(); kick(); }, press(el, v) { beadPress.set(el, v); kick(); }, tap(el) { desk.press(el, 1); el.classList.add('down'); setTimeout(() => { desk.press(el, 0); el.classList.remove('down'); }, 110); },
    ripple(fx, amp) { ripple(fx * W, null, amp); },
  };
  const emitStatus = () => desk.emit('status');
  function save() { clearTimeout(save.t); save.t = setTimeout(flush, 120); }
  function flush() { const p = {}; for (const id in panes) { const q = panes[id]; p[id] = { ...q.free, W, H, snap: q.snap, folded: q.folded, z: q.z }; } store.set('desk', { sun: state.sun, glass: state.glass, ...(state.solidSet ? { solid: state.solid } : {}), keys: state.keys, panes: hand ? saved.panes || store.get('desk', {}).panes : p }); }
  addEventListener('pagehide', flush);

  // ------------------------------------------------------------ light
  const alt2y = (a) => { const H0 = horizon(), lo = lowest(); return a >= 0 ? H0 - a * (H0 - skyTop()) : H0 - a * (lo - H0); };
  const y2alt = (y) => { const H0 = horizon(), lo = lowest(); return clamp(y <= H0 ? (H0 - y) / (H0 - skyTop()) : (H0 - y) / (lo - H0), -1, 1); };
  const skyTop = () => (!hand ? 74 : wide || cur ? 30 : Math.min(horizon() - 30, label.offsetTop + label.offsetHeight + 44));
  const horizon = () => (!hand ? H * .62 : wide ? H * .56 : cur ? paneRect().y * .66 : Math.round(deckTop() * .8));
  const lowest = () => (!hand ? H - 128 : wide ? H - 112 : (cur ? paneRect().y : deckTop()) - 26);
  function setSun(x, alt, { live = false } = {}) {
    state.sun.x = clamp(x, 0, 1); state.sun.alt = clamp(alt, -1, 1); const X = sunX(), Y = alt2y(state.sun.alt);
    if (live) { sx.set(X); sy.set(Y); } else { sx.to(X); sy.to(Y); }
    const was = night; if (night && state.sun.alt > .015) night = false; else if (!night && state.sun.alt < -.015) night = true; // a small dead band, so it cannot flicker on the line
    if (was !== night) { root.classList.toggle('night', night); $('meta[name=theme-color]').content = night ? '#0c2425' : '#dbe6dc'; nt.to(night ? 1 : 0); ripple(X, horizon() + 8, 4); navigator.vibrate?.(12); say(night ? 'Night' : 'Day'); dirtyInk(); setTimeout(dirtyInk, 270); }
    sun.setAttribute('aria-valuenow', Math.round(state.sun.alt * 90)); sun.setAttribute('aria-valuetext', `${describe(state.sun.alt)}, ${Math.round(state.sun.x * 100)}% across`);
    lightWord.textContent = describe(state.sun.alt); desk.emit('sun'); save(); kick();
  }
  const sunX = () => { const [a, b] = sunSpan(); return a + state.sun.x * (b - a); }, sunSpan = () => (wide ? [30, W * .5 - 30] : [40, W - 40]);
  function drag(e, el, { move, end }) { // shared pointer drag with velocity from the last 80 ms
    el.setPointerCapture?.(e.pointerId); const x0 = e.clientX, y0 = e.clientY, q = [[e.timeStamp, x0, y0]]; let done = false;
    const mv = (n) => { if (n.pointerId !== e.pointerId) return; q.push([n.timeStamp, n.clientX, n.clientY]); while (q.length > 2 && n.timeStamp - q[0][0] > 80) q.shift(); move(n.clientX - x0, n.clientY - y0, n); };
    const stop = (cancel) => (n) => { if (done || (n && n.pointerId != null && n.pointerId !== e.pointerId)) return; done = true; el.removeEventListener('pointermove', mv); removeEventListener('keydown', esc, true); const a = q[0], b = q.at(-1), dt = Math.max(1, b[0] - a[0]) / 1000, idle = n && n.timeStamp - b[0] > 90; end({ dx: b[1] - x0, dy: b[2] - y0, vx: idle ? 0 : (b[1] - a[1]) / dt, vy: idle ? 0 : (b[2] - a[2]) / dt, cancel }); };
    const up = stop(false), bad = stop(true), esc = (k) => { if (k.key === 'Escape') { k.stopPropagation(); bad(); } };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', bad, { once: true }); addEventListener('keydown', esc, true);
  }
  sun.addEventListener('pointerdown', (e) => { const X = sx.x, Y = sy.x, from = { ...state.sun }; drag(e, sun, { move(dx, dy) { const [a, b] = sunSpan(); setSun((X + dx - a) / (b - a), y2alt(Y + dy), { live: true }); }, end({ vx, vy, cancel }) { if (cancel) return setSun(from.x, from.alt); const [a, b] = sunSpan(); setSun((sx.x + vx * .12 - a) / (b - a), y2alt(sy.x + vy * .12)); say(sun.getAttribute('aria-valuetext')); } }); });
  sun.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06], PageUp: [0, .25], PageDown: [0, -.25] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); setSun(state.sun.x + d[0], state.sun.alt + d[1]); });
  const lights = [['High sun', .69, .85], ['Low sun', .69, .26], ['Dusk', .69, -.3], ['Night', .69, -.72]];
  const nextLight = () => { const a = state.sun.alt, i = a > .5 ? 1 : a > 0 ? 2 : a > -.5 ? 3 : 0; setSun(lights[i][1], lights[i][2]); say(lights[i][0]); };
  function setSolid(v, set = true) { state.solid = v; if (set) state.solidSet = true; solid.to(v); root.style.setProperty('--solid', v); solidScale.set(v); desk.emit('solid'); save(); kick(); }
  function ripple(x, y, amp) { if (reduced() || !R) return; ripples.push({ x, y: Math.max(y ?? 0, hor.x + 26), radius: 6, amp }); if (ripples.length > 8) ripples.shift(); kick(); }

  // ------------------------------------------------------------ rod
  const words = {}, lightWord = h('span', { text: describe(state.sun.alt) });
  const solidScale = scale({ label: 'Clear to solid', min: 0, max: 1, step: .01, value: state.solid, ticks: 16, text: (v) => (v < .15 ? 'Clear' : v > .85 ? 'Solid' : Math.round(v * 100) + '%'), oninput: (v) => setSolid(v) });
  const btnWord = (id, text, fn, extra = {}) => h('button', { type: 'button', class: 'word', id, onclick: fn, ...extra }, text);
  const findB = btnWord('find-b', 'Find', () => toggleFind()), lightB = btnWord('light-b', lightWord, nextLight, { 'aria-describedby': 'light-d' });
  const prevB = btnWord('prev-b', icon('M12 4l-6 6 6 6'), () => step(-1), { 'aria-label': 'Previous pane' }), allB = btnWord('all-b', 'All panes', () => toDeck()), nextB = btnWord('next-b', icon('M8 4l6 6-6 6'), () => step(1), { 'aria-label': 'Next pane' });
  const hour = h('span', { id: 'hour' }), solidEl = h('div', { id: 'solid' }, h('span', { 'aria-hidden': 'true', text: 'Clear' }), solidScale.el, h('span', { 'aria-hidden': 'true', text: 'Solid' })), solidB = btnWord('solid-b', 'Solid', () => { setSolid(state.solid > .7 ? .3 : 1); say(state.solid > .7 ? 'Solid panes' : 'Clear panes'); });
  const rodEtch = h('div', { class: 'etch' }), rod = h('nav', { id: 'rod', 'aria-label': 'Panes' }, rodEtch), sepA = h('span', { class: 'sep' }), push = h('span', { class: 'push' });
  document.body.append(rod, h('span', { id: 'light-d', class: 'sr', text: 'Moves the sun on' }));
  const deckEl = h('ul', { id: 'deck' }), plates = {}; label.after(deckEl);
  const clockWord = () => { hour.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }; clockWord(); setInterval(() => { if (!document.hidden) clockWord(); }, 5000);

  // ------------------------------------------------------------ panes
  const TOOLS = { place: 'M3.5 4.5h13v11h-13zM10 4.5v11M3.5 10H10', fold: 'M4 15.5h12M10 3.5v8M6.5 8.5L10 12l3.5-3.5' };
  desk.add = (id, app) => {
    const spec = app(desk), p = panes[id] = { id, ...spec, folded: true, snap: null, z: 0, free: {}, ink: null, inkDirty: true, geo: null, geoDirty: true, x: new Spring(0, 340, 33), y: new Spring(0, 340, 33), w: new Spring(spec.size[0], 340, 36), h: new Spring(spec.size[1], 340, 36), f: new Spring(1, 230, 28), lift: new Spring(28, 300, 26), pull: null };
    const lines = svg('svg', { preserveAspectRatio: 'none', viewBox: '0 0 10 5', 'aria-hidden': 'true' }); for (let i = 0; i < 5; i++) lines.append(svg('line', { x1: 0, x2: 10, y1: i + .5, y2: i + .5, 'vector-effect': 'non-scaling-stroke' }));
    p.grip = h('button', { type: 'button', class: 'grip', 'aria-label': `Move ${p.title}: arrows move, Shift and arrows resize` }, lines);
    const placeB = h('button', { type: 'button', class: 'tool', 'aria-label': `Place ${p.title}`, 'aria-expanded': 'false', onclick: () => places(p, placeB) }, icon(TOOLS.place)), foldB = h('button', { type: 'button', class: 'tool', 'aria-label': `Fold ${p.title}`, onclick: () => fold(id) }, icon(TOOLS.fold));
    p.bar = h('div', { class: 'bar' }, h('h2', { id: id + '-t', text: p.title }), p.grip, placeB, foldB);
    p.el = h('section', { class: 'pane away', id, 'aria-labelledby': id + '-t' }, h('div', { class: 'etch' }, p.bar, ...p.nodes), ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].map((e) => h('div', { class: 'edge', 'data-e': e })));
    $('#desk').append(p.el);
    p.el.addEventListener('pointerdown', () => focus(id), true); p.el.addEventListener('focusin', () => focus(id));
    p.bar.addEventListener('pointerdown', (e) => { if (hand || e.button || e.target.closest('.tool')) return; grab(p, e); });
    for (const n of $$('.edge', p.el)) n.addEventListener('pointerdown', (e) => { if (!hand && !e.button) stretch(p, e, n); });
    p.grip.addEventListener('keydown', (e) => nudge(p, e));
    for (const b of $$('[data-bead]', p.el)) if (b.dataset.bead === 'key') { b.addEventListener('pointerdown', () => desk.press(b, 1)); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => desk.press(b, 0)); }
    new MutationObserver((m) => { if (m.every((x) => (x.target.nodeType === 3 ? x.target.parentElement : x.target)?.closest('[data-quiet]'))) return; p.inkDirty = true; if (m.some((x) => x.type === 'childList')) p.geoDirty = true; if (!p.folded) kick(false); }).observe(p.el.firstChild, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current', 'transform', 'd', 'style', 'class'] });
    p.el.addEventListener('input', () => { p.inkDirty = true; kick(); }); p.el.addEventListener('scroll', () => { p.inkDirty = true; kick(); }, true);
    words[id] = btnWord('w-' + id, p.title, () => { if (p.folded || p.id !== top()?.id) open(id); else fold(id); }, { 'aria-expanded': 'false', 'aria-controls': id });
    plates[id] = h('button', { type: 'button', class: 'plate-b', id: 'p-' + id, onclick: () => open(id) }, h('span', { class: 'e' }, h('span', { text: p.title }), h('span', { text: '' }))); deckEl.append(h('li', {}, plates[id]));
  };
  function paintStatus() { for (const id in plates) { const s = $('.e span:last-child', plates[id]), t = panes[id].status(); if (s.textContent !== t) { s.textContent = t; plates[id].inkDirty = true; if (hand && !cur) kick(false); } } }
  const list = () => Object.values(panes).sort((a, b) => a.z - b.z), top = () => list().filter((p) => !p.folded).at(-1);
  const area = () => ({ x: 14, y: 14, w: W - 28, h: H - 14 - 98 });
  function snapRect(k) { const a = area(), g = 8, hw = (a.w - g) / 2, hh = (a.h - g) / 2, L = a.x, T = a.y, X2 = a.x + hw + g, Y2 = a.y + hh + g; return { left: { x: L, y: T, w: hw, h: a.h }, right: { x: X2, y: T, w: hw, h: a.h }, full: a, tl: { x: L, y: T, w: hw, h: hh }, tr: { x: X2, y: T, w: hw, h: hh }, bl: { x: L, y: Y2, w: hw, h: hh }, br: { x: X2, y: Y2, w: hw, h: hh } }[k]; }
  const SNAP = { left: 'left half', right: 'right half', full: 'whole desk', tl: 'top left', tr: 'top right', bl: 'bottom left', br: 'bottom right' };
  const rectOf = (p) => ({ x: p.x.t, y: p.y.t, w: p.w.t, h: p.h.t });
  function fit(p, r) { const a = area(), w = clamp(r.w, Math.min(p.min[0], a.w), a.w), hh = clamp(r.h, Math.min(p.min[1], a.h), a.h); return { w, h: hh, x: clamp(r.x, 96 - w, W - 96), y: clamp(r.y, 6, H - 98 - 60) }; }
  function to(p, r, v = {}, now = false) { for (const k of ['x', 'y', 'w', 'h']) now ? p[k].set(r[k]) : p[k].to(r[k], v[k] ?? undefined); kick(); }
  function snap(p, k, quiet) { if (!p.snap) p.free = rectOf(p); p.snap = k; const r = snapRect(k); to(p, r); if (!quiet) say(`${p.title}: ${SNAP[k]}`); save(); }
  function restore(p) { p.snap = null; to(p, fit(p, p.free)); say(`${p.title} restored`); save(); }
  function focus(id) { const p = panes[id]; if (p.z !== z || top() !== p) { p.z = ++z; order(); save(); } }
  function order() { list().forEach((p, i) => { p.el.style.zIndex = 5 + i; }); const t = top(); for (const id in words) { words[id].classList.toggle('on', panes[id] === t); words[id].setAttribute('aria-expanded', String(!panes[id].folded)); } kick(); }
  function open(id, { quiet = false } = {}) {
    const p = panes[id]; closeFind(false);
    if (hand) { if (cur === id) return; if (cur) return slide(id, IDS.indexOf(id) > IDS.indexOf(cur) ? 1 : -1); cur = id; p.folded = false; to(p, paneRect(), {}, true); p.f.set(1); p.f.to(0); p.z = ++z; root.classList.remove('deck-off'); place(); order(); show(p); if (!quiet) { say(p.title); const t = $('h2', p.el); t.tabIndex = -1; t.focus({ preventScroll: true }); } return; }
    p.folded = false; p.f.to(0); show(p); focus(id); order(); if (!quiet) { p.grip.focus({ preventScroll: true, focusVisible: false }); say(`${p.title} open`); } save();
  }
  function show(p) { p.el.classList.remove('away'); p.geoDirty = p.inkDirty = true; kick(); }
  function fold(id) { const p = panes[id]; if (p.folded) return; if (hand) return toDeck(); p.folded = true; p.f.to(1); onFold(p); order(); say(`${p.title} folded`); if (p.el.contains(document.activeElement)) words[id].focus({ preventScroll: true }); save(); }
  const onFold = (p) => { if (typeof p.onfold === 'function') p.onfold(); };
  function grab(p, e) {
    focus(p.id); const r0 = rectOf(p), was = p.snap; let ox = p.x.x, oy = p.y.x, lifted = false, zone = null;
    drag(e, p.bar, {
      move(dx, dy, n) {
        if (!lifted) { if (Math.hypot(dx, dy) < 4) return; lifted = true; p.lift.to(78); if (p.snap) { const f = fit(p, p.free), k = (n.clientX - p.x.x) / p.w.x; ox = n.clientX - dx - f.w * k; p.w.to(f.w); p.h.to(f.h); p.snap = null; } }
        let x = ox + dx, y = oy + dy; const loX = 96 - p.w.t, hiX = W - 96, hiY = H - 158;
        if (x < loX) x = loX - rubber(loX - x, 200); if (x > hiX) x = hiX + rubber(x - hiX, 200); if (y < 6) y = 6 - rubber(6 - y, 160); if (y > hiY) y = hiY + rubber(y - hiY, 160);
        p.x.set(x); p.y.set(y); const nz = zoneAt(n.clientX, n.clientY); if (nz !== zone) { zone = nz; showGhost(p, zone); } kick();
      },
      end({ vx, vy, cancel }) {
        p.lift.to(28); hideGhost(); if (!lifted) return;
        if (cancel) { p.snap = was; to(p, r0); return say('Move cancelled'); }
        if (!zone && Math.abs(vx) > 2200 && Math.abs(vx) > Math.abs(vy) * 1.6) zone = vx < 0 ? 'left' : 'right'; // a hard throw at a side docks there
        if (zone) { p.free = was ? p.free : { ...r0 }; const keep = p.free; snap(p, zone); p.free = keep; p.x.v = vx * .4; p.y.v = vy * .4; } else { const r = fit(p, { x: p.x.x + vx * .11, y: p.y.x + vy * .11, w: p.w.t, h: p.h.t }); to(p, r, { x: vx, y: vy }); p.free = r; ripple(r.x + r.w / 2, r.y + r.h, 1.4 + Math.min(2, Math.hypot(vx, vy) / 900)); }
        save();
      },
    });
  }
  const zoneAt = (x, y) => { const e = 26, L = x < e, Rr = x > W - e, T = y < 14; if (L) return y < H * .28 ? 'tl' : y > H * .68 ? 'bl' : 'left'; if (Rr) return y < H * .28 ? 'tr' : y > H * .68 ? 'br' : 'right'; return T ? 'full' : null; };
  function showGhost(p, k) { if (!k) return hideGhost(); const r = snapRect(k), q = [r.x, r.y, r.w, r.h]; if (ghost.a.x < .05) ghost.s.forEach((s, i) => s.set([p.x.x, p.y.x, p.w.x, p.h.x][i])); ghost.s.forEach((s, i) => s.to(q[i])); ghost.a.to(1); preview = k; navigator.vibrate?.(8); }
  function hideGhost() { ghost.a.to(0); preview = null; kick(); }
  function stretch(p, e, n) {
    e.preventDefault(); e.stopPropagation(); focus(p.id); const d = n.dataset.e, r0 = rectOf(p), a = area(); p.snap = null;
    const calc = (dx, dy) => { const r = { ...r0 }; if (d.includes('e')) r.w = clamp(r0.w + dx, p.min[0], a.w); if (d.includes('s')) r.h = clamp(r0.h + dy, p.min[1], H - r0.y - 60); if (d.includes('w')) { r.w = clamp(r0.w - dx, p.min[0], a.w); r.x = r0.x + r0.w - r.w; } if (d.includes('n')) { r.h = clamp(r0.h - dy, p.min[1], r0.y + r0.h - 6); r.y = r0.y + r0.h - r.h; } return r; };
    drag(e, n, { move(dx, dy) { to(p, calc(dx, dy), {}, true); }, end({ dx, dy, cancel }) { const r = cancel ? r0 : calc(dx, dy); to(p, r, {}, cancel ? false : true); p.free = r; say(`${p.title} ${Math.round(r.w)} by ${Math.round(r.h)}`); save(); } });
  }
  function nudge(p, e) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.altKey || e.metaKey || e.ctrlKey || hand) return; e.preventDefault(); e.stopPropagation(); const r = rectOf(p), k = 24; if (e.shiftKey) { r.w += d[0] * k; r.h += d[1] * k; } else { r.x += d[0] * k; r.y += d[1] * k; } p.snap = null; const f = fit(p, r); to(p, f); p.free = f; save(); say(e.shiftKey ? `${Math.round(f.w)} by ${Math.round(f.h)}` : `${Math.round(f.x)}, ${Math.round(f.y)}`); }
  let menu = null; function closePlaces(refocus) { if (!menu) return; const { el, b } = menu; menu = null; el.remove(); b.setAttribute('aria-expanded', 'false'); if (refocus) b.focus(); }
  function places(p, b) {
    if (menu) { const same = menu.b === b; closePlaces(); if (same) return; }
    const shapes = { left: [3, 4, 7, 12], right: [10, 4, 7, 12], full: [3, 4, 14, 12], restore: [6, 6, 8, 8], tl: [3, 4, 7, 6], tr: [10, 4, 7, 6], bl: [3, 10, 7, 6], br: [10, 10, 7, 6] };
    const el = h('div', { class: 'places', role: 'group', 'aria-label': 'Place pane' }, Object.entries(shapes).map(([k, s]) => h('button', { type: 'button', 'aria-label': k === 'restore' ? 'Restore' : SNAP[k][0].toUpperCase() + SNAP[k].slice(1), 'data-snap': k, onclick() { closePlaces(true); k === 'restore' ? restore(p) : snap(p, k); } }, svg('svg', { viewBox: '0 0 20 20', width: 26, height: 26, 'aria-hidden': 'true' }, svg('rect', { x: 3, y: 4, width: 14, height: 12, fill: 'none', stroke: 'currentColor' }), svg('rect', { x: s[0], y: s[1], width: s[2], height: s[3], fill: 'currentColor' })))));
    p.el.append(el); menu = { el, b, p }; b.setAttribute('aria-expanded', 'true'); $('button', el).focus();
  }
  addEventListener('pointerdown', (e) => { if (menu && !menu.el.contains(e.target) && !menu.b.contains(e.target)) closePlaces(); if (find && !find.contains(e.target) && !findB.contains(e.target)) closeFind(false); }, true);
  function defaults() {
    const a = area(), big = W >= 1900, k = clamp(H / 900, .8, 1.25), out = {}, u = (id, x, y, w, hh) => { out[id] = fit(panes[id], { x, y, w, h: hh }); };
    if (big) { const m = W / 2; u('notes', W * .05, H * .47, 560, 400 * k); u('armonica', W * .23, H * .55, 620, 360 * k); u('bench', m - 190, H * .12, 400, Math.min(660, a.h)); u('sums', W * .665, H * .4, 330, 480); u('clock', W * .82, H * .46, 350, 430); u('guide', W * .6, H * .1, 480, 600); }
    else { u('notes', W * .055, H * .52, Math.min(500, W * .38), Math.min(350, H * .36)); u('bench', W * .405, H * .055 + 4, 372, Math.min(700, a.h - 24)); u('clock', W * .72, H * .42, 330, Math.min(420, H * .58 - 118)); u('sums', W * .66, H * .3, 310, 470); u('armonica', W * .2, H * .38, 560, 340); u('guide', W * .3, H * .08, 480, Math.min(600, a.h - 20)); }
    return { rects: out, open: big ? ['notes', 'armonica', 'sums', 'clock', 'bench'] : W < 1180 ? ['notes', 'bench'] : ['notes', 'clock', 'bench'] };
  }
  function tidy() { if (hand) return toDeck(); const d = defaults(); for (const id of IDS) { const p = panes[id], on = d.open.includes(id); p.snap = null; p.free = d.rects[id]; to(p, d.rects[id]); if (on) { p.folded = false; p.f.to(0); show(p); p.z = ++z; } else if (!p.folded) { p.folded = true; p.f.to(1); onFold(p); } } order(); save(); say('Panes tidied'); }

  // ------------------------------------------------------------ handheld: one pane, a deck of plates, a rod to swipe
  const pad = () => (tab ? 28 : 12);
  const paneRect = () => (wide ? { x: W * .5, y: 10, w: W * .5 - 12, h: H - 20 } : (() => { const y = Math.round(clamp(H * .18, 88, 210)); return { x: pad(), y, w: W - pad() * 2, h: H - y - 98 }; })());
  const deckCell = () => (wide ? { n: 1, h: (H - 20 - 25) / 6, g: 5 } : { n: 2, h: clamp(H * .108, 66, tab ? 128 : 96), g: 8 });
  const deckTop = () => { const c = deckCell(); return wide ? 10 : H - 98 - 3 * c.h - 2 * c.g; };
  function plateRect(id) { const c = deckCell(), i = IDS.indexOf(id), x0 = wide ? W * .5 : pad(), w0 = wide ? W * .5 - 12 : W - pad() * 2, w = (w0 - c.g * (c.n - 1)) / c.n; return { x: x0 + (i % c.n) * (w + c.g), y: deckTop() + Math.floor(i / c.n) * (c.h + c.g), w, h: c.h }; }
  function toDeck() { if (!cur) return; const p = panes[cur]; cur = null; p.folded = true; p.f.to(1); onFold(p); place(); say('All panes'); plates[p.id].focus({ preventScroll: true }); emitStatus(); }
  function step(d) { slide(IDS[(IDS.indexOf(cur) + d + 6) % 6], d); }
  function slide(id, d, v = 0) { const a = panes[cur], b = panes[id], r = paneRect(), off = W + 30; cur = id; a.x.to(-d * off, v); a.leaving = true; b.leaving = false; if (b.folded || Math.abs(b.x.x) > 1e4 || b.el.classList.contains('away')) { to(b, r, {}, true); b.x.set(a.x.x + d * off); } b.folded = false; b.f.set(0); b.x.to(r.x, v); b.z = ++z; show(b); onFold(a); place(); order(); say(b.title); }
  rod.addEventListener('pointerdown', (e) => {
    if (!hand || !cur || e.target.closest('input')) return; const p = panes[cur], r = paneRect(); let ax = null; const id0 = cur;
    let nb = null, side = 0; const off = W + 30, follow = (dx) => { // the neighbour rides in beside the finger
      p.x.set(r.x + clamp(dx * 1.15, -off, off)); const d = dx < 0 ? 1 : -1; if (d !== side) { if (nb) nb.el.classList.add('away'); side = d; nb = panes[IDS[(IDS.indexOf(id0) + d + 6) % 6]]; to(nb, r, {}, true); nb.f.set(0); nb.leaving = false; show(nb); order(); } nb.x.set(p.x.x + d * off); };
    const home = () => { p.x.to(r.x); p.f.to(0); if (nb) { nb.x.to(r.x + side * off); nb.leaving = true; } };
    const mv = (n) => { const dx = n.clientX - e.clientX, dy = n.clientY - e.clientY; if (!ax) { if (Math.hypot(dx, dy) < 10) return; ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; rod.setPointerCapture(e.pointerId); rod.addEventListener('click', (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true }); } if (ax === 'x') follow(dx); else p.f.set(clamp(-dy / 340, 0, .92)); kick(); mv.d = [dx, dy, n.timeStamp]; };
    const up = (n) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!ax || cur !== id0) return; const [dx, dy] = mv.d, fast = (n.timeStamp - e.timeStamp) < 260; if (n.type === 'pointercancel') home(); else if (ax === 'x') { if (Math.abs(dx) > (fast ? 36 : W * .26)) step(dx < 0 ? 1 : -1); else home(); } else if (-dy > (fast ? 36 : 110)) toDeck(); else p.f.to(0); kick(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  function place() { // arrange the shell for the current mode
    root.classList.toggle('hand', hand); root.classList.toggle('wide', wide); root.classList.toggle('tab', tab); root.classList.toggle('deck-off', !hand || !!cur); deckEl.hidden = !hand; if (hand) deckEl.inert = !!cur;
    const kids = hand ? (cur ? [prevB, allB, nextB] : [findB, lightB, solidB]) : [findB, sepA, ...IDS.map((i) => words[i]), push, lightB, ...(W > 1080 ? [solidEl] : [solidB]), hour];
    if (kids.length !== rodEtch.children.length || kids.some((k, i) => rodEtch.children[i] !== k)) { const f = document.activeElement; rodEtch.replaceChildren(...kids); if (kids.includes(f)) f.focus({ preventScroll: true }); }
    if (hand) for (const id of IDS) { const r = plateRect(id), s = plates[id].style; s.width = r.w + 'px'; s.height = r.h + 'px'; s.transform = `translate(${r.x}px,${r.y}px)`; plates[id].inkDirty = true; }
    hor.to(horizon()); sr.to(!hand ? 44 : cur && !wide ? 20 : 30); setSun(state.sun.x, state.sun.alt); geoAll(); kick();
  }
  function geoAll() { for (const id in panes) panes[id].geoDirty = panes[id].inkDirty = true; shell = null; label.inkDirty = mast.inkDirty = true; }
  function dirtyInk() { for (const id in panes) { panes[id].inkDirty = true; plates[id].inkDirty = true; } label.inkDirty = mast.inkDirty = true; kick(); }
  function resize(first) {
    const was = hand; W = innerWidth; H = innerHeight; wide = H < 560; hand = W < 900 || wide; tab = hand && !wide && W >= 600;
    if (hand) { if (!first && !was) { flush(); } if (first || !was) { for (const id of IDS) { panes[id].folded = true; panes[id].f.set(1); panes[id].el.classList.add('away'); panes[id].snap = null; } cur = null; const c = first && store.get('hand', null); if (c && panes[c]) { cur = c; panes[c].folded = false; panes[c].f.set(0); show(panes[c]); } } if (cur) to(panes[cur], paneRect(), {}, true); }
    else {
      const d = defaults(), sp = store.get('desk', {}).panes; cur = null;
      if (first || was) for (const id of IDS) { const p = panes[id], s = sp?.[id]; p.leaving = false; p.snap = s?.snap || null; p.free = fit(p, s && Number.isFinite(s.x) ? { x: s.W ? s.x * (s.x > s.W / 2 ? W / s.W : 1) : s.x, y: s.y, w: s.w, h: s.h } : d.rects[id]); p.folded = s ? s.folded : !d.open.includes(id); p.z = s ? s.z : d.open.indexOf(id) + 1; p.f.set(p.folded ? 1 : 0); to(p, p.snap ? snapRect(p.snap) : p.free, {}, true); p.folded ? p.el.classList.add('away') : show(p); }
      else for (const id of IDS) { const p = panes[id]; to(p, p.snap ? snapRect(p.snap) : fit(p, rectOf(p)), {}, true); }
      z = Math.max(1, ...IDS.map((i) => panes[i].z)); if (!store.get('desk', {}).panes) for (const id of IDS) if (!sp && !d.open.includes(id)) panes[id].free = d.rects[id];
    }
    place(); hor.set(horizon()); sx.set(sunX()); sy.set(alt2y(state.sun.alt)); sr.set(sr.t); order(); size();
  }
  function size() { if (!R) return; const cap = Math.sqrt(9e6 / (W * H)); R.resize(W, H, Math.min(devicePixelRatio || 1, TIERS[tier].dpr, cap)); sceneKey = ''; kick(); }

  // ------------------------------------------------------------ find
  let find = null, back = null;
  function commands() { const run = (name, kind, f) => ({ name, kind, run: f }); return [...IDS.map((id) => run(panes[id].title, panes[id].status(), () => open(id))), ...lights.map(([n, x, a]) => run(n, 'Light', () => setSun(x, a))), run('Clear glass', 'Glass', () => setSolid(.05)), run('Solid panes', 'Glass', () => setSolid(1)), ...(hand ? [] : [run('Tidy panes', 'Desk', tidy), ...Object.entries(SNAP).map(([k, n]) => run(`Place ${n}`, top()?.title || 'Pane', () => top() && snap(top(), k)))]), ...panes.notes.find()]; }
  function toggleFind() { find ? closeFind(true) : openFind(); }
  function openFind() {
    back = document.activeElement; const input = h('input', { type: 'text', role: 'combobox', 'aria-label': 'Find panes, notes, light and sums', 'aria-expanded': 'true', 'aria-controls': 'found', 'aria-autocomplete': 'list', placeholder: 'Find, or type a sum', autocomplete: 'off', spellcheck: 'false' }), ul = h('ul', { id: 'found', role: 'listbox', 'aria-label': 'Results' }); let res = [], at = 0;
    find = h('div', { id: 'find', class: 'pane', role: 'dialog', 'aria-label': 'Find' }, h('div', { class: 'etch' }, input, ul)); rod.before(find);
    const go = (i) => { const r = res[i]; if (!r) return; closeFind(true); r.run(); };
    const mark = () => { [...ul.children].forEach((l, i) => l.setAttribute('aria-selected', String(i === at))); input.setAttribute('aria-activedescendant', res.length ? 'f' + at : ''); ul.children[at]?.scrollIntoView({ block: 'nearest' }); findInk(); };
    const draw = async () => {
      const q = input.value.trim().toLowerCase(), all = commands(); res = q ? all.filter((c) => (c.name + ' ' + c.kind + ' ' + (c.text || '')).toLowerCase().includes(q)).sort((a, b) => b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) : all.slice(0, 6);
      if (/^[\d(.][\d\s().+*/x×÷−%-]*[+*/x×÷−%-][\d\s().+*/x×÷−%-]*$/.test(q)) { const { calc, fmt } = await import('./apps.js'); try { const v = fmt(calc(q.replace(/x/g, '*'))); if (v != null) res.unshift({ name: v, kind: 'Copy result', run() { navigator.clipboard?.writeText(v).then(() => toast(`Copied ${v}`), () => toast(v)); } }); } catch { /* still typing */ } }
      at = 0; ul.replaceChildren(...(res.length ? res.map((r, i) => h('li', { role: 'option', id: 'f' + i, onpointermove() { if (at !== i) { at = i; mark(); } }, onclick: () => go(i) }, h('span', { text: r.name }), h('span', { text: r.kind }))) : [h('li', { class: 'none', role: 'option', 'aria-disabled': 'true', text: 'Nothing by that name' })])); mark();
    };
    input.addEventListener('input', draw); input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (res.length) at = (at + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % res.length; mark(); } else if (e.key === 'Enter') { e.preventDefault(); go(at); } else if (e.key === 'Tab') { e.preventDefault(); } else if (e.key === 'Escape') { e.stopPropagation(); closeFind(true); } });
    findB.setAttribute('aria-expanded', 'true'); draw(); input.focus(); kick();
  }
  const findInk = () => kick();
  function closeFind(refocus) { if (!find) return; find.remove(); find = null; findB.setAttribute('aria-expanded', 'false'); if (refocus) (back?.isConnected && back !== document.body ? back : findB).focus({ preventScroll: true }); kick(); }
  let toastT; function toast(msg, act, fn) { $('#toast')?.remove(); const t = h('div', { id: 'toast' }, h('span', { text: msg }), act ? h('button', { type: 'button', class: 'btn', text: act, onclick() { t.remove(); fn(); } }) : null); document.body.append(t); say(act ? `${msg}. ${act} is available` : msg); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), act ? 9000 : 3000); }

  // ------------------------------------------------------------ keys
  addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return toggleFind(); }
    if (e.key === 'Escape') { if (menu) closePlaces(true); else if (find) closeFind(true); else if (hand && cur) toDeck(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || !state.keys || e.target.closest('textarea, input:not([type=range]), .places')) return;
    const p = hand ? cur && panes[cur] : top();
    if (e.key === '/' && p?.id !== 'sums') { e.preventDefault(); return openFind(); }
    if (p?.key?.(e)) { e.preventDefault(); return; }
    const k = e.key.toLowerCase();
    if (/^[1-6]$/.test(k)) open(IDS[k - 1]); else if (hand) return; else if (k === '`') { const o = list().filter((q) => !q.folded); if (o.length > 1) { o[0].z = ++z; order(); o[0].grip.focus({ preventScroll: true }); say(o[0].title); save(); } }
    else if (!p) return; else if (k === '[' || k === ']') { const c = k === '[' ? ['left', 'tl', 'bl'] : ['right', 'tr', 'br']; snap(p, c[(c.indexOf(p.snap) + 1) % 3]); } else if (k === 'z') p.snap === 'full' ? restore(p) : snap(p, 'full'); else if (k === 'm') fold(p.id); else return; e.preventDefault();
  });

  // ------------------------------------------------------------ geometry for the glass, read from the DOM
  const rel = (n, o) => { const r = n.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, r: Math.min(rad(getComputedStyle(n).borderTopLeftRadius, r.width), r.width / 2, r.height / 2) }; }, rad = (v, w) => (v.endsWith('%') ? parseFloat(v) / 100 * w : parseFloat(v) || 0);
  function measure(el) {
    const t = el.style.transform; el.style.transform = 'none'; const o = el.getBoundingClientRect(), e = $('.etch, .e', el), c = $('[data-clear]', el);
    const beads = $$('[data-bead]', el).map((n) => { const k = n.dataset.bead, r = rel(n, o), i = $('.e', n), s = Math.min(1, r.h / 50); const et = i && (() => { const q = rel(i, o); return { x: q.x - r.x, y: q.y - r.y, w: q.w, h: q.h, r: q.r }; })();
      return { el: n, ...r, etch: et, ...(k === 'lens' ? { r: r.w / 2, bevel: r.w / 2, depth: 30, lens: 1, lift: 12, gap: 52 } : k === 'dial' ? { r: r.w / 2, bevel: 20, depth: 20, round: .75, lift: 14, gap: 16 } : k === 'bar' ? { r: 8, bevel: 9, depth: 13, lift: 13, gap: 20 } : { r: 7, bevel: 9 * s, depth: 12 * s, lift: 9, gap: 11 }) }; });
    const geo = { w: o.width, h: o.height, etch: e && rel(e, o), hole: c && rel(c, o), beads }; el.style.transform = t; return geo;
  }
  let shell = null;
  const box = (el, geo, o) => { const r = el.getBoundingClientRect(); return { el, id: el.id || el.tagName, x: r.left, y: r.top, w: r.width, h: r.height, ...geo, ...o }; };
  function shellGeo() { shell = { mast: { ...box(mast, {}, { bare: true }) }, label: getComputedStyle(label).visibility === 'hidden' ? null : box(label, measure(label), { r: 10, bevel: hand ? 9 : 11, depth: 12, lift: 18, gap: 12 }), rod: box(rod, measure(rod), { r: 36, bevel: 36, depth: 14, round: 1, lift: 20, gap: 6, mag: 0 }), plates: hand ? IDS.map((id) => { const r = plateRect(id); return { el: plates[id], id: 'p-' + id, ...r, etch: measure(plates[id]).etch, r: 10, bevel: 11, depth: 14, lift: 20, gap: 16, plate: id }; }) : [] }; }
  const paneSpec = () => (hand ? { bevel: 12, depth: 13 } : { bevel: 16, depth: 16 });

  // ------------------------------------------------------------ frame
  function kick(user = true) { if (user) wake = performance.now(); if (!raf && !document.hidden) { raf = requestAnimationFrame(frame); } }
  function frame(t) {
    raf = 0; const gapMs = t - last, dt = clamp(gapMs / 1000, .001, .034); const running = gapMs < 120; last = t; let on = false;
    for (const s of [sx, sy, sr, hor, nt, solid, ghost.a, ...ghost.s]) on = s.step(dt) || on;
    for (const p of Object.values(panes)) { for (const s of [p.x, p.y, p.w, p.h, p.f, p.lift]) on = s.step(dt) || on; if (p.f.x > .995 && p.f.t === 1) p.el.classList.add('away'); if (p.leaving && p.x.x === p.x.t) { p.leaving = false; p.folded = true; p.f.set(1); p.el.classList.add('away'); } }
    for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.radius += 190 * dt; r.amp *= Math.exp(-dt * 1.5); if (r.amp < .08) ripples.splice(i, 1); else on = true; }
    const want = R && !reduced() && t - wake < 4000 && state.solid < .99 ? 1 : 0; drift += (want - drift) * Math.min(1, dt * 1.6); if (drift < .02 && !want) drift = 0; time += dt * drift; if (drift) on = true;
    const layers = compose(); if (R) draw(layers);
    if (running && on && R) { busy.push(gapMs); if (busy.length >= 40) { busy.sort((a, b) => a - b); const m = busy[20]; busy = []; if (m > 24 && tier < 2 && !document.hidden) { tier++; store.set('tier', tier); size(); } if (t > statNext) { statNext = t + 1500; desk.emit('stat', `${TIERS[tier].name}, ${m.toFixed(0)} ms a frame`); } } } else busy = [];
    if (on) kick(false);
  }
  function compose() {
    const m = mood(yToMood()); sun.style.transform = `translate(${sx.x}px,${sy.x}px)`; const di = cssc(night ? [.79, .86, .74] : m.uInkNear); if (di !== compose.di) { compose.di = di; root.style.setProperty('--deskink', di); mast.inkDirty = true; } compose.m = m;
    if (!shell) shellGeo(); const L = [shell.mast]; if (shell.label) L.push(shell.label);
    if (hand && !(cur && panes[cur].f.x < .02 && panes[cur].x.x === panes[cur].x.t)) for (const p of shell.plates) { const q = panes[p.plate], a = q.leaving || q.folded && q.f.x > .99 ? 1 : clamp((q.f.x - .72) / .28, 0, 1), dim = cur ? clamp(panes[cur].f.x * 1.4, 0, 1) : 1; const al = cur && panes[cur].f.t === 0 && panes[cur].f.x < .02 ? 0 : Math.min(q.f.x < .99 && !q.folded ? a : 1, dim || 0); p.el.style.opacity = al; L.push({ ...p, alpha: al }); } else if (hand) for (const p of shell.plates) p.el.style.opacity = 0;
    for (const p of list()) {
      if (p.el.classList.contains('away')) continue; const w = Math.round(p.w.x), hh = Math.round(p.h.x), s = p.el.style;
      if (p.pw !== w || p.ph !== hh) { s.width = w + 'px'; s.height = hh + 'px'; p.pw = w; p.ph = hh; p.geoDirty = p.inkDirty = true; }
      if (p.geoDirty) { p.geo = measure(p.el); p.geoDirty = false; }
      const f = clamp(p.f.x, 0, 1.02); let x = p.x.x, y = p.y.x, W1 = w, H1 = hh;
      if (!f && !p.x.v && !p.y.v) { x = Math.round(x); y = Math.round(y); }
      if (f) { const T = hand ? plateRect(p.id) : (() => { const r = words[p.id].getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })(), e = f * f * (3 - 2 * f); x = lerp(x, T.x, hand ? f : e); y = lerp(y, T.y, f); W1 = lerp(w, T.w, hand ? f : Math.sqrt(f)); H1 = lerp(hh, T.h, f); }
      const kx = W1 / w, ky = H1 / hh, k = Math.min(kx, ky), g = p.geo, sc = (o) => o && { x: o.x * kx, y: o.y * ky, w: o.w * kx, h: o.h * ky, r: o.r * k };
      s.transform = `translate(${x}px,${y}px)` + (f ? ` scale(${kx},${ky})` : ''); s.opacity = f ? clamp(1 - f * 1.7, 0, 1) : '';
      const sp = paneSpec();
      L.push({ el: p.el, pane: p, id: p.id, x, y, w: W1, h: H1, r: 10, bevel: Math.max(5, sp.bevel * Math.sqrt(k)), depth: sp.depth * Math.sqrt(k), lift: p.lift.x, alpha: 1 - clamp((f - .78) / .2, 0, 1), inkA: f ? clamp(1 - f * 1.7, 0, 1) : 1, etch: sc(g.etch), hole: sc(g.hole), sx: kx, sy: ky, beads: g.beads.map((b) => ({ ...b, press: beadPress.get(b.el) || 0, lift: (beadPress.get(b.el) ? .4 : 1) * b.lift })), beadA: clamp(1 - f * 2, 0, 1) });
    }
    if (ghost.a.x > .01) { const [x, y, w, hh] = ghost.s.map((s) => s.x), g = { id: 'ghost', x, y, w, h: hh, r: 10, bevel: 16, depth: 16, lift: 14, alpha: ghost.a.x * .85, causticK: .6 }; L.splice(L.length - 1, 0, g); }
    { const [x, y, w, hh] = ghost.s.map((s) => s.x), s = ghost.el.style; s.transform = `translate(${x}px,${y}px)`; s.width = w + 'px'; s.height = hh + 'px'; s.opacity = ghost.a.x; }
    L.push(shell.rod); if (find) { const r = find.getBoundingClientRect(); L.push({ ...box(find, measure(find), { r: 10, bevel: hand ? 12 : 16, depth: 16, lift: 60 }), x: r.left, y: r.top }); }
    if (!R) return L;
    const hole = uncovered({ x: sx.x - 56, y: sy.x - 56, w: 112, h: 112 }, L.filter((b) => !b.bare && b.id !== 'ghost' && (b.alpha ?? 1) > .6)); if (sun._clip !== hole) { sun.style.clipPath = hole; sun._clip = hole; }
    const scaleK = R.size[0] / W; // covered DOM is cut away and redrawn as ink inside the panes above it
    L.forEach((a, i) => {
      if (!a.el) return; const above = L.slice(i + 1).filter((b) => !b.bare && (b.alpha ?? 1) > .6 && hit(a, b)); const plain = !(a.pane && a.pane.f.x);
      const c = above.length && plain ? uncovered(a, above) : ''; if (a.el._clip !== c) { a.el.style.clipPath = c; a.el._clip = c; }
      if (L.slice(i + 1).some((b) => !b.bare && hit(a, b, 90)) && a.el !== rod) { const o = a.pane || a.el; if ((o.inkDirty || !o.ink || o.inkS !== scaleK) && plain && a.w > 4) { o.ink = paintInk(a.el, a.w, a.h, scaleK, o.ink); o.inkDirty = false; o.inkS = scaleK; } if (o.ink) a.ink = o.ink; }
    });
    return L;
  }
  const yToMood = () => { const y = sy.x, H0 = hor.x, up = Math.max(20, H0 - skyTop()), lo = Math.max(20, lowest() - horizon()); return clamp(y <= H0 ? (H0 - y) / up : (H0 - y) / lo, -1, 1); };
  const cssc = (c) => `rgb(${c.map((v) => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))).join(' ')})`;
  function draw(layers) {
    const m = compose.m, alt = yToMood(), s = solid.x, n = nt.x, g = state.glass, sc = { sun: { x: sx.x, y: sy.x, r: sr.x, alt }, horizon: hor.x, time, pitch: hand ? 6 : 7, hill: !hand || cur ? 1 : wide ? .8 : .55, colors: m, ripples };
    const key = [sx.x, sy.x, sr.x, hor.x, time, ripples.length && ripples.map((r) => r.radius)].join(); if (key !== sceneKey) { sceneKey = key; R.touchScene(); }
    const soft = clamp(s / .3, 0, 1), up = (c) => c.map((v) => v * m.k);
    R.render({ scene: sc, layers, surface: mix3(DAY.surf, NIGHT.surf, n), etchTint: mix3(DAY.etch, NIGHT.etch, n), milk: .06 + s * .5, band: [lerp(lerp(.56, .74, s), lerp(.016, .02, s), n), lerp(.96, lerp(.10, .05, s), n)],
      light: { x: sx.x, y: sy.x, z: hand ? 200 : 260, color: up(m.light), sky: m.sky, ground: m.ground, tint: [.1, .5, .4], shadow: m.shadow, caustic: m.caustic },
      glass: { ior: g.ior, disp: g.disp, frost: lerp(4, g.frost, soft), solid: clamp((s - .72) / .26, 0, 1), depth: g.depth, round: g.round, absorb: [.2, .035, .085] } }, tier);
  }

  desk.start = () => {
    try { R = createRenderer(canvas, { onLost() { root.classList.remove('gl'); root.classList.add('css'); clearClips(); }, onRestored() { root.classList.add('gl'); root.classList.remove('css'); sceneKey = ''; geoAll(); kick(); } }); } catch (e) { console.warn('PRISM: CSS glass in use.', e.message); R = null; }
    root.classList.add(R ? 'gl' : 'css'); root.classList.toggle('night', night); root.style.setProperty('--solid', state.solid);
    resize(true); emitStatus(); flush(); addEventListener('resize', () => resize()); document.addEventListener('visibilitychange', () => { last = 0; if (!document.hidden) kick(); });
    document.fonts?.ready.then(() => { geoAll(); kick(); });
    matchMedia('(prefers-reduced-transparency: reduce)').addEventListener('change', () => { if (!state.solidSet) setSolid(prefersSolid() ? 1 : .3, false); }); matchMedia('(prefers-contrast: more)').addEventListener('change', () => { if (!state.solidSet) setSolid(prefersSolid() ? 1 : .3, false); dirtyInk(); });
    addEventListener('pagehide', () => store.set('hand', cur));
  };
  const clearClips = () => { for (const e of [sun, mast, label, ...IDS.flatMap((i) => [panes[i].el, plates[i]])]) { e.style.clipPath = ''; e._clip = ''; } };
  return desk;
}
