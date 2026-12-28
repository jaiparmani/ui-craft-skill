// Readout, shocks, contribution, risk and scenarios.
import { $, esc, pct, spct, money, smoney, short, num, day, mon, clamp, shade, hatch, CNAME } from './util.js';
import { DIMS, apportion, groupCorrelation, volOf, yearsBetween, dot, mixStats, shockMoves } from './calc.js';
import { mds } from './geo.js';

export function createPanels(app) {
  const S = app.S, el = (id) => $('#' + id);

  function readout() {
    const P = app.P, D = P.D, m0 = app.mix0, m = app.mix, ch = app.changed(), l0 = app.loss0, l = app.loss;
    const rows = [
      ['value', 'Value after shock', money(P.total * (1 + l0), D), money(P.total * (1 + l), D), money(P.total * (l - l0), D), Math.round(P.total * (l - l0))],
      ['loss', 'Shock effect', spct(l0), spct(l), num((l - l0) * 100, 1) + ' pts', +((l - l0) * 100).toFixed(1)],
      ['vol', 'Volatility a year', pct(m0.vol), pct(m.vol), num((m.vol - m0.vol) * 100, 1) + ' pts', +((m.vol - m0.vol) * 100).toFixed(1)],
      ['dd', 'Deepest fall, this mix held', pct(m0.dd.worst), pct(m.dd.worst), num((m.dd.worst - m0.dd.worst) * 100, 1) + ' pts', +((m.dd.worst - m0.dd.worst) * 100).toFixed(1)],
      ['eff', 'Effective holdings', `${num(m0.effective, 1)}`, `${num(m.effective, 1)}`, num(m.effective - m0.effective, 1), +(m.effective - m0.effective).toFixed(1)],
    ];
    el('readBody').innerHTML = rows.map(([k, n, a, b, d, z]) => `<tr><th scope="row"><button type="button" class="term" data-term="${k}">${n}</button></th><td>${a}</td><td class="${ch ? 'ov' : 'same'}" data-what="${k}">${ch ? b : 'same'}</td><td>${ch && z ? (z > 0 ? '+' : '') + d : ''}</td></tr>`).join('');
  }
  const KN = { sector: 'Sector', country: 'Country', ccy: 'Currency', event: 'Replay', holding: 'Holding' };
  function shocks() {
    const P = app.P, r = app.ranked, max = Math.max(.01, ...r.map((x) => Math.abs(x.loss)));
    const list = r.filter((x) => S.kind === 'all' || x.s.kind === S.kind);
    el('shockSum').textContent = r[0] ? `Largest of ${r.length}: ${app.shockName(r[0].s)}` : 'Nothing fell in this period';
    el('shockList').innerHTML = list.map(({ s, loss, direct }) => { const on = s.id === app.shock.id, z = app.size(s), own = Math.abs(z - s.size) > 1e-6, dw = Math.abs(direct) / max * 100, tw = Math.abs(loss) / max * 100, up = loss > 0;
      return `<li><button type="button" data-shock="${esc(s.id)}" aria-pressed="${on}"><span class="sn">${esc(app.shockName(s, true))}</span><span class="sk2">${s.kind === 'event' ? '' : KN[s.kind] + ', '}${s.kind === 'event' ? (own ? num(z, 1) + '×' : s.when) : `<span class="${own ? 'ov' : ''}">${pct(z, 0)}</span>`}</span><span class="sbar" aria-hidden="true"><i class="${up ? 'up' : ''}" style="width:${tw}%"></i><i class="d ${up ? 'up' : ''}" style="width:${Math.min(dw, tw)}%"></i></span><span class="sv">${spct(loss)}</span><span class="sa">${short(loss * P.total, P.D)}</span></button></li>`; }).join('') || `<li class="none">No ${KN[S.kind].toLowerCase()} fell over three months in this period. Choose a longer period.</li>`;
  }
  function contrib() {
    const P = app.P, p = app.perf, dim = S.group === 'none' ? 'sector' : S.group, c = app.contribs, byH = S.ctab === 'holding';
    let items = byH ? c.map((x, i) => ({ key: P.data.holdings[i].name, i, members: [i], ...x })) : [...P.groups[dim]].map(([k, m]) => m.reduce((a, i) => { for (const f of ['price', 'fx', 'inc', 'total']) a[f] += c[i][f]; return a; }, { key: k, members: m, price: 0, fx: 0, inc: 0, total: 0 }));
    items.sort((a, b) => b.total - a.total); const all = items;
    if (byH && items.length > 24) { const top = items.slice(0, 11), bot = items.slice(-11), mid = items.slice(11, -11), o = mid.reduce((a, x) => { for (const f of ['price', 'fx', 'inc', 'total']) a[f] += x[f]; return a; }, { key: `${mid.length} others`, members: mid.flatMap((x) => x.members), price: 0, fx: 0, inc: 0, total: 0 }); items = [...top, o, ...bot]; }
    const sh = apportion(items.map((x) => x.total * 100), p.twr * 100, 2), F = {}; for (const f of ['price', 'fx', 'inc']) F[f] = items.reduce((a, x) => a + x[f], 0);
    el('conSum').textContent = `${all[0].key} added most, ${spct(all[0].total)}`; el('conSub').textContent = `Prices ${spct(F.price)}, currency ${spct(F.fx)}, dividends ${spct(F.inc)}: ${spct(p.twr)} in all.`;
    let run = 0, lo = 0, hi = 0; const seg = items.map((x) => { const a = run; run += x.total; lo = Math.min(lo, run, a); hi = Math.max(hi, run, a); return [a, run]; }), sp = hi - lo || 1, X = (v) => (v - lo) / sp * 100;
    if (S.tables.con) { el('conBody').innerHTML = `<div class="scroll" tabindex="0" role="group" aria-label="Table"><table class="dt"><caption class="vh">Contribution to return</caption><thead><tr><th scope="col">${byH ? 'Holding' : DIMS[dim]}</th><th scope="col">Prices</th><th scope="col">Currency</th><th scope="col">Dividends</th><th scope="col">Total</th></tr></thead><tbody>${all.map((x) => `<tr><th scope="row">${esc(x.key)}</th><td>${spct(x.price, 2)}</td><td>${spct(x.fx, 2)}</td><td>${spct(x.inc, 2)}</td><td>${spct(x.total, 2)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Time-weighted return</th><td>${spct(F.price, 2)}</td><td>${spct(F.fx, 2)}</td><td>${spct(F.inc, 2)}</td><td>${spct(p.twr, 2)}</td></tr></tfoot></table></div>`; return; }
    app.conItems = items; const sel = app.selSet();
    el('conBody').innerHTML = `<ol class="wf" style="--n:${items.length}">${items.map((x, k) => { const [a, b] = seg[k], on = sel.size && x.members.every((i) => sel.has(i)); return `<li><button type="button" data-con="${k}" aria-pressed="${!!on}"><span class="wn">${esc(x.key)}</span><span class="wb" aria-hidden="true"><u style="left:${X(0)}%"></u><i class="${x.total < 0 ? 'neg' : ''}" style="left:${X(Math.min(a, b))}%;width:${Math.max(.4, Math.abs(X(b) - X(a)))}%"></i></span><span class="wv">${spct(sh[k] / 100, 2)}</span></button></li>`; }).join('')}<li class="tot"><span class="wn">Total return</span><span class="wb" aria-hidden="true"><u style="left:${X(0)}%"></u><i class="all" style="left:${X(Math.min(0, p.twr))}%;width:${Math.abs(X(p.twr) - X(0))}%"></i></span><span class="wv">${spct(p.twr, 2)}</span></li></ol>`;
  }
  let pts = [], sfocus = -1;
  function scatter() {
    const P = app.P, [a, b] = S.range, y = yearsBetween(P, a, b), ann = (r) => y >= 1 ? (1 + r) ** (1 / y) - 1 : r, H = P.data.holdings, box = el('scBody'), m = app.mix, bv = volOf(P.bR, a, b), br = ann(app.perf.bench), mr = ann(m.ret);
    const best = m.risk.reduce((q, x, i) => (x > m.risk[q] ? i : q), 0); el('scSum').textContent = `${H[best].name} carries ${pct(m.risk[best], 0)} of the risk on ${pct(app.w[best], 0)} of the money`;
    if (S.tables.sc) { box.innerHTML = `<div class="scroll" tabindex="0" role="group" aria-label="Table"><table class="dt"><caption class="vh">Risk and return by holding</caption><thead><tr><th scope="col">Holding</th><th scope="col">Volatility</th><th scope="col">${y >= 1 ? 'Return a year' : 'Return'}</th><th scope="col">Weight</th><th scope="col">Risk share</th></tr></thead><tbody>${H.map((h, i) => [m.risk[i], h, i]).sort((x, z) => z[0] - x[0]).map(([r, h, i]) => `<tr><th scope="row">${esc(h.name)}</th><td>${pct(app.vols[i])}</td><td>${spct(ann(app.rets[i]))}</td><td>${pct(app.w[i])}</td><td>${pct(r)}</td></tr>`).join('')}</tbody></table></div>`; return; }
    const r = box.getBoundingClientRect(), W = Math.round(r.width), Ht = Math.round(clamp(r.height || 260, 220, 900)); if (W < 60) return;
    const vs = app.vols, rs = app.rets.map(ann), x1 = Math.max(...vs, bv) * 1.08, ys = [...rs, br, mr, 0], y0 = Math.min(...ys), y1 = Math.max(...ys), pd = (y1 - y0) * .09, L = 38, B = 22, X = (v) => L + (W - L - 10) * v / x1, Y = (v) => 8 + (Ht - B - 8) * (1 - (v - y0 + pd) / (y1 - y0 + 2 * pd)), st = [.02, .05, .1, .2, .5, 1].find((s) => (y1 - y0) / s < 6) || 1; let o = '';
    for (let v = Math.ceil((y0 - pd) / st) * st; v < y1 + pd; v += st) o += `<path class="${Math.abs(v) < 1e-9 ? 'zero' : 'grid'}" d="M${L} ${Y(v)}H${W - 10}"/><text class="ax" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.abs(v) < 1e-9 ? '0%' : spct(v, 0)}</text>`;
    for (let v = .1; v < x1; v += .1) o += `<path class="grid" d="M${X(v)} 8V${Ht - B}"/><text class="ax" x="${X(v)}" y="${Ht - 6}" text-anchor="middle">${pct(v, 0)}</text>`;
    o += `<text class="ax" x="${L + 4}" y="${Ht - 6}">Volatility</text><text class="ax" x="${L + 6}" y="19">${y >= 1 ? 'Return a year' : 'Return'}</text>`;
    const sel = app.selSet(), R = P.n > 100 ? 26 : 62; pts = H.map((h, i) => ({ i, x: X(vs[i]), y: Y(rs[i]), r: Math.max(2, Math.sqrt(app.w[i]) * R) })); const placed = [];
    o += [...pts].sort((p, q) => q.r - p.r).map((p) => { const k = shade(app.w[p.i] ? m.risk[p.i] / app.w[p.i] : 0, 'risk'); return `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" class="pt f-${k} ${sel.has(p.i) ? 'on' : ''}"/>`; }).join('');
    o += `<path class="mk" d="M${X(m.vol) - 7} ${Y(mr)}h14M${X(m.vol)} ${Y(mr) - 7}v14"/><path class="mk b" d="M${X(bv)} ${Y(br) - 6}l6 6-6 6-6-6z"/>`;
    const lab = (x, y2, t, cl) => { const w = t.length * 6 + 6, q = x + w > W - 8 ? x - w - 10 : x, bx = [q, y2 - 10, q + w, y2 + 3]; if (placed.some((z) => bx[0] < z[2] && bx[2] > z[0] && bx[1] < z[3] && bx[3] > z[1])) return ''; placed.push(bx); return `<text class="pl ${cl}" x="${q}" y="${y2}">${esc(t)}</text>`; };
    o += lab(X(m.vol) + 9, Y(mr) - 5, 'Portfolio', 'mkt') + lab(X(bv) + 9, Y(br) + 14, 'Benchmark', 'mkt'); for (const p of [...pts].sort((q, z) => z.r - q.r).slice(0, 14)) o += lab(p.x + p.r + 3, p.y + 4, H[p.i].ticker, '');
    box.innerHTML = `<svg id="scSvg" width="100%" height="${Ht}" viewBox="0 0 ${W} ${Ht}" tabindex="0" role="application" aria-label="Risk against return, one circle per holding. Arrow keys step through holdings, Enter selects.">${o}<g id="scHov"></g></svg>`; hov();
  }
  function hov() { const g = $('#scHov'); if (!g) return; const h = S.hover?.kind === 'holding' ? S.hover.i : -1, p = pts[h]; g.innerHTML = p ? `<circle class="hov" cx="${p.x}" cy="${p.y}" r="${p.r + 2}"/><text class="pl hv" x="${p.x > 220 ? p.x - p.r - 6 : p.x + p.r + 6}" y="${p.y - p.r - 2 < 14 ? p.y + 14 : p.y - p.r - 2}" text-anchor="${p.x > 220 ? 'end' : 'start'}">${esc(app.P.data.holdings[h].name)}</text>` : ''; }
  const sc = el('scBody');
  sc.addEventListener('pointermove', (e) => { const s = $('#scSvg'); if (!s) return; const r = s.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = null, d = 18; for (const p of pts) { const q = Math.hypot(p.x - x, p.y - y) - p.r * .7; if (q < d) { d = q; b = p; } } app.hover(b ? { kind: 'holding', i: b.i } : null); });
  sc.addEventListener('pointerleave', () => app.hover(null));
  sc.addEventListener('click', (e) => { if (e.target.closest('#scSvg') && S.hover?.kind === 'holding') app.select({ ...S.hover }); });
  sc.addEventListener('keydown', (e) => { if (e.target.id !== 'scSvg') return; const o = [...pts].sort((a, b) => a.x - b.x), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); sfocus = clamp(sfocus + d, 0, o.length - 1); const i = o[sfocus].i; app.hover({ kind: 'holding', i }); app.sayHolding(i, `volatility ${pct(app.vols[i])}, return ${spct(app.rets[i])}`); } else if (e.key === 'Enter' && sfocus >= 0) app.select({ kind: 'holding', i: o[sfocus].i }); });
  function corr() {
    const dim = S.group === 'none' ? 'sector' : S.group, c = groupCorrelation(app.P, dim, ...S.range), n = c.names.length, ord = n > 2 ? mds(c.m).map((p, i) => [p[0], i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : c.names.map((_, i) => i); let hi = [-2], lo = [2]; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { if (c.m[i][j] > hi[0]) hi = [c.m[i][j], i, j]; if (c.m[i][j] < lo[0]) lo = [c.m[i][j], i, j]; }
    el('coSum').textContent = n > 1 ? `${c.names[hi[1]]} and ${c.names[hi[2]]} move together most` : 'One group only'; const k = (v) => v < .1 ? 'z' : v < .3 ? 'l1' : v < .5 ? 'l2' : v < .7 ? 'l3' : v < .85 ? 'l4' : 'l5';
    el('coBody').innerHTML = `<div class="scroll" tabindex="0" role="group" aria-label="Table"><table class="co"><caption class="vh">Correlation of daily returns</caption><thead><tr><td></td>${ord.map((j, q) => `<th scope="col"><abbr title="${esc(c.names[j])}">${q + 1}</abbr></th>`).join('')}</tr></thead><tbody>${ord.map((i, q) => `<tr><th scope="row"><span>${q + 1}</span> ${esc(dim === 'ccy' ? CNAME[c.names[i]] : c.names[i])}</th>${ord.map((j, z) => z > q ? '<td class="no"></td>' : i === j ? '<td class="self">1</td>' : `<td class="f-${k(c.m[i][j])} t-${k(c.m[i][j])}">${num(c.m[i][j], 2)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function scenarios() {
    const P = app.P, D = P.D, ch = app.changed(), H = P.data.holdings; el('scnSum').textContent = ch ? ((k) => `${k} weight${k === 1 ? '' : 's'} set by hand`)(app.editedList().length || P.n) : 'Nothing changed yet';
    const ed = [...P.pos.keys()].map((i) => ({ i, d: app.w[i] - P.w0[i] })).filter((x) => Math.abs(x.d) > .0005).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)), top = ed.slice(0, 7);
    el('diff').innerHTML = ch && ed.length ? `<table class="dt"><caption class="vh">Differences from today</caption><thead><tr><th scope="col">Largest differences</th><th scope="col">Today</th><th scope="col">What-if</th><th scope="col">Difference</th></tr></thead><tbody>${top.map(({ i, d }) => `<tr><th scope="row">${esc(H[i].name)}</th><td>${pct(P.w0[i])}</td><td class="ov">${pct(app.w[i])}</td><td>${smoney(d * P.total, D)}</td></tr>`).join('')}</tbody></table>${ed.length > 7 ? `<p class="note">${ed.length - 7} smaller differences keep the rest in proportion.</p>` : ''}` : '<p class="note">Pull a border on the map, or set a weight under it. The new mix appears here and can be saved by name.</p>';
    el('saveForm').hidden = !ch;
    const cols = [{ name: 'Today', w: P.w0 }, ...(ch ? [{ name: 'Current what-if', w: app.w, cur: 1 }] : []), ...S.saved.filter((s) => s.n === P.n).map((s) => ({ ...s, w: app.fromSaved(s) }))].map((c) => ({ ...c, m: mixStats(P, c.w, ...S.range), l: dot(c.w, app.moves), wl: app.worstFor(c.w) }));
    const best = (f) => { const v = cols.map(f); return Math.max(...v); }, row = (n, f, sh, hi) => { const b = best(hi); return `<tr><th scope="row">${n}</th>${cols.map((c) => `<td class="${c.cur ? 'ov' : ''} ${cols.length > 1 && hi(c) === b ? 'best' : ''}">${sh(f(c))}</td>`).join('')}</tr>`; };
    el('compare').innerHTML = `<div class="scroll" tabindex="0" role="group" aria-label="Table"><table class="dt cmp"><caption>${app.shockLine()}</caption><thead><tr><td></td>${cols.map((c) => `<th scope="col">${esc(c.name)}${c.id ? `<span class="acts"><button type="button" data-open="${c.id}">Open</button><button type="button" data-del="${c.id}" aria-label="Delete ${esc(c.name)}">Delete</button></span>` : ''}</th>`).join('')}</tr></thead><tbody>${row('Value after shock', (c) => c.l, (v) => money(P.total * (1 + v), D), (c) => c.l)}${row('Shock effect', (c) => c.l, (v) => spct(v), (c) => c.l)}${row('Worst shock', (c) => c.wl[0], (v) => spct(v), (c) => c.wl[0])}${row('Volatility', (c) => c.m.vol, (v) => pct(v), (c) => -c.m.vol)}${row('Deepest fall', (c) => c.m.dd.worst, (v) => pct(v), (c) => c.m.dd.worst)}${row('Effective holdings', (c) => c.m.effective, (v) => num(v, 1), (c) => c.m.effective)}</tbody></table></div>${cols.length > 1 ? '<p class="note">Underlined: the mildest figure in each row, over the chosen period. It describes the past, not a recommendation.</p>' : ''}`;
  }
  return { readout, shocks, contrib, scatter, corr, scenarios, hov };
}
