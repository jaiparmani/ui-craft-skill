// The dial. The running order is printed as one long tuning scale; the needle stays, the scale
// moves. A flywheel carries it: 1:1 under the hand, momentum on release, a catch at every
// section of the piece, static between stations.
import { TRACK, time, spoken, sectionAt } from './data.js';
import { state } from './store.js';
import * as P from './player.js';
import { offline } from './offline.js';

const GAP = 5;            // seconds of static between stations
const TURN = 60;          // one turn of the knob is one minute of music
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createDial({ glass, canvas, knob, ghost, onTune }) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, pps = 6, nx = 0, line = [], total = 0, col = {}, light = 0, raf = 0, shown = 0, dirty = true;
  const tune = { on: false, held: false, g: 0, raw: 0, v: 0, target: null, stuck: null, seen: null, moved: 0 };

  const layout = () => { let x = 0; line = state.queue.map((e, i) => { const t = TRACK[e.id], s = { i, t, at: x, end: x + t.dur }; x += t.dur + GAP; return s; }); total = Math.max(0, x - GAP); };
  const here = () => line[state.idx] ? line[state.idx].at + P.position() : 0;
  /** What the needle is on: a station, or the gap after one. */
  const find = (v) => { for (const s of line) { if (v < s.at) { const back = v - (s.at - GAP), i = s.i - 1; return { s: back < GAP / 2 && i >= 0 ? line[i] : s, gap: true, clarity: clamp(1 - Math.min(back, s.at - v) / 1.6, 0, 1) }; } if (v <= s.end) return { s, gap: false, clarity: 1 }; } return { s: line[line.length - 1], gap: false, clarity: 1 }; };
  const detents = () => line.flatMap((s) => s.t.sections.map(([a], k) => ({ g: s.at + a, big: !k })));

  function read() { const r = getComputedStyle(document.documentElement), v = (n) => r.getPropertyValue(n).trim(); col = { glass: v('--glass'), lamp: v('--lamp'), ink: v('--glass-ink'), ink2: v('--glass-ink2') }; }
  function size() { const r = glass.getBoundingClientRect(); if (!r.width) return; W = glass.clientWidth; H = glass.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); const phone = W < 620; pps = phone ? 7.5 : clamp(W / 165, 6, 9); nx = phone ? W * .42 : W * .27; dirty = true; wake(); }

  function draw(v) {
    const X = (s) => nx + (s - v) * pps, small = H < 150, top = small ? 24 : 34, base = H - (small ? 42 : 58), tall = base - top - (small ? 10 : 16);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.fillStyle = col.glass; g.fillRect(0, 0, W, H);
    // the lamp sits behind the glass at the needle; its brightness is the music's own level
    const R = Math.min(W * .55, H * 2), lampA = .46 + light * .7, gr = g.createRadialGradient(nx, base - tall * .3, 0, nx, base - tall * .3, R);
    gr.addColorStop(0, col.lamp); gr.addColorStop(.12, col.lamp + 'c0'); gr.addColorStop(.38, col.lamp + '4a'); gr.addColorStop(.7, col.lamp + '12'); gr.addColorStop(1, col.lamp + '00'); g.globalAlpha = clamp(lampA, 0, .92); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // lettering sits on a masked strip, as on a real dial glass, so it never competes with the lamp
    g.globalAlpha = .84; g.fillStyle = col.glass; g.fillRect(0, 0, W, top); g.fillRect(0, base + 1, W, H - base);
    const step = pps < 7 ? 3 : 2, w = Math.max(1.5, step * pps * .25 * .36);
    for (const s of line) {
      const x0 = X(s.at), x1 = X(s.end); if (x1 < -260 || x0 > W + 20) continue; const lost = !offline.canPlay(s.t);
      const n = s.t.loud.length; for (let k = 0; k < n; k += step) {
        const x = X(s.at + k / 4); if (x < -4 || x > W + 4) continue; const a = (s.t.loud[k] + (s.t.loud[k + 1] ?? s.t.loud[k])) / 198, d = Math.abs(x - nx), h = lost ? 3 : 5 + tall * a ** 2.6;
        const near = Math.exp(-((d / (R * .42)) ** 2)), past = x < nx ? .72 : 1; g.globalAlpha = lost ? .4 : (.42 + .58 * near) * past; g.fillStyle = near > .5 ? col.ink : col.lamp; g.fillRect(x - w / 2, base - h, w, h);
      }
      // section marks: a notch below the scale, names on two rows so neighbours never collide
      g.font = `500 ${small ? 12.5 : 14}px "Radio Canada", sans-serif`; g.textBaseline = 'alphabetic'; const nowK = s.i === cur.i ? cur.k : -1;
      s.t.sections.forEach(([a, name], k) => {
        const x = X(s.at + a), row = k % 2, y = base + (small ? 20 : 22) + row * (small ? 15 : 20), nextSame = s.t.sections[k + 2] ? X(s.at + s.t.sections[k + 2][0]) : x1 + GAP * pps; if (x > W + 5 || nextSame < 0) return;
        g.globalAlpha = 1; g.fillStyle = k === nowK ? col.ink : col.ink2; g.fillRect(x - .75, base + 3, 1.5, small ? 4 : 8); g.fillRect(x - .75, y - 10, 1.5, 11);
        const room = nextSame - x - 14; let label = name; while (label.length > 3 && g.measureText(label).width > room) label = label.slice(0, -2).trimEnd() + '\u2026'; if (room > 24) g.fillText(label, x + 6, y);
      });
      // station name sticks to the left edge while its station is on the glass
      const f = small ? 15 : 21; g.font = `750 ${f}px Anybody, sans-serif`; const tw = g.measureText(s.t.title).width, tx = Math.min(Math.max(x0 + 9, 16), x1 - tw); g.globalAlpha = 1; g.fillStyle = s.i === cur.i ? col.ink : col.ink2; if (tx > -tw) g.fillText(s.t.title, tx, top - (small ? 6 : 8));
      if (lost) { g.font = `500 13px "Radio Canada", sans-serif`; g.fillStyle = col.ink2; g.fillText('Needs a connection', Math.min(Math.max(x0 + 9, 16), x1 - 120), base - 14); }
    }
    // static between stations
    if (tune.on) for (let i = 1; i < line.length; i++) { const a = X(line[i].at - GAP), b = X(line[i].at); if (b < 0 || a > W) continue; g.fillStyle = col.ink2; for (let k = 0; k < 34; k++) { const h = Math.random() ** 2 * tall * .55; g.globalAlpha = .3 + Math.random() * .5; g.fillRect(a + 4 + Math.random() * (b - a - 8), base - Math.random() * tall * .4 - h, 1.5, h); } }
    g.globalAlpha = .55; g.fillStyle = '#000'; g.fillRect(nx + 1.5, 0, 2.5, H); g.globalAlpha = 1; g.fillStyle = col.ink; g.fillRect(nx - 1.5, 0, 3, H);
    if (knob) knob.style.setProperty('--turn', `${(v / TURN) * 360}deg`);
  }

  let cur = { i: -1, k: 0 };
  function aria(force) {
    const v = tune.on ? tune.g : here(), f = line.length ? find(v) : null; if (!f?.s) { glass.setAttribute('aria-valuetext', 'Nothing in the queue'); glass.setAttribute('aria-valuemax', 0); glass.setAttribute('aria-valuenow', 0); return; }
    const pos = clamp(v - f.s.at, 0, f.s.t.dur), k = sectionAt(f.s.t, pos), sec = Math.floor(pos); if (!force && cur.i === f.s.i && cur.k === k && cur.sec === sec && cur.gap === f.gap) return;
    const change = cur.i !== f.s.i || cur.k !== k || cur.gap !== f.gap; cur = { i: f.s.i, k, sec, gap: f.gap };
    glass.setAttribute('aria-valuemax', Math.round(f.s.t.dur)); glass.setAttribute('aria-valuenow', Math.min(sec, Math.round(f.s.t.dur))); glass.setAttribute('aria-valuetext', `${spoken(pos)} of ${spoken(f.s.t.dur)}, ${f.s.t.sections[k][1]}, ${f.s.t.title}`);
    onTune({ track: f.s.t, index: f.s.i, pos, section: k, gap: f.gap, tuning: tune.on, change });
  }

  let prevT = 0;
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - prevT) / 1000 || .016); prevT = now;
    if (tune.on && !tune.held) coast(dt);
    if (tune.on) sound(dt);
    const L = P.engine.level(); light += (L - light) * (L > light ? .5 : .12);
    aria(); shown = tune.on ? tune.g : here(); draw(shown); dirty = false;
    if (tune.on || P.playing() || light > .01) wake();
  }
  const wake = () => { if (!raf && !document.hidden && W) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', () => { prevT = performance.now(); wake(); });

  let gPrev = 0;
  function sound(dt) { const f = find(tune.g), sp = (tune.g - gPrev) / dt; gPrev = tune.g; P.engine.tune(f.s && !f.gap && offline.canPlay(f.s.t) ? f.s.t.id : f.clarity > .3 && f.s ? f.s.t.id : null, clamp(tune.g - (f.s?.at || 0), 0, f.s?.t.dur || 0), sp, offline.canPlay(f.s?.t) ? f.clarity : 0);
    const a = tune.seen ?? tune.g, b = tune.g; if (a !== b) { const hit = detents().find((d) => (d.g > a && d.g <= b) || (d.g < a && d.g >= b)); if (hit) { P.engine.detent(hit.big); if (!tune.held && tune.target == null) tune.v *= .94; } } tune.seen = b; }

  function begin() { if (!line.length) return false; if (!tune.on) { tune.g = tune.raw = gPrev = here(); tune.seen = null; tune.on = true; P.engine.beginTune(); glass.classList.add('tuning'); const f = find(tune.g); if (P.engine.ac && f.s) P.engine.buffer(f.s.t.id).catch(() => {}); } tune.target = null; tune.v = 0; wake(); return true; }
  /** Soft walls at both ends; a magnetic catch near each section mark. */
  function place(raw) {
    const lim = 90 / pps, soft = (o) => (o * lim) / (o + lim); let v = raw < 0 ? -soft(-raw) : raw > total ? total + soft(raw - total) : raw;
    const w = 11 / pps, d = detents().find((q) => Math.abs(q.g - v) < w); if (d) { const o = (v - d.g) / w; v = d.g + w * Math.sign(o) * Math.abs(o) ** 2.4; } tune.g = v;
  }
  function coast(dt) {
    if (tune.target != null) { const x = tune.g - tune.target, a = -260 * x - 30 * tune.v; tune.v += a * dt; tune.g += tune.v * dt; if (Math.abs(x) * pps < .4 && Math.abs(tune.v) * pps < 8) { tune.g = tune.target; finish(); } return; }
    if (reduced.matches) return settle(true);
    tune.v *= Math.exp(-dt / .5); tune.g += tune.v * dt; if (tune.g < 0 || tune.g > total) { tune.target = clamp(tune.g, 0, total); return; }
    if (Math.abs(tune.v) * pps < 130) settle(false);
  }
  function settle(now) {
    const land = clamp(tune.g + tune.v * .35, 0, total), near = detents().map((d) => ({ ...d, o: Math.abs(d.g - land) })).sort((a, b) => a.o - b.o)[0], f = find(land);
    let to = null; if (f.gap) { const nx2 = line.find((s) => s.at > land); to = nx2 ? nx2.at : total; } else if (near && near.o * pps < 16) to = near.g; else if (land !== tune.g && (tune.g < 0 || tune.g > total)) to = land;
    if (to != null) { if (now) { tune.g = to; finish(); } else tune.target = to; } else if (now || Math.abs(tune.v) * pps < 7) finish();
  }
  function finish() { const f = find(clamp(tune.g, 0, total)), pos = clamp(tune.g - f.s.at, 0, f.s.t.dur - .3); tune.on = tune.held = false; tune.target = null; tune.v = 0; glass.classList.remove('tuning'); const play = P.engine.endTune(); if (f.s.i === state.idx && P.engine.cur.id === f.s.t.id) { P.seek(pos); if (play) P.engine.start(); } else P.go(f.s.i, pos, play); aria(true); wake(); }

  // ---- hands ----
  const track = []; const speed = () => { const n = performance.now(), a = track.filter((q) => n - q[0] < 90); if (a.length < 2) return 0; const d = a[a.length - 1][0] - a[0][0]; return d > 8 ? (a[a.length - 1][1] - a[0][1]) / d * 1000 : 0; };
  let start = null;
  glass.addEventListener('pointerdown', (e) => { if (e.button || !line.length) return; P.engine.wake(); const was = tune.on; if (was) { tune.held = true; begin(); } start = { x: e.clientX, id: e.pointerId, raw: was ? tune.g : here(), moved: was }; tune.raw = start.raw; track.length = 0; track.push([performance.now(), tune.raw]); glass.setPointerCapture(e.pointerId); hide(); });
  glass.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return hover(e); const dx = e.clientX - start.x; if (!start.moved) { if (Math.abs(dx) < 5) return; start.moved = true; begin(); tune.held = true; }
    tune.raw = start.raw - dx / pps; place(tune.raw); track.push([performance.now(), tune.raw]); if (track.length > 12) track.shift(); wake();
  });
  const up = (e) => { if (!start || e.pointerId !== start.id) return; const s = start; start = null; if (!s.moved) { if (e.type === 'pointerup') { const r = glass.getBoundingClientRect(), to = clamp(here() + (e.clientX - r.left - nx) / pps, 0, total); begin(); tune.held = false; const d = detents().find((q) => Math.abs(q.g - to) * pps < 9), f = find(to); tune.target = d ? d.g : f.gap ? (line.find((q) => q.at > to)?.at ?? total) : to; if (reduced.matches) { tune.g = tune.target; finish(); } } return; } tune.held = false; tune.v = e.type === 'pointercancel' ? 0 : clamp(speed(), -900 / pps * 6, 900 / pps * 6); wake(); };
  glass.addEventListener('pointerup', up); glass.addEventListener('pointercancel', up);
  let wheelT; const wheel = (e) => { if (e.ctrlKey || !line.length) return; e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!tune.on || !tune.held) { begin(); tune.held = true; tune.raw = tune.g; } tune.raw = clamp(tune.raw + d * (e.deltaMode ? 16 : 1) * .5 / pps, -10, total + 10); place(tune.raw); clearTimeout(wheelT); wheelT = setTimeout(() => { tune.held = false; wake(); }, 160); wake(); };
  glass.addEventListener('wheel', wheel, { passive: false });
  if (knob) { knob.addEventListener('wheel', wheel, { passive: false }); let k = null; const ang = (e) => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    knob.addEventListener('pointerdown', (e) => { if (e.button) return; P.engine.wake(); if (!begin()) return; tune.held = true; tune.raw = tune.g; k = ang(e); track.length = 0; knob.setPointerCapture(e.pointerId); });
    knob.addEventListener('pointermove', (e) => { if (k == null) return; const a = ang(e); let d = a - k; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; k = a; tune.raw += d / (2 * Math.PI) * TURN; place(tune.raw); track.push([performance.now(), tune.raw]); if (track.length > 12) track.shift(); wake(); });
    const end = () => { if (k == null) return; k = null; tune.held = false; tune.v = speed(); wake(); }; knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end); }
  const hide = () => { ghost.hidden = true; };
  function hover(e) { if (e.pointerType !== 'mouse' || tune.on || !line.length) return hide(); const r = glass.getBoundingClientRect(), x = e.clientX - r.left, to = here() + (x - nx) / pps; if (to < 0 || to > total) return hide(); const f = find(to); ghost.hidden = false; ghost.style.transform = `translateX(${x}px)`; ghost.classList.toggle('flip', x > W - 190); ghost.firstElementChild.textContent = f.gap ? 'Between stations' : `${time(to - f.s.at)} ${f.s.t.sections[sectionAt(f.s.t, to - f.s.at)][1]}`; }
  glass.addEventListener('pointerleave', hide);
  glass.addEventListener('keydown', (e) => {
    const t = P.track(); if (!t || e.metaKey || e.ctrlKey || e.altKey) return; const p = P.position(); let to = null;
    if (e.key === 'Escape' && tune.on) { tune.on = tune.held = false; start = null; glass.classList.remove('tuning'); if (P.engine.endTune()) P.engine.start(); aria(true); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { if (e.shiftKey) { e.preventDefault(); e.stopPropagation(); P.jumpSection(1); P.engine.detent(false); return; } to = p + 5; } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { if (e.shiftKey) { e.preventDefault(); e.stopPropagation(); P.jumpSection(-1); P.engine.detent(false); return; } to = p - 5; }
    else if (e.key === 'PageUp') to = p + 15; else if (e.key === 'PageDown') to = p - 15; else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = t.dur - 1;
    if (to != null) { e.preventDefault(); e.stopPropagation(); P.seek(clamp(to, 0, t.dur - .5)); wake(); }
  });
  new ResizeObserver(size).observe(glass);
  document.fonts?.ready.then(() => { dirty = true; wake(); });
  return { cancel() { if (tune.on && !tune.held) finish(); }, refresh() { layout(); aria(true); wake(); }, recolour() { read(); wake(); }, tune, get value() { return tune.on ? tune.g : here(); }, get pps() { return pps; } };
}
