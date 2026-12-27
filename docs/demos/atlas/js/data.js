// Seeded sample data. Every company, fund and event here is invented; country and currency names are real.
export const CCYS = ['EUR', 'USD', 'GBP', 'JPY'];
export const COUNTRIES = { US: 'United States', DE: 'Germany', GB: 'United Kingdom', JP: 'Japan', FR: 'France', NL: 'Netherlands', ES: 'Spain' };
const CC = { US: 'USD', DE: 'EUR', GB: 'GBP', JP: 'JPY', FR: 'EUR', NL: 'EUR', ES: 'EUR' };
export const SECTORS = ['Semiconductors', 'Software', 'Banks', 'Health care', 'Industrials', 'Consumer', 'Energy', 'Utilities', 'Materials', 'Property', 'Government bonds'];

// ticker, name, sector, country, target weight %, market beta, sector beta, idiosyncratic vol, annual drift, dividend yield, start price
const H = [
  ['KSTR', 'Kestrite Micro', 0, 'US', 9.4, 1.25, 1.05, .22, .16, .004, 84],
  ['ORVN', 'Orvane Lithography', 0, 'NL', 7.6, 1.15, 1.0, .19, .13, .009, 412],
  ['TNKD', 'Tannoki Devices', 0, 'JP', 5.2, 1.0, .95, .21, .10, .013, 6240],
  ['PLSD', 'Palisade Ledgerworks', 1, 'US', 6.1, 1.1, 1.0, .18, .13, .006, 143],
  ['MRRW', 'Merrow Cloud', 1, 'US', 3.7, 1.3, 1.1, .27, .09, 0, 61],
  ['QLLN', 'Quillon Systems', 1, 'DE', 2.6, .95, .85, .17, .07, .015, 98],
  ['OSTM', 'Bank of Ostermark', 2, 'DE', 2.9, 1.05, 1.05, .16, .06, .048, 27],
  ['HRWG', 'Harrowgate Trust', 2, 'GB', 2.4, 1.0, 1.0, .15, .05, .051, 5.4],
  ['SBLP', 'Sable Point Financial', 2, 'US', 3.3, 1.1, 1.1, .17, .08, .029, 72],
  ['VIRO', 'Vireo Therapeutics', 3, 'US', 3.8, .7, 1.0, .24, .10, .011, 118],
  ['LNDQ', 'Lindqvar Pharma', 3, 'NL', 4.1, .6, .9, .15, .09, .024, 76],
  ['ASHR', 'Asahiro Medical', 3, 'JP', 1.7, .65, .8, .18, .05, .014, 3180],
  ['BRHL', 'Brandt & Ruhl Maschinen', 4, 'DE', 3.6, 1.1, 1.0, .16, .08, .026, 154],
  ['FNRL', 'Fennimore Rail', 4, 'GB', 1.9, .85, .8, .15, .06, .031, 11.2],
  ['KRMB', 'Kuromine Bearings', 4, 'JP', 2.0, 1.0, 1.0, .17, .07, .021, 2410],
  ['ALDF', 'Aldous Freight', 4, 'US', 2.5, 1.0, .9, .18, .07, .012, 96],
  ['MVRT', 'Maison Verrault', 5, 'FR', 4.4, .95, 1.0, .17, .10, .017, 288],
  ['THST', 'Thistledown Foods', 5, 'GB', 1.8, .5, .7, .13, .03, .038, 8.1],
  ['CPKT', 'Copperkettle Stores', 5, 'US', 2.7, .8, .9, .17, .08, .016, 54],
  ['HNMR', 'Hanamori Retail', 5, 'JP', 1.5, .7, .9, .17, .05, .012, 4120],
  ['NTHM', 'Northmoor Energy', 6, 'GB', 2.9, .8, 1.0, .14, .07, .046, 19.5],
  ['CLDR', 'Calder Basin Oil', 6, 'US', 1.9, .95, 1.15, .2, .06, .034, 41],
  ['SLNG', 'Soluna Grid', 7, 'ES', 2.3, .55, 1.0, .13, .06, .042, 14.8],
  ['WXCW', 'Wexcombe Water', 7, 'GB', 1.2, .45, .9, .13, .02, .049, 6.7],
  ['FRNT', 'Ferrant Copper', 8, 'US', 2.0, 1.1, 1.1, .21, .08, .019, 33],
  ['BSLT', 'Basalt & Sohn', 8, 'DE', 1.4, .95, .9, .16, .04, .029, 62],
  ['HLCY', 'Halcyon Reef Property', 9, 'US', 1.6, .8, 1.1, .17, .01, .054, 24],
  ['STKR', 'Stadtkern Immobilien', 9, 'DE', 1.3, .75, 1.05, .18, -.01, .041, 38],
  ['MEGB', 'Meridian Euro Government 7–10y', 10, 'DE', 7.2, .02, 1.0, .015, .012, .021, 104],
  ['MUGB', 'Meridian US Government 3–7y', 10, 'US', 5.0, .01, .75, .012, .02, .03, 101],
];
// annual volatility of each sector factor, on top of the market
const SVOL = [.165, .14, .15, .10, .08, .08, .19, .10, .13, .13, .055];
export const EVENTS = [
  { id: 'ev-squeeze', name: 'Funding squeeze', when: 'Mar 2023', from: '2023-03-06', to: '2023-04-03', m: -.085, s: { 2: -.21, 9: -.12, 6: -.06, 10: .035, 7: .03 }, c: {}, fx: { USD: -.012, GBP: -.008, JPY: .03 } },
  { id: 'ev-chips', name: 'Chip export curbs', when: 'Sep 2025', from: '2025-09-08', to: '2025-10-17', m: -.05, s: { 0: -.235, 1: -.06, 10: .012, 7: .02 }, c: { JP: -.035 }, fx: { USD: -.02, JPY: .012, GBP: 0 } },
];
export const AS_OF = '2026-12-24';
const START = '2021-12-24';

export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let spare = null;
  const n = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let x, y, r; do { x = u() * 2 - 1; y = u() * 2 - 1; r = x * x + y * y; } while (r >= 1 || r === 0);
    const f = Math.sqrt(-2 * Math.log(r) / r); spare = y * f; return x * f;
  };
  return { u, n };
}

function businessDays(a, b) {
  const out = [], d = new Date(a + 'T00:00:00Z'), end = new Date(b + 'T00:00:00Z');
  for (; d <= end; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) out.push(d.toISOString().slice(0, 10));
  return out;
}

export function indexOfDate(dates, iso) { const i = dates.findIndex((d) => d >= iso); return i < 0 ? dates.length - 1 : i; }

const SYL = ['Bar', 'Cal', 'Dor', 'Elm', 'Fen', 'Gar', 'Hol', 'Ist', 'Kel', 'Lun', 'Mor', 'Nor', 'Ost', 'Pel', 'Quor', 'Rav', 'Sel', 'Tor', 'Ulm', 'Ver', 'Wex', 'Yar', 'Zan'];
const SY2 = ['by', 'dale', 'en', 'ford', 'grove', 'holm', 'ix', 'mere', 'nor', 'ova', 'ridge', 'stead', 'ton', 'und', 'vale', 'wick'];
const KIND = [['Micro', 'Devices', 'Photonics'], ['Systems', 'Software', 'Data'], ['Bank', 'Financial', 'Trust'], ['Pharma', 'Medical', 'Therapeutics'], ['Works', 'Freight', 'Machinery'], ['Foods', 'Stores', 'Brands'], ['Energy', 'Oil', 'Resources'], ['Grid', 'Water', 'Power'], ['Minerals', 'Chemicals', 'Metals'], ['Property', 'Estates', 'Land'], ['Government Fund', 'Treasury Fund', 'Sovereign Fund']];

function extra(count) {
  const r = rng(77), out = [], names = new Set(), ticks = new Set(H.map((h) => h[0]));
  const lands = ['US', 'US', 'US', 'DE', 'GB', 'JP', 'FR', 'NL', 'ES'];
  while (out.length < count) {
    const s = Math.floor(r.u() * 11), a = SYL[Math.floor(r.u() * SYL.length)] + SY2[Math.floor(r.u() * SY2.length)], name = `${a} ${KIND[s][Math.floor(r.u() * 3)]}`;
    if (names.has(name)) continue;
    let t = (a + KIND[s][0]).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) + String.fromCharCode(65 + Math.floor(r.u() * 26));
    while (ticks.has(t)) t = t.slice(0, 2) + String.fromCharCode(65 + Math.floor(r.u() * 26), 65 + Math.floor(r.u() * 26));
    names.add(name); ticks.add(t);
    const bond = s === 10;
    out.push([t, name, s, lands[Math.floor(r.u() * lands.length)], .04 + r.u() ** 3 * .5, bond ? .02 : .5 + r.u() * .8, .7 + r.u() * .5, bond ? .015 : .12 + r.u() * .14, bond ? .015 : r.u() * .14 - .01, r.u() * .045, 8 + r.u() * 180]);
  }
  return out;
}

/** Builds the whole data set. size 30 is the default portfolio, 500 the large sample. */
export function generate(size = 30, seed = 430) {
  const dates = businessDays(START, AS_OF), T = dates.length, dt = 1 / 252, sq = Math.sqrt(dt);
  const r = rng(seed);
  const ev = EVENTS.map((e) => ({ ...e, a: indexOfDate(dates, e.from), b: indexOfDate(dates, e.to) }));
  const lands = Object.keys(COUNTRIES);
  // factor paths (log returns)
  const M = new Float64Array(T), S = SECTORS.map(() => new Float64Array(T)), C = lands.map(() => new Float64Array(T));
  const fxr = { USD: new Float64Array(T), GBP: new Float64Array(T), JPY: new Float64Array(T) };
  const fat = () => (r.u() < .035 ? 2.2 : 1);
  for (let t = 1; t < T; t++) {
    const m = r.n() * fat();
    M[t] = .065 * dt + m * .118 * sq;
    for (let s = 0; s < 11; s++) S[s][t] = r.n() * fat() * SVOL[s] * sq;
    S[1][t] += .35 * S[0][t]; S[9][t] += .8 * S[10][t]; S[7][t] += .5 * S[10][t]; S[2][t] -= .5 * S[10][t]; S[8][t] += .3 * S[6][t];
    for (let c = 0; c < lands.length; c++) C[c][t] = r.n() * .055 * sq;
    const z = r.n();
    fxr.USD[t] = -.004 * dt + (.8 * z - .15 * m + .55 * r.n()) * .072 * sq;
    fxr.GBP[t] = -.002 * dt + (.35 * z + .2 * m + .85 * r.n()) * .06 * sq;
    fxr.JPY[t] = -.028 * dt + (.35 * z - .3 * m + .85 * r.n()) * .092 * sq;
    for (const e of ev) if (t > e.a && t <= e.b) {
      const k = 1 / (e.b - e.a);
      M[t] += Math.log(1 + e.m) * k;
      for (const s in e.s) S[s][t] += Math.log(1 + e.s[s]) * k;
      for (const c in e.c) C[lands.indexOf(c)][t] += Math.log(1 + e.c[c]) * k;
      for (const c in e.fx) fxr[c][t] += Math.log(1 + e.fx[c]) * k;
    } else if (t > e.b && t <= e.b + 120) {
      const k = 1 / 120; M[t] -= Math.log(1 + e.m) * .7 * k;
      for (const s in e.s) S[s][t] -= Math.log(1 + e.s[s]) * .5 * k;
    }
  }
  // value of one unit of each currency in EUR
  const fx = { EUR: new Float64Array(T).fill(1), USD: new Float64Array(T), GBP: new Float64Array(T), JPY: new Float64Array(T) };
  for (const [c, x0] of [['USD', .884], ['GBP', 1.186], ['JPY', .00772]]) { fx[c][0] = x0; for (let t = 1; t < T; t++) fx[c][t] = fx[c][t - 1] * Math.exp(fxr[c][t]); }

  const rows = size > 30 ? [...H, ...extra(size - 30)] : H, wsum = rows.reduce((a, x) => a + x[4], 0);
  const budget = 3.05e6;                                     // EUR put to work over the five years
  const holdings = rows.map((h, i) => {
    const [ticker, name, s, country, w, bm, bs, idio, mu, dy, p0] = h, q = rng(1000 + i * 7919);
    const ccy = CC[country], dp = ccy === 'JPY' ? 0 : 2, k = 10 ** dp, ci = lands.indexOf(country), bond = s === 10;
    const price = new Float64Array(T), div = new Float64Array(T);
    let lp = Math.log(ccy === 'JPY' && p0 < 500 ? p0 * 40 : p0); price[0] = Math.round(Math.exp(lp) * k) / k;
    const every = ccy === 'USD' ? 63 : 126, phase = Math.floor(q.u() * every), adj = mu - bm * .065 - dy;
    for (let t = 1; t < T; t++) {
      lp += adj * dt + bm * M[t] + bs * S[s][t] + (bond ? 0 : C[ci][t]) + q.n() * idio * sq;
      price[t] = Math.max(1 / k, Math.round(Math.exp(lp) * k) / k);
      if (dy && t % every === phase) div[t] = Math.round(price[t] * dy * every / 252 * k * 100) / (k * 100);
    }
    let staleFrom = null;
    if (ticker === 'HLCY') { staleFrom = T - 5; for (let t = staleFrom + 1; t < T; t++) price[t] = price[staleFrom]; } // no trade since then
    // lots: the first on day one for most holdings, the rest spread over the first four years
    const late = i % 7 === 4, nLots = 2 + Math.floor(q.u() * 3), lots = [];
    for (let l = 0; l < nLots; l++) {
      const t = l === 0 ? (late ? 180 + Math.floor(q.u() * 420) : 0) : (lots[l - 1].t + 60 + Math.floor(q.u() * 260));
      if (t > T - 90) break;
      const share = l === 0 ? .62 : .38 / (nLots - 1), eur = budget * w / wsum * share, step = ccy === 'JPY' || price[t] > 60 ? 1 : 10;
      lots.push({ t, date: dates[t], qty: Math.max(1, Math.round(eur / (price[t] * fx[ccy][t]) / step)) * step, price: price[t] });
    }
    return { id: ticker, i, ticker, name, sector: SECTORS[s], country: COUNTRIES[country], ccy, price, div, lots, staleFrom, dp };
  });
  // benchmark: a simulated world index, total return, in four currency sleeves
  const bw = { USD: .56, EUR: .2, GBP: .09, JPY: .15 }, bench = {}, br = rng(5);
  for (const c in bw) { bench[c] = new Float64Array(T); for (let t = 1; t < T; t++) bench[c][t] = Math.exp(M[t] + .16 * S[0][t] + .1 * S[1][t] + .08 * S[2][t] + .06 * S[6][t] + br.n() * .02 * sq) - 1; }
  return { size, dates, T, fx, holdings, bench, bw, events: ev, asOf: dates[T - 1] };
}
