// The cut and the hour, from pre-rendered steps. Works without WebGL and before any 3D is loaded.
const $$ = (s, r = document) => [...r.querySelectorAll(s)], narrow = matchMedia('(max-width: 700px)');
export const clock = (h) => { const m = Math.round(h * 60 / 5) * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
export const cutSrc = (id, i) => `assets/${id}/${narrow.matches ? 'cutp' : 'cut'}-${i}.webp`;
const cache = new Map();
export const still = (src) => { if (!cache.has(src)) { const im = new Image(); im.src = src; cache.set(src, im.decode().then(() => im)); } return cache.get(src); };
// Two stacked images: the lower one is the current step, the upper one fades in over it when a step has decoded.
export function stack(box, under) {
  const over = document.createElement('img'); over.alt = ''; over.className = 'over'; Object.assign(over.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: getComputedStyle(under).objectFit, opacity: 0 }); box.append(over); let want = under.currentSrc || under.src, busy = false, next = null;
  const run = async (src) => { busy = true; try { await still(src); over.src = src; await over.decode().catch(() => {}); await over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 110, fill: 'forwards' }).finished; const s = under.closest('picture')?.querySelector('source'); if (s) s.srcset = src; under.removeAttribute('srcset'); under.src = src; await under.decode().catch(() => {}); over.getAnimations().forEach((a) => a.cancel()); } catch { /* keep the last good step */ } busy = false; if (next) { const n = next; next = null; run(n); } };
  return (src) => { if (src === want) return; want = src; if (busy) next = src; else run(src); };
}
export const keys = (e, input, step) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (!d) return; e.preventDefault(); const rtl = input.dir === 'rtl' && /Left|Right/.test(e.key) ? -1 : 1; input.value = +input.value + d * step * rtl; input.dispatchEvent(new Event('input', { bubbles: true })); };
export function figures(D) {
  for (const f of $$('.cut')) {
    const id = f.dataset.cut, C = D[id].cut, input = f.querySelector('input'), stage = f.querySelector('.cut-stage'), show = stack(stage, stage.querySelector('img')), stops = $$('.stops button', f), rtl = input.dir === 'rtl' ? -1 : 1; let warm = false;
    const preload = () => { if (warm) return; warm = true; for (let i = 0; i <= 10; i++) still(cutSrc(id, i)).catch(() => {}); };
    const names = stops.map((b) => [+b.dataset.v, b.textContent]), set = (v, from) => { v = Math.max(0, Math.min(100, v)); if (from !== 'input') input.value = v; f.style.setProperty('--v', v / 100); f.dataset.now = Math.round(v); show(cutSrc(id, Math.round(v / 10))); let near = names[0]; for (const n of names) if (v >= n[0] - 3) near = n; stops.forEach((b) => b.setAttribute('aria-pressed', Math.abs(+b.dataset.v - v) < 3)); const m = Math.abs(C.to - C.from) * v / 100; input.setAttribute('aria-valuetext', v < 1 ? 'Whole building' : `${m.toFixed(1)} metres in, at ${near[1].toLowerCase()}`); };
    input.addEventListener('input', () => { preload(); set(+input.value, 'input'); }); input.addEventListener('keydown', (e) => keys(e, input, 4)); for (const b of stops) b.addEventListener('click', () => { preload(); glide(+b.dataset.v); });
    let raf; const glide = (to) => { cancelAnimationFrame(raf); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set(to); const a = +input.value, t0 = performance.now(), d = 250 + Math.abs(to - a) * 7; const step = (t) => { const k = Math.min(1, (t - t0) / d); set(a + (to - a) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
    // Dragging anywhere on the model moves the cut too.
    let s = null; stage.addEventListener('pointerdown', (e) => { if (e.button) return; cancelAnimationFrame(raf); preload(); s = { x: e.clientX, v: +input.value, w: stage.clientWidth * 0.7 }; stage.setPointerCapture(e.pointerId); }); stage.addEventListener('pointermove', (e) => { if (s) set(s.v + (e.clientX - s.x) / s.w * 100 * rtl); }); for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { s = null; }); stage.addEventListener('dragstart', (e) => e.preventDefault());
    f.addEventListener('pointerenter', preload); input.addEventListener('focus', preload); new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting) && !navigator.connection?.saveData) { o.disconnect(); (window.requestIdleCallback || setTimeout)(() => setTimeout(preload, 2500)); } }).observe(f); set(+input.value);
  }
  for (const f of $$('.hours')) {
    const H = f.dataset.hours.split(',').map(Number), id = f.dataset.b, input = f.querySelector('input'), box = f.querySelector('.hour-stage'), im = box.querySelector('img'), show = stack(box, im), src = (i) => `assets/${id}/hour-${H[i]}.webp`; let warm = false;
    const preload = () => { if (!warm) { warm = true; H.forEach((_, i) => still(src(i)).catch(() => {})); } }, set = () => { const v = +input.value, i = Math.min(H.length - 2, Math.floor(v)); show(src(Math.round(v))); input.setAttribute('aria-valuetext', clock(H[i] + (H[i + 1] - H[i]) * (v - i)) + ' solar time'); };
    input.addEventListener('input', () => { preload(); set(); }); input.addEventListener('keydown', (e) => keys(e, input, 1)); f.addEventListener('pointerenter', preload); for (const b of $$('.ticks button', f)) b.addEventListener('click', () => { preload(); input.value = b.dataset.v; set(); }); set();
  }
}
