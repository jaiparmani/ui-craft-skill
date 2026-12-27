// Sheets with detents, swipe rows, drag to reorder, long press, toast and announcements.
import { Spring, Velocity, rubber, buzz, clamp } from './feel.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const desk = () => matchMedia('(min-width: 1024px) and (min-height: 560px)').matches;

let liveT;
export function say(text) { const l = $('#live'); clearTimeout(liveT); l.textContent = ''; liveT = setTimeout(() => { l.textContent = text; }, 60); }

let toastT, toastFn;
export function toast(text, label, fn) {
  const t = $('#toast'); clearTimeout(toastT); toastFn = fn;
  $('#toast-text').textContent = text; const b = $('#toast-btn'); b.hidden = !fn; b.textContent = label || '';
  t.hidden = false; toastT = setTimeout(hideToast, fn ? 12000 : 5000);
}
export function hideToast() { $('#toast').hidden = true; toastFn = null; }
$('#toast-btn').onclick = () => { const f = toastFn; hideToast(); f?.(); }; $('#toast-x').onclick = hideToast; // modules run after parsing

/** A panel pinned to the bottom edge. detents() returns visible heights in px, smallest first. Follows the finger, keeps its speed. */
export function detentPanel(el, grip, { detents, onRest, onDrag, canClose }) {
  let i = 0, d = null;
  const H = () => el.offsetHeight;
  const sp = new Spring((v) => { el.style.transform = desk() && !el.dataset.always ? '' : `translate3d(0,${Math.max(-60, H() - v)}px,0)`; onDrag?.(v); }, { k: 300, z: 0.88 });
  const api = {
    get i() { return i; }, sp,
    to(n, v = 0, done) { i = n; sp.go(n < 0 ? 0 : detents()[n], v, done); onRest?.(n); },
    jump(n) { i = n; sp.set(n < 0 ? 0 : detents()[n]); onRest?.(n); },
  };
  grip.addEventListener('pointerdown', (e) => {
    if (e.button || desk() || d || e.target.closest('[data-nodrag]')) return;
    d = { id: e.pointerId, y: e.clientY, x0: sp.x, vel: new Velocity(), moved: false }; d.vel.add(e);
  });
  addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) { if (Math.abs(e.clientY - d.y) < 6) return; d.moved = true; try { grip.setPointerCapture(d.id); } catch { /* gone */ } }
    d.vel.add(e); const max = detents().at(-1), min = canClose ? 0 : detents()[0]; let v = d.x0 - (e.clientY - d.y);
    if (v > max) v = max + rubber(v - max, 200); if (v < min) v = min + rubber(v - min, 200);
    sp.set(v);
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (!q.moved) return;
    const v = -q.vel.get().y, aim = sp.x + v * 0.2, all = detents(); let best = 0;
    all.forEach((h, n) => { if (Math.abs(h - aim) < Math.abs(all[best] - aim)) best = n; });
    if (canClose && aim < all[0] * 0.55) { canClose(v); return; }
    if (best !== i) buzz(8); api.to(best, v);
    grip.dataset.dragged = '1'; setTimeout(() => delete grip.dataset.dragged, 50);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('resize', () => { if (i >= 0 && !el.hidden) api.jump(Math.min(i, detents().length - 1)); });
  return api;
}

// --- one modal sheet, reused ---------------------------------------------
let panel, opener, onClosed, popped;
const back = () => $$('.app > *:not(.modal)');
export const sheetOpen = () => !$('#modal').hidden;
export function openSheet(title, html, { full, cls = '', after } = {}) {
  const m = $('#modal'), el = $('#sheet'), body = $('#sheet-body');
  const was = sheetOpen();
  $('#sheet-title').textContent = title; body.onclick = body.onchange = null; body.innerHTML = html; el.className = 'sheet ' + cls; onClosed = after; body.scrollTop = 0;
  if (was) { requestAnimationFrame(() => panel.to(panel.i)); return body; }
  opener = document.activeElement; m.hidden = false; back().forEach((x) => { x.inert = true; });
  const vh = () => innerHeight;
  panel ||= detentPanel(el, $('#sheet-grip'), {
    detents: () => { const top = $('#sheet').offsetHeight, want = Math.min(top, $('#sheet-grip').offsetHeight + body.scrollHeight + 12); return want < vh() * 0.6 ? [want] : [Math.round(vh() * 0.58), want]; },
    onDrag: (v) => { $('#scrim').style.opacity = clamp(v / (vh() * 0.4), 0, 1); body.style.maxHeight = desk() ? '' : Math.max(120, v - $('#sheet-grip').offsetHeight) + 'px'; },
    canClose: (v) => closeSheet(v),
  });
  panel.sp.set(0); if (!desk()) panel.to(full ? panelCount() - 1 : 0); else { $('#scrim').style.opacity = 1; body.style.maxHeight = ''; }
  popped = false; history.pushState({ sheet: 1 }, '');
  $('#sheet-title').focus({ preventScroll: true });
  return body;
}
const panelCount = () => { const h = innerHeight, want = Math.min($('#sheet').offsetHeight, $('#sheet-grip').offsetHeight + $('#sheet-body').scrollHeight + 12); return want < h * 0.6 ? 1 : 2; };
export function closeSheet(v = 0) {
  if (!sheetOpen()) return Promise.resolve();
  return new Promise((ok) => {
    const fin = () => {
      $('#modal').hidden = true; back().forEach((x) => { x.inert = false; }); $('#sheet-body').innerHTML = '';
      const f = onClosed; onClosed = null; if (opener?.isConnected) opener.focus({ preventScroll: true });
      if (!popped) { popped = true; let one = false; const go = () => { if (one) return; one = true; removeEventListener('popstate', go); f?.(); ok(); }; addEventListener('popstate', go); setTimeout(go, 250); history.back(); } else { f?.(); ok(); }
    };
    if (desk()) fin(); else panel.to(-1, v, fin);
  });
}
/** The browser's Back closes the sheet instead of leaving the screen. */
export function onPop() { if (sheetOpen() && !popped) { popped = true; closeSheet(); return true; } return false; }

/** Swipe a row right to complete, left to delete. Vertical scrolling is untouched. */
export function swipe(row, face, { right, left }) {
  let d = null; const sp = new Spring((x) => { face.style.transform = x ? `translate3d(${x}px,0,0)` : ''; row.dataset.dir = x > 2 ? 'right' : x < -2 ? 'left' : ''; }, { k: 420, z: 0.82 });
  row.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button,select,input')) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: sp.x, vel: new Velocity(), on: false, arm: false }; d.vel.add(e); });
  row.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { d = null; return; } if (Math.abs(dx) < 8) return; d.on = true; row.setPointerCapture(e.pointerId); }
    d.vel.add(e); let x = d.x0 + dx; if ((x > 0 && !right) || (x < 0 && !left)) x = rubber(x, 90);
    const arm = Math.abs(x) > row.offsetWidth * 0.3; if (arm !== d.arm) { d.arm = arm; row.dataset.arm = arm ? '1' : ''; buzz(12); }
    sp.set(x);
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (!q.on) return;
    const v = q.vel.get().x, aim = sp.x + v * 0.18, w = row.offsetWidth; row.dataset.arm = '';
    if (e.type !== 'pointercancel' && aim > w * 0.38 && right) { buzz(20); sp.go(0, v * 0.3, null); right(); } else if (e.type !== 'pointercancel' && aim < -w * 0.38 && left) { buzz(20); sp.go(-w, v, left); } else sp.go(0, v);
  };
  row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end);
}

/** Drag a handle to reorder; arrow keys do the same. */
export function reorder(list, onMove) {
  const items = () => [...list.children].filter((x) => x.matches('[data-item]'));
  $$('[data-grab]', list).forEach((h) => {
    const it = h.closest('[data-item]');
    h.addEventListener('keydown', (e) => { const s = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!s) return; e.preventDefault(); const i = items().indexOf(it), j = i + s; if (j >= 0 && j < items().length) onMove(i, j, true); });
    h.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); h.focus({ preventScroll: true }); h.setPointerCapture(e.pointerId);
      const all = items(), from = all.indexOf(it), rects = all.map((x) => x.getBoundingClientRect()), y0 = e.clientY, hgt = rects[from].height, vel = new Velocity(); let to = from; vel.add(e);
      const sp = new Spring((y) => { it.style.transform = `translate3d(0,${y}px,0) scale(1.015)`; }, { k: 420, z: 0.85 });
      it.classList.add('lifted'); all.forEach((x) => { if (x !== it) x.classList.add('shift'); }); buzz(12);
      const mv = (q) => {
        vel.add(q); let dy = q.clientY - y0; const lo = rects[0].top - rects[from].top, hi = rects.at(-1).bottom - rects[from].bottom;
        if (dy < lo) dy = lo + rubber(dy - lo, 90); if (dy > hi) dy = hi + rubber(dy - hi, 90); sp.set(dy);
        const mid = rects[from].top + dy + hgt / 2; let n = from; rects.forEach((r, i) => { const c = r.top + r.height / 2; if (i > from && mid > c) n = Math.max(n, i); if (i < from && mid < c) n = Math.min(n, i); });
        if (n !== to) { to = n; buzz(8); all.forEach((x, i) => { if (x !== it) x.style.transform = i > from && i <= to ? `translateY(${-hgt}px)` : i < from && i >= to ? `translateY(${hgt}px)` : ''; }); }
      };
      const up = () => {
        h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
        const goal = to === from ? 0 : to > from ? rects[to].bottom - rects[from].bottom : rects[to].top - rects[from].top;
        sp.go(goal, vel.get().y, () => { all.forEach((x) => { x.style.transform = ''; x.classList.remove('shift', 'lifted'); }); if (to !== from) onMove(from, to); });
      };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
  });
}

let held = false;
/** Long press, on anything carrying data-hold. The same thing always has a visible button too. */
export function longPress(root, fn) {
  let t, s;
  root.addEventListener('pointerdown', (e) => { const el = e.target.closest('[data-hold]'); if (!el || e.button || e.target.closest('[data-grab]')) return; s = [e.clientX, e.clientY]; clearTimeout(t); t = setTimeout(() => { buzz(25); held = true; setTimeout(() => { held = false; }, 700); fn(el.dataset.hold); }, 480); });
  root.addEventListener('pointermove', (e) => { if (s && Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 8) clearTimeout(t); });
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, () => clearTimeout(t));
  root.addEventListener('click', (e) => { if (held) { e.stopPropagation(); e.preventDefault(); held = false; } }, true);
  root.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-hold]') && matchMedia('(pointer: coarse)').matches) e.preventDefault(); });
}
