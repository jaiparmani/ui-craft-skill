export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((k) => k != null)); return e;
}
export function svg(tag, props = {}, ...kids) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; }
export const icon = (d) => svg('svg', { viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true' }, svg('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

const KEY = 'prism.v1.'; const mem = {};
export const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? (mem[k] ?? d) : JSON.parse(v); } catch { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private mode: kept for this visit */ } },
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => calm.matches;
export class Spring {
  constructor(x = 0, k = 320, c = 32) { this.x = x; this.t = x; this.v = 0; this.k = k; this.c = c; }
  set(x) { this.x = this.t = x; this.v = 0; return this; }
  to(t, v) { this.t = t; if (v != null) this.v = v; if (reduced()) this.set(t); return this; }
  step(dt) { // returns true while moving
    if (this.x === this.t && !this.v) return false;
    const n = Math.max(1, Math.ceil(dt / .006)), s = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - this.c * this.v) * s; this.x += this.v * s; }
    if (Math.abs(this.v) < .02 && Math.abs(this.x - this.t) < .002 * Math.max(1, Math.abs(this.t) * .05)) { this.x = this.t; this.v = 0; }
    return true;
  }
}
let liveT; export function say(msg) { clearTimeout(liveT); const l = $('#live'); l.textContent = ''; liveT = setTimeout(() => { l.textContent = msg; }, 60); }
