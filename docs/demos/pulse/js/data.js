// Domain: lifts, plates, conversion, targets, records, sample history. No DOM in here.
export const KG_PER_LB = 0.45359237;
export const DAY = 864e5;

// kind: bar = racked barbell, floor = barbell pulled from the floor, belt = plates hung from a dip belt
export const EX = {
  squat:   { n: 'Back squat', kind: 'bar', g: 'legs', inc: 1 },
  front:   { n: 'Front squat', kind: 'bar', g: 'legs', inc: 1 },
  thrust:  { n: 'Hip thrust', kind: 'floor', g: 'legs', inc: 2 },
  dead:    { n: 'Deadlift', kind: 'floor', g: 'hinge', inc: 2 },
  rdl:     { n: 'Romanian deadlift', kind: 'bar', g: 'hinge', inc: 1 },
  bench:   { n: 'Bench press', kind: 'bar', g: 'press', inc: 1 },
  cgb:     { n: 'Close-grip bench', kind: 'bar', g: 'press', inc: 1 },
  incline: { n: 'Incline bench', kind: 'bar', g: 'press', inc: 1 },
  ohp:     { n: 'Overhead press', kind: 'bar', g: 'press', inc: 1 },
  dip:     { n: 'Weighted dip', kind: 'belt', g: 'press', inc: 2 },
  row:     { n: 'Barbell row', kind: 'floor', g: 'pull', inc: 1 },
  pullup:  { n: 'Weighted pull-up', kind: 'belt', g: 'pull', inc: 2 },
  chin:    { n: 'Weighted chin-up', kind: 'belt', g: 'pull', inc: 2 },
};
export const isBelt = (id) => EX[id].kind === 'belt';

// d = diameter in mm, w = drawn thickness (small plates are exaggerated so their number fits)
export const PLATES = {
  kg: [
    { v: 25, d: 450, w: 27, c: '#c5202b', t: '#fff' }, { v: 20, d: 450, w: 24, c: '#1d4f9e', t: '#fff' },
    { v: 15, d: 400, w: 22, c: '#f0b51a', t: '#1b1a12' }, { v: 10, d: 340, w: 21, c: '#1f7a48', t: '#fff' },
    { v: 5, d: 270, w: 19, c: '#f2f1ea', t: '#1b1a12' }, { v: 2.5, d: 225, w: 17, c: '#26282a', t: '#fff' },
    { v: 1.25, d: 190, w: 16, c: '#b3babd', t: '#15181a' },
  ],
  lb: [
    { v: 45, d: 450, w: 25, c: '#1d4f9e', t: '#fff' }, { v: 35, d: 400, w: 23, c: '#f0b51a', t: '#1b1a12' },
    { v: 25, d: 340, w: 21, c: '#1f7a48', t: '#fff' }, { v: 10, d: 290, w: 19, c: '#f2f1ea', t: '#1b1a12' },
    { v: 5, d: 230, w: 17, c: '#26282a', t: '#fff' }, { v: 2.5, d: 190, w: 16, c: '#b3babd', t: '#15181a' },
  ],
};
export const plateOf = (unit, v) => PLATES[unit].find((p) => p.v === v);
export const BARS = { kg: [20, 15], lb: [45, 35] };

export const toUnit = (kg, unit) => (unit === 'lb' ? kg / KG_PER_LB : kg);
export const fromUnit = (v, unit) => (unit === 'lb' ? v * KG_PER_LB : v);
// Plates come in quarter steps, so 1.25 must survive; converted values round to one decimal.
export const num = (v) => { const q = Math.round(v * 4) / 4; const r = Math.abs(q - v) < 0.011 ? q : Math.round(v * 10) / 10; return String(+r.toFixed(2)); };
export const fmt = (kg, unit) => num(toUnit(kg, unit));
export const big = (kg, unit) => Math.round(toUnit(kg, unit)).toLocaleString('en-GB');

export const baseOf = (id, unit, light) => (isBelt(id) ? 0 : BARS[unit][light ? 1 : 0]);
export const sides = (id) => (isBelt(id) ? 1 : 2);
export const stepOf = (id, unit) => { const s = PLATES[unit].at(-1).v; return s * sides(id); };
export const MAX_SIDE = { kg: 230, lb: 500 };

/** Fewest plates for a weight in the display unit. Returns the plates per side and the weight they really make. */
export function platesFor(id, v, unit, light) {
  const base = baseOf(id, unit, light), n = sides(id);
  const small = PLATES[unit].at(-1).v;
  let left = Math.min(MAX_SIDE[unit], Math.max(0, Math.round((v - base) / n / small) * small));
  const out = [];
  for (const p of PLATES[unit]) while (left >= p.v - 1e-6) { out.push(p.v); left -= p.v; }
  return out;
}
export const weightOf = (id, plates, unit, light) => baseOf(id, unit, light) + sides(id) * plates.reduce((a, b) => a + b, 0);
export const snapKg = (id, kg, unit, light) => fromUnit(weightOf(id, platesFor(id, toUnit(kg, unit), unit, light), unit, light), unit);

/** Epley estimate. Above 10 reps it stops meaning much, so those sets do not count. */
export const e1rm = (kg, reps) => (reps < 1 || reps > 10 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30));

export const doneSets = (e) => e.sets.filter((s) => s.done !== false && s.reps > 0);
export const volume = (e) => doneSets(e).reduce((a, s) => a + s.kg * s.reps, 0);
export const sessVolume = (s) => s.ex.reduce((a, e) => a + volume(e), 0);
export const bestSet = (e) => doneSets(e).reduce((b, s) => (!b || e1rm(s.kg, s.reps) > e1rm(b.kg, b.reps) || (e1rm(s.kg, s.reps) === e1rm(b.kg, b.reps) && s.reps > b.reps) ? s : b), null);

/** Everything known about one lift, oldest first, with the sessions that beat all earlier ones flagged. */
export function liftHistory(history, id) {
  let top = 0, heavy = 0, vol = 0;
  const pts = [];
  for (const s of [...history].sort((a, b) => a.start - b.start)) {
    const e = s.ex.find((x) => x.id === id && doneSets(x).length);
    if (!e) continue;
    const b = bestSet(e), est = isBelt(id) ? b.kg : e1rm(b.kg, b.reps);
    const h = Math.max(...doneSets(e).map((x) => x.kg)), v = volume(e);
    const p = { t: s.start, sid: s.id, e, b, est, heavy: h, vol: v, rec: [] };
    if (pts.length) {
      if (est > top + 0.05) p.rec.push('est');
      if (h > heavy + 0.05) p.rec.push('heavy');
      if (v > vol + 0.5) p.rec.push('vol');
    }
    top = Math.max(top, est); heavy = Math.max(heavy, h); vol = Math.max(vol, v);
    pts.push(p);
  }
  return pts;
}
export function records(history, id) {
  const pts = liftHistory(history, id);
  if (!pts.length) return null;
  const by = (k) => pts.reduce((a, b) => (b[k] > a[k] + 1e-6 ? b : a));
  return { est: by('est'), heavy: by('heavy'), vol: by('vol'), n: pts.length };
}
/** Records one session set, compared only with what came before it. */
export function sessionRecords(history, sess) {
  const out = [];
  for (const e of sess.ex) {
    const p = liftHistory(history, e.id).find((x) => x.sid === sess.id);
    if (p?.rec.length) out.push({ id: e.id, kinds: p.rec, p });
  }
  return out;
}

/** What to lift next and why. */
export function target(history, id, plan, unit, light) {
  const last = liftHistory(history, id).at(-1);
  if (!last) return { kg: fromUnit(baseOf(id, unit, light), unit), last: null, change: 0, why: isBelt(id) ? 'First time. Start with bodyweight.' : 'First time. Start with the empty bar.' };
  const sets = doneSets(last.e), kg = last.heavy;
  const at = sets.filter((s) => Math.abs(s.kg - kg) < 0.01);
  const made = at.length >= Math.min(plan.sets, last.e.sets.length) && at.every((s) => s.reps >= (last.e.reps || plan.reps));
  const step = fromUnit(stepOf(id, unit) * EX[id].inc, unit);
  const next = snapKg(id, made ? kg + step : kg, unit, light);
  return { kg: next, last, made, change: next - kg, why: made ? 'every rep made' : 'some reps missed, so repeat it' };
}

export const reps = (e) => doneSets(e).map((s) => s.reps).join(' ');
/** Training-log notation: 120 × 5 5 5, with a break when the weight changes. */
export function notation(e, unit) {
  const out = []; let cur = null;
  for (const s of doneSets(e)) {
    const w = fmt(s.kg, unit);
    if (cur?.w === w) cur.r.push(s.reps); else out.push((cur = { w, r: [s.reps] }));
  }
  return out.map((x) => `${isBelt(e.id) ? '+' : ''}${x.w} × ${x.r.join(' ')}`).join(', ') || 'no sets';
}

export const midnight = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const wd = (t) => (new Date(t).getDay() + 6) % 7; // Monday = 0
export const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WDL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const X = (id, sets, r, rest) => ({ id, sets, reps: r, rest });
export function defaultPlan(now = Date.now()) {
  const days = {
    a: { name: 'Squat day', ex: [X('squat', 3, 5, 180), X('bench', 3, 5, 150), X('row', 3, 8, 120), X('pullup', 3, 6, 120)] },
    b: { name: 'Deadlift day', ex: [X('dead', 3, 5, 210), X('ohp', 3, 5, 150), X('chin', 3, 6, 120)] },
    c: { name: 'Front squat day', ex: [X('front', 3, 6, 150), X('cgb', 3, 8, 120), X('rdl', 3, 8, 150), X('dip', 3, 8, 90)] },
  };
  const week = Array(7).fill(null), d = wd(now); // the plan always has a session today, so there is something to start
  week[d] = 'a'; week[(d + 2) % 7] = 'b'; week[(d + 4) % 7] = 'c';
  return { days, week };
}

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Ten weeks of invented training for one invented person. Always shown with a "sample" label. */
export function sampleHistory(plan, now = Date.now()) {
  const r = rng(41), start = midnight(now), out = [];
  const from = { squat: 100, bench: 70, row: 60, pullup: 0, dead: 125, ohp: 42.5, chin: 2.5, front: 77.5, cgb: 60, rdl: 85, dip: 5 };
  const w = { ...from }, n = { a: 0, b: 0, c: 0 };
  for (let off = -70; off < 0; off++) {
    const day = addDays(start, off), k = plan.week[wd(day)];
    if (!k) continue;
    const i = n[k]++;
    if (k === 'b' && i === 3) continue; // one missed session: life happens
    const deload = i === 5;
    let t = day + (17.6 + r() * 1.6) * 36e5;
    const s = { id: 's' + (off + 100), start: Math.round(t), day: k, name: plan.days[k].name, ex: [], sample: true };
    for (const p of plan.days[k].ex) {
      const kg = deload ? Math.max(isBelt(p.id) ? 0 : 20, Math.round((w[p.id] * 0.88) / 2.5) * 2.5) : w[p.id];
      const hard = !deload && r() < (i === 9 ? 0 : 0.27), sets = [];
      for (let j = 0; j < p.sets; j++) {
        const miss = hard && j === p.sets - 1 ? 1 + (r() > 0.6 ? 1 : 0) : 0;
        sets.push({ kg, reps: p.reps - miss, t: Math.round(t) });
        t += (45 + p.rest * (0.95 + r() * 0.25)) * 1000;
      }
      s.ex.push({ id: p.id, reps: p.reps, sets });
      if (!hard && !deload) w[p.id] += p.id === 'dead' ? (r() < 0.35 ? 5 : 2.5) : ['ohp', 'pullup', 'chin', 'dip', 'cgb'].includes(p.id) ? (r() < 0.45 ? 2.5 : 0) : (r() < 0.85 ? 2.5 : 0);
      t += 6e4;
    }
    s.end = Math.round(t);
    out.push(s);
  }
  return out;
}
export const minutes = (ex) => Math.round(ex.reduce((a, e) => a + e.sets * (45 + e.rest), 0) / 300) * 5;
