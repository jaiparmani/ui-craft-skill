// Mini player to full player. One element, one number (p: 0 mini, 1 open). The hand sets p directly,
// a spring carries it the rest of the way, and either can take over from the other at any moment.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export function createSheet({ root, sleeve, mini, slot, isPhone, onChange }) {
  let p = 0, v = 0, target = 0, raf = 0, last = 0, geo = null, hand = null;
  const full = () => [root.querySelector('.now .label'), root.querySelector('.sections'), root.querySelector('.fault'), root.querySelector('.shut'), root.querySelector('.dial'), root.querySelector('.ctrl')];
  function measure() {
    sleeve.style.transform = ''; const H = innerHeight, m = mini.getBoundingClientRect(), s = slot.getBoundingClientRect(), f = sleeve.getBoundingClientRect(); geo = { H, top: m.top, bottom: H - m.bottom, s, f, travel: m.top };
  }
  function apply() {
    if (!isPhone()) return; if (!geo) measure(); const { s, f, top, bottom } = geo, q = Math.max(0, Math.min(1.04, p)), i = 1 - q;
    root.style.setProperty('--p', q.toFixed(4)); root.style.clipPath = q >= 1 ? 'none' : `inset(${Math.max(0, top * i)}px 0 ${Math.max(0, bottom * i)}px 0)`;
    const k = s.width / f.width; sleeve.style.transform = q === 1 ? '' : `translate(${(s.left - f.left) * i}px,${(s.top - f.top) * i}px) scale(${1 + (k - 1) * i})`;
  }
  function frame(t) {
    raf = 0; const dt = Math.min(.032, (t - last) / 1000 || .016); last = t; if (hand?.moved) return; const x = p - target; v += (-300 * x - 32 * v) * dt; p += v * dt;
    if (Math.abs(p - target) < .0015 && Math.abs(v) < .02) { p = target; v = 0; apply(); root.classList.remove('moving'); return; } apply(); run();
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const state = () => { const ph = isPhone(), open = target === 1; full().forEach((e) => { e.inert = ph && !open; }); mini.inert = ph && open; onChange(ph && open); };
  function to(n, vel) { target = n; if (vel != null) v = vel; state(); if (!isPhone()) { p = n; return; } if (reduced.matches) { p = n; v = 0; geo = null; measure(); apply(); return; } if (!geo) { measure(); } root.classList.add('moving'); last = performance.now(); run(); }
  function drag(el, filter) {
    el.addEventListener('pointerdown', (e) => { if (!isPhone() || e.button || (filter && !filter(e))) return; if (p === 0 || p === 1) { measure(); apply(); } hand = { id: e.pointerId, y: e.clientY, x: e.clientX, p, moved: false, s: [[performance.now(), e.clientY]], el }; });
  }
  addEventListener('pointermove', (e) => { if (!hand || e.pointerId !== hand.id) return; const dy = e.clientY - hand.y; if (!hand.moved) { if (Math.abs(dy) < 7) return; if (Math.abs(e.clientX - hand.x) > Math.abs(dy)) { hand = null; return; } hand.moved = true; root.classList.add('moving'); try { hand.el.setPointerCapture(hand.id); } catch { /* pointer already gone */ } }
    let n = hand.p - dy / geo.travel; if (n > 1) n = 1 + (n - 1) * .12; if (n < 0) n = n * .12; p = n; v = 0; hand.s.push([performance.now(), e.clientY]); if (hand.s.length > 8) hand.s.shift(); apply(); });
  const up = (e) => { if (!hand || e.pointerId !== hand.id) return; const h = hand; hand = null; if (!h.moved) { if (p !== target) run(); return; } const now = performance.now(), a = h.s.filter((q) => now - q[0] < 100), d = a.length > 1 ? a[a.length - 1][0] - a[0][0] : 0, vy = d > 5 ? -(a[a.length - 1][1] - a[0][1]) / d * 1000 / geo.travel : 0; const goal = p + vy * .18 > .5 ? 1 : 0; api.swallow = now; api.settle(goal, vy); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const reset = () => { geo = null; root.style.clipPath = ''; sleeve.style.transform = ''; root.style.removeProperty('--p'); state(); if (isPhone()) { p = target; v = 0; measure(); apply(); } };
  addEventListener('resize', reset);
  const api = { to, drag, reset, swallow: 0, settle: to, get p() { return p; }, get open() { return target === 1; } };
  return api;
}
