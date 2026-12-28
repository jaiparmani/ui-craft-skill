// Pure portfolio maths. No DOM here, so atlas.test.mjs can prove it.
import { CCYS } from './data.js';
export const QUARTER = 63;
export const DIMS = { sector: 'Sector', country: 'Country', ccy: 'Currency' };

/** Rounds shares so that the printed figures add up to exactly `total` (largest remainder). */
export function apportion(values, total, dp = 1) {
  const k = 10 ** dp, target = Math.round(total * k), raw = values.map((v) => v * k), fl = raw.map(Math.floor), n = raw.length;
  if (!n) return [];
  let left = target - fl.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let j = 0; left > 0; j++, left--) fl[order[j % n][1]]++;
  for (let j = 0; left < 0; j++, left++) fl[order[n - 1 - j % n][1]]--;
  return fl.map((v) => v / k);
}

/** Internal rate of return per year for dated flows (negative = paid in). */
export function xirr(flows) {
  const t0 = flows[0].day, f = (r) => flows.reduce((a, x) => a + x.amount * Math.exp(-r * (x.day - t0) / 365), 0);
  let lo = -5, hi = 5; if (f(lo) * f(hi) > 0) return NaN;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
  return Math.exp((lo + hi) / 2) - 1;
}
const dayNo = (iso) => Date.parse(iso + 'T00:00:00Z') / 864e5;

/** Everything that depends on the display currency and on which price sources answered. */
export function prepare(data, D, { failed = null } = {}) {
  const { T, holdings, dates } = data, fxD = data.fx[D], n = holdings.length;
  const price = holdings.map((h) => { if (h.ccy !== failed) return h.price; const p = h.price.slice(); p[T - 1] = p[T - 2]; return p; });
  const rate = {}; for (const c of CCYS) { rate[c] = new Float64Array(T); for (let t = 0; t < T; t++) rate[c][t] = data.fx[c][t] / fxD[t]; }
  const R = [], L = [], qty = [];                            // total return in D, log local return, quantity held
  for (let i = 0; i < n; i++) {
    const h = holdings[i], p = price[i], f = rate[h.ccy], r = new Float64Array(T), l = new Float64Array(T), q = new Float64Array(T);
    for (let t = 1; t < T; t++) { const loc = (p[t] + h.div[t]) / p[t - 1]; r[t] = loc * f[t] / f[t - 1] - 1; l[t] = Math.log(loc); }
    for (const lot of h.lots) for (let t = lot.t; t < T; t++) q[t] += lot.qty;
    R.push(r); L.push(l); qty.push(q);
  }
  // actual history: value, external flows, time-weighted index, additive contributions
  const V = new Float64Array(T), F = new Float64Array(T), I = new Float64Array(T), inc = new Float64Array(T); I[0] = 1;
  for (let i = 0; i < n; i++) {
    const p = price[i], f = rate[holdings[i].ccy], q = qty[i], d = holdings[i].div;
    for (let t = 0; t < T; t++) { V[t] += q[t] * p[t] * f[t]; const add = q[t] - (t ? q[t - 1] : 0); if (add) F[t] += add * p[t] * f[t]; if (t && d[t]) inc[t] += q[t - 1] * d[t] * f[t]; }
  }
  for (let t = 1; t < T; t++) I[t] = I[t - 1] * (V[t] - F[t] + inc[t]) / V[t - 1];
  // cumulative contributions: each day's weight x return, scaled by growth to the day before, so they add up exactly
  const cPrice = [], cFx = [], cInc = [];
  for (let i = 0; i < n; i++) {
    const p = price[i], f = rate[holdings[i].ccy], q = qty[i], d = holdings[i].div, a = new Float64Array(T), b = new Float64Array(T), c = new Float64Array(T);
    for (let t = 1; t < T; t++) {
      const k = I[t - 1] / V[t - 1], q0 = q[t - 1];
      a[t] = a[t - 1] + k * q0 * (p[t] - p[t - 1]) * f[t - 1];
      b[t] = b[t - 1] + k * q0 * p[t] * (f[t] - f[t - 1]);
      c[t] = c[t - 1] + k * q0 * d[t] * f[t];
    }
    cPrice.push(a); cFx.push(b); cInc.push(c);
  }
  const B = new Float64Array(T), bR = new Float64Array(T); B[0] = 1;
  for (let t = 1; t < T; t++) { let x = 0; for (const c in data.bw) x += data.bw[c] * ((1 + data.bench[c][t]) * rate[c][t] / rate[c][t - 1] - 1); bR[t] = x; B[t] = B[t - 1] * (1 + x); }
  // positions today, in whole units of D so that rows add up to the total
  const pos = holdings.map((h, i) => {
    const q = qty[i][T - 1], p = price[i][T - 1], f = rate[h.ccy][T - 1], value = Math.round(q * p * f);
    let cost = 0, priceGain = 0, income = 0;
    const lots = h.lots.map((l) => ({ ...l, cost: Math.round(l.qty * l.price * rate[h.ccy][l.t]), rawValue: l.qty * p * f, rawPrice: l.qty * (p - l.price) * rate[h.ccy][l.t] }));
    const lv = apportion(lots.map((l) => l.rawValue), value, 0);
    lots.forEach((l, j) => { l.value = lv[j]; l.gain = l.value - l.cost; l.priceGain = Math.round(l.rawPrice); l.fxGain = l.gain - l.priceGain; cost += l.cost; priceGain += l.priceGain; });
    for (let t = 1; t < T; t++) if (h.div[t]) income += qty[i][t - 1] * h.div[t] * rate[h.ccy][t];
    return { qty: q, price: p, value, cost, gain: value - cost, priceGain, fxGain: value - cost - priceGain, income: Math.round(income), prev: Math.round(q * price[i][T - 2] * rate[h.ccy][T - 2]), lots, stale: h.staleFrom != null, failed: h.ccy === failed };
  });
  const total = pos.reduce((a, x) => a + x.value, 0), prev = pos.reduce((a, x) => a + x.prev, 0);
  const w0 = Float64Array.from(pos, (x) => x.value / total);
  const groups = {}; for (const g of Object.keys(DIMS)) { groups[g] = new Map(); holdings.forEach((h, i) => { const k = h[g]; if (!groups[g].has(k)) groups[g].set(k, []); groups[g].get(k).push(i); }); }
  return { data, D, T, n, dates, failed, price, rate, R, L, V, F, inc, I, B, bR, cPrice, cFx, cInc, pos, total, prev, w0, groups, qty };
}

export const yearsBetween = (P, a, b) => (dayNo(P.dates[b]) - dayNo(P.dates[a])) / 365.25;

/** Actual performance over a range of day indexes. */
export function performance(P, a, b) {
  const twr = P.I[b] / P.I[a] - 1, bench = P.B[b] / P.B[a] - 1, y = yearsBetween(P, a, b);
  const flows = [{ day: dayNo(P.dates[a]), amount: -P.V[a] }];
  let added = 0, income = 0;
  for (let t = a + 1; t <= b; t++) { const x = P.inc[t] - P.F[t]; added += P.F[t]; income += P.inc[t]; if (x) flows.push({ day: dayNo(P.dates[t]), amount: x }); }
  flows.push({ day: dayNo(P.dates[b]), amount: P.V[b] });
  const irr = xirr(flows), ann = (x) => (1 + x) ** (1 / y) - 1;
  return { twr, bench, years: y, twrA: ann(twr), benchA: ann(bench), irr, irrPeriod: (1 + irr) ** y - 1, added, income, start: P.V[a], end: P.V[b], market: P.V[b] - P.V[a] - added, dd: drawdown(P.I, a, b) };
}

export function drawdown(index, a, b) {
  let peak = index[a], pt = a, worst = 0, from = a, to = a; const path = new Float64Array(b - a + 1);
  for (let t = a; t <= b; t++) { if (index[t] > peak) { peak = index[t]; pt = t; } const d = index[t] / peak - 1; path[t - a] = d; if (d < worst) { worst = d; from = pt; to = t; } }
  return { worst, from, to, path };
}

/** Contribution to return per holding. The rows add up to the time-weighted return. */
export function contributions(P, a, b) {
  const k = 1 / P.I[a];
  return P.pos.map((_, i) => { const price = (P.cPrice[i][b] - P.cPrice[i][a]) * k, fx = (P.cFx[i][b] - P.cFx[i][a]) * k, inc = (P.cInc[i][b] - P.cInc[i][a]) * k; return { price, fx, inc, total: price + fx + inc }; });
}

/** Total return of each holding over the range in the display currency. */
export function holdingReturns(P, a, b) { return P.R.map((r) => { let x = 1; for (let t = a + 1; t <= b; t++) x *= 1 + r[t]; return x - 1; }); }

/** Risk of a fixed mix, rebalanced daily, over the range. */
export function mixStats(P, w, a, b) {
  const m = b - a, p = new Float64Array(m), n = P.n;
  for (let i = 0; i < n; i++) { const wi = w[i]; if (!wi) continue; const r = P.R[i]; for (let t = 0; t < m; t++) p[t] += wi * r[a + 1 + t]; }
  let mean = 0, v = 0; for (let t = 0; t < m; t++) mean += p[t]; mean /= m;
  for (let t = 0; t < m; t++) v += (p[t] - mean) ** 2; v /= m - 1;
  const risk = new Float64Array(n);
  for (let i = 0; i < n; i++) { if (!w[i]) continue; const r = P.R[i]; let c = 0; for (let t = 0; t < m; t++) c += r[a + 1 + t] * (p[t] - mean); risk[i] = w[i] * c / (m - 1) / v; }
  const index = new Float64Array(m + 1); index[0] = 1; for (let t = 0; t < m; t++) index[t + 1] = index[t] * (1 + p[t]);
  let hhi = 0; for (let i = 0; i < n; i++) hhi += w[i] * w[i];
  return { vol: Math.sqrt(v * 252), risk, index, dd: drawdown(index, 0, m), effective: 1 / hhi, ret: index[m] - 1 };
}

export function volOf(r, a, b) { let s = 0, q = 0; const m = b - a; for (let t = a + 1; t <= b; t++) { s += r[t]; q += r[t] * r[t]; } return Math.sqrt(Math.max(0, (q - s * s / m) / (m - 1)) * 252); }

/** Equal-weight basket of log local returns for a set of holdings. */
export function basket(P, members) { const g = new Float64Array(P.T), k = 1 / members.length; for (const i of members) { const l = P.L[i]; for (let t = 1; t < P.T; t++) g[t] += l[t] * k; } return g; }

/** Worst QUARTER-long move of a log-return series in a range. */
export function worstQuarter(g, a, b) {
  let s = 0, best = Infinity, at = b; const m = Math.min(QUARTER, b - a);
  for (let t = a + 1; t <= b; t++) { s += g[t]; if (t - a > m) s -= g[t - m]; if (t - a >= m && s < best) { best = s; at = t; } }
  return { log: best, from: at - m, to: at };
}
function betas(P, g, a, b) {
  const m = b - a, x = new Float64Array(m); let mg = 0, v = 0; for (let t = a + 1; t <= b; t++) mg += g[t]; mg /= m;
  for (let t = 0; t < m; t++) { x[t] = g[a + 1 + t] - mg; v += x[t] * x[t]; }
  return P.L.map((l) => { let c = 0; for (let t = 0; t < m; t++) c += x[t] * l[a + 1 + t]; return c / v; });
}

/** One shock per sector, country and currency, each sized at its own worst three months in the range, plus the two replays. */
export function buildShocks(P, a, b) {
  const out = [];
  P.baskets ??= Object.fromEntries(['sector', 'country'].map((d) => [d, [...P.groups[d]].map(([k, m]) => [k, m, basket(P, m)])]));
  for (const dim of ['sector', 'country']) for (const [name, members, g] of P.baskets[dim]) {
    const q = worstQuarter(g, a, b); if (!(q.log < -.005)) continue;
    out.push({ id: `${dim}:${name}`, kind: dim, name, size: Math.exp(q.log) - 1, from: q.from, to: q.to, beta: betas(P, g, a, b), members });
  }
  for (const c of P.groups.ccy.keys()) {
    const g = new Float64Array(P.T), others = CCYS.filter((x) => x !== c);
    for (let t = 1; t < P.T; t++) for (const o of others) g[t] += Math.log(P.rate[c][t] / P.rate[c][t - 1] * P.rate[o][t - 1] / P.rate[o][t]) / others.length;
    const q = worstQuarter(g, a, b); if (!(q.log < -.002)) continue;
    out.push({ id: `ccy:${c}`, kind: 'ccy', name: c, size: Math.exp(q.log) - 1, from: q.from, to: q.to, members: P.groups.ccy.get(c) });
  }
  for (const e of P.data.events) {
    const log = P.R.map((r) => { let x = 0; for (let t = e.a + 1; t <= e.b; t++) x += Math.log(1 + r[t]); return x; });
    out.push({ id: e.id, kind: 'event', name: e.name, when: e.when, size: 1, from: e.a, to: e.b, log, members: P.pos.map((_, i) => i) });
  }
  return out;
}
/** A single holding falling on its own: no spillover is assumed. */
export function holdingShock(P, i, a, b) { const q = worstQuarter(P.L[i], a, b); return { id: `holding:${P.data.holdings[i].id}`, kind: 'holding', name: P.data.holdings[i].name, size: Math.min(-.05, Math.exp(q.log) - 1), from: q.from, to: q.to, members: [i], alone: i }; }

/** Move of every holding, in the display currency, for a shock at a given size. */
export function shockMoves(P, shock, size = shock.size) {
  const out = new Float64Array(P.n), H = P.data.holdings;
  if (shock.kind === 'event') for (let i = 0; i < P.n; i++) out[i] = Math.exp(shock.log[i] * size) - 1;
  else if (shock.kind === 'ccy') { const m = (c) => (c === shock.name ? 1 + size : 1), d = m(P.D); for (let i = 0; i < P.n; i++) out[i] = m(H[i].ccy) / d - 1; }
  else if (shock.kind === 'holding') out[shock.alone] = size;
  else { const s = Math.log(1 + size); for (let i = 0; i < P.n; i++) out[i] = Math.exp(shock.beta[i] * s) - 1; }
  return out;
}
export const dot = (w, m) => { let s = 0; for (let i = 0; i < w.length; i++) s += w[i] * m[i]; return s; };

/** Sets the combined weight of `members`; everything else keeps its proportions. */
export function reweight(w, members, target) {
  const set = new Set(members), out = Float64Array.from(w); let ins = 0; for (const i of members) ins += w[i];
  target = Math.min(1, Math.max(0, target)); const rest = 1 - ins;
  if (rest <= 1e-12) return out;
  for (let i = 0; i < w.length; i++) out[i] = set.has(i) ? (ins > 1e-12 ? w[i] * target / ins : target / members.length) : w[i] * (1 - target) / rest;
  return out;
}

export function groupCorrelation(P, dim, a, b) {
  const names = [...P.groups[dim].keys()], S = names.map((k) => { const m = P.groups[dim].get(k), g = new Float64Array(b - a); for (const i of m) for (let t = 0; t < g.length; t++) g[t] += P.R[i][a + 1 + t] / m.length; return g; });
  const z = S.map((g) => { let m = 0, v = 0; for (const x of g) m += x; m /= g.length; const c = g.map((x) => x - m); for (const x of c) v += x * x; v = Math.sqrt(v); return c.map((x) => x / v); });
  return { names, m: z.map((x) => z.map((y) => { let s = 0; for (let t = 0; t < x.length; t++) s += x[t] * y[t]; return s; })) };
}
