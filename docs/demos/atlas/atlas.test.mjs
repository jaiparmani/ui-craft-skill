// node docs/demos/atlas/atlas.test.mjs   (no dependencies)
import assert from 'node:assert/strict';
import { generate, CCYS } from './js/data.js';
import * as K from './js/calc.js';
import * as G from './js/geo.js';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok', name); };
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`), sum = (a) => a.reduce((x, y) => x + y, 0);
const data = generate(), T = data.T;
ok('same seed gives the same data', () => { assert.deepEqual(generate().holdings[3].price, data.holdings[3].price); });
ok('30 holdings, 4 currencies, about 5 years of days', () => { assert.equal(data.holdings.length, 30); assert.equal(new Set(data.holdings.map((h) => h.ccy)).size, 4); assert.ok(T > 1290 && T < 1320); });
for (const D of CCYS) for (const failed of [null, 'GBP']) {
  const P = K.prepare(data, D, { failed }), tag = D + (failed ? ' with one source missing' : '');
  ok(`${tag}: rows add up to total, weights to 100.0, lots to holdings`, () => {
    assert.equal(sum(P.pos.map((p) => p.value)), P.total); near(sum([...P.w0]), 1);
    for (const dp of [1, 2]) near(sum(K.apportion([...P.w0].map((w) => w * 100), 100, dp)), 100, 1e-6);
    for (const p of P.pos) { assert.equal(sum(p.lots.map((l) => l.value)), p.value); assert.equal(sum(p.lots.map((l) => l.cost)), p.cost); assert.equal(p.priceGain + p.fxGain, p.gain); assert.equal(sum(p.lots.map((l) => l.qty)), p.qty); }
    for (const d in K.DIMS) assert.equal(sum([...P.groups[d].values()].flat().map((i) => P.pos[i].value)), P.total);
  });
  for (const [a, b] of [[0, T - 1], [250, 700], [T - 64, T - 1]]) ok(`${tag} ${a}-${b}: contributions add up to the time-weighted return`, () => {
    const p = K.performance(P, a, b); near(sum(K.contributions(P, a, b).map((c) => c.total)), p.twr);
    near(p.start + p.added + p.market, p.end, 1e-3);
  });
}
const P = K.prepare(data, 'EUR');
ok('time-weighted return matches an independent chain of sub-periods', () => { let x = 1, s = 0; for (let t = 1; t < T; t++) if (P.F[t] || P.inc[t] || t === T - 1) { x *= (P.V[t] - P.F[t] + P.inc[t]) / P.V[s]; s = t; } near(x - 1, K.performance(P, 0, T - 1).twr); });
ok('money-weighted return is exact on known cases', () => {
  near(K.xirr([{ day: 0, amount: -100 }, { day: 365, amount: 110 }]), .1);
  near(K.xirr([{ day: 0, amount: -100 }, { day: 365, amount: -100 }, { day: 730, amount: 231 }]), .1);
});
ok('risk shares add up to 1 and volatility matches the covariance form', () => {
  const m = K.mixStats(P, P.w0, 0, T - 1); near(sum([...m.risk]), 1);
  const mean = P.R.map((r) => sum([...r].slice(1)) / (T - 1)); let v = 0;
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) { let c = 0; for (let t = 1; t < T; t++) c += (P.R[i][t] - mean[i]) * (P.R[j][t] - mean[j]); v += P.w0[i] * P.w0[j] * c / (T - 2); }
  near(Math.sqrt(v * 252), m.vol);
});
const shocks = K.buildShocks(P, 0, T - 1);
ok('a sector or country shock moves its own basket by exactly its size', () => { for (const s of shocks.filter((x) => x.beta)) { const m = K.shockMoves(P, s); near(Math.exp(sum(s.members.map((i) => Math.log(1 + m[i]))) / s.members.length) - 1, s.size); } });
ok('group losses add up to the portfolio loss', () => { for (const s of shocks) { const m = K.shockMoves(P, s), L = K.dot(P.w0, m); near(sum([...P.groups.sector.values()].map((g) => sum(g.map((i) => P.w0[i] * m[i])))), L); assert.ok([...m].every((x) => x > -1)); } });
ok('an event replay equals the recorded return of each holding', () => { const s = shocks.find((x) => x.kind === 'event'), m = K.shockMoves(P, s); K.holdingReturns(P, s.from, s.to).forEach((x, i) => near(x, m[i])); });
ok('reweighting keeps the sum at 1 and the proportions of the rest', () => { const w = K.reweight(P.w0, [0], .2); near(sum([...w]), 1); near(w[0], .2); near(w[4] / w[5], P.w0[4] / P.w0[5]); });
for (const [W, H] of [[860, 460], [360, 420]]) for (const dim of ['sector', 'country', 'ccy']) ok(`map ${W}x${H} by ${dim}: every cell area equals its weight`, () => {
  const c = K.groupCorrelation(P, dim, 0, T - 1), gs = G.mds(c.m), groups = c.names.map((k) => ({ key: k, members: P.groups[dim].get(k) })), poly = G.outline(W, H), t0 = performance.now();
  const base = G.plan(groups, gs, data.holdings.map((h, i) => [((i * 7) % 11) / 11, ((i * 5) % 13) / 13]), P.w0, poly), A = G.area(poly), t1 = performance.now();
  for (const w of [P.w0, K.reweight(P.w0, [0], .35), K.reweight(P.w0, P.groups.sector.get('Banks'), 0), K.reweight(P.w0, [5], .002)]) {
    const m = G.draw(base, w); for (let i = 0; i < 30; i++) { const cell = m.cells.get(i); near(cell ? G.area(cell.pts) / A : 0, w[i], 5e-5); }
  }
  if (process.argv.includes('-v')) console.log(`   plan ${(t1 - t0).toFixed(0)}ms, draw ${((performance.now() - t1) / 4).toFixed(1)}ms`);
});
if (process.argv.includes('-v')) {
  const p = K.performance(P, 0, T - 1); console.log({ total: P.total, twr: p.twr, bench: p.bench, irr: p.irr, twrA: p.twrA, dd: p.dd.worst, ddAt: P.dates[p.dd.to], day: P.total / P.prev - 1 });
  console.log(shocks.map((s) => [K.dot(P.w0, K.shockMoves(P, s)) * 100, s]).sort((a, b) => a[0] - b[0]).map(([l, s]) => [s.name, s.size.toFixed(3), P.dates[s.to], l.toFixed(2)].join(' ')).join('\n'));
  console.log([...P.groups.sector].map(([k, m]) => k + ' ' + (100 * sum(m.map((i) => P.w0[i]))).toFixed(1)).join(', ')); console.log(P.pos.map((x, i) => data.holdings[i].ticker + ' ' + (P.w0[i] * 100).toFixed(1) + ' ' + (x.gain / x.cost * 100).toFixed(0) + '%').join(', '));
}
console.log(`${n} checks passed`);
