// Paints the parts of our own markup we use (text, boxes, simple SVG, fields) to a canvas, so a covered pane's
// text can be refracted by the glass above it. Not a general HTML renderer.
const num = (v) => parseFloat(v) || 0;
const solid = (c) => c && c !== 'transparent' && !/(,|\/)\s*0\)$/.test(c);

export function paintInk(el, w, h, dpr, ink) {
  const cv = ink?.canvas || document.createElement('canvas');
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.scale(dpr, dpr);
  const o = el.getBoundingClientRect(); walk(el, x, o.left, o.top, true);
  return { canvas: cv, version: (ink?.version || 0) + 1 };
}
function font(x, cs) { x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.fillStyle = cs.color; if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; x.textBaseline = 'alphabetic'; }
function line(x, text, r, ox, oy) { const m = x.measureText('Hg'); const a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; x.fillText(text, r.left - ox, r.top - oy + (r.height - a - d) / 2 + a); }

function walk(e, x, ox, oy, root) {
  if (e.hasAttribute('data-noink')) return;
  const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
  const op = root ? 1 : num(cs.opacity); if (op < .02) return;
  const r = e.getBoundingClientRect(), L = r.left - ox, T = r.top - oy;
  x.save(); x.globalAlpha *= op;
  if (e.namespaceURI.endsWith('svg')) { if (e.tagName !== 'svg') shape(e, x, cs, ox, oy); else for (const k of e.children) walk(k, x, ox, oy); if (e.tagName === 'g') for (const k of e.children) walk(k, x, ox, oy); x.restore(); return; }
  const rad = Math.min(num(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2), bw = num(cs.borderTopWidth), bb = num(cs.borderBottomWidth);
  if (!root && solid(cs.backgroundColor)) { x.fillStyle = cs.backgroundColor; x.beginPath(); x.roundRect(L, T, r.width, r.height, rad); x.fill(); }
  if (!root && bw && num(cs.borderLeftWidth) && solid(cs.borderTopColor)) { x.strokeStyle = cs.borderTopColor; x.lineWidth = bw; x.beginPath(); x.roundRect(L + bw / 2, T + bw / 2, r.width - bw, r.height - bw, rad); x.stroke(); }
  else if (!root) { if (bb && solid(cs.borderBottomColor)) { x.fillStyle = cs.borderBottomColor; x.fillRect(L, T + r.height - bb, r.width, bb); } if (bw && solid(cs.borderTopColor)) { x.fillStyle = cs.borderTopColor; x.fillRect(L, T, r.width, bw); } }
  if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { x.beginPath(); x.rect(L, T, r.width, r.height); x.clip(); }
  if (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && e.type !== 'range')) {
    font(x, cs); const lh = num(cs.lineHeight) || num(cs.fontSize) * 1.4, px = num(cs.paddingLeft), W = e.clientWidth - px - num(cs.paddingRight); let y = T + num(cs.paddingTop) - e.scrollTop;
    const rows = []; if (e.tagName === 'INPUT') { y = T + (r.height - lh) / 2; rows.push(e.value || e.placeholder); } else for (const para of e.value.split('\n')) { let cur = ''; for (const word of para.split(/(?<=\s)/)) { if (cur && x.measureText((cur + word).trimEnd()).width > W) { rows.push(cur); cur = word; } else cur += word; } rows.push(cur); }
    for (const t of rows) { if (y > T - lh && y < T + r.height) line(x, t, { left: r.left + px, top: y + oy, height: lh }, ox, oy); y += lh; }
  } else for (const n of e.childNodes) {
    if (n.nodeType === 1) { walk(n, x, ox, oy); continue; }
    if (n.nodeType !== 3 || !n.data.trim()) continue;
    font(x, cs); const g = document.createRange(); g.selectNodeContents(n); const rs = g.getClientRects();
    if (rs.length === 1) { line(x, n.data.replace(/\s+/g, ' ').trim(), rs[0], ox, oy); continue; }
    for (const m of n.data.matchAll(/\S+/g)) { g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const q = g.getClientRects()[0]; if (q) line(x, m[0], q, ox, oy); }
  }
  x.restore();
}
function shape(e, x, cs, ox, oy) {
  const m = e.getScreenCTM?.(); if (!m) return; const g = (k) => e[k].baseVal.value; let p;
  if (e.tagName === 'path') p = new Path2D(e.getAttribute('d')); else p = new Path2D();
  if (e.tagName === 'line') { p.moveTo(g('x1'), g('y1')); p.lineTo(g('x2'), g('y2')); } else if (e.tagName === 'circle') p.arc(g('cx'), g('cy'), g('r'), 0, 7); else if (e.tagName === 'rect') p.rect(g('x'), g('y'), g('width'), g('height'));
  else if (e.tagName === 'text') { const r = e.getBoundingClientRect(); font(x, cs); x.fillStyle = cs.fill; x.textAlign = 'center'; const k = m.a; x.font = `${cs.fontWeight} ${num(cs.fontSize) * k}px ${cs.fontFamily}`; line(x, e.textContent, { left: r.left + r.width / 2, top: r.top, height: r.height }, ox, oy); x.textAlign = 'left'; return; }
  else if (e.tagName !== 'path') return;
  const M = new DOMMatrix([m.a, m.b, m.c, m.d, m.e - ox, m.f - oy]), q = new Path2D(); q.addPath(p, M); p = q; x.save(); const k = cs.vectorEffect === 'non-scaling-stroke' ? 1 : Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  if (cs.fill !== 'none' && solid(cs.fill)) { x.fillStyle = cs.fill; x.fill(p); }
  if (cs.stroke !== 'none' && solid(cs.stroke)) { x.strokeStyle = cs.stroke; x.lineWidth = num(cs.strokeWidth) * k; x.lineCap = cs.strokeLinecap; x.lineJoin = cs.strokeLinejoin; x.stroke(p); }
  x.restore();
}

// What is left of a box once rounded rectangles lie on top of it, as a clip-path. Overlapping covers are handled
// by cutting the box into horizontal bands (a single even-odd path would re-open where two covers overlap).
export function uncovered(box, covers) {
  const cs = covers.filter((c) => c.x < box.x + box.w && c.x + c.w > box.x && c.y < box.y + box.h && c.y + c.h > box.y);
  if (!cs.length) return '';
  const ys = new Set([0, box.h]);
  for (const c of cs) { const t = c.y - box.y, b = t + c.h; for (let i = 0; i <= c.r; i += 2) { ys.add(t + i); ys.add(b - i); } ys.add(t + c.r); ys.add(b - c.r); }
  const Y = [...ys].filter((y) => y >= 0 && y <= box.h).sort((a, b) => a - b); let d = '', prev = '', from = 0;
  const flush = (to) => { if (prev) for (const s of prev.split(';')) { const [a, b] = s.split(','); d += `M${a} ${from.toFixed(1)}H${b}V${to.toFixed(1)}H${a}Z`; } };
  for (let i = 0; i < Y.length - 1; i++) {
    const m = (Y[i] + Y[i + 1]) / 2 + box.y, holes = [];
    for (const c of cs) { if (m < c.y || m > c.y + c.h) continue; const k = Math.min(m - c.y, c.y + c.h - m), ins = k < c.r ? c.r - Math.sqrt(Math.max(0, c.r * c.r - (c.r - k) ** 2)) : 0; holes.push([c.x + ins - box.x, c.x + c.w - ins - box.x]); }
    holes.sort((a, b) => a[0] - b[0]); let x = 0; const keep = [];
    for (const [a, b] of holes) { if (a > x) keep.push(x.toFixed(1) + ',' + Math.min(a, box.w).toFixed(1)); x = Math.max(x, b); if (x >= box.w) break; }
    if (x < box.w) keep.push(x.toFixed(1) + ',' + box.w.toFixed(1));
    const key = keep.join(';'); if (key !== prev) { flush(Y[i]); prev = key; from = Y[i]; }
  }
  flush(box.h); return `path("${d || 'M0 0'}")`;
}
