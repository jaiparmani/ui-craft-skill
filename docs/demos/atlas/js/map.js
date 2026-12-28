// The exposure map: equal-area cells, direct pulls on borders, labels that only appear where they fit.
import { $, esc, clamp, reduced, pct, spct, short, shade, hatch, LEGEND, say, num } from './util.js';
import { outline, plan, draw, mds, inside, bounds, centroid } from './geo.js';
import { groupCorrelation, DIMS } from './calc.js';

const NS = 'http://www.w3.org/2000/svg';
const cv = document.createElement('canvas').getContext('2d'), wCache = new Map();
const textW = (s, px, weight = 500, stretch = 'semi-condensed') => { const k = s + '|' + px + weight; if (!wCache.has(k)) { if (wCache.size > 4000) wCache.clear(); cv.font = `${weight} ${px}px Asap, sans-serif`; try { cv.fontStretch = stretch; } catch { /* older engines measure a little wide */ } wCache.set(k, cv.measureText(s).width); } return wCache.get(k); };
const path = (p) => 'M' + p.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
function chord(p, y) { let a = Infinity, b = -Infinity; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; if ((u[1] <= y) !== (v[1] <= y)) { const x = u[0] + (v[0] - u[0]) * (y - u[1]) / (v[1] - u[1]); a = Math.min(a, x); b = Math.max(b, x); } } return b > a ? [a, b] : null; }
function edgeDist(p, x, y) { let best = Infinity; for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return best; }
function resample(p, n = 36) {
  const L = p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), tot = L.reduce((a, b) => a + b, 0), c = centroid(p);
  let s = 0, bi = 0, bd = Infinity; p.forEach((q, i) => { const d = Math.abs(Math.atan2(q[1] - c[1], q[0] - c[0])); if (d < bd) { bd = d; bi = i; } });
  const out = []; let i = bi, left = 0; for (let k = 0; k < n; k++) { const want = k / n * tot; while (s + L[i] < want && left < p.length) { s += L[i]; i = (i + 1) % p.length; left++; } const t = L[i] ? (want - s) / L[i] : 0, a = p[i], b = p[(i + 1) % p.length]; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  return out;
}

export function createMap(app) {
  const stage = $('#stage'), svg = $('#map'), bases = new Map();
  let W = 0, H = 0, cur = null, base = null, baseKey = '', drag = null, anim = 0, focusI = -1;
  const S = app.S;

  function seeds(dim) {                                     // geography from five years of co-movement
    const P = app.P, c = groupCorrelation(P, dim, 0, P.T - 1), g = mds(c.m);
    // a holding leans towards the groups it moves with
    const idx = (k) => c.names.indexOf(k), series = c.names.map((k) => { const m = P.groups[dim].get(k), s = new Float64Array(P.T); for (const i of m) for (let t = 1; t < P.T; t += 2) s[t] += P.R[i][t]; return s; });
    const h = P.data.holdings.map((x, i) => { let wx = 0, wy = 0, w = 0; const r = P.R[i], own = idx(x[dim]); series.forEach((s, k) => { if (k === own) return; let a = 0, b = 0, d = 0; for (let t = 1; t < P.T; t += 2) { a += r[t] * s[t]; b += s[t] * s[t]; d += r[t] * r[t]; } const q = Math.max(.02, a / Math.sqrt(b * d || 1)) ** 3; w += q; wx += q * g[k][0]; wy += q * g[k][1]; }); return w ? [wx / w, wy / w] : [.5, .5]; });
    return { names: c.names, g, h };
  }
  function ensure() {
    const r = stage.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); if (W < 40 || H < 40) return false;
    const key = [S.group, W, H, S.ccy, S.size, S.failed].join(); if (key === baseKey) return true;
    const P = app.P, poly = outline(W, H, 3), rounds = P.n > 100 ? 8 : 30;
    if (S.group === 'none') base = plan([{ key: 'Portfolio', members: P.pos.map((_, i) => i) }], [[.5, .5]], seeds('sector').h, P.w0, poly, rounds);
    else { const s = seeds(S.group); base = plan(s.names.map((k) => ({ key: k, members: P.groups[S.group].get(k) })), s.g, s.h, P.w0, poly, rounds); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); baseKey = key; bases.clear(); return true;
  }
  const value = (i) => S.shade === 'ret' ? app.rets[i] : S.shade === 'risk' ? (app.w[i] ? app.mix.risk[i] / app.w[i] : 0) : app.moves[i];
  const second = (i) => S.shade === 'risk' ? num(value(i), 1) + '×' : spct(value(i), 0);

  function label(i, cell) {
    const [cx, cy] = cell.c, h = app.P.data.holdings[i], w = app.w[i], big = Math.sqrt(w * W * H * .85), ch = app.edited(i);
    const px = clamp(Math.round(big / 8.2), 11, 19), sub = clamp(px - 2, 11, 15), info = `${pct(w)}  ${second(i)}`;
    const fits = (lines) => { const lh = px * 1.12, tot = lines.length * lh + sub * 1.2; let y = cy - tot / 2; const mid = []; for (const l of [...lines.map((t) => [t, px, 600]), [info, sub, 450]]) { const hh = l[1] * 1.15; for (const yy of [y + 1, y + hh - 1]) { const c = chord(cell.pts, yy); if (!c) return null; mid.push([c, textW(l[0], l[1], l[2]) + 8]); } y += hh; } let lo = -Infinity, hi = Infinity; for (const [c, tw] of mid) { lo = Math.max(lo, c[0] + tw / 2); hi = Math.min(hi, c[1] - tw / 2); } return lo <= hi ? { x: clamp(cx, lo, hi), y: cy - tot / 2, lh, tot } : null; };
    const words = h.name.split(' '), tries = [[h.name]]; for (let k = 1; k < words.length; k++) tries.push([words.slice(0, k).join(' '), words.slice(k).join(' ')]);
    tries.sort((a, b) => (a.length - b.length) || Math.abs(a[0].length - (a[1]?.length || 0)) - Math.abs(b[0].length - (b[1]?.length || 0)));
    let f = null, lines = null; for (const t of [...tries, [h.ticker]]) if ((f = fits(t))) { lines = t; break; }
    if (!f) { const tw = textW(h.ticker, 11, 600), c = chord(cell.pts, cy); if (c && c[1] - c[0] > tw + 5) return { box: [cx - tw / 2, cy - 7, cx + tw / 2, cy + 7], html: `<text x="${((c[0] + c[1]) / 2).toFixed(1)}" y="${(cy + 4).toFixed(1)}" class="nm" font-size="11">${h.ticker}</text>` }; return null; }
    let y = f.y, out = ''; const tw = Math.max(...lines.map((l) => textW(l, px, 600)), textW(info, sub, 450));
    for (const l of lines) { out += `<text x="${f.x.toFixed(1)}" y="${(y + px * .88).toFixed(1)}" class="nm" font-size="${px}">${esc(l)}</text>`; y += f.lh; }
    out += `<text x="${f.x.toFixed(1)}" y="${(y + sub * .95).toFixed(1)}" class="sd" font-size="${sub}"><tspan class="${ch ? 'ed' : ''}">${pct(w)}</tspan><tspan dx="6" class="mv">${second(i)}</tspan></text>`;
    return { box: [f.x - tw / 2, f.y, f.x + tw / 2, f.y + f.tot], html: out };
  }
  const darkAt = (g, map, x, y) => { for (const i of g.members) { const c = map.cells.get(i); if (c && inside(c.pts, x, y)) return /l[45]/.test(shade(value(i), S.shade)); } return null; };
  function groupLabel(g, boxes, n, map) {                         // set along the inside of the longest clear border, as atlases do
    const p = g.pts, runs = []; let run = null;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], an = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (run && Math.abs(Math.atan2(Math.sin(an - run.an), Math.cos(an - run.an))) < .16) { run.pts.push(b); run.len += len; run.an = an; } else runs.push(run = { pts: [a, b], an, len }); }
    const txt = (g.key.length === 3 && S.group === 'ccy' ? g.key : g.key.toUpperCase()), cands = [];
    for (const px of [11, 10]) { const tw = textW(txt, px, 600) * 1.02 + txt.length * px * .13; for (const r of runs) if (r.len > tw + 14) for (const at of [.5, (tw / 2 + 9) / r.len, 1 - (tw / 2 + 9) / r.len]) cands.push({ r, px, tw, at, sc: (Math.abs(r.pts.at(-1)[0] - r.pts[0][0]) / r.len > .5 ? 400 : 0) + r.len - (at === .5 ? 0 : 15) + px * 20 }); }
    cands.sort((a, b) => b.sc - a.sc);
    for (const strict of [true, false]) for (const { r, px, tw, at } of cands) {
      let pts = r.pts, u = at; const d = [pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]]; if (d[0] < -1 || (Math.abs(d[0]) <= 1 && d[1] > 0)) { pts = [...pts].reverse(); u = 1 - at; d[0] *= -1; d[1] *= -1; }
      const l = Math.hypot(...d), up = [d[1] / l, -d[0] / l], m = pts[pts.length >> 1], into = (g.c[0] - m[0]) * up[0] + (g.c[1] - m[1]) * up[1] > 0, off = into ? 6 : -(6 + px * .74);
      const q = pts.map((z, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], e = [b[0] - a[0], b[1] - a[1]], n2 = Math.hypot(...e) || 1; return [z[0] + e[1] / n2 * off, z[1] - e[0] / n2 * off]; });
      const smp = []; { const L = []; let s = 0; for (let k = 0; k < q.length - 1; k++) { const v = Math.hypot(q[k + 1][0] - q[k][0], q[k + 1][1] - q[k][1]); L.push(v); s += v; } for (let k = 0; k <= 12; k++) { let want = s * u - tw / 2 + tw * k / 12, j = 0; while (j < L.length - 1 && want > L[j]) want -= L[j++]; const t = want / L[j]; smp.push([q[j][0] + (q[j + 1][0] - q[j][0]) * t + up[0] * px * .37, q[j][1] + (q[j + 1][1] - q[j][1]) * t + up[1] * px * .37]); } }
      if (smp.some(([x, y]) => boxes.some((b) => x > b[0] - 5 && x < b[2] + 5 && y > b[1] - 6 && y < b[3] + 5) || !inside(p, x, y))) continue;
      const dk = smp.map(([x, y]) => darkAt(g, map, x, y)).filter((v) => v !== null), nd = dk.filter(Boolean).length; if (strict && nd && nd < dk.length) continue;
      for (const [x, y] of smp) boxes.push([x - 4, y - 5, x + 4, y + 5]);
      return `<g class="t-${nd * 2 > dk.length ? 'l5' : 'z'}"><path id="gp${n}" d="M${q.map((z) => z[0].toFixed(1) + ' ' + z[1].toFixed(1)).join('L')}" fill="none"/><text class="gn" font-size="${px}"><textPath href="#gp${n}" startOffset="${(u * 100).toFixed(1)}%">${esc(txt)}</textPath></text></g>`;
    }
    return '';
  }
  const L = {}; for (const k of ['cells', 'hatch', 'dim', 'borders', 'groups', 'labels', 'over', 'handle']) { L[k] = document.createElementNS(NS, 'g'); L[k].setAttribute('class', 'L-' + k); }
  svg.innerHTML = `<defs><pattern id="h1" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 .5H5" class="hl"/></pattern><pattern id="h2" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 .5H3" class="hl"/></pattern><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M1 1h.9M4 4h.9" class="dots"/></pattern></defs>`;
  svg.append(...Object.values(L)); $('#still')?.remove();

  function paint(map, labels = true) {
    let a = '', b = '', c = '', e = '', lab = ''; const boxes = [], hit = app.filterSet, sel = app.selSet();
    for (const [i, cell] of map.cells) {
      const k = shade(value(i), S.shade), d = path(cell.pts); a += `<path d="${d}" class="f-${k}"/>`; if (k === 'l4' || k === 'l5') e += `<path d="${d}"/>`; const q = hatch(k); if (q) b += `<path d="${d}" fill="url(#${q})"/>`;
      if (hit && !hit.has(i)) c += `<path d="${d}"/>`;
      if (labels) { const l = label(i, cell); if (l) { boxes.push(l.box); lab += `<g class="t-${k}${hit && !hit.has(i) ? ' off' : ''}">${l.html}</g>`; } }
    }
    L.cells.innerHTML = a; L.hatch.innerHTML = b; L.borders.innerHTML = e; L.dim.innerHTML = c;
    L.groups.innerHTML = map.groups.map((g) => `<path d="${path(g.pts)}"/>`).join('');
    if (labels && S.group !== 'none') { const order = [...map.groups].sort((x, y) => y.share - x.share); lab += order.map((g, n) => { return groupLabel(g, boxes, n, map); }).join(''); }
    L.labels.innerHTML = lab; over(map, sel);
  }
  function over(map = cur, sel = app.selSet()) {
    if (!map) return; let o = '';
    if (drag?.ghost) o += `<path class="ghost" d="${path(drag.ghost)}"/>`;
    const hov = S.hover;
    if (hov?.kind === 'holding' && map.cells.has(hov.i)) o += `<path class="hov" d="${path(map.cells.get(hov.i).pts)}"/>`;
    if (hov?.kind === 'group') for (const g of map.groups) if (hov.dim === S.group ? g.key === hov.key : 0) o += `<path class="hov" d="${path(g.pts)}"/>`; else if (hov.dim !== S.group) for (const i of g.members) if (hov.members.includes(i) && map.cells.has(i)) o += `<path class="hov thin" d="${path(map.cells.get(i).pts)}"/>`;
    const t = target(map); if (t) o += `<path class="sel" d="${path(t.pts)}"/>`; else if (S.sel) for (const i of sel) if (map.cells.has(i)) o += `<path class="sel thin" d="${path(map.cells.get(i).pts)}"/>`;
    L.over.innerHTML = o;
    if (t) { const [x, y] = knob(t); L.handle.innerHTML = `<circle class="hh" cx="${x}" cy="${y}" r="22"/><path class="hd" d="M${x} ${y - 8}l8 8-8 8-8-8z"/>${drag ? tag(x, y) : ''}`; } else L.handle.innerHTML = '';
  }
  function tag(x, y) { const s = `${pct(drag.w0)} to ${pct(drag.w)}`, w = textW(s, 14, 600) + 16, X = clamp(x + 16, 2, W - w - 2), Y = clamp(y - 36, 2, H - 30); return `<g class="tag"><rect x="${X}" y="${Y}" width="${w}" height="26" rx="2"/><text x="${X + w / 2}" y="${Y + 18}">${s}</text></g>`; }
  function target(map) { const s = S.sel; if (!s) return null; if (s.kind === 'holding') return map.cells.get(s.i) || null; if (s.dim === S.group) return map.groups.find((g) => g.key === s.key) || null; return null; }
  function knob(t) {                                          // on the border, facing the middle of the map
    if (drag?.ang != null) { const c = t.c, dx = Math.cos(drag.ang), dy = Math.sin(drag.ang); let lo = 0, hi = W + H; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; inside(t.pts, c[0] + dx * m, c[1] + dy * m) ? lo = m : hi = m; } return [c[0] + dx * lo, c[1] + dy * lo]; }
    let best = null, bs = -1; for (let i = 0; i < t.pts.length; i++) { const a = t.pts[i], b = t.pts[(i + 1) % t.pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rim = Math.hypot(m[0] - W / 2, (m[1] - H / 2) * W / H) > W * .42 ? .1 : 1; if (l * rim > bs) { bs = l * rim; best = m; } } return best;
  }

  function render({ morph = false } = {}) {
    if (!ensure()) return; const next = draw(base, app.w), prev = cur; cur = next; cancelAnimationFrame(anim); legend(); gauge(); corner();
    if (!morph || !prev || reduced() || app.P.n > 100) return paint(next);
    const from = new Map(), to = new Map(); for (const [i, c] of next.cells) { const p = prev.cells.get(i); if (p) { from.set(i, resample(p.pts)); to.set(i, resample(c.pts)); } }
    const t0 = performance.now(), step = (now) => { const u = clamp((now - t0) / 460, 0, 1), e = 1 - (1 - u) ** 3; if (u >= 1) return paint(next); const cells = new Map(); for (const [i, a] of from) { const b = to.get(i); cells.set(i, { pts: a.map((p, k) => [p[0] + (b[k][0] - p[0]) * e, p[1] + (b[k][1] - p[1]) * e]), c: next.cells.get(i).c }); } paint({ cells, groups: [] }, false); anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  function legend() {
    const t = { shock: 'Fall in this shock', ret: 'Return in the period', risk: 'Share of risk against weight' }[S.shade];
    $('#legend').innerHTML = `<p>${t}</p><ul>${LEGEND[S.shade].map(([k, s]) => `<li><svg width="22" height="12" aria-hidden="true"><rect width="22" height="12" class="f-${k}"/>${hatch(k) ? `<rect width="22" height="12" fill="url(#${hatch(k)})"/>` : ''}</svg><span>${s}</span></li>`).join('')}</ul>`;
  }
  // depth gauge: drag the marker to make the shock deeper or shallower
  const gEl = $('#gauge'), gKnob = $('#gaugeKnob');
  const span = () => app.shock.kind === 'event' ? 2 : .7;
  function gauge() {
    const s = app.shock, z = app.size(s), ev = s.kind === 'event', f = clamp(Math.abs(z) / span(), 0, 1), own = clamp(Math.abs(s.size) / span(), 0, 1);
    gEl.style.setProperty('--f', f); gEl.style.setProperty('--own', own);
    $('#gaugeTicks').innerHTML = (ev ? [0, .5, 1, 1.5, 2] : [0, .1, .2, .3, .4, .5, .6, .7]).map((v) => `<i style="--p:${v / span()}">${ev ? v + '×' : v ? num(-v * 100) : '0'}</i>`).join('');
    const txt = ev ? `${num(z, 2)} times as recorded` : `${spct(z, 0)}`;
    gKnob.setAttribute('aria-valuemin', ev ? 0 : -70); gKnob.setAttribute('aria-valuemax', ev ? 200 : 0); gKnob.setAttribute('aria-valuenow', Math.round(z * 100)); gKnob.setAttribute('aria-valuetext', `${app.shockName(s)}: ${txt}`);
    gKnob.innerHTML = `<b>${ev ? num(z, 1) + '×' : pct(z, 0)}</b>`; gKnob.classList.toggle('changed', Math.abs(z - s.size) > 1e-6);
  }
  const setG = (f, commit) => { const ev = app.shock.kind === 'event', own = Math.abs(app.shock.size); let v = clamp(f, 0, 1) * span(); v = Math.round(v * 100) / 100; if (Math.abs(v - own) < .012 * span()) v = own; app.setSize(ev ? v : -Math.max(.01, v), commit); };
  gEl.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); gKnob.focus({ preventScroll: true }); gEl.setPointerCapture(e.pointerId); const r = $('#gaugeRail').getBoundingClientRect(), hz = r.width > r.height, mv = (ev) => setG(hz ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height, false); app.begin(); if (e.target.closest('#gaugeKnob') === null) mv(e); gEl.onpointermove = mv; const end = () => { gEl.onpointermove = gEl.onpointerup = gEl.onpointercancel = null; app.commit('shock size'); }; gEl.onpointerup = gEl.onpointercancel = end; });
  gKnob.addEventListener('keydown', (e) => { const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 10, PageUp: -10 }[e.key]; if (e.key === 'Home') { e.preventDefault(); app.begin(); app.setSize(app.shock.size); app.commit('shock size'); } else if (k) { e.preventDefault(); app.begin(); setG(Math.abs(app.size(app.shock)) / span() + k * .01 / span() * (Math.abs(k) === 1 ? 2 : 1)); app.commit('shock size'); } });

  // corner readout: whatever is under the pointer or keyboard focus
  function corner() {
    const h = S.hover, el = $('#corner'), P = app.P; if (!el) return; if (!h && focusI < 0) { el.innerHTML = '<b>Pull any border to try a different mix</b>'; return; }
    const c = P.D; let name, sub, m;
    if (h?.kind === 'group') { m = h.members; name = h.key; sub = `${m.length} holdings`; } else { const i = h ? h.i : focusI; m = [i]; const x = P.data.holdings[i]; name = x.name; sub = `${x.sector}, ${x.country}, ${x.ccy}`; }
    const w = m.reduce((a, i) => a + app.w[i], 0), l = m.reduce((a, i) => a + app.w[i] * app.moves[i], 0);
    el.innerHTML = `<b>${esc(name)}</b><span>${esc(sub)}. ${pct(w)} of the mix, ${short(l * P.total, c)} in this shock.</span>`;
  }

  // pointer
  const at = (e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hitCell = (x, y) => { if (cur) for (const [i, c] of cur.cells) if (inside(c.pts, x, y)) return i; return -1; };
  function zone(x, y) { const t = cur && target(cur); if (t) { const [kx, ky] = knob(t); if (Math.hypot(x - kx, y - ky) < 22) return { t, sel: S.sel }; } const i = hitCell(x, y); if (i < 0) return null; const c = cur.cells.get(i); if (t && S.sel.kind === 'group' && edgeDist(t.pts, x, y) < 7) return { t, sel: S.sel }; return { i, t: c, sel: { kind: 'holding', i }, edge: edgeDist(c.pts, x, y) < 6 }; }
  svg.addEventListener('pointermove', (e) => {
    const [x, y] = at(e);
    if (drag) { const d = Math.hypot(x - drag.c[0], y - drag.c[1]); if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 3) return; drag.moved = true; drag.ang = Math.atan2(y - drag.c[1], x - drag.c[0]); let w = clamp(drag.w0 * (d / drag.d0) ** 2, .001, .85); if (Math.abs(w / drag.w0 - 1) < .02) w = drag.w0; w = Math.round(w * 1000) / 1000; if (w !== drag.w) { drag.w = w; app.setWeight(drag.members, w); } return; }
    if (e.pointerType === 'touch') return;
    const z = zone(x, y); svg.style.cursor = z && (z.edge || !('i' in z)) ? 'move' : z ? 'pointer' : ''; app.hover(z && 'i' in z ? { kind: 'holding', i: z.i } : null);
  });
  svg.addEventListener('pointerleave', () => { if (!drag) app.hover(null); });
  svg.addEventListener('pointerdown', (e) => {
    if (e.button) return; const [x, y] = at(e), z = zone(x, y); if (!z) return app.select(null);
    const grab = !('i' in z) || (z.edge && e.pointerType !== 'touch'); stage.focus({ preventScroll: true });
    if (!grab) { svg.onpointerup = (ev) => { svg.onpointerup = null; const [u, v] = at(ev); if (Math.hypot(u - x, v - y) < 10) { focusI = z.i; app.select(S.sel?.kind === 'holding' && S.sel.i === z.i ? null : z.sel); } }; return; }
    e.preventDefault(); svg.setPointerCapture(e.pointerId); if ('i' in z) app.select(z.sel);
    const members = app.members(z.sel), w0 = members.reduce((a, i) => a + app.w[i], 0); app.begin();
    drag = { x, y, c: z.t.c, d0: Math.max(8, Math.hypot(x - z.t.c[0], y - z.t.c[1])), w0, w: w0, members, ghost: z.t.pts, ang: Math.atan2(y - z.t.c[1], x - z.t.c[0]) };
    const end = (cancel) => { if (!drag) return; const d = drag; drag = null; svg.onpointerup = svg.onpointercancel = null; if (cancel) app.abort(); else if (d.moved) { app.commit('weight'); say(`${app.selName()} ${pct(d.w)}, was ${pct(d.w0)}`); } over(); };
    svg.onpointerup = () => end(false); svg.onpointercancel = () => end(true); drag.end = end; over();
  });
  // a finger on the handle drags; anywhere else it scrolls the page
  svg.addEventListener('touchstart', (e) => { const r = svg.getBoundingClientRect(), t = e.touches[0], z = zone(t.clientX - r.left, t.clientY - r.top); if (z && !('i' in z)) e.preventDefault(); }, { passive: false });
  stage.addEventListener('keydown', (e) => {
    if (e.target !== stage || !cur) return; if (e.key === 'Escape') { if (drag) drag.end(true); else app.select(null); return; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir) { e.preventDefault(); const from = cur.cells.get(focusI)?.c || [W / 2, H / 2]; let best = -1, bs = Infinity; if (focusI < 0) best = hitCell(...from); else for (const [i, c] of cur.cells) { if (i === focusI) continue; const dx = c.c[0] - from[0], dy = c.c[1] - from[1], al = dx * dir[0] + dy * dir[1], ac = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); if (al > 2 && al + ac * 2 < bs) { bs = al + ac * 2; best = i; } } if (best >= 0) { focusI = best; app.hover({ kind: 'holding', i: best }); const h = app.P.data.holdings[best]; say(`${h.name}, ${h.sector}, ${pct(app.w[best])} of the portfolio, ${spct(app.moves[best], 0)} in this shock`); } }
    else if ((e.key === 'Enter' || e.key === ' ') && focusI >= 0) { e.preventDefault(); app.select({ kind: 'holding', i: focusI }); }
    else if ('+=-_'.includes(e.key) && (S.sel || focusI >= 0)) { e.preventDefault(); if (!S.sel) app.select({ kind: 'holding', i: focusI }); app.nudge('+='.includes(e.key) ? .005 : -.005); }
  });
  new ResizeObserver(() => { const r = stage.getBoundingClientRect(); if (r.width > 40 && (Math.round(r.width) !== W || Math.round(r.height) !== H)) { cur = null; render(); } }).observe(stage);
  return { render, over: () => { over(); corner(); }, get cells() { return cur?.cells; }, dims: DIMS };
}
