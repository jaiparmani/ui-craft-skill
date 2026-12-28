import { generate, CCYS } from './data.js';
import * as K from './calc.js';
import { $, $$, esc, clamp, pct, spct, money, smoney, short, num, day, mon, store, say, toast, SYM, CNAME } from './util.js';
import { createMap } from './map.js';
import { createTime, MIN } from './time.js';
import { createTable, COLS, DEFAULT_COLS } from './table.js';
import { createPanels } from './panels.js';

const phoneQ = matchMedia('(max-width: 699px)'), mac = /Mac|iPhone|iPad/.test(navigator.platform), html = document.documentElement;
const S = {
  ccy: store.get('ccy', 'EUR'), size: store.get('size', 30), group: store.get('group', 'sector'), shade: store.get('shade', 'shock'), tab: store.get('tab', 'shocks'), view: store.get('view', 'check'), density: store.get('density', 'comfortable'),
  failed: store.get('londonOk', false) ? null : 'GBP', range: null, sel: null, hover: null, shockId: store.get('shock', null), sizes: store.get('sizes', {}), kind: 'all', ctab: 'group', tables: { map: false, time: false, con: false, sc: false },
  cols: store.get('cols', DEFAULT_COLS), sort: store.get('sort', { k: 'value', dir: -1 }), tgroup: store.get('tgroup', 'none'), closed: [], query: '', saved: store.get('scenarios', []), split: store.get('split', 42), keys: store.get('keys', true), phone: phoneQ.matches, more: 60,
};
if (!CCYS.includes(S.ccy)) S.ccy = 'EUR';
const sets = new Map(), getSet = (n) => { if (!sets.has(n)) sets.set(n, generate(n)); return sets.get(n); };
const undo = [], redo = []; let pending = null, dirty = new Set(), raf = 0, mixDirty = true;

const app = {
  S, P: null, w: null, filterSet: null, loadingSource: false,
  changed: () => app.w.some((x, i) => Math.abs(x - app.P.w0[i]) > 1e-7),
  size: (s) => S.sizes[s.id] ?? s.size,
  shockName: (s, bare) => s.kind === 'ccy' ? (bare ? CNAME[s.name] : `${CNAME[s.name]} falling`) : s.kind === 'event' ? (bare ? s.name : `${s.name} again`) : bare ? s.name : `${s.name} falling`,
  shockLine: () => { const s = app.shock, z = app.size(s); return esc(s.kind === 'event' ? `${s.name}, ${s.when}${Math.abs(z - 1) > 1e-6 ? `, ${num(z, 1)}×` : ''}` : `${app.shockName(s, true)} ${pct(z, 0)}`); },
  members: (sel) => sel.kind === 'holding' ? [sel.i] : sel.members, selSet: () => new Set(S.sel ? app.members(S.sel) : []),
  selName: () => !S.sel ? '' : S.sel.kind === 'holding' ? app.P.data.holdings[S.sel.i].name : S.sel.key,
  edited: (i) => Math.abs(app.w[i] - app.P.w0[i]) > .0005 && (app.touched?.has(i) || S.sel?.i === i),
  editedList: () => app.touched ? [...app.touched].filter((i) => Math.abs(app.w[i] - app.P.w0[i]) > .0005) : [],
  priceIndex(i) { app.pi ??= []; return app.pi[i] ??= (() => { const r = app.P.R[i], o = new Float64Array(r.length); o[0] = 1; for (let t = 1; t < o.length; t++) o[t] = o[t - 1] * (1 + r[t]); return o; })(); },
  sayHolding: (i, extra) => say(`${app.P.data.holdings[i].name}, ${extra}`),
  setFilter(f) { const a = app.filterSet, same = a === f || (a && f && a.size === f.size && [...a].every((x) => f.has(x))); app.filterSet = f; if (!same) touch('map'); },
  hover(h) { const a = S.hover; if (a === h || (a && h && a.kind === h.kind && a.i === h.i && a.key === h.key)) return; S.hover = h; touch('hover'); },
  select(sel) { S.sel = sel; if (sel?.kind === 'holding') reveal = sel.i; touch('select'); },
  setWeight(members, w) { app.w = K.reweight(app.w, members, w); (app.touched ??= new Set()); for (const i of members) app.touched.add(i); mixDirty = true; touch('mix'); },
  nudge(d) { if (!S.sel) return; const m = app.members(S.sel), w = m.reduce((a, i) => a + app.w[i], 0); app.begin(); app.setWeight(m, clamp(Math.round((w + d) * 1000) / 1000, 0, .9)); app.commit('weight'); say(`${app.selName()} ${pct(clamp(w + d, 0, .9))}`); },
  setSize(v) { const s = app.shock; if (Math.abs(v - s.size) < 1e-9) delete S.sizes[s.id]; else S.sizes[s.id] = v; mixDirty = true; touch('mix'); },
  snap: () => ({ w: Float64Array.from(app.w), sizes: { ...S.sizes }, touched: new Set(app.touched) }),
  begin() { pending ??= app.snap(); },
  commit() { if (!pending) return; const p = pending, same = p.w.every((x, i) => Math.abs(x - app.w[i]) < 1e-9) && JSON.stringify(p.sizes) === JSON.stringify(S.sizes); pending = null; if (!same) { undo.push(p); if (undo.length > 100) undo.shift(); redo.length = 0; } saveMix(); touch('hist'); },
  abort() { if (pending) { restore(pending); pending = null; } },
  setRange(a, b) { if (a === S.range[0] && b === S.range[1]) return; S.range = [a, b]; rangeDirty = true; touch('range'); },
  saveRange: () => store.set('range', S.range.map((t) => app.P.dates[t])), save,
  fromSaved(s) { const w = new Float64Array(app.P.n); app.P.data.holdings.forEach((h, i) => { w[i] = s.w[h.id] ?? 0; }); const t = w.reduce((a, b) => a + b, 0) || 1; return w.map((x) => x / t); },
  worstFor: (w) => app.shockMoves.reduce((m, x) => { const l = K.dot(w, x.m); return l < m[0] ? [l, x.s] : m; }, [0, null]),
};
window.__atlas = app;                                          // read by flows.json checks
let rangeDirty = true, reveal = null;
function save() { for (const k of ['ccy', 'size', 'group', 'shade', 'tab', 'view', 'density', 'cols', 'sort', 'tgroup', 'split', 'keys', 'sizes']) store.set(k, S[k]); store.set('shock', S.shockId); store.set('scenarios', S.saved); }
function saveMix() { store.set('sizes', S.sizes); store.set('mix', app.changed() ? { n: app.P.n, w: Object.fromEntries(app.P.data.holdings.map((h, i) => [h.id, +app.w[i].toFixed(7)])), t: [...(app.touched || [])] } : null); }
function restore(s) { app.w = Float64Array.from(s.w); S.sizes = { ...s.sizes }; app.touched = new Set(s.touched); mixDirty = true; touch('mix'); }

function prep(keep = true) {
  const old = app.P, data = getSet(S.size), edits = keep && old && old.data === data && app.changed() ? app.w : null;
  app.P = K.prepare(data, S.ccy, { failed: S.failed }); app.pi = null; app.w = edits || Float64Array.from(app.P.w0);
  if (!S.range) { const r = store.get('range', null), ix = r?.map((d) => app.P.dates.indexOf(d)); S.range = ix && ix[0] >= 0 && ix[1] - ix[0] >= MIN ? ix : [0, app.P.T - 1]; }
  rangeDirty = true;
}
function calcRange() {
  const P = app.P, [a, b] = S.range; app.perf = K.performance(P, a, b); app.contribs = K.contributions(P, a, b); app.contribShown = K.apportion(app.contribs.map((c) => c.total * 100), app.perf.twr * 100, 2).map((x) => x / 100);
  app.rets = K.holdingReturns(P, a, b); app.vols = P.R.map((r) => K.volOf(r, a, b)); app.shocks = K.buildShocks(P, a, b); app.mix0 = K.mixStats(P, P.w0, a, b);
  if (S.shockId?.startsWith('holding:')) { const i = P.data.holdings.findIndex((h) => 'holding:' + h.id === S.shockId); if (i >= 0) app.shocks.push(K.holdingShock(P, i, a, b)); }
  rangeDirty = false; mixDirty = true;
}
function calcMix() {
  const P = app.P; app.shockMoves = app.shocks.map((s) => ({ s, m: K.shockMoves(P, s, app.size(s)) }));
  app.ranked = app.shockMoves.map(({ s, m }) => ({ s, m, loss: K.dot(app.w, m), direct: s.kind === 'event' ? K.dot(app.w, m) : s.members.reduce((a, i) => a + app.w[i] * m[i], 0) })).sort((a, b) => a.loss - b.loss);
  const cur = app.ranked.find((x) => x.s.id === S.shockId) || app.ranked[0]; app.shock = cur.s; app.moves = cur.m; app.loss = cur.loss; app.loss0 = K.dot(P.w0, cur.m);
  app.mix = app.changed() ? K.mixStats(P, app.w, ...S.range) : app.mix0; mixDirty = false;
}

const touch = (what) => { dirty.add(what); if (!raf) raf = requestAnimationFrame(flush); };
function flush() {
  raf = 0; const d = dirty; dirty = new Set(); const all = d.has('all'), range = all || d.has('range'), mix = range || d.has('mix') || d.has('shock');
  if (rangeDirty) calcRange(); if (mixDirty || d.has('shock')) calcMix();
  if (all) chrome(); if (mix) { answer(); panels.readout(); }
  if (mix || d.has('map') || d.has('morph')) { map.render({ morph: d.has('morph') }); if (S.tables.map) mapTable(); mapSum(); } else if (d.has('hover') || d.has('select')) map.over();
  if (range || mix) shown('timesec') && time.render();
  if (mix || d.has('panel') || d.has('morph') || d.has('select')) renderPanels(d);
  if (d.has('hover')) { table.marks(); panels.hov(); markCon(); }
  if (d.has('select') || mix || d.has('hist')) { inspect(); if (d.has('select')) { table.marks(); if (reveal !== null) table.reveal(reveal); reveal = null; } }
  $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length; $('#reset').disabled = !app.changed() && !Object.keys(S.sizes).length;
}
const vis = (id) => { const e = $('#' + id); return e && e.offsetParent !== null; }, shown = (c) => $('.' + c).offsetParent !== null;
function renderPanels(d) {
  const only = d.size === 1 && d.has('select');
  if (vis('p-shocks') && !only) panels.shocks(); if (vis('p-holdings') && !only) { table.render(); if (S.phone) cards(); } else if (S.query && !only) table.render();
  if (vis('p-contrib')) panels.contrib(); if (vis('p-risk')) { panels.scatter(); if (!only) panels.corr(); } if (vis('p-scen') && !only) panels.scenarios();
}

function answer() {
  const s = app.shock, P = app.P, z = app.size(s), own = Math.abs(z - s.size) < 1e-6, rank = app.ranked.findIndex((x) => x.s === s), top = app.ranked[0], c = P.D, l = app.loss, all = S.range[0] === 0 && S.range[1] === P.T - 1;
  const hurt = l < 0 ? `take <b>${money(-l * P.total, c)}</b> (${pct(l)}) off` : `add <b>${money(l * P.total, c)}</b> (${spct(l)}) to`;
  const per = all ? 'five years' : 'this period', what = s.kind === 'event' ? (own ? `A repeat of the <b>${esc(s.name.toLowerCase())}</b> of ${s.when}` : `The <b>${esc(s.name.toLowerCase())}</b> at ${num(z, 1)} times its size`) : own ? `<b>${esc(s.kind === 'ccy' ? 'The ' + (CNAME[s.name].match(/US/) ? CNAME[s.name] : CNAME[s.name].toLowerCase()) : s.name)}</b> repeating ${s.kind === 'country' || s.kind === 'ccy' || s.kind === 'holding' ? 'its' : 'their'} worst three months in ${per} (${pct(z, 0)})` : `<b>${esc(app.shockName(s, true))}</b> falling ${pct(-z, 0)}`;
  $('#answer').innerHTML = `${what} would ${hurt} ${app.changed() ? 'the <b class="ov">what-if mix</b>' : 'today’s ' + money(P.total, c)}.` + (rank > 0 ? ` <button type="button" class="link" data-shock="${esc(top.s.id)}">${esc(app.shockName(top.s, true))} would hurt more, ${pct(top.loss)}</button>` : '');
}
function mapSum() { const dim = S.group === 'none' ? 'sector' : S.group, g = [...app.P.groups[dim]].map(([k, m]) => [k, m.reduce((a, i) => a + app.w[i], 0)]).sort((a, b) => b[1] - a[1]); $('#mapSum').textContent = `Largest ${K.DIMS[dim].toLowerCase()}: ${g[0][0]}, ${pct(g[0][1])}. Then ${g.slice(1, 3).map((x) => `${x[0]} ${pct(x[1])}`).join(' and ')}.`; }
function mapTable() {
  const P = app.P, dim = S.group === 'none' ? 'sector' : S.group, W = K.apportion([...app.w].map((x) => x * 100), 100, 1), L = K.apportion([...app.w].map((x, i) => x * app.moves[i] * P.total), Math.round(app.loss * P.total), 0), add = (m, a) => m.reduce((s, i) => s + a[i], 0);
  $('#mapTable').innerHTML = `<table class="dt"><caption class="vh">Exposure by ${K.DIMS[dim].toLowerCase()}</caption><thead><tr><th scope="col">${K.DIMS[dim]} and holding</th><th scope="col">Weight</th><th scope="col">Move in shock</th><th scope="col">Effect (${P.D})</th></tr></thead><tbody>${[...P.groups[dim]].sort((a, b) => add(b[1], W) - add(a[1], W)).map(([k, m]) => `<tr class="gr"><th scope="row">${esc(k)}</th><td>${num(add(m, W), 1)}%</td><td></td><td>${num(add(m, L))}</td></tr>` + [...m].sort((a, b) => W[b] - W[a]).map((i) => `<tr><th scope="row">${esc(P.data.holdings[i].name)}</th><td>${num(W[i], 1)}%</td><td>${spct(app.moves[i])}</td><td>${num(L[i])}</td></tr>`).join('')).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td>${num(add([...W.keys()], W), 1)}%</td><td>${spct(app.loss)}</td><td>${num(add([...L.keys()], L))}</td></tr></tfoot></table>`;
}
let inspKey = '';
function inspect() {
  const el = $('#inspect'), s = S.sel, P = app.P; if (!s) { inspKey = ''; el.classList.remove('on'); el.innerHTML = `<p class="who corner"${S.phone ? '' : ' id="corner"'}><b>${S.phone ? 'Tap a holding, then pull its diamond' : 'Pull any border to try a different mix'}</b></p>${S.phone ? '' : groupsRow()}`; return; }
  el.classList.add('on'); const m = app.members(s), w = m.reduce((a, i) => a + app.w[i], 0), w0 = m.reduce((a, i) => a + P.w0[i], 0), key = (s.i ?? s.key) + '|' + s.kind + S.size;
  if (key !== inspKey) {
    inspKey = key; const h = s.kind === 'holding' ? P.data.holdings[s.i] : null;
    el.innerHTML = `<p class="who"><b>${esc(app.selName())}</b> <span>${h ? `${esc(h.sector)}, ${esc(h.country)}` : `${m.length} holdings`}</span></p><div class="wt"><button type="button" class="btn ico" data-n="-.005" aria-label="Half a point less"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg></button><input type="range" id="wR" min="0" max="${Math.max(30, Math.ceil(w0 * 200))}" step="0.1" aria-label="Weight of ${esc(app.selName())}"><button type="button" class="btn ico" data-n=".005" aria-label="Half a point more"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg></button><label class="wn"><span class="vh">Weight, percent</span><input id="wN" type="text" inputmode="decimal" size="5"><span aria-hidden="true">%</span></label><span class="was" id="was"></span></div><div class="grp"><button type="button" class="btn" data-act="shockthis">Shock this</button>${h ? '<button type="button" class="btn" data-act="lots">Lots</button>' : ''}<button type="button" class="btn ico" data-act="deselect" aria-label="Clear selection"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>`;
    const r = $('#wR'), n = $('#wN'); r.addEventListener('input', () => { app.begin(); app.setWeight(app.members(S.sel), +r.value / 100); }); r.addEventListener('change', () => app.commit());
    const setN = () => { const v = parseFloat(n.value.replace(',', '.')); if (Number.isFinite(v) && v >= 0 && v <= 90) { app.begin(); app.setWeight(app.members(S.sel), v / 100); app.commit(); } else { toast('Enter a weight from 0 to 90 percent'); n.value = num(app.members(S.sel).reduce((a, i) => a + app.w[i], 0) * 100, 1); } }; n.addEventListener('change', setN);
  }
  const r = $('#wR'), n = $('#wN'); if (document.activeElement !== r || Math.abs(+r.value - w * 100) > .06) r.value = w * 100; if (document.activeElement !== n || !pending) n.value = num(w * 100, 1); $('#was').textContent = Math.abs(w - w0) > .0005 ? `was ${pct(w0)}` : '';
}
function groupsRow() { if (S.group === 'none') return ''; const g = [...app.P.groups[S.group]].map(([k, m]) => [k, m.reduce((a, i) => a + app.w[i], 0)]).sort((a, b) => b[1] - a[1]); return `<label class="sel">Select a whole ${K.DIMS[S.group].toLowerCase()} <select id="pickG"><option value="">choose</option>${g.map(([k, w]) => `<option value="${esc(k)}">${esc(k)}, ${pct(w)}</option>`).join('')}</select></label>`; }
function markCon() { const h = S.hover; $$('#conBody [data-con]').forEach((b) => { const m = app.conItems[+b.dataset.con].members; b.classList.toggle('hot', !!h && (h.kind === 'holding' ? m.includes(h.i) : h.members === m || (h.key && h.members.length === m.length && h.members[0] === m[0]))); }); }
function cards() {
  const rows = table.rows, q = app.filterSet, k = S.sort.k, list = rows.filter((r) => !q || q.has(r.i)).sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) : a[k] - b[k]) * S.sort.dir), P = app.P;
  $('#cards').innerHTML = list.slice(0, S.more).map((r) => { const v = app.priceIndex(r.i), [a, b] = S.range, p = []; let lo = Infinity, hi = 0; for (let j = 0; j <= 40; j++) { const x = v[a + Math.round((b - a) * j / 40)]; p.push(x); lo = Math.min(lo, x); hi = Math.max(hi, x); } return `<li><button type="button" data-card="${r.i}"><span class="cn">${esc(r.name)}</span><span class="cm">${pct(r.what, S.size > 100 ? 2 : 1)} of the mix${r.failed ? ', 23 Dec price' : r.stale ? ', 18 Dec price' : ''}</span><svg viewBox="0 0 80 26" preserveAspectRatio="none" aria-hidden="true"><path d="M${p.map((x, j) => `${j * 2} ${(24 - 22 * (x - lo) / (hi - lo || 1)).toFixed(1)}`).join('L')}"/></svg><span class="cv">${money(r.value, P.D)}</span><span class="cr">${k === 'loss' ? spct(r.move, 0) + ' in shock' : spct(r.ret)}</span></button></li>`; }).join('') + (list.length > S.more ? `<li><button type="button" class="btn more" data-act="more">Show ${Math.min(60, list.length - S.more)} more of ${list.length}</button></li>` : '');
}

function chrome() {
  $$('#ccy input').forEach((x) => { x.checked = x.value === S.ccy; }); for (const k of ['group', 'shade', 'ctab']) $$(`#${k} input`).forEach((x) => { x.checked = x.value === S[k]; });
  $('#tgroup').value = S.tgroup; $('#kind').value = S.kind; $('#psort').value = ['value', 'ret', 'loss', 'name'].includes(S.sort.k) ? S.sort.k : 'value'; $('#sampleBtn').textContent = S.size > 30 ? 'Back to 30 holdings' : 'Load large sample'; html.dataset.density = S.density; $('#densityBtn').setAttribute('aria-label', `Density: ${S.density}. Switch.`);
  document.body.dataset.view = S.view; $$('#pnav button').forEach((b) => b.dataset.view === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('#side').style.setProperty('--n', 0); $('#main').style.setProperty('--split', S.split); $('#split').setAttribute('aria-valuenow', S.split);
  const P = app.P, dl = P.total - P.prev; $('#statusText').innerHTML = `<b>${money(P.total, P.D)}</b> <span class="dl"><span class="amt">${smoney(dl, P.D)}, </span>${spct(P.total / P.prev - 1, 2)} on 24 Dec</span>`;
  const n = $('#notice'); n.hidden = !S.failed; if (S.failed && !app.loadingSource) n.innerHTML = `<p><b>London prices did not arrive.</b> ${P.pos.filter((p) => p.failed).length} holdings use the 23 Dec close, so the total is partial.</p><button type="button" class="btn" data-act="retry">Retry</button>`;
  tabs(); presets();
}
function presets() { const [a, b] = S.range, T = app.P.T; $$('#presets button').forEach((x) => { const r = preset(x.dataset.p); x.setAttribute('aria-pressed', r[0] === a && r[1] === b); }); void T; }
function preset(p) { const P = app.P, e = P.T - 1, back = (y) => { const d = P.dates[e], t = `${+d.slice(0, 4) - y}${d.slice(4)}`; return Math.max(0, P.dates.findIndex((x) => x >= t)); }; return p === '3m' ? [e - MIN, e] : p === 'ytd' ? [P.dates.findIndex((d) => d.slice(0, 4) === P.dates[e].slice(0, 4)) - 1, e] : p === '1y' ? [back(1), e] : p === '3y' ? [back(3), e] : p === 'all' ? [0, e] : [0, e]; }

// which panels are always open depends on width; the rest are tabs
const layout = () => innerWidth >= 2500 ? 'ultra' : innerWidth >= 1800 ? 'wide' : innerWidth >= 700 ? 'desk' : 'phone';
function tabs() {
  const l = layout(), open = l === 'ultra' || l === 'phone' ? null : l === 'wide' ? ['shocks'] : []; html.dataset.layout = l; let cur = S.tab; if (l === 'wide' && cur === 'shocks') cur = 'holdings';
  for (const b of $$('#tabs button')) { const k = b.id.slice(2), p = $('#p-' + k), always = !open || open.includes(k); b.hidden = always; const on = k === cur; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; p.classList.toggle('open', always || on); if (always) { p.removeAttribute('role'); } else p.setAttribute('role', 'tabpanel'); }
  $('#tabs').hidden = !open;
}
const setTab = (k) => { S.tab = k; if (S.phone) S.view = { shocks: 'check', holdings: 'holdings', contrib: 'time', risk: 'time', scen: 'map' }[k]; save(); touch('all'); };
const setView = (v) => { S.view = v; save(); scrollTo(0, 0); touch('all'); };

const map = createMap(app), time = createTime(app), table = createTable(app), panels = createPanels(app);

// actions: buttons, shortcuts and the palette all come through here
const pop = $('#pop');
function openPop(anchor, htmlText, label) { pop.innerHTML = htmlText; pop.setAttribute('aria-label', label); pop.showPopover(); const r = anchor.getBoundingClientRect(), p = pop.getBoundingClientRect(); pop.style.left = clamp(r.left, 8, innerWidth - p.width - 8) + 'px'; pop.style.top = (r.bottom + p.height + 10 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - p.height - 6)) + 'px'; popFrom = anchor; }
let popFrom = null;
const TERMS = {
  value: ['Value after shock', 'Today’s value multiplied by one plus the shock effect. Changing the mix keeps today’s total: weights move, money is not added.'], loss: ['Shock effect', 'Each holding’s weight times its move, added up. A holding outside the group moves by its beta to the group, measured in the chosen period.'],
  vol: ['Volatility a year', 'Standard deviation of daily returns of this mix, times the square root of 252, over the chosen period.'], dd: ['Deepest fall, this mix held', 'The largest drop from a peak if this exact mix had been held, rebalanced daily, through the chosen period. The chart below the map shows what really happened, so the two can differ.'],
  eff: ['Effective holdings', 'One divided by the sum of squared weights. Thirty equal holdings would score 30; one large holding pulls the score down.'], twr: ['Time-weighted return', 'Chains daily returns so that purchases do not count as gains. Use it to compare with the benchmark. Contributions add up to this figure.'], mwr: ['Money-weighted return', 'The yearly rate that explains the final value given when money went in and dividends came out (XIRR). Use it to judge what your own money earned.'],
};
const A = {
  palette: () => openPalette(), help: () => { $('#helpBody').innerHTML = `<div class="hcols"><section><h3>Keys</h3><dl>${KEYS.map(([k, t]) => `<div><dt>${k.map((x) => `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${t}</dd></div>`).join('')}</dl><label class="chk"><input type="checkbox" id="keysOn" ${S.keys ? 'checked' : ''}> Single-letter shortcuts</label></section><section><h3>Definitions</h3><dl class="defs">${Object.values(TERMS).map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></section></div>`; $('#help').showModal(); },
  theme: () => { const t = html.dataset.theme === 'night' ? 'day' : 'night'; html.dataset.theme = t; store.set('theme', t); $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor; },
  density: () => { S.density = S.density === 'compact' ? 'comfortable' : 'compact'; save(); touch('all'); say(`Density ${S.density}`); },
  undo: () => { if (undo.length) { redo.push(app.snap()); restore(undo.pop()); saveMix(); say('Undone'); } }, redo: () => { if (redo.length) { undo.push(app.snap()); restore(redo.pop()); saveMix(); say('Redone'); } },
  reset: () => { app.begin(); app.w = Float64Array.from(app.P.w0); S.sizes = {}; app.touched = new Set(); mixDirty = true; touch('mix'); app.commit(); toast('Back to today’s mix', 'Undo', A.undo); },
  csv: () => { const n = table.csv(); toast(`Exported ${n} holdings as CSV`); }, clearq: () => { $('#query').value = S.query = ''; touch('panel'); $('#query').focus(); }, deselect: () => { app.select(null); $('#stage').focus({ preventScroll: true }); }, more: () => { S.more += 60; cards(); },
  sample: () => { const big = S.size > 30; if (app.changed()) toast('The what-if mix was cleared: it belongs to the other sample'); S.size = big ? 30 : 500; S.sel = S.hover = null; undo.length = redo.length = 0; app.touched = new Set(); if (S.shockId?.startsWith('holding:')) S.shockId = null; $('#p-holdings').setAttribute('aria-busy', 'true'); setTimeout(() => { prep(false); saveMix(); save(); $('#p-holdings').removeAttribute('aria-busy'); touch('all'); say(`${S.size} holdings loaded`); }, 30); },
  retry: () => { if (app.loadingSource) return; const t = setTimeout(() => { app.loadingSource = true; $('#notice').innerHTML = '<p role="status">Asking London again…</p>'; touch('panel'); }, 300); setTimeout(() => { clearTimeout(t); app.loadingSource = false; S.failed = null; store.set('londonOk', true); prep(); touch('all'); toast('London prices are in. The total is complete.'); }, 1500); },
  fail: () => { S.failed = 'GBP'; store.set('londonOk', false); prep(); touch('all'); },
  shockthis: () => { const s = S.sel; if (!s) return; if (s.kind === 'group') return setShock(`${s.dim}:${s.key}`); const h = app.P.data.holdings[s.i]; setShock('holding:' + h.id); },
  lots: () => { const i = S.sel?.i; if (i === undefined) return; const h = app.P.data.holdings[i], p = app.P.pos[i], D = app.P.D; $('#lotsH').textContent = `${h.name}, ${p.lots.length} lots`; $('#lotsBody').innerHTML = `<table class="dt"><thead><tr><th scope="col">Bought</th><th scope="col">Quantity</th><th scope="col">Price (${h.ccy})</th><th scope="col">Cost (${D})</th><th scope="col">Value (${D})</th><th scope="col">From price</th><th scope="col">From currency</th><th scope="col">Unrealised gain</th></tr></thead><tbody>${p.lots.map((l) => `<tr><th scope="row">${day(l.date)}</th><td>${num(l.qty)}</td><td>${num(l.price, h.dp)}</td><td>${num(l.cost)}</td><td>${num(l.value)}</td><td>${num(l.priceGain)}</td><td>${num(l.fxGain)}</td><td>${num(l.gain)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td>${num(p.qty)}</td><td>now ${num(p.price, h.dp)}</td><td>${num(p.cost)}</td><td>${num(p.value)}</td><td>${num(p.priceGain)}</td><td>${num(p.fxGain)}</td><td>${num(p.gain)}</td></tr></tfoot></table><p class="note">Dividends received since the first lot: ${money(p.income, D)}, not included in the gain. No lot has been sold.${p.stale ? ' Last traded on 18 Dec 2026.' : ''}</p>`; $('#lots').showModal(); },
};
function setShock(id) { S.shockId = id; if (id.startsWith('holding:')) rangeDirty = true; store.set('shock', id); if (S.shade !== 'shock') { S.shade = 'shock'; save(); chrome(); } touch('shock'); setTimeout(() => say($('#answer').textContent), 60); }
const KEYS = [[[mac ? '⌘' : 'Ctrl', 'K'], 'Commands'], [[mac ? '⌘' : 'Ctrl', 'Z'], 'Undo what-if'], [['Shift', mac ? '⌘' : 'Ctrl', 'Z'], 'Redo'], [['/'], 'Filter holdings'], [['1', 'to', '5'], 'Side panels'], [['G'], 'Next grouping'], [['D'], 'Density'], [['T'], 'Day or night'], [['?'], 'This list'], [['Arrows'], 'Move on the map, chart or table'], [['+', '−'], 'Weight of the selection, on the map'], [['[', ']'], 'Start and end of the period, on the chart']];

const saveScenario = (name) => { const id = 's' + Date.now().toString(36); S.saved.push({ id, name, n: app.P.n, w: Object.fromEntries(app.P.data.holdings.map((h, i) => [h.id, app.w[i]])) }); save(); touch('panel'); toast(`Saved "${name}"`); };
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a,[data-close]'); if (!t) return; const d = t.dataset;
  if (d.act) A[d.act](t); else if (d.shock) setShock(d.shock); else if (d.view) setView(d.view); else if ('close' in d) t.closest('dialog').close();
  else if (d.table) { const k = d.table, on = S.tables[k] = !S.tables[k]; t.setAttribute('aria-pressed', on); t.textContent = on ? 'Chart' : 'Table'; if (k === 'map') { $('#stage').hidden = $('#gauge').hidden = on; $('#mapTable').hidden = !on; mapTable(); } else if (k === 'time') { $('#plot').hidden = on; $('#timeTable').hidden = !on; $('#timeTable').innerHTML = time.table(); time.render(); } else touch('panel'); }
  else if (d.p) { app.setRange(...preset(d.p)); app.saveRange(); say($('#timeSum').textContent); }
  else if (d.n) app.nudge(+d.n); else if (d.con) { const x = app.conItems[+d.con]; if (x.i !== undefined) app.select({ kind: 'holding', i: x.i }); else pickGroup(x.key); }
  else if (d.term) openPop(t, `<h3>${TERMS[d.term][0]}</h3><p>${TERMS[d.term][1]}</p>`, TERMS[d.term][0]);
  else if (d.card) { app.select({ kind: 'holding', i: +d.card }); setView('map'); } else if (d.open) { const s = S.saved.find((x) => x.id === d.open); app.begin(); app.w = app.fromSaved(s); app.touched = new Set(app.w.keys()); mixDirty = true; touch('mix'); app.commit(); toast(`Opened "${s.name}"`, 'Undo', A.undo); }
  else if (d.del) { const k = S.saved.findIndex((x) => x.id === d.del), [s] = S.saved.splice(k, 1); save(); touch('panel'); toast(`Deleted "${s.name}"`, 'Undo', () => { S.saved.splice(k, 0, s); save(); touch('panel'); }); $('#scnName').focus(); }
  else if (t.id === 'colBtn') openPop(t, `<h3>Columns</h3><div class="cl">${COLS.slice(1).map((c) => `<label class="chk"><input type="checkbox" data-col="${c.k}" ${S.cols.includes(c.k) ? 'checked' : ''}> ${c.label}</label>`).join('')}</div>`, 'Columns');
  else if (t.id === 'status') { const P = app.P; openPop(t, `<h3>Prices at close, ${day(P.dates[P.T - 1])}</h3><ul class="src">${CCYS.map((c) => `<li><b>${{ EUR: 'Euro area', USD: 'New York', GBP: 'London', JPY: 'Tokyo' }[c]}</b> <span>${S.failed === c ? 'missing, using 23 Dec' : 'complete'}</span></li>`).join('')}<li><b>Halcyon Reef Property</b> <span>has not traded since 18 Dec</span></li></ul><p>Gain on lots ${smoney(P.pos.reduce((a, x) => a + x.gain, 0), P.D)}, dividends ${money(P.pos.reduce((a, x) => a + x.income, 0), P.D)}. All of it is simulated.</p>${S.failed ? '<button type="button" class="btn" data-act="retry">Retry London</button>' : ''}`, 'Price sources'); }
  else if (t.getAttribute('role') === 'tab') setTab(t.id.slice(2));
});
const pickGroup = (key) => { const dim = S.group === 'none' ? 'sector' : S.group; if (S.sel?.key === key) return app.select(null); app.select({ kind: 'group', dim, key, members: app.P.groups[dim].get(key) }); };
document.addEventListener('change', (e) => {
  const t = e.target, n = t.name || t.id;
  if (n === 'ccy') { S.ccy = t.value; prep(); save(); touch('all'); } else if (n === 'group') { S.group = t.value; if (S.sel?.kind === 'group') S.sel = null; save(); touch('morph'); touch('select'); touch('panel'); } else if (n === 'shade') { S.shade = t.value; save(); touch('map'); }
  else if (n === 'ctab') { S.ctab = t.value; touch('panel'); } else if (n === 'kind') { S.kind = t.value; touch('panel'); } else if (n === 'tgroup') { S.tgroup = t.value; S.closed = []; save(); touch('panel'); } else if (n === 'psort') { S.sort = { k: t.value, dir: t.value === 'name' || t.value === 'loss' ? 1 : -1 }; save(); touch('panel'); }
  else if (n === 'pickG' && t.value) { pickGroup(t.value); requestAnimationFrame(() => requestAnimationFrame(() => $('#wR')?.focus())); } else if (n === 'keysOn') { S.keys = t.checked; save(); } else if (t.dataset.col) { const k = t.dataset.col; S.cols = t.checked ? [...S.cols, k] : S.cols.filter((x) => x !== k); save(); touch('panel'); }
});
$('#query').addEventListener('input', (e) => { S.query = e.target.value.trim(); S.more = 60; $('#gridWrap').scrollTop = 0; if (vis('p-holdings')) { table.render(); if (S.phone) cards(); } });
$('#query').addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.value) { e.preventDefault(); A.clearq(); } else if (e.key === 'ArrowDown') { e.preventDefault(); $('#gridBody tr[tabindex="0"]')?.focus(); } });
$('#saveForm').addEventListener('submit', (e) => { e.preventDefault(); const n = $('#scnName'); if (!n.value.trim()) return n.focus(); saveScenario(n.value.trim()); n.value = ''; });
$('#p-contrib').addEventListener('pointerover', (e) => { const b = e.target.closest('[data-con]'); if (e.pointerType !== 'touch') { const x = b && app.conItems[+b.dataset.con]; app.hover(x ? (x.i !== undefined ? { kind: 'holding', i: x.i } : { kind: 'group', dim: S.group === 'none' ? 'sector' : S.group, key: x.key, members: x.members }) : null); } });
$('#p-contrib').addEventListener('pointerleave', () => app.hover(null));
$('#shockList').addEventListener('pointerover', (e) => { const b = e.target.closest('[data-shock]'), s = b && app.shocks.find((x) => x.id === b.dataset.shock); if (e.pointerType !== 'touch') app.hover(s && s.kind !== 'event' ? { kind: 'group', dim: s.kind, key: s.name, members: s.members } : null); });
$('#shockList').addEventListener('pointerleave', () => app.hover(null));
$('#tabs').addEventListener('keydown', (e) => { const t = $$('#tabs button').filter((b) => !b.hidden), i = t.indexOf(document.activeElement), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: t.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const b = t[(n + t.length) % t.length]; setTab(b.id.slice(2)); requestAnimationFrame(() => b.focus()); });
pop.addEventListener('toggle', (e) => { if (e.newState === 'closed' && (document.activeElement === document.body || pop.contains(document.activeElement))) popFrom?.focus?.(); });
for (const d of $$('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
const split = $('#split'), setSplit = (v) => { S.split = Math.round(clamp(v, 30, 65)); $('#main').style.setProperty('--split', S.split); split.setAttribute('aria-valuenow', S.split); };
split.addEventListener('pointerdown', (e) => { split.setPointerCapture(e.pointerId); const r = $('#main').getBoundingClientRect(); split.onpointermove = (v) => setSplit((r.right - v.clientX) / r.width * 100); split.onpointerup = split.onpointercancel = () => { split.onpointermove = null; save(); touch('panel'); }; });
split.addEventListener('keydown', (e) => { const k = { ArrowLeft: 2, ArrowRight: -2 }[e.key]; if (k) { e.preventDefault(); setSplit(S.split + k); save(); touch('panel'); } });

// command palette
const pal = $('#palette'), palQ = $('#palQ'); let palItems = [], palI = 0;
function commands() {
  const c = [['Undo what-if', 'What-if', A.undo], ['Redo what-if', 'What-if', A.redo], ['Reset to today’s mix', 'What-if', A.reset], ['Name and save this mix', 'What-if', () => { setTab('scen'); setTimeout(() => app.changed() ? $('#scnName').focus() : toast('Change a weight first, then save the mix'), 80); }], ['Compare scenarios', 'What-if', () => setTab('scen')]];
  for (const g of ['sector', 'country', 'ccy', 'none']) c.push([g === 'none' ? 'Map without groups' : `Group map by ${K.DIMS[g].toLowerCase()}`, 'Map', () => { S.group = g; if (S.sel?.kind === 'group') S.sel = null; save(); touch('morph'); touch('all'); }]);
  for (const [k, n] of [['shock', 'shock'], ['ret', 'return'], ['risk', 'risk']]) c.push([`Shade map by ${n}`, 'Map', () => { S.shade = k; save(); touch('all'); }]);
  for (const b of $$('#presets button')) c.push([`Period: ${{ '3m': 'last 3 months', ytd: 'this year', '1y': 'last year', '3y': 'last 3 years', all: 'all five years' }[b.dataset.p]}`, 'Time', () => b.click()]);
  for (const e of app.P.data.events) c.push([`Period: around the ${e.name.toLowerCase()}`, 'Time', () => { app.setRange(Math.max(0, e.a - 40), Math.min(app.P.T - 1, e.b + 90)); app.saveRange(); touch('all'); }]);
  c.push(['Show shocks', 'Panel', () => setTab('shocks')], ['Show holdings', 'Panel', () => setTab('holdings')], ['Show contribution', 'Panel', () => setTab('contrib')], ['Show risk and correlation', 'Panel', () => setTab('risk')], ['Filter holdings', 'Table', () => { setTab('holdings'); setTimeout(() => $('#query').focus(), 80); }], ['Export holdings as CSV', 'Table', () => { table.render(); A.csv(); }], [S.size > 30 ? 'Back to 30 holdings' : 'Load large sample (500 holdings)', 'Table', A.sample]);
  for (const x of CCYS) c.push([`Show values in ${CNAME[x]}`, 'Display', () => { S.ccy = x; prep(); save(); touch('all'); }]);
  c.push(['Switch day and night', 'Display', A.theme], ['Switch density', 'Display', A.density], ['Shortcuts and definitions', 'Help', A.help], S.failed ? ['Retry London prices', 'Data', A.retry] : ['Simulate a missing price source', 'Data', A.fail]);
  for (const r of app.ranked) c.push([`Shock: ${app.shockName(r.s, true)}`, spct(r.loss), () => setShock(r.s.id)]);
  app.P.data.holdings.forEach((h, i) => c.push([h.name, `${h.ticker}, ${pct(app.w[i])}`, () => { if (S.phone) setView('map'); app.select({ kind: 'holding', i }); }]));
  return c;
}
let palAll = [];
function openPalette() { if (pal.open) return pal.close(); palAll = commands(); palQ.value = ''; palRender(); pal.showModal(); palQ.focus(); }
function score(t, q) { t = t.toLowerCase(); const k = t.indexOf(q); if (k >= 0) return (k === 0 || t[k - 1] === ' ' ? 0 : 5) + k * .01; let p = -1, s = 20; for (const c of q.replace(/ /g, '')) { const n = t.indexOf(c, p + 1); if (n < 0) return -1; s += n - p - 1; p = n; } return s < 34 ? s : -1; }
function palRender() { const q = palQ.value.trim().toLowerCase(); palItems = q ? palAll.map((c) => [Math.min(...[c[0], `${c[1]} ${c[0]}`].map((t) => { const s = score(t, q); return s < 0 ? 99 : s; })), c]).filter((x) => x[0] < 99).sort((a, b) => a[0] - b[0]).slice(0, 40).map((x) => x[1]) : palAll.slice(0, 60); palI = 0; $('#palList').innerHTML = palItems.map((c, i) => `<li role="option" id="po${i}" aria-selected="${!i}" data-k="${i}"><span>${esc(c[0])}</span><span>${esc(c[1])}</span></li>`).join('') || '<li class="none" role="option" aria-disabled="true" aria-selected="false">Nothing matches. Try a holding, a sector or "currency".</li>'; palQ.setAttribute('aria-activedescendant', palItems.length ? 'po0' : ''); }
const palMove = (n) => { $(`#po${palI}`)?.setAttribute('aria-selected', 'false'); palI = (n + palItems.length) % palItems.length; const el = $(`#po${palI}`); el.setAttribute('aria-selected', 'true'); el.scrollIntoView({ block: 'nearest' }); palQ.setAttribute('aria-activedescendant', el.id); };
const palRun = (i) => { const c = palItems[i]; if (!c) return; pal.close(); c[2](); };
palQ.addEventListener('input', palRender); palQ.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (palItems.length) palMove(palI + (e.key === 'ArrowDown' ? 1 : -1)); } else if (e.key === 'Enter') { e.preventDefault(); palRun(palI); } });
$('#palList').addEventListener('click', (e) => { const li = e.target.closest('[data-k]'); if (li) palRun(+li.dataset.k); }); $('#palList').addEventListener('pointermove', (e) => { const li = e.target.closest('[data-k]'); if (li && +li.dataset.k !== palI) palMove(+li.dataset.k); });

document.addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && !['radio', 'checkbox', 'range'].includes(e.target.type);
  if (mod && k === 'k') { e.preventDefault(); return openPalette(); } if (mod && k === 'z' && !typing) { e.preventDefault(); return e.shiftKey ? A.redo() : A.undo(); } if (mod && k === 'y' && !typing) { e.preventDefault(); return A.redo(); }
  if (mod || e.altKey || typing || !S.keys || $('dialog[open]')) return;
  if (k === '/') { e.preventDefault(); setTab('holdings'); setTimeout(() => $('#query').focus(), 60); } else if (k === '?') A.help(); else if (k === 't') A.theme(); else if (k === 'd') A.density(); else if (k === 'g') { const o = ['sector', 'country', 'ccy', 'none']; S.group = o[(o.indexOf(S.group) + 1) % 4]; if (S.sel?.kind === 'group') S.sel = null; save(); chrome(); touch('morph'); touch('panel'); touch('select'); } else if ('12345'.includes(k) && k) setTab(['shocks', 'holdings', 'contrib', 'risk', 'scen'][k - 1]);
});
let lay = layout(), rw = 0; addEventListener('resize', () => { cancelAnimationFrame(rw); rw = requestAnimationFrame(() => { const p = phoneQ.matches; if (layout() !== lay || p !== S.phone) { lay = layout(); S.phone = p; touch('all'); } else touch('panel'); }); });

if (!mac) $('#cmd kbd').textContent = 'Ctrl K';
$('#ccy').insertAdjacentHTML('beforeend', $('#ccy label') ? '' : CCYS.map((c) => `<label><input type="radio" name="ccy" value="${c}"><span>${c}</span></label>`).join(''));
await (document.fonts?.load('600 14px Asap').catch(() => {}));
prep(false); const m = store.get('mix', null); if (m && m.n === app.P.n) { app.w = app.fromSaved(m); app.touched = new Set(m.t); }
calcRange(); if (!app.shocks.some((s) => s.id === S.shockId)) S.shockId = null; calcMix(); S.shockId ??= app.shock.id; chrome(); touch('all'); flush(); cancelAnimationFrame(raf); raf = 0; html.classList.add('ready');

