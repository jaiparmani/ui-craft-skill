// The thermometer: a logarithmic kelvin scale whose phase boundaries are detents.
import { K_MIN, K_MAX, kToPos, posToK, kToReduced } from './substances.js';

const NAMES = ['Solid', 'Liquid', 'Gas', 'Plasma'];
export const phaseName = (k, s) => NAMES[Math.min(3, Math.floor(kToReduced(k, s)))];

export class Scale {
  constructor(root, names, onChange) {
    this.el = root; this.names = names; this.onChange = onChange; this.k = 200; this.sub = null;
    root.innerHTML = '<svg aria-hidden="true"></svg><span class="tube" aria-hidden="true"><i class="col"></i></span><span class="need" aria-hidden="true"></span><span class="set" aria-hidden="true"></span>';
    this.svg = root.querySelector('svg'); this.held = -1;
    this.btn = NAMES.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.addEventListener('click', () => this.toPhase(i)); names.append(b); return b; });
    new ResizeObserver(() => this.draw()).observe(root);
    root.addEventListener('pointerdown', (e) => { if (e.button) return; root.setPointerCapture(e.pointerId); this.drag = true; root.classList.add('held'); this.from(e); });
    root.addEventListener('pointermove', (e) => { if (this.drag) this.from(e); });
    for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, () => { this.drag = false; root.classList.remove('held'); });
    root.addEventListener('keydown', (e) => {
      const p = kToPos(this.k), b = this.bounds(); let q = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') q = p + 0.01; else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') q = p - 0.01;
      else if (e.key === 'Home') q = 0; else if (e.key === 'End') q = 1;
      else if (e.key === 'PageUp') q = (b.find((x) => x > p + 0.004) ?? 0.98) + 0.02; else if (e.key === 'PageDown') q = ([...b].reverse().find((x) => x < p - 0.004) ?? 0.02) - 0.02;
      if (q === null) return; e.preventDefault(); this.set(posToK(Math.max(0, Math.min(1, q))), true);
    });
  }
  bounds() { return [this.sub.melt, this.sub.boil, this.sub.ionise].map(kToPos); }
  toPhase(i) { const b = [0, ...this.bounds(), 1]; this.set(posToK(b[i] + (b[i + 1] - b[i]) * [0.62, 0.4, 0.45, 0.6][i]), true); }
  from(e) {
    const r = this.el.getBoundingClientRect(); let p = this.vertical ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; p = Math.max(0, Math.min(1, p));
    // detents: the pointer has to travel a little to leave a boundary
    const grip = 9 / (this.vertical ? r.height : r.width), d = this.bounds().findIndex((x) => Math.abs(x - p) < grip);
    if (d >= 0) { p = this.bounds()[d]; if (this.held !== d) { navigator.vibrate?.(8); this.onDetent?.(d); } } this.held = d;
    this.set(posToK(p), true);
  }
  set(k, user = false) {
    this.k = Math.max(K_MIN, Math.min(K_MAX, k)); const n = Math.round(this.k); this.el.style.setProperty('--p', kToPos(this.k));
    this.el.setAttribute('aria-valuenow', n); if (this.sub) { const ph = phaseName(this.k, this.sub); this.el.setAttribute('aria-valuetext', `${n} kelvin, ${ph.toLowerCase()} range`); this.btn.forEach((b, i) => b.setAttribute('aria-pressed', NAMES[i] === ph)); }
    if (user) this.onChange(this.k);
  }
  column(k) { this.el.style.setProperty('--c', kToPos(Math.max(K_MIN, Math.min(K_MAX, k))).toFixed(4)); }
  needle(k) { if (k === null) { this.el.classList.remove('probing'); return; } this.el.classList.add('probing'); this.el.style.setProperty('--n', kToPos(Math.max(K_MIN, Math.min(K_MAX, k))).toFixed(4)); }
  substance(s) { this.sub = s; this.draw(); this.set(this.k); }
  draw() {
    if (!this.sub) return; const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; const V = this.vertical = h > w, L = V ? h : w;
    const at = (k) => { const p = kToPos(k); return V ? h - p * h : p * w; }; let s = '';
    const line = (k, a, b, c) => { const t = at(k); s += V ? `<path class="${c}" d="M${a} ${t}H${b}"/>` : `<path class="${c}" d="M${t} ${a}V${b}"/>`; };
    const O = V ? 26 : 26; // ticks start past the tube
    for (const d of [100, 1000]) for (let m = 10; m < 100; m += d === 100 && L < 420 ? 5 : m < 50 ? 2 : 5) { const k = d * m / 10; line(k, O, O + (m % 10 ? 7 : 13), 'tick'); }
    line(K_MAX, O, O + 13, 'tick');
    for (const k of L < 420 ? [100, 200, 500, 1000, 2000, 5000] : [100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000]) { const t = at(k); s += V ? `<text x="${O + 19}" y="${Math.min(h - 1, Math.max(11, t + 5))}">${k}</text>` : `<text x="${Math.min(w - 14, Math.max(0, t))}" y="${O + 29}" text-anchor="${k === 100 ? 'start' : 'middle'}">${k}</text>`; }
    for (const k of [this.sub.melt, this.sub.boil, this.sub.ionise]) line(k, 0, O + 13, 'edge');
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); this.svg.innerHTML = s;
    const b = [0, ...this.bounds(), 1]; this.btn.forEach((x, i) => { x.style.setProperty('--a', b[i]); x.style.setProperty('--b', b[i + 1]); });
  }
}
