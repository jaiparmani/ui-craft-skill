// Performance and drawdown on one time axis. The bright part is the period every other view uses.
import { $, clamp, day, mon, spct, pct, say, esc } from './util.js';
import { drawdown } from './calc.js';
const nice = (span, n) => { const s = span / n, p = 10 ** Math.floor(Math.log10(s)); return [1, 2, 5, 10].map((k) => k * p).find((x) => x >= s); };
export const MIN = 63;

export function createTime(app) {
  const S = app.S, box = $('#plot'), svg = $('#timeSvg'), hA = $('#hA'), hB = $('#hB'), mid = $('#hMid'), head = $('#cross');
  let W = 0, H = 0, X, inv, g = null, cross = null, scrub = null;
  const padR = () => (W < 520 ? 6 : 104), padL = 38;

  function render() {
    const r = box.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); if (W < 60 || H < 80) return;
    const P = app.P, [a, b] = S.range, T = P.T, x1 = W - padR(), top = 12, axis = 18, ddH = Math.round((H - axis) * .3), perfB = H - axis - ddH - 14, ddT = perfB + 14, ddB = H - axis;
    X = (t) => padL + (x1 - padL) * t / (T - 1); inv = (x) => clamp(Math.round((x - padL) / (x1 - padL) * (T - 1)), 0, T - 1);
    const series = [['p', P.I, 'Portfolio'], ['b', P.B, 'Benchmark']]; let lo = Infinity, hi = -Infinity;
    for (const [, s] of series) for (let t = 0; t < T; t += 3) { const v = s[t] / s[a] - 1; if (v < lo) lo = v; if (v > hi) hi = v; }
    const what = app.changed() ? app.mix.index : null; if (what) for (const v of what) { lo = Math.min(lo, v - 1); hi = Math.max(hi, v - 1); }
    const st = nice(hi - lo, H > 260 ? 6 : 4), y0 = lo - (hi - lo) * .05, y1 = hi + (hi - lo) * .06, Y = (v) => top + (perfB - top) * (1 - (v - y0) / (y1 - y0));
    const step = Math.max(1, Math.floor(T / ((x1 - padL) * 1.3)));
    const line = (f, s, e) => { let d = ''; for (let t = s; t < e; t += step) d += (d ? 'L' : 'M') + X(t).toFixed(1) + ' ' + f(t).toFixed(1); return d + 'L' + X(e).toFixed(1) + ' ' + f(e).toFixed(1); };
    const dd = drawdown(P.I, 0, T - 1).path, dIn = app.perf.dd, wd = what ? app.mix.dd : null, dMin = Math.min(...dd, wd ? wd.worst : 0, -.05), ds = nice(-dMin, 2), Z = (v) => ddT + (ddB - ddT) * (v / (dMin * 1.04));
    let o = `<defs><clipPath id="cin"><rect x="${X(a)}" y="0" width="${X(b) - X(a)}" height="${H}"/></clipPath><clipPath id="cl"><rect x="0" y="0" width="${X(a)}" height="${H}"/></clipPath><clipPath id="cr"><rect x="${X(b)}" y="0" width="${Math.max(0, x1 - X(b))}" height="${H}"/></clipPath></defs>`;
    o += `<rect class="span" x="${X(a)}" y="0" width="${X(b) - X(a)}" height="${ddB}"/>`;
    for (let v = Math.ceil(y0 / st) * st; v <= y1; v += st) { const y = Y(v); if (y < top - 2) continue; o += `<path class="${Math.abs(v) < 1e-9 ? 'zero' : 'grid'}" d="M${padL} ${y}H${x1}"/><text class="ax" x="${padL - 6}" y="${y + 4}" text-anchor="end">${Math.abs(v) < 1e-9 ? '0%' : spct(v, 0)}</text>`; }
    let ly = ''; for (let t = 1; t < T; t++) { const y = P.dates[t].slice(0, 4); if (y !== P.dates[t - 1].slice(0, 4)) o += `<path class="grid" d="M${X(t)} ${top}V${ddB}"/><text class="ax" x="${X(t) + 4}" y="${H - 4}">${ly = y}</text>`; }
    for (const e of P.data.events) { const x = X(e.a); o += `<rect class="ev" x="${x}" y="${top - 6}" width="${X(e.b) - x}" height="${ddB - top + 6}"/>${W > 620 ? `<text class="evt" x="${x - 4}" y="${top + 13}" text-anchor="end">${esc(e.name)}</text>` : ''}`; }
    const perf = series.map(([k, s]) => `<path class="ln-${k}" d="${line((t) => Y(s[t] / s[a] - 1), 0, T - 1)}"/>`).join('');
    let area = 'M' + X(0) + ' ' + Z(0); for (let t = 0; t < T; t += step) area += `L${X(t).toFixed(1)} ${Z(dd[t]).toFixed(1)}`; area += `L${X(T - 1)} ${Z(dd[T - 1])}L${X(T - 1)} ${Z(0)}Z`;
    let inA = `M${X(a)} ${Z(0)}`; for (let t = a; t <= b; t += step) inA += `L${X(t).toFixed(1)} ${Z(dIn.path[t - a]).toFixed(1)}`; inA += `L${X(b)} ${Z(dIn.path[b - a])}L${X(b)} ${Z(0)}Z`;
    let bands = ''; [0, .05, .1, .15, .2].forEach((d, i) => { const y = Z(-d), yb = i < 4 ? Math.min(ddB, Z(-d - .05)) : ddB; if (y < ddB) bands += `<rect class="f-l${i + 1}" x="${padL}" y="${y}" width="${x1 - padL}" height="${Math.max(0, yb - y)}"/>`; });
    o += `<clipPath id="cd"><path d="${inA}"/></clipPath><g class="away"><g clip-path="url(#cl)">${perf}<path class="dda" d="${area}"/></g><g clip-path="url(#cr)">${perf}<path class="dda" d="${area}"/></g></g>`;
    o += `<g clip-path="url(#cd)">${bands}</g><path class="ddl" d="${inA}"/><g clip-path="url(#cin)">${perf}</g>`;
    for (let v = -ds; v >= dMin; v -= ds) o += `<path class="grid" d="M${padL} ${Z(v)}H${x1}"/><text class="ax" x="${padL - 6}" y="${Z(v) + 4}" text-anchor="end">${pct(v, 0)}</text>`;
    o += `<path class="zero" d="M${padL} ${Z(0)}H${x1}"/>`;
    if (what) { o += `<path class="ln-w" d="${line((t) => Y(what[t - a] - 1), a, b)}"/><path class="ln-w thin" d="${line((t) => Z(wd.path[t - a]), a, b)}"/>`; }
    const wx = X(dIn.to), wy = Z(dIn.worst); o += `<circle class="dot" cx="${wx}" cy="${wy}" r="3"/>`;
    if (padR() > 50) {                                         // direct labels instead of a legend
      const ls = [['p', 'Portfolio', P.I[b] / P.I[a] - 1], ['b', 'Benchmark', P.B[b] / P.B[a] - 1]]; if (what) ls.push(['w', 'What-if mix', what[b - a] - 1]);
      const q = ls.map((l) => ({ l, y: Y(l[2]) + 4 })).sort((m, n) => m.y - n.y); const gap = 30; q.forEach((z, i) => { if (i) z.y = Math.max(z.y, q[i - 1].y + gap); }); const ov = q.at(-1).y + 13 - perfB; if (ov > 0) q.forEach((z) => { z.y -= ov; }); for (let i = q.length - 2; i >= 0; i--) q[i].y = Math.min(q[i].y, q[i + 1].y - gap); if (q[0].y < 12) { const u = 12 - q[0].y; q.forEach((z) => { z.y += u; }); }
      for (const { l, y } of q) o += `<text class="end e-${l[0]}" x="${x1 + 8}" y="${y}">${l[1]}<tspan x="${x1 + 8}" dy="13">${spct(l[2])}</tspan></text>`;
      o += `<text class="end" x="${x1 + 8}" y="${ddT + 10}">Below peak<tspan x="${x1 + 8}" dy="13">${pct(dIn.worst)} worst</tspan></text>`;
    }
    o += '<g id="xh"></g>'; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = o; g = { Y, Z, a, b, what, wd, dIn, x1, ddB };
    hA.style.left = X(a) + 'px'; hB.style.left = X(b) + 'px'; mid.style.left = X(a) + 'px'; mid.style.width = X(b) - X(a) + 'px';
    for (const [h, t, n] of [[hA, a, 'Start'], [hB, b, 'End']]) { h.setAttribute('aria-valuemin', 0); h.setAttribute('aria-valuemax', T - 1); h.setAttribute('aria-valuenow', t); h.setAttribute('aria-valuetext', `${n} ${day(P.dates[t])}`); }
    drawCross(); text();
  }
  function text() {
    const p = app.perf, P = app.P, [a, b] = S.range, yr = p.years >= 1;
    $('#timeSum').textContent = `Portfolio ${spct(p.twr)}, benchmark ${spct(p.bench)}`;
    $('#timeSub').innerHTML = `${day(P.dates[a])} to ${day(P.dates[b])}. Deepest fall ${pct(p.dd.worst)}, ${mon(P.dates[p.dd.from])} to ${mon(P.dates[p.dd.to])}.`;
    $('#twr').textContent = yr ? `${spct(p.twrA)} a year` : spct(p.twr); $('#mwr').textContent = yr ? `${spct(p.irr)} a year` : spct(p.irrPeriod);
  }
  function drawCross() {
    const el = $('#xh', svg); if (!el || !g) return; if (cross === null) { el.innerHTML = ''; head.textContent = ''; return; }
    const P = app.P, t = cross, x = X(t), base = g.a, p = P.I[t] / P.I[base] - 1, b = P.B[t] / P.B[base] - 1, inR = t >= g.a && t <= g.b, d = inR ? g.dIn.path[t - g.a] : null;
    el.innerHTML = `<path class="xl" d="M${x} 0V${g.ddB}"/><circle class="xp" cx="${x}" cy="${g.Y(p)}" r="4"/><rect class="xb" x="${x - 3.5}" y="${g.Y(b) - 3.5}" width="7" height="7"/>${inR && g.what ? `<circle class="xw" cx="${x}" cy="${g.Y(g.what[t - g.a] - 1)}" r="4"/>` : ''}${d !== null ? `<circle class="xp" cx="${x}" cy="${g.Z(d)}" r="3"/>` : ''}`;
    head.innerHTML = `<b>${day(P.dates[t])}</b> <span>Portfolio ${spct(p)}</span> <span>Benchmark ${spct(b)}</span>${inR && g.what ? ` <span class="ov">What-if ${spct(g.what[t - g.a] - 1)}</span>` : ''}${d !== null ? ` <span>${d < -.0005 ? pct(d) + ' below peak' : 'At peak'}</span>` : ''}`;
  }
  const setCross = (t, speak) => { cross = t; drawCross(); if (speak) say(head.textContent); };
  const rx = (e) => e.clientX - box.getBoundingClientRect().left;
  box.addEventListener('pointermove', (e) => { if (!X) return; if (scrub) return scrub(e); if (e.pointerType !== 'touch') setCross(inv(rx(e))); });
  box.addEventListener('pointerleave', () => { if (!scrub && document.activeElement !== box) setCross(null); });
  box.addEventListener('pointerdown', (e) => {
    if (e.button || !X) return; const h = e.target.closest('.rh'), t0 = inv(rx(e)), [a, b] = S.range; box.setPointerCapture(e.pointerId);
    if (h) { h.focus({ preventScroll: true }); const off = t0 - (h === hB ? b : a); scrub = (ev) => { const t = inv(rx(ev)) - off, [s, u] = S.range; if (h === hA) app.setRange(clamp(t, 0, u - MIN), u); else if (h === hB) app.setRange(s, clamp(t, s + MIN, app.P.T - 1)); else { const n = clamp(t, 0, app.P.T - 1 - (b - a)); app.setRange(n, n + b - a); } setCross(null); }; }
    else if (e.pointerType === 'touch') { setCross(t0); scrub = (ev) => setCross(inv(rx(ev))); }
    else { box.focus({ preventScroll: true }); scrub = (ev) => { const t = inv(rx(ev)); if (Math.abs(t - t0) * (g.x1 - padL) / app.P.T < 5) return; let s = Math.min(t, t0), u = Math.max(t, t0); if (u - s < MIN) { if (t < t0) s = Math.max(0, u - MIN); else u = s + MIN; if (u > app.P.T - 1) { u = app.P.T - 1; s = u - MIN; } if (s === 0) u = Math.max(u, MIN); } app.setRange(s, u); setCross(t); }; }
    const end = () => { scrub = null; box.removeEventListener('pointerup', end); box.removeEventListener('pointercancel', end); const [s, u] = S.range; if (s !== a || u !== b) { app.saveRange(); say($('#timeSum').textContent + '. ' + $('#timeSub').textContent); } }; box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  });
  box.addEventListener('dblclick', () => { app.setRange(0, app.P.T - 1); app.saveRange(); });
  box.addEventListener('keydown', (e) => {
    const T = app.P.T, [a, b] = S.range, k = { ArrowLeft: -1, ArrowRight: 1, PageUp: -63, PageDown: 63 }[e.key], n = k && k * (e.shiftKey ? 21 : 1), h = e.target.closest('.rh');
    if (h) { if (!k) return; e.preventDefault(); const j = n * (Math.abs(k) === 1 ? 5 : 1); if (h === hA) app.setRange(clamp(a + j, 0, b - MIN), b); else if (h === hB) app.setRange(a, clamp(b + j, a + MIN, T - 1)); else { const s = clamp(a + j, 0, T - 1 - (b - a)); app.setRange(s, s + b - a); } app.saveRange(); return; }
    if (e.target !== box) return;
    if (k) { e.preventDefault(); setCross(clamp((cross ?? b) + n, 0, T - 1), true); } else if (e.key === 'Home') { e.preventDefault(); setCross(a, true); } else if (e.key === 'End') { e.preventDefault(); setCross(b, true); } else if (e.key === 'Escape') setCross(null);
    else if (e.key === '[' && cross !== null) { app.setRange(Math.min(cross, b - MIN), b); app.saveRange(); } else if (e.key === ']' && cross !== null) { app.setRange(a, Math.max(cross, a + MIN)); app.saveRange(); }
  });
  function table() {
    const P = app.P, [a, b] = S.range, rows = []; let s = a, peak = P.I[a];
    for (let t = a + 1; t <= b; t++) { peak = Math.max(peak, P.I[t]); if (t === b || P.dates[t].slice(0, 7) !== P.dates[t + 1].slice(0, 7)) { rows.push(`<tr><th scope="row">${mon(P.dates[t])}</th><td>${spct(P.I[t] / P.I[s] - 1)}</td><td>${spct(P.B[t] / P.B[s] - 1)}</td><td>${spct(P.I[t] / P.I[a] - 1)}</td><td>${spct(P.B[t] / P.B[a] - 1)}</td><td>${pct(P.I[t] / peak - 1)}</td></tr>`); s = t; } }
    return `<table class="dt"><caption class="vh">Monthly performance</caption><thead><tr><th scope="col">Month</th><th scope="col">Portfolio</th><th scope="col">Benchmark</th><th scope="col">Portfolio to date</th><th scope="col">Benchmark to date</th><th scope="col">Below peak</th></tr></thead><tbody>${rows.reverse().join('')}</tbody></table>`;
  }
  new ResizeObserver(() => render()).observe(box);
  return { render, table };
}
