// Strength over time. Every chart on screen shares one scrub position, so lifts can be compared at a date.
import { liftHistory, isBelt, EX, fmt, notation, toUnit, num } from './data.js';
import { S } from './store.js';
import { buzz, tick, clamp } from './feel.js';
import { $, $$ } from './ui.js';

export const day = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('en-GB', o);
const all = new Set();
let ro;

export function chartHTML(id) {
  const pts = liftHistory(S.history, id), belt = isBelt(id);
  if (!pts.length) return `<figure class="chart empty" data-lift="${id}"><figcaption><h3>${EX[id].n}</h3></figcaption><svg viewBox="0 0 320 120" class="ghost" aria-hidden="true"><path d="M0 100H320M0 60H320M0 20H320" class="grid"/><circle cx="24" cy="78" r="6" class="ring"/></svg><p>Nothing logged yet. Your first session puts the first point here.</p></figure>`;
  const a = pts[0], z = pts.at(-1), diff = toUnit(z.est - a.est, S.unit), n = Math.round(diff * 2) / 2;
  return `<figure class="chart" data-lift="${id}"><figcaption><h3>${EX[id].n}</h3><p class="now"><b>${belt ? '+' : ''}${num(Math.round(toUnit(z.est, S.unit) * 2) / 2)}</b> ${S.unit} ${belt ? 'added' : 'est. 1RM'}</p><p class="diff">${pts.length < 2 ? 'first session' : `${n > 0 ? 'up' : n < 0 ? 'down' : 'level,'} ${num(Math.abs(n))} since ${day(a.t)}`}</p></figcaption>
  <div class="plot" role="slider" tabindex="0" aria-label="${EX[id].n}, ${pts.length} sessions. Left and right arrows step through them." aria-valuemin="1" aria-valuemax="${pts.length}" aria-valuenow="${pts.length}"></div>
  <div class="read"><button class="sq" data-step="-1" aria-label="Earlier session, ${EX[id].n}">&#8592;</button><p></p><button class="sq" data-step="1" aria-label="Later session, ${EX[id].n}">&#8594;</button></div></figure>`;
}

export function mountCharts(root) {
  all.clear(); ro?.disconnect(); ro = new ResizeObserver((es) => es.forEach((e) => { const c = [...all].find((x) => x.plot === e.target); if (c && Math.abs(c.w - e.contentRect.width) > 1) draw(c); }));
  $$('.chart:not(.empty)', root).forEach((fig) => {
    const id = fig.dataset.lift, c = { id, fig, plot: $('.plot', fig), pts: liftHistory(S.history, id), w: 0 }; c.i = c.pts.length - 1; all.add(c);
    const step = (n) => pick(c, clamp(c.i + n, 0, c.pts.length - 1));
    $$('[data-step]', fig).forEach((b) => { b.onclick = () => step(+b.dataset.step); });
    c.plot.addEventListener('keydown', (e) => { const n = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -99, End: 99 }[e.key]; if (n) { e.preventDefault(); step(n); } });
    let on = false;
    const at = (e) => { const x = e.clientX - c.plot.getBoundingClientRect().left; let b = 0; c.pts.forEach((p, i) => { if (Math.abs(c.X(p.t) - x) < Math.abs(c.X(c.pts[b].t) - x)) b = i; }); pick(c, b); };
    c.plot.addEventListener('pointerdown', (e) => { on = true; try { c.plot.setPointerCapture(e.pointerId); } catch { /* fine */ } at(e); });
    c.plot.addEventListener('pointermove', (e) => { if (on || e.pointerType === 'mouse') at(e); });
    for (const n of ['pointerup', 'pointercancel']) c.plot.addEventListener(n, () => { on = false; });
    c.plot.addEventListener('pointerleave', () => { if (!on) all.forEach((q) => show(q, q.pts.length - 1)); });
    draw(c); ro.observe(c.plot);
  });
}
function pick(c, i) {
  if (i === c.i) return; buzz(5); tick(); show(c, i); const t = c.pts[i].t;
  for (const q of all) if (q !== c) { let b = 0; q.pts.forEach((p, n) => { if (Math.abs(p.t - t) < Math.abs(q.pts[b].t - t)) b = n; }); show(q, b); }
}
function draw(c) {
  const w = c.plot.clientWidth, h = c.plot.clientHeight; if (w < 40) return; c.w = w;
  const vals = c.pts.map((p) => toUnit(p.est, S.unit)), t0 = c.pts[0].t, t1 = Math.max(c.pts.at(-1).t, t0 + 864e5 * 7);
  let lo = Math.min(...vals), hi = Math.max(...vals); const step = [2.5, 5, 10, 20, 50, 100].find((s) => (hi - lo) / s <= 3.2) || 100; lo = Math.floor((lo - step * 0.2) / step) * step; hi = Math.ceil((hi + step * 0.1) / step) * step; if (isBelt(c.id)) lo = Math.max(0, lo); if (hi <= lo) hi = lo + step;
  const R = 34, L = 8, T = 14, B = 22; c.X = (t) => L + ((t - t0) / (t1 - t0)) * (w - L - R); c.Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  let g = ''; for (let v = lo; v <= hi + 0.01; v += step) g += `<path class="grid" d="M0 ${c.Y(v).toFixed(1)}H${w - R}"/><text x="${w}" y="${(c.Y(v) + 4).toFixed(1)}" text-anchor="end">${num(v)}</text>`;
  const m = new Date(t0); m.setDate(1); m.setMonth(m.getMonth() + 1); let lastX = -99; for (; m < t1; m.setMonth(m.getMonth() + 1)) { const x = c.X(+m); if (x - lastX > 40 && x < w - R - 10) { g += `<text x="${x.toFixed(1)}" y="${h - 4}">${day(m, { month: 'short' })}</text><path class="tickm" d="M${x.toFixed(1)} ${h - B}v5"/>`; lastX = x; } }
  const line = c.pts.map((p, i) => `${i ? 'L' : 'M'}${c.X(p.t).toFixed(1)} ${c.Y(vals[i]).toFixed(1)}`).join('');
  const dots = c.pts.map((p, i) => `<circle cx="${c.X(p.t).toFixed(1)}" cy="${c.Y(vals[i]).toFixed(1)}" r="${p.rec.includes('est') ? 5 : 3}" class="${p.rec.includes('est') ? 'ring' : 'dot'}"/>`).join('');
  c.plot.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${g}<path class="line" d="${line}"/>${dots}<g class="cur"><path d="M0 ${T - 8}V${h - B}"/><circle r="8"/></g></svg>`;
  show(c, c.i);
}
function show(c, i) {
  c.i = i; const p = c.pts[i], u = S.unit, v = toUnit(p.est, u); if (!c.X) return;
  const cur = $('.cur', c.plot); if (!cur) return; cur.style.transform = `translateX(${c.X(p.t).toFixed(1)}px)`; $('circle', cur).setAttribute('cy', c.Y(v).toFixed(1));
  const est = num(Math.round(v * 2) / 2);
  $('.read p', c.fig).innerHTML = `<b>${day(p.t)}</b> ${notation(p.e, u)}<br><span>${isBelt(c.id) ? 'hung from the belt' : `est. 1RM ${est}`}${p.rec.includes('est') ? ', best so far' : ''}</span>`;
  c.plot.setAttribute('aria-valuenow', i + 1); c.plot.setAttribute('aria-valuetext', `${day(p.t)}: ${fmt(p.b.kg, u)} ${u} for ${p.b.reps}, ${isBelt(c.id) ? 'added weight' : `estimated one rep max ${est}`}${p.rec.includes('est') ? ', a record then' : ''}`);
  const [a, b] = $$('[data-step]', c.fig); a.disabled = i === 0; b.disabled = i === c.pts.length - 1;
}
