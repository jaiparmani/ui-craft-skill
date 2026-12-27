// Springs, velocity, sound and vibration shared by every gesture.
import { S } from './store.js';
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** One number on a spring. Can be grabbed, re-aimed and given a velocity at any moment. */
export class Spring {
  constructor(fn, { k = 320, z = 0.86, m = 1, v = 0 } = {}) { Object.assign(this, { fn, k, z, m, x: v, v: 0, to: v }); }
  set(x) { cancelAnimationFrame(this.raf); this.raf = 0; this.x = this.to = x; this.v = 0; this.fn(x); }
  go(to, v = this.v, done) {
    this.to = to; this.v = v; this.done = done;
    if (reduced()) { this.set(to); done?.(); return; }
    if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.tick(t)); }
  }
  tick(t) {
    let dt = Math.min(0.04, Math.max(0.001, (t - this.last) / 1000)); this.last = t;
    const c = 2 * this.z * Math.sqrt(this.k * this.m);
    for (; dt > 0; dt -= 1 / 240) { const h = Math.min(dt, 1 / 240); this.v += ((-this.k * (this.x - this.to) - c * this.v) / this.m) * h; this.x += this.v * h; }
    if (Math.abs(this.x - this.to) < 0.3 && Math.abs(this.v) < 8) { this.raf = 0; this.x = this.to; this.v = 0; this.fn(this.x); this.done?.(); return; }
    this.fn(this.x);
    this.raf = requestAnimationFrame((q) => this.tick(q));
  }
}

/** Pointer velocity over the last 90 ms, in px/s. */
export class Velocity {
  constructor() { this.p = []; }
  add(e) { const t = performance.now(); this.p.push([t, e.clientX, e.clientY]); while (this.p.length > 2 && t - this.p[0][0] > 90) this.p.shift(); }
  get() {
    if (this.p.length < 2 || performance.now() - this.p.at(-1)[0] > 90) return { x: 0, y: 0 };
    const a = this.p[0], b = this.p.at(-1), d = Math.max(8, b[0] - a[0]) / 1000;
    return { x: (b[1] - a[1]) / d, y: (b[2] - a[2]) / d };
  }
}
/** UIScrollView resistance past a limit. */
export const rubber = (over, dim) => (over * 0.55 * dim) / (dim + 0.55 * Math.abs(over));

export const buzz = (p) => { if (S.vib) try { navigator.vibrate?.(p); } catch { /* not allowed yet */ } };
export const canBuzz = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;

let ac, noise;
function audio() {
  if (!S.sound) return null;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume();
    if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * 0.12, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    return ac;
  } catch { return null; }
}
function tone(a, f, t, len, vol, type = 'sine') {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + len);
}
/** Steel on steel: inharmonic partials of a struck disc plus a short scrape. Bigger plate, lower and longer. */
export function clank(kg, force = 1) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + 0.005, size = clamp(kg / 25, 0.05, 1), f = 1500 - 1020 * Math.sqrt(size), g = 0.1 * clamp(force, 0.25, 1);
  [1, 1.58, 2.24, 2.92, 4.16].forEach((r, i) => tone(a, f * r * (1 + Math.random() * 0.012), t, (0.16 + size * 0.42) / (1 + i * 0.55), (g * (0.6 + size * 0.4)) / (1 + i)));
  const n = a.createBufferSource(), b = a.createBiquadFilter(), v = a.createGain();
  n.buffer = noise; b.type = 'bandpass'; b.frequency.value = 2600 - size * 1300; b.Q.value = 0.8; v.gain.value = g * 1.6;
  n.connect(b).connect(v).connect(a.destination); n.start(t);
  if (size > 0.35) tone(a, 74, t, 0.14, g * 1.5);
}
export function thud(kg) { const a = audio(); if (!a) return; const t = a.currentTime + 0.005; tone(a, 58 + 50 / (1 + kg / 5), t, 0.2, 0.2); }
export function bell() { const a = audio(); if (!a) return; const t = a.currentTime + 0.02; [0, 0.34, 0.68].forEach((d) => { tone(a, 880, t + d, 0.26, 0.12, 'triangle'); tone(a, 1320, t + d, 0.2, 0.05); }); }
export function tick() { const a = audio(); if (a) tone(a, 1900, a.currentTime, 0.03, 0.025, 'square'); }
