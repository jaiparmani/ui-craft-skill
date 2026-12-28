// The bar: one canvas holding a barbell (or a dip-belt chain) and a rack of plates.
// Plates are short cylinders. Yaw 0 shows the face (in the rack), yaw 1 the edge (on the bar).
import { PLATES, plateOf, num } from './data.js';
import { buzz, clamp, clank, thud, reduced, Velocity } from './feel.js';

const FONT = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const cache = new Map();
function shade(c, k) { // k<0 darker, k>0 lighter
  const key = c + k; if (cache.has(key)) return cache.get(key);
  const v = `rgb(${hex(c).map((x) => Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k)).join(',')})`;
  cache.set(key, v); return v;
}

export class Bar {
  constructor(canvas, cb) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.cb = cb;
    this.o = []; this.plates = []; this.unit = 'kg'; this.kind = 'bar'; this.base = 20;
    this.dy = { x: 0, v: 0 }; this.tilt = { x: 0, v: 0 }; this.pair = 0;
    this.knurl = this.makeKnurl();
    new ResizeObserver(() => this.resize()).observe(canvas);
    document.addEventListener('visibilitychange', () => { this.last = 0; if (!document.hidden) this.wake(); });
  }
  makeKnurl() {
    const p = document.createElement('canvas'); p.width = p.height = 6; const g = p.getContext('2d');
    g.strokeStyle = 'rgba(20,24,26,.42)'; g.lineWidth = 1;
    g.beginPath(); for (const d of [-6, 0, 6]) { g.moveTo(d, 0); g.lineTo(d + 6, 6); g.moveTo(d, 6); g.lineTo(d + 6, 0); } g.stroke();
    return p;
  }
  get n() { return this.kind === 'belt' ? 1 : 2; }
  load() { return this.base + this.n * this.plates.reduce((a, b) => a + b, 0); }
  kgOf(v) { return this.unit === 'lb' ? v * 0.4536 : v; }

  resize() {
    const r = this.c.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
    const d = Math.min(2.5, devicePixelRatio || 1);
    this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d); this.d = d; this.W = r.width; this.H = r.height;
    this.layout(); this.snap();
  }
  layout() {
    const { W, H } = this;
    this.rackH = clamp(H * 0.33, 66, 132);
    this.floor = H - this.rackH;
    this.R = Math.min(this.floor * 0.46, W * 0.235, 190);
    this.barY = this.kind === 'floor' ? this.floor - this.R - 1 : this.floor * 0.5;
    this.k = clamp(this.R / 84, 0.72, 1.75);
    this.s = clamp(W * 0.115, 30, 210);
    this.L = Math.min(W / 2 - this.s - 9 * this.k - 6, 265 * this.k);
    const list = PLATES[this.unit], col = Math.min(W, 860) / list.length, x0 = (W - col * list.length) / 2;
    this.rack = list.map((p, i) => ({ ...p, x: x0 + col * (i + 0.5), r: Math.min(col * 0.49, this.rackH * 0.62) * (0.5 + 0.5 * (p.d / 450)) }));
    this.rack.forEach((p) => { p.y = H - this.rackH * 0.3 + (p.r < this.rackH * 0.4 ? -p.r * 0.18 : 0); });
    this.cb.layout?.(this.rack, { col, top: this.floor, h: this.rackH });
    this.assign();
  }
  radius(v) { return this.R * (plateOf(this.unit, v).d / 450); }
  thick(v) { return plateOf(this.unit, v).w * this.k * (this.fit || 1); }

  /** Give every loaded plate its slot: heaviest against the collar. */
  assign() {
    if (!this.W) return;
    const on = this.o.filter((p) => p.on), cx = this.W / 2;
    const one = on.filter((p) => p.side === (this.n === 1 ? 0 : 1)).sort((a, b) => b.v - a.v || a.pair - b.pair);
    this.fit = 1;
    const sum = one.reduce((a, p) => a + this.thick(p.v) + 1, 0), room = this.n === 1 ? this.W * 0.7 : this.L - 12 * this.k;
    this.fit = Math.min(1, room / Math.max(1, sum));
    let at = this.n === 1 ? -(sum * this.fit) / 2 : this.s + 8 * this.k;
    for (const p of one) {
      const t = this.thick(p.v), x = at + t / 2; at += t + 1;
      for (const q of on) if (q.pair === p.pair) { q.slot = x; q.tx = this.n === 1 ? cx + x : cx + q.side * x; q.order = x; }
    }
    this.end = at;
  }
  snap() {
    for (const p of this.o) if (p.on && !p.held) { p.x = p.tx; p.vx = p.vy = 0; p.f = 1; p.set = true; p.a = 1; p.y = null; }
    this.o = this.o.filter((p) => p.on || p.held); this.draw(); this.wake();
  }
  configure({ kind, unit, base, plates }) {
    this.kind = kind; this.unit = unit; this.base = base; this.o = []; this.plates = []; this.dy.x = this.dy.v = this.tilt.x = this.tilt.v = 0;
    for (const v of plates) this.spawn(v, true);
    this.plates = [...plates]; if (this.W) { this.layout(); this.snap(); }
  }
  spawn(v, here, from) {
    const pair = ++this.pair, r = this.rack?.find((p) => p.v === v), made = [];
    for (const side of this.n === 1 ? [0] : [1, -1]) {
      const p = { v, kg: this.kgOf(v), side, pair, on: true, set: !!here, f: here ? 1 : 0, a: here ? 1 : side === -1 ? 0 : 1, x: from?.x ?? r?.x ?? 0, y: here ? null : from?.y ?? r?.y ?? 0, vx: 0, vy: 0, wait: side === -1 ? 0.07 : 0 };
      this.o.push(p); made.push(p);
    }
    return made;
  }
  /** Change what is loaded, moving only the plates that differ. */
  set(next, { quiet } = {}) {
    const want = [...next], keep = [];
    const pairs = [...new Set(this.o.filter((p) => p.on && !p.held).map((p) => p.pair))].map((id) => this.o.find((p) => p.pair === id));
    for (const p of pairs.sort((a, b) => a.v - b.v)) { const i = want.indexOf(p.v); if (i >= 0) { want.splice(i, 1); keep.push(p); } else this.off(p.pair, 0, 0, true); }
    for (const v of want.sort((a, b) => b - a)) this.spawn(v);
    this.plates = [...next].sort((a, b) => b - a);
    this.assign();
    if (reduced()) { this.o = this.o.filter((p) => p.on); this.o.forEach((p) => { p.set = true; }); this.snap(); if (want.length && !quiet) clank(Math.max(...want.map((v) => this.kgOf(v)))); }
    this.wake();
  }
  off(pair, vx, vy) {
    for (const p of this.o) if (p.pair === pair) {
      const m = p.side === -1 ? -1 : 1;
      if (p.y == null) p.y = this.yAt(p.x);
      p.on = false; p.held = false; p.set = false; p.gone = 0; p.vx = p.side ? m * (Math.abs(vx) > 60 ? clamp(Math.abs(vx), 120, 900) : 150) : clamp(vx || 90, -700, 700); p.vy = clamp(vy || -120, -700, 500);
      p.spin = 1.6;
    }
    this.dy.v -= 26; this.wake();
  }

  // --- input -------------------------------------------------------------
  hitRack(x, y) { return y > this.floor ? this.rack.find((p) => Math.abs(p.x - x) < Math.max(22, p.r)) : null; }
  hitBar(x, y) {
    let best = null;
    for (const p of this.o) if (p.on && p.set) { const t = Math.max(this.thick(p.v) / 2, 9), d = Math.abs(p.x - x); if (d < t + 5 && Math.abs(y - this.yAt(p.x)) < this.radius(p.v) + 10 && (!best || d < best.d)) best = { p, d }; }
    return best?.p;
  }
  down(e, x, y) {
    if (this.drag) return false;
    const r = this.hitRack(x, y), b = r ? null : this.hitBar(x, y);
    if (!r && !b) return false;
    this.drag = { id: e.pointerId, r, b, x0: x, y0: y, x, y, vel: new Velocity(), moved: false, armed: !!b };
    this.drag.vel.add(e); this.press = r?.v; this.wake(); return true;
  }
  move(e, x, y) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return;
    d.vel.add(e); d.x = x; d.y = y;
    if (!d.moved && Math.hypot(x - d.x0, y - d.y0) > 7) {
      d.moved = true; this.press = null;
      d.set = d.r ? this.spawn(d.r.v, false, { x: d.r.x, y: d.r.y }) : this.o.filter((p) => p.pair === d.b.pair);
      d.side = this.n === 1 ? 0 : (d.r ? 1 : d.b.side);
      d.off = d.r ? { x: 0, y: 0 } : { x: d.b.x - d.x0, y: this.yAt(d.b.x) - d.y0 };
      d.set.forEach((p) => { p.held = true; p.set = false; p.on = !d.r; p.wait = 0; if (p.y == null) p.y = this.yAt(p.x); });
      buzz(8);
    }
    if (d.moved) {
      const arm = this.near(x, y, 0, 0, d);
      if (arm !== d.armed) { d.armed = arm; buzz(arm ? 14 : 8); this.cb.preview?.(this.after(d)); }
    }
    this.wake();
  }
  /** Would letting go here leave the plate on the bar? */
  near(x, y, vx, vy, d) {
    const px = x + vx * 0.16, py = y + vy * 0.16;
    if (d.r) return py < this.floor - 6;
    const reach = this.n === 1 ? this.W * 0.4 : this.s + this.L * 0.95;
    return Math.abs(py - this.barY) < this.R * 0.95 && Math.abs(px - this.W / 2) < reach && Math.abs(px - x) < 70;
  }
  after(d) {
    const v = d.r ? d.r.v : d.b.v, list = [...this.plates];
    if (d.r) { if (d.armed) list.push(v); } else if (!d.armed) list.splice(list.indexOf(v), 1);
    return list.sort((a, b) => b - a);
  }
  up(e, cancel) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return null;
    this.drag = null; this.press = null; this.wake();
    if (!d.moved) { return cancel ? null : d.r ? { tap: 'rack', v: d.r.v } : { tap: 'bar', v: d.b.v }; }
    const v = d.vel.get(); d.armed = !cancel && this.near(d.x, d.y, v.x, v.y, d); if (cancel && d.b) d.armed = true;
    const next = this.after(d);
    if (d.armed) d.set.forEach((p) => { p.held = false; p.on = true; p.vx = p.side === d.side || !p.side ? v.x : -v.x; p.vy = v.y; });
    else this.off(d.set[0].pair, v.x, v.y);
    this.plates = next; this.assign();
    if (reduced()) this.snap();
    return { set: next };
  }

  // --- physics -----------------------------------------------------------
  yAt(x) { const u = (x - this.W / 2) / (this.W / 2), sag = this.kind === 'belt' ? 0 : Math.min(9, this.kgOf(this.load()) / 26) * this.k; return this.barY + this.dy.x + sag * u * u + this.tilt.x * u; }
  knock(p, speed) {
    const f = clamp(speed / 900, 0.25, 1), m = 1 + this.kgOf(this.load()) / 45;
    this.dy.v += (30 + p.kg * 9) / Math.sqrt(m); this.tilt.v += p.side * (20 + p.kg * 7) / Math.sqrt(m);
    for (const q of this.o) if (q !== p && q.on && q.set && q.side === p.side) q.vx += (p.side || 1) * (Math.abs(q.slot) > Math.abs(p.slot) ? 1 : -0.4) * (40 + p.kg * 5);
    if (p.side !== -1) { clank(p.kg, f); buzz(Math.round(10 + p.kg * 1.4)); } else setTimeout(() => clank(p.kg, f * 0.55), 10);
  }
  /** One good rep. The heavier the bar, the slower it goes. */
  lift() {
    if (reduced()) return;
    const m = 1 + this.kgOf(this.load()) / 45; this.dy.v = -Math.min(this.floor * 0.42, 60) * Math.sqrt(420 / m) * 1.05; this.rep = 1; this.wake();
  }
  wake() { if (!this.raf && this.W && this.c.isConnected && !document.hidden) { this.last = 0; this.raf = requestAnimationFrame((t) => this.frame(t)); } }
  frame(t) {
    this.raf = 0; if (document.hidden) return;
    let dt = this.last ? Math.min(0.034, (t - this.last) / 1000) : 0.008; this.last = t;
    let busy = !!this.drag;
    for (; dt > 0; dt -= 1 / 240) busy = this.step(Math.min(dt, 1 / 240)) || busy;
    this.draw();
    if (busy) this.raf = requestAnimationFrame((q) => this.frame(q)); else this.last = 0;
  }
  step(h) {
    let busy = false;
    const M = 1 + this.kgOf(this.load()) / 45, K = 420;
    const c = 2 * (this.rep ? 0.42 : 0.24) * Math.sqrt(K * M), cx = this.W / 2;
    this.dy.v += ((-K * this.dy.x - c * this.dy.v) / M) * h; this.dy.x += this.dy.v * h;
    if (this.kind === 'floor' && this.dy.x > 0) { if (this.dy.v > 90 && this.rep) { thud(this.kgOf(this.load())); buzz(30); } this.dy.x = 0; this.dy.v *= -0.22; }
    this.tilt.v += ((-K * this.tilt.x - c * this.tilt.v) / M) * h; this.tilt.x += this.tilt.v * h;
    if (Math.abs(this.dy.x) + Math.abs(this.tilt.x) > 0.12 || Math.abs(this.dy.v) + Math.abs(this.tilt.v) > 4) busy = true; else { this.dy.x = this.dy.v = this.tilt.x = this.tilt.v = 0; this.rep = 0; }
    for (const p of this.o) {
      const m = 0.6 + (p.kg / 25) * 1.7; // a 25 trails the finger, a 1.25 snaps to it
      if (p.held) {
        const d = this.drag; if (!d) { p.held = false; continue; }
        busy = true;
        const mine = p.side === d.side || !p.side, gx = d.x + d.off.x, gy = d.y + d.off.y;
        const tx = mine ? gx : 2 * cx - gx;
        this.spring(p, tx, gy, 1500, m, 0.95, h);
        const lift = smooth(this.H - this.rackH * 0.35, this.floor - this.R * 0.35, p.y);
        p.f = lift; p.a = mine ? 1 : lift; continue;
      }
      if (!p.on) {
        busy = true; p.gone += h; p.vy += 2300 * h; p.x += p.vx * h; p.y += p.vy * h; p.f = Math.max(0.45, p.f - h * p.spin);
        const fl = this.floor + this.rackH * 0.2 - this.radius(p.v) * 0.72;
        if (p.y > fl && p.vy > 0) { p.y = fl; if (p.vy > 200 && p.side !== -1) thud(p.kg); p.vy *= -0.42 + p.kg / 90; p.vx *= 0.6; }
        p.a = 1 - smooth(0.3, 0.62, p.gone); if (p.gone > 0.64) p.dead = true; continue;
      }
      if (p.set) { // sliding on the sleeve
        const a = -420 * (p.x - p.tx) / m - 2 * 0.62 * Math.sqrt(420 / m) * p.vx; p.vx += a * h; p.x += p.vx * h;
        if (Math.abs(p.x - p.tx) > 0.1 || Math.abs(p.vx) > 4) busy = true; else { p.x = p.tx; p.vx = 0; }
        continue;
      }
      busy = true;
      if (p.wait > 0) { p.wait -= h; continue; }
      // flying: first to the end of the sleeve, then along it
      const side = p.side || 1, tip = this.n === 1 ? p.tx : cx + side * (this.s + this.L + 4), by = this.yAt(p.x);
      if (!p.lined && this.n === 2 && (p.x - tip) * side < -8 && Math.abs(p.y - by) > 7) this.spring(p, tip, by, 300, m, 0.9, h); else {
        if (Math.abs(p.y - by) < 9) p.lined = true;
        this.spring(p, p.lined || this.n === 1 ? p.tx : tip, by, 520, m, 0.78, h);
        if (this.n === 2 && Math.abs(p.x - tip) < 14) p.lined = p.lined || Math.abs(p.y - by) < 16;
      }
      p.a = Math.min(1, p.a + h * 9); p.f = Math.min(1, p.f + h * 5.5);
      if ((p.lined || this.n === 1) && Math.abs(p.y - by) < 5 && (p.x - p.tx) * side < 3) { const sp = Math.hypot(p.vx, p.vy); p.set = true; p.lined = false; p.y = null; p.f = 1; p.a = 1; p.vx *= -0.12; this.knock(p, sp); }
    }
    if (this.o.some((p) => p.dead)) this.o = this.o.filter((p) => !p.dead);
    return busy;
  }
  spring(p, tx, ty, k, m, z, h) {
    const c = 2 * z * Math.sqrt(k * m);
    p.vx += ((-k * (p.x - tx) - c * p.vx) / m) * h; p.vy += ((-k * (p.y - ty) - c * p.vy) / m) * h; p.x += p.vx * h; p.y += p.vy * h;
  }

  // --- drawing -----------------------------------------------------------
  draw() {
    const { g, W, H, k } = this; if (!W) return;
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H);
    const cx = W / 2, belt = this.kind === 'belt';
    if (this.kind === 'bar') this.uprights();
    // contact shadow on the rubber
    const sh = g.createRadialGradient(cx, 0, 4, cx, 0, W * 0.46); sh.addColorStop(0, 'rgba(0,0,0,.42)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(0, this.floor + 5); g.scale(1, 0.035); g.fillStyle = sh; g.fillRect(0, -W / 2, W, W); g.restore();
    if (belt) this.chain(); else { this.sleeve(-1); this.sleeve(1); }
    const loaded = this.o.filter((p) => p.on && p.set).sort((a, b) => b.order - a.order);
    for (const p of loaded) this.plate(p, p.x, this.yAt(p.x));
    if (!belt) { this.shaft(); }
    this.drawRack();
    for (const p of this.o) if (!(p.on && p.set)) this.plate(p, p.x, p.y ?? this.yAt(p.x));
  }
  steel(y, r, dark = 0) {
    const l = this.g.createLinearGradient(0, y - r, 0, y + r), s = (v) => { const q = Math.round(v * (1 - dark)); return `rgb(${q},${q + 3},${q + 5})`; };
    l.addColorStop(0, s(120)); l.addColorStop(0.22, s(238)); l.addColorStop(0.4, s(196)); l.addColorStop(0.72, s(112)); l.addColorStop(0.92, s(78)); l.addColorStop(1, s(120)); return l;
  }
  uprights() {
    const { g, k } = this, w = 17 * k;
    for (const m of [-1, 1]) {
      const x = this.W / 2 + m * this.s * 0.66, y = this.yAt(x) - this.dy.x;
      const l = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); l.addColorStop(0, '#39443f'); l.addColorStop(0.25, '#5b6a63'); l.addColorStop(1, '#2a332f');
      g.fillStyle = l; g.fillRect(x - w / 2, 0, w, this.floor + 4); g.fillRect(x - w, this.floor, w * 2, 5);
      g.fillStyle = 'rgba(10,14,12,.7)'; for (let h = (y % (17 * k)) + 3; h < this.floor - 8; h += 17 * k) { g.beginPath(); g.arc(x, h, 2.5 * k, 0, 7); g.fill(); }
      g.fillStyle = '#161b19'; g.beginPath(); g.roundRect(x - w * 0.62, y + 4 * k, w * 1.24, 13 * k, 2); g.fill(); g.fillRect(x - w * 0.62, y - 8 * k, 3 * k, 18 * k); g.fillRect(x + w * 0.62 - 3 * k, y - 8 * k, 3 * k, 18 * k);
    }
  }
  shaft() {
    const { g, k, s } = this, cx = this.W / 2, r = 4.4 * k, a = this.yAt(cx - s), b = this.yAt(cx + s), m = this.yAt(cx);
    g.save(); g.lineCap = 'butt';
    g.beginPath(); g.moveTo(cx - s, a - r); g.quadraticCurveTo(cx, 2 * m - (a + b) / 2 - r, cx + s, b - r); g.lineTo(cx + s, b + r); g.quadraticCurveTo(cx, 2 * m - (a + b) / 2 + r, cx - s, a + r); g.closePath();
    g.fillStyle = this.steel(m, r); g.fill(); g.clip();
    g.fillStyle = g.createPattern(this.knurl, 'repeat'); g.fillRect(cx - s * 0.9, m - 20, s * 0.72, 60); g.fillRect(cx + s * 0.18, m - 20, s * 0.72, 60);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(cx - s * 0.62, m - 20, s * 0.26, 60); g.fillRect(cx + s * 0.36, m - 20, s * 0.26, 60); // chalk where hands go
    g.restore();
    for (const q of [-1, 1]) { const x = cx + q * s, y = this.yAt(x), h = 11 * k; g.fillStyle = this.steel(y, h); g.beginPath(); g.roundRect(q > 0 ? x : x - 7 * k, y - h, 7 * k, h * 2, 1.6 * k); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(q > 0 ? x + 6 * k : x - 7 * k, y - h, 1, h * 2); }
  }
  sleeve(q) {
    const { g, k } = this, a = this.W / 2 + q * this.s, b = this.W / 2 + q * (this.s + this.L), r = 7 * k, ya = this.yAt(a), yb = this.yAt(b);
    g.fillStyle = this.steel((ya + yb) / 2, r); g.beginPath(); g.moveTo(a, ya - r); g.lineTo(b, yb - r); g.lineTo(b, yb + r); g.lineTo(a, ya + r); g.fill();
    g.strokeStyle = 'rgba(20,26,28,.16)'; g.lineWidth = 1; g.beginPath(); for (let x = 5; x < this.L; x += 4) { const X = a + q * x, y = this.yAt(X); g.moveTo(X, y - r); g.lineTo(X, y + r); } g.stroke();
    g.fillStyle = this.steel(yb, r * 1.02, 0.25); g.beginPath(); g.roundRect(q > 0 ? b - 3 * k : b, yb - r * 0.9, 3 * k, r * 1.8, 1); g.fill();
    if (this.plates.length) { // competition collar, riding the last plate
      const last = this.o.filter((p) => p.on && p.set && p.side === q).sort((m, n) => n.order - m.order)[0];
      if (last && this.end < this.s + this.L - 4) { const x = last.x + q * (this.thick(last.v) / 2 + 1), w = Math.min(10 * k, this.s + this.L - this.end), y = this.yAt(x), h = 12 * k; g.fillStyle = this.steel(y, h, 0.12); g.beginPath(); g.roundRect(q > 0 ? x : x - w, y - h, w, h * 2, 2); g.fill(); g.fillStyle = '#20282a'; g.fillRect(q > 0 ? x + w * 0.35 : x - w * 0.65, y - h - 4 * k, w * 0.3, 5 * k); }
    }
  }
  chain() {
    const { g, k } = this, cx = this.W / 2, e = Math.max(20 * k, this.end || 0), y = this.barY + this.dy.x;
    const link = (x1, y1, x2, y2) => { const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / (9 * k)), a = Math.atan2(y2 - y1, x2 - x1); for (let i = 0; i <= n; i++) { g.save(); g.translate(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n); g.rotate(a); g.lineWidth = 2.6 * k; g.strokeStyle = i % 2 ? '#7d878a' : '#c3cbcd'; g.beginPath(); g.ellipse(0, 0, 6.2 * k, i % 2 ? 1.4 * k : 3.6 * k, 0, 0, 7); g.stroke(); g.restore(); } };
    const top = this.R * 0.9 + 26 * k;
    link(cx - top, -4, cx - e - 6 * k, y); link(cx + top, -4, cx + e + 6 * k, y); link(cx - e - 6 * k, y, cx + e + 6 * k, y);
  }
  drawRack() {
    const { g, W, H } = this, lip = H - this.rackH * 0.3;
    for (const p of this.rack) {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(p.x + 3, p.y + 3, p.r, p.r, 0, 0, 7); g.fill();
      this.face(p, p.x, p.y + (this.press === p.v ? 3 : 0), p.r, 1, 0.34);
    }
    // the rack's front rail
    const l = g.createLinearGradient(0, lip, 0, H); l.addColorStop(0, '#6d7a74'); l.addColorStop(0.08, '#46534c'); l.addColorStop(1, '#2b3530');
    g.fillStyle = l; g.fillRect(0, lip, W, H - lip); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, lip, W, 1);
  }
  /** Face of a plate. squash is the visible width, 1 = straight on. up shifts the number above the hub. */
  face(p, x, y, r, squash, up = 0.52) {
    const { g } = this; g.save(); g.translate(x, y); g.scale(Math.max(0.02, squash), 1);
    const l = g.createLinearGradient(-r, -r, r, r); l.addColorStop(0, shade(p.c, 0.2)); l.addColorStop(0.45, p.c); l.addColorStop(1, shade(p.c, -0.34));
    g.fillStyle = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    if (r > 7) {
      g.lineWidth = Math.max(1, r * 0.035); g.strokeStyle = shade(p.c, -0.42); g.beginPath(); g.arc(0, 0, r * 0.88, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(0, 0, r * 0.92, Math.PI * 0.95, Math.PI * 1.75); g.stroke();
    }
    if (squash > 0.35) {
      if (up > 0.4) { g.fillStyle = '#c9cfd1'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill(); g.fillStyle = '#1c2220'; g.beginPath(); g.arc(0, 0, r * 0.1, 0, 7); g.fill(); }
      const s = String(p.v); g.fillStyle = p.t; g.font = `800 ${r * (up > 0.4 ? 0.52 : s.length > 3 ? 0.8 : s.length > 2 ? 0.9 : 1.05)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, -r * up);
    } else { g.fillStyle = '#c9cfd1'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill(); }
    g.restore();
  }
  plate(o, x, y) {
    const { g } = this, p = plateOf(this.unit, o.v), R = this.radius(o.v), rk = this.rack.find((q) => q.v === o.v)?.r || R;
    const f = o.f, r = rk + (R - rk) * smooth(0, 0.8, f), yaw = 0.06 + f * 1.44, edge = Math.sin(yaw), wide = Math.cos(yaw), t = this.thick(o.v) * edge, side = o.side || 1;
    if (o.a <= 0.01) return;
    g.save(); g.globalAlpha = o.a;
    if (o.held) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 10; }
    const fw = r * wide, x1 = x - (side * t) / 2, x2 = x + (side * t) / 2;
    const l = g.createLinearGradient(0, y - r, 0, y + r);
    l.addColorStop(0, shade(p.c, -0.5)); l.addColorStop(0.14, shade(p.c, 0.12)); l.addColorStop(0.27, shade(p.c, 0.34)); l.addColorStop(0.42, p.c); l.addColorStop(0.8, shade(p.c, -0.4)); l.addColorStop(1, shade(p.c, -0.66));
    g.fillStyle = l; g.beginPath(); g.moveTo(x1, y - r); g.lineTo(x2, y - r); g.ellipse(x2, y, fw, r, 0, -Math.PI / 2, Math.PI / 2, side < 0); g.lineTo(x1, y + r); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0;
    if (f > 0.5) { // machined grooves and the number, stamped on the edge
      g.globalAlpha = o.a * smooth(0.5, 0.95, f); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x - side * t * 0.36 - 0.5, y - r + 1, 1, 2 * r - 2); g.fillRect(x + side * t * 0.4 - 0.5, y - r + 1, 1, 2 * r - 2);
      g.save(); g.translate(x + side * fw * 0.35, y - r * 0.5); g.rotate(side < 0 ? -Math.PI / 2 : Math.PI / 2); g.fillStyle = p.t; g.textAlign = 'center'; g.textBaseline = 'middle';
      const s = String(o.v), w = 2 * r * 0.44; let fs = Math.min(this.thick(o.v) * 0.95, 34); g.font = `800 ${fs}px ${FONT}`; const mw = g.measureText(s).width; if (mw > w) { fs *= w / mw; g.font = `800 ${fs}px ${FONT}`; }
      g.fillText(s, 0, fs * 0.06); g.restore(); g.globalAlpha = o.a;
    }
    this.face(p, x1, y, r, wide);
    g.restore();
  }
}

/** Half a loaded bar as an SVG string: what to put on one side, for lists. flip hangs it from the right edge. */
export function miniBar(plates, unit, kind = 'bar', h = 56, flip = false) {
  const R = h / 2 - 1, k = h / 74, y = R + 1, belt = kind === 'belt', id = `m${Math.round(h)}`, f = (n) => n.toFixed(1), base = (belt ? 22 : 34) * k, parts = [];
  let x = base;
  for (const v of plates) { const p = plateOf(unit, v), w = p.w * k * 0.92; parts.push({ p, v, x, w, r: R * (p.d / 450) }); x += w + 1; }
  const W = Math.max(x + (belt ? 22 : 16) * k, 78 * k), X = (a, w) => f(flip ? W - a - w : a);
  const box = (a, w, r, rx, fill) => `<rect x="${X(a, w)}" y="${f(y - r)}" width="${f(w)}" height="${f(2 * r)}" rx="${f(rx)}" fill="${fill}"/>`;
  let out = '';
  if (belt) for (let a = 0, i = 0; a < W; a += 7 * k, i++) out += i % 2 ? box(a, 9 * k, 1.2 * k, 1, '#6d777b') : `<rect x="${X(a, 9 * k)}" y="${f(y - 3.4 * k)}" width="${f(9 * k)}" height="${f(6.8 * k)}" rx="${f(3.4 * k)}" fill="none" stroke="#6d777b" stroke-width="${f(2.2 * k)}"/>`;
  else out += box(0, base, 3 * k, 0, `url(#${id}s)`) + box(base - 7 * k, 6 * k, 10 * k, 1, `url(#${id}s)`) + box(base, W - base, 5.5 * k, 1, `url(#${id}s)`);
  for (const { p, v, x: a, w, r } of parts) {
    const s = num(v), fs = Math.min(w * 0.92, (r * 1.7) / (s.length * 0.42));
    out += box(a, w, r, 2.4 * k, p.c) + box(a, w, r, 2.4 * k, `url(#${id})`) + `<text transform="translate(${f(+X(a, w) + w / 2)} ${f(y)}) rotate(${flip ? -90 : 90})" text-anchor="middle" dominant-baseline="central" font-size="${f(fs)}" fill="${p.t}">${s}</text>`;
  }
  return `<svg class="mini" width="${f(W)}" height="${h}" viewBox="0 0 ${f(W)} ${h}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".22" stop-color="#fff" stop-opacity=".28"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a8488"/><stop offset=".25" stop-color="#f0f3f4"/><stop offset=".7" stop-color="#737d81"/><stop offset="1" stop-color="#939da0"/></linearGradient></defs>${out}</svg>`;
}
