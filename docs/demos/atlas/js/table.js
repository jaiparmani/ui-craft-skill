// Holdings table: query filter, sort, grouping, column choice, windowed rows, CSV.
import { $, $$, esc, num, pct, spct, money, smoney, SYM, say, shade, hatch } from './util.js';
import { apportion } from './calc.js';

export const COLS = [
  ['name', 'Holding', 162], ['value', 'Value', 80], ['weight', 'Weight', 64], ['what', 'What-if', 64], ['ret', 'Return', 68], ['spark', 'Price trend', 92], ['loss', 'Shock effect', 90], ['move', 'Shock', 62], ['day', 'Day', 56],
  ['contrib', 'Contribution', 92], ['vol', 'Volatility', 74], ['risk', 'Risk share', 78], ['sector', 'Sector', 124], ['country', 'Country', 112], ['ccy', 'Ccy', 46], ['price', 'Price', 80], ['qty', 'Quantity', 76], ['cost', 'Cost', 86], ['gain', 'Gain', 86], ['gainp', 'Gain %', 66], ['income', 'Dividends', 80],
].map(([k, label, w]) => ({ k, label, w, text: ['name', 'sector', 'country', 'ccy'].includes(k) }));
export const DEFAULT_COLS = ['name', 'value', 'weight', 'what', 'ret', 'spark', 'loss', 'contrib', 'vol', 'sector', 'day'];
const FIELDS = { sector: 'sector', country: 'country', ccy: 'ccy', currency: 'ccy', name: 'name', weight: 'weight', value: 'value', return: 'ret', ret: 'ret', vol: 'vol', volatility: 'vol', loss: 'loss', shock: 'move', move: 'move', gain: 'gain', day: 'day', risk: 'risk', contribution: 'contrib', contrib: 'contrib' };
const PCTF = new Set(['weight', 'ret', 'vol', 'move', 'day', 'risk', 'contrib']);

/** "semi weight>5 ccy:jpy return<0" -> predicate plus a message for terms it cannot read */
export function parseQuery(q) {
  const tests = [], bad = [];
  for (const m of q.match(/(?:[^\s"]|"[^"]*")+/g) || []) {
    const x = m.match(/^([a-z]+)(>=|<=|>|<|=|:)(.*)$/i);
    if (!x) { const s = m.replace(/"/g, '').toLowerCase(); tests.push((r) => (r.name + ' ' + r.ticker + ' ' + r.sector + ' ' + r.country + ' ' + r.ccy).toLowerCase().includes(s)); continue; }
    const f = FIELDS[x[1].toLowerCase()], v = x[3].replace(/"/g, '').toLowerCase(); if (!f) { bad.push(x[1]); continue; } if (!v) continue;
    if (['sector', 'country', 'ccy', 'name'].includes(f)) tests.push((r) => r[f].toLowerCase().includes(v));
    else { const n = parseFloat(v.replace(/[%,]/g, '').replace('−', '-')) / (PCTF.has(f) ? 100 : 1); if (Number.isNaN(n)) { bad.push(m); continue; } const op = x[2]; tests.push((r) => op === '>' ? r[f] > n : op === '<' ? r[f] < n : op === '>=' ? r[f] >= n : op === '<=' ? r[f] <= n : Math.abs(r[f] - n) < .0005); }
  }
  return { test: (r) => tests.every((t) => t(r)), bad, empty: !tests.length };
}

export function createTable(app) {
  const S = app.S, wrap = $('#gridWrap'), table = $('#grid'); let list = [], rows = [], focusId = null, raf = 0;
  const cols = () => COLS.filter((c) => S.cols.includes(c.k) && (c.k !== 'what' || app.changed())), rowH = () => (S.density === 'compact' ? 28 : 36), dp = () => (app.P.n > 100 ? 2 : 1);
  function data() {
    const P = app.P, W0 = apportion([...P.w0].map((x) => x * 100), 100, dp()), W1 = apportion([...app.w].map((x) => x * 100), 100, dp());
    const L = apportion([...app.w].map((x, i) => x * app.moves[i] * P.total), Math.round(app.loss * P.total), 0), C = app.contribShown;
    rows = P.data.holdings.map((h, i) => { const p = P.pos[i]; return { i, id: h.id, name: h.name, ticker: h.ticker, sector: h.sector, country: h.country, ccy: h.ccy, price: p.price, dp: h.dp, qty: p.qty, value: p.value, weight: W0[i] / 100, what: W1[i] / 100, day: p.value / p.prev - 1, ret: app.rets[i], contrib: C[i], vol: app.vols[i], risk: app.mix.risk[i], move: app.moves[i], loss: L[i], cost: p.cost, gain: p.gain, gainp: p.gain / p.cost, income: p.income, stale: p.stale, failed: p.failed }; });
    return rows;
  }
  function build() {
    data(); const q = parseQuery(S.query), out = rows.filter(q.test), s = S.sort, sg = s.dir;
    out.sort((a, b) => { const x = a[s.k === 'spark' ? 'ret' : s.k], y = b[s.k === 'spark' ? 'ret' : s.k]; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sg || a.i - b.i; });
    app.setFilter(q.empty ? null : new Set(out.map((r) => r.i)));
    list = []; if (S.tgroup === 'none') list = out; else { const m = new Map(); for (const r of out) { const k = r[S.tgroup]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); } const ord = [...m].sort((a, b) => sum(b[1], 'value') - sum(a[1], 'value')); for (const [k, v] of ord) { list.push({ group: k, rows: v }); if (!S.closed.includes(k)) list.push(...v); } }
    $('#gridCount').textContent = q.empty ? `${rows.length} holdings` : `${out.length} of ${rows.length}`; const b = $('#queryBad'); b.hidden = !q.bad.length; b.textContent = q.bad.length ? `Can't read "${q.bad.join('", "')}". Try sector, country, ccy, weight, return, vol or loss.` : '';
    $('#gridEmpty').hidden = out.length > 0; table.hidden = !out.length; $('#emptyQ').textContent = S.query; return out;
  }
  const sum = (a, k) => a.reduce((x, r) => x + r[k], 0);
  function spark(r) { const P = app.P, [a, b] = S.range, v = app.priceIndex(r.i), n = 44, p = []; let lo = Infinity, hi = -Infinity; for (let k = 0; k <= n; k++) { const x = v[a + Math.round((b - a) * k / n)]; p.push(x); lo = Math.min(lo, x); hi = Math.max(hi, x); } const y = (x) => (18 - 16 * (x - lo) / (hi - lo || 1)).toFixed(1); return `<svg width="76" height="20" viewBox="0 0 76 20" aria-hidden="true"><path class="sb" d="M0 ${y(p[0])}H76"/><path class="sl" d="M${p.map((x, k) => (k * 74 / n + 1).toFixed(1) + ' ' + y(x)).join('L')}"/></svg>`; }
  function cell(c, r, tot) {
    const D = app.P.D, v = r[c.k];
    switch (c.k) {
      case 'name': return tot ? esc(r.name) : `<span class="hn">${esc(r.name)}</span><span class="tk">${r.ticker}${r.failed ? ' <em>23 Dec price</em>' : r.stale ? ' <em>18 Dec price</em>' : ''}</span>`;
      case 'sector': case 'country': case 'ccy': return tot ? '' : esc(v);
      case 'price': return tot ? '' : (app.loadingSource && r.failed ? '<i class="sk"></i>' : num(v, r.dp)); case 'qty': return tot ? '' : num(v);
      case 'value': case 'cost': case 'income': return app.loadingSource && (r.failed || tot === 2) ? '<i class="sk"></i>' : num(v);
      case 'gain': return smoney(v, D).replace(SYM[D], ''); case 'loss': return smoney(v, D).replace(SYM[D], '');
      case 'weight': return pct(v, dp()); case 'what': return Math.abs(r.what - r.weight) < .0004 ? `<span class="same">${pct(v, dp())}</span>` : `<b class="ov">${pct(v, dp())}</b>`;
      case 'spark': return tot ? '' : spark(r); case 'risk': return pct(v); case 'vol': return tot === 2 ? pct(app.mix.vol) : tot ? '' : pct(v);
      case 'contrib': return spct(v, 2); case 'ret': return tot === 2 ? '' : tot ? '' : spct(v);
      case 'move': { if (tot) return tot === 2 ? spct(app.loss) : ''; const k = shade(v, 'shock'); return `<span class="chip f-${k}">${hatch(k) ? '<i></i>' : ''}<span>${spct(v, 0)}</span></span>`; }
      default: return spct(v);
    }
  }
  const total = (rs, name) => { const o = { name }; for (const k of ['value', 'weight', 'what', 'contrib', 'risk', 'loss', 'cost', 'gain', 'income']) o[k] = sum(rs, k); o.day = o.value / rs.reduce((a, r) => a + app.P.pos[r.i].prev, 0) - 1; o.gainp = o.gain / o.cost; return o; };
  let shown = [];
  function render() { shown = build(); const cs = cols(); table.style.width = cs.reduce((a, c) => a + c.w, 0) + 'px'; table.classList.toggle('many', cs.length > 4);
    $('#gridHead').innerHTML = `<tr aria-rowindex="1">${cs.map((c) => { const on = S.sort.k === c.k; return `<th scope="col" style="width:${c.w}px" class="${c.text ? 'tx' : ''}" aria-sort="${on ? (S.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${c.k}">${c.label}${on ? `<svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="${S.sort.dir > 0 ? 'M4 1l3.5 6h-7z' : 'M4 7L.5 1h7z'}"/></svg>` : ''}</button></th>`; }).join('')}</tr>`;
    if (shown.length) { const t = total(shown, shown.length === rows.length ? 'Total' : `Total of ${shown.length}`); $('#gridFoot').innerHTML = `<tr>${cs.map((c, i) => i ? `<td class="${c.text ? 'tx' : ''}">${cell(c, t, shown.length === rows.length ? 2 : 1)}</td>` : `<th scope="row">${cell(c, t, 1)}</th>`).join('')}</tr>`; }
    table.setAttribute('aria-rowcount', list.length + 2); table.setAttribute('aria-colcount', cs.length); win(); }
  function win() {
    const cs = cols(), h = rowH(), vh = wrap.clientHeight || 600, flat = getComputedStyle(wrap).overflowY === 'visible', top = flat ? 0 : wrap.scrollTop, all = list.length <= 60, a = all ? 0 : Math.max(0, Math.floor(top / h) - 6), b = all ? list.length : Math.min(list.length, a + Math.ceil((flat ? innerHeight * 1.5 : vh) / h) + 14), sel = app.selSet();
    const had = document.activeElement?.closest?.('#gridBody tr')?.dataset.id;
    if (!focusId || !list.some((r) => (r.id || 'g:' + r.group) === focusId)) focusId = list.length ? (list[0].id || 'g:' + list[0].group) : null; const vis = list.slice(a, b).some((r) => (r.id || 'g:' + r.group) === focusId);
    $('#gridBody').innerHTML = (a ? `<tr class="sp" aria-hidden="true" style="height:${a * h}px"><td colspan="${cs.length}"></td></tr>` : '') + list.slice(a, b).map((r, k) => {
      const id = r.id || 'g:' + r.group, tab = id === focusId || (!vis && !k) ? 0 : -1;
      if (r.group) { const t = total(r.rows, r.group), open = !S.closed.includes(r.group); return `<tr class="gr" data-id="${esc(id)}" data-group="${esc(r.group)}" tabindex="${tab}" aria-rowindex="${a + k + 2}" aria-expanded="${open}">${cs.map((c, i) => i ? `<td>${cell(c, t, 1)}</td>` : `<th scope="row"><svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="${open ? 'M0 1.5h8L4 7z' : 'M1.5 0v8L7 4z'}"/></svg>${esc(r.group)} <span class="tk">${r.rows.length}</span></th>`).join('')}</tr>`; }
      return `<tr data-id="${r.id}" data-i="${r.i}" tabindex="${tab}" aria-rowindex="${a + k + 2}" aria-selected="${sel.has(r.i)}" class="${hot(r.i) ? 'hot' : ''}">${cs.map((c, i) => i ? `<td class="${c.text ? 'tx' : ''} c-${c.k}">${cell(c, r)}</td>` : `<th scope="row">${cell(c, r)}</th>`).join('')}</tr>`;
    }).join('') + (b < list.length ? `<tr class="sp" aria-hidden="true" style="height:${(list.length - b) * h}px"><td colspan="${cs.length}"></td></tr>` : '');
    if (had) $(`#gridBody tr[data-id="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
  }
  const hot = (i) => S.hover && (S.hover.kind === 'holding' ? S.hover.i === i : S.hover.members.includes(i));
  function marks() { const sel = app.selSet(); for (const tr of $$('#gridBody tr[data-i]')) { tr.classList.toggle('hot', !!hot(+tr.dataset.i)); tr.setAttribute('aria-selected', sel.has(+tr.dataset.i)); } }
  function reveal(i) { const k = list.findIndex((r) => r.i === i); if (k < 0 || getComputedStyle(wrap).overflowY === 'visible') return; const h = rowH(), y = k * h, v = wrap.clientHeight - 74; if (y < wrap.scrollTop) wrap.scrollTop = y; else if (y + h > wrap.scrollTop + v) wrap.scrollTop = y + h - v; }
  wrap.addEventListener('scroll', () => { cancelAnimationFrame(raf); if (list.length > 60) raf = requestAnimationFrame(win); }, { passive: true });
  table.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const tr = e.target.closest('tr[data-i]'); app.hover(tr ? { kind: 'holding', i: +tr.dataset.i } : null); });
  table.addEventListener('pointerleave', () => app.hover(null));
  const toggle = (g) => { S.closed = S.closed.includes(g) ? S.closed.filter((x) => x !== g) : [...S.closed, g]; render(); };
  table.addEventListener('click', (e) => { const s = e.target.closest('[data-sort]'); if (s) { const k = s.dataset.sort; S.sort = S.sort.k === k ? { k, dir: -S.sort.dir } : { k, dir: COLS.find((c) => c.k === k).text || k === 'loss' || k === 'move' ? 1 : -1 }; app.save(); render(); $(`[data-sort="${k}"]`).focus(); return; } const tr = e.target.closest('tbody tr'); if (!tr || tr.classList.contains('sp')) return; focusId = tr.dataset.id; if (tr.dataset.group) toggle(tr.dataset.group); else { const i = +tr.dataset.i; app.select(S.sel?.kind === 'holding' && S.sel.i === i ? null : { kind: 'holding', i }); } });
  table.addEventListener('keydown', (e) => {
    const tr = e.target.closest('tbody tr'); if (!tr || e.target !== tr) return; const k = list.findIndex((r) => (r.id || 'g:' + r.group) === tr.dataset.id), page = Math.floor(wrap.clientHeight / rowH()) - 3;
    const to = { ArrowDown: k + 1, ArrowUp: k - 1, Home: 0, End: list.length - 1, PageDown: k + page, PageUp: k - page }[e.key];
    if (to !== undefined) { e.preventDefault(); const n = Math.max(0, Math.min(list.length - 1, to)), r = list[n]; focusId = r.id || 'g:' + r.group; if (getComputedStyle(wrap).overflowY !== 'visible') { const h = rowH(), v = wrap.clientHeight - 76; if (n * h < wrap.scrollTop) wrap.scrollTop = n * h; else if ((n + 1) * h > wrap.scrollTop + v) wrap.scrollTop = (n + 1) * h - v; } win(); $(`#gridBody tr[data-id="${CSS.escape(focusId)}"]`)?.focus({ preventScroll: getComputedStyle(wrap).overflowY !== 'visible' }); if (r.i !== undefined) app.hover({ kind: 'holding', i: r.i }); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tr.click(); } else if (tr.dataset.group && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const open = !S.closed.includes(tr.dataset.group); if (open === (e.key === 'ArrowLeft')) toggle(tr.dataset.group); }
  });
  function csv() {
    const out = build(), cs = cols().filter((c) => c.k !== 'spark'), D = app.P.D, q = (s) => /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s, money2 = new Set(['value', 'loss', 'cost', 'gain', 'income']), frac = new Set(['weight', 'what', 'day', 'ret', 'contrib', 'vol', 'risk', 'move', 'gainp']);
    const head = cs.flatMap((c) => c.k === 'name' ? ['Ticker', 'Holding'] : [c.label + (money2.has(c.k) ? ` (${D})` : frac.has(c.k) ? (c.label.endsWith('%') ? '' : ' (%)') : '')]);
    const line = (r) => cs.flatMap((c) => c.k === 'name' ? [r.ticker, q(r.name)] : c.text ? [q(r[c.k])] : [frac.has(c.k) ? (r[c.k] * 100).toFixed(4) : String(r[c.k])]).join(',');
    const text = '\ufeff' + [head.map(q).join(','), ...out.map(line)].join('\r\n') + '\r\n', a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = `atlas-sample-holdings-${app.P.dates[app.P.T - 1]}-${D}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); app.lastCsv = text; return out.length;
  }
  new ResizeObserver(() => { if (list.length > 60) win(); }).observe(wrap);
  return { render, marks, reveal, csv, get rows() { return rows; }, say };
}
