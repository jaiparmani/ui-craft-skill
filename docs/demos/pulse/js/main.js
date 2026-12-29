import * as D from './data.js';
import { S, save, saving, onFail, checkpoint, undo, canUndo, fresh } from './store.js';
import { miniBar } from './bar.js';
import { buzz, canBuzz, clank, Spring, Velocity } from './feel.js';
import { $, $$, say, toast, openSheet, closeSheet, sheetOpen, onPop, reorder, longPress, desk } from './ui.js';
import { chartHTML, mountCharts, day } from './chart.js';
import * as L from './lift.js';

const { EX, WD, WDL } = D, u = () => S.unit, W = L.W;
const full = (t) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const planVol = (k) => S.plan.days[k].ex.reduce((a, e) => a + D.target(S.history, e.id, e, u(), S.light).kg * e.sets * e.reps, 0);
const short = (n) => n.split(' ')[0];

/** The session to show first: today's if it is still to do, else the next one planned. */
function upNext() {
  const now = Date.now(), t0 = D.midnight(now), done = S.history.filter((s) => s.start >= t0).map((s) => s.day);
  for (let i = 0; i < 8; i++) { const t = D.addDays(t0, i), k = S.plan.week[D.wd(t)]; if (k && S.plan.days[k] && !(i === 0 && done.includes(k))) return { k, t, i, doneToday: done.length > 0 }; }
  return { k: Object.keys(S.plan.days)[0], t: t0, i: -1, doneToday: done.length > 0 };
}

// --- today and week ----------------------------------------------------------
function loads(k, h) {
  return `<ol class="loads">${S.plan.days[k].ex.map((e) => {
    const t = D.target(S.history, e.id, e, u(), S.light), pl = D.platesFor(e.id, D.toUnit(t.kg, u()), u(), S.light), ch = D.num(Math.round(D.toUnit(Math.abs(t.change), u()) * 4) / 4);
    return `<li data-hold="${e.id}"><button class="ld" data-details="${e.id}"><span class="ln">${EX[e.id].n}</span><span class="lw"><b>${W(t.kg, e.id)}</b> ${u()}</span><span class="ls">${e.sets} × ${e.reps}</span><span class="lc">${!t.last ? t.why : t.change > 0.01 ? `<b>${ch} more</b> than ${day(t.last.t)}${desk() ? `, ${t.why}` : ''}` : `Same as ${day(t.last.t)}${desk() ? `, ${t.why}` : ''}`}</span></button><span class="lb">${miniBar(pl, u(), EX[e.id].kind, h, true)}</span></li>`;
  }).join('')}</ol>`;
}
const startBtn = (n) => `<button class="go" data-start="${n.k}">${S.active ? 'Resume workout' : n.i > 0 ? 'Start it today' : 'Start workout'}</button>`;
function weekDays() {
  const now = D.midnight(Date.now()), mon = D.addDays(now, -D.wd(now));
  return WD.map((_, i) => { const t = D.addDays(mon, i), k = S.plan.week[i], done = S.history.filter((s) => s.start >= t && s.start < D.addDays(t, 1)).at(-1); return { i, t, k, done, today: t === now, past: t < now, vol: done ? D.sessVolume(done) : k ? planVol(k) : 0 }; });
}
function renderToday() {
  const n = upNext(), days = weekDays(), max = Math.max(1, ...days.map((d) => d.vol)), el = $('#today'), name = S.plan.days[n.k].name;
  const vol = days.reduce((a, d) => a + (d.done ? d.vol : 0), 0), c = days.filter((d) => d.done).length, p = days.filter((d) => !d.done && d.k && !d.past).length;
  const when = n.i === 0 ? `${full(n.t)}. About ${D.minutes(S.plan.days[n.k].ex)} minutes, ${D.big(planVol(n.k), u())} ${u()}.` : `${n.doneToday ? 'Today is logged.' : 'Rest day today.'} Next is ${WDL[D.wd(n.t)]}.`;
  const sample = S.sample ? `<p class="sample"><b>Sample data.</b> Ten weeks of invented training. <button class="link" data-act="own">Start my own log</button></p>` : '';
  const sum = `${c} ${c === 1 ? 'session' : 'sessions'} logged${vol ? `, ${D.big(vol, u())} ${u()} lifted` : ''}. ${p ? `${p} to go.` : 'Nothing left on the plan.'}`;
  el.dataset.name = name;
  if (desk()) {
    el.innerHTML = `<div class="wk-h"><p>${sum} Drag a session to another day, or use its arrows.</p>${sample}</div><ol class="board7" style="grid-template-columns:${days.map((d) => (d.today ? 'minmax(400px,3.1fr)' : d.k || d.done ? 'minmax(118px,1.25fr)' : 'minmax(64px,.55fr)')).join(' ')}">${days.map((d) => {
      const head = `<div class="d-h"><b>${WD[d.i]}</b> ${new Date(d.t).getDate()}${d.today ? ' <em>today</em>' : ''}</div>`;
      if (d.today) return `<li class="d today" data-day="${d.i}">${head}<h3 ${n.i === 0 ? `data-dragday="${d.i}"` : ''}>${name}</h3><p class="when">${when}</p>${loads(n.k, 84)}<div class="d-f">${startBtn(n)}<button class="line" data-plan="${n.k}">Edit plan</button></div></li>`;
      if (d.done) return `<li class="d done" data-day="${d.i}">${head}<h3>${short(d.done.name)}</h3><p class="st">Logged</p><ul>${d.done.ex.map((e) => `<li>${EX[e.id].n}<b>${D.notation(e, u())}</b></li>`).join('')}</ul>${block(d, max)}<button class="line" data-sess="${d.done.id}">Review</button></li>`;
      if (d.k) return `<li class="d" data-day="${d.i}">${head}<h3 data-dragday="${d.i}">${short(S.plan.days[d.k].name)}</h3><p class="st">${d.past ? 'Not logged' : 'Planned'}</p><ul>${S.plan.days[d.k].ex.map((e) => { const t = D.target(S.history, e.id, e, u(), S.light); return `<li>${EX[e.id].n}<b>${W(t.kg, e.id)} ${u()} <span class="sr3">${e.sets} × ${e.reps}</span></b></li>`; }).join('')}</ul>${block(d, max)}<div class="mv"><button class="sq" data-shift="${d.i}:-1" ${d.i ? '' : 'disabled'} aria-label="Move ${S.plan.days[d.k].name} a day earlier">&#8592;</button><button class="sq" data-shift="${d.i}:1" ${d.i < 6 ? '' : 'disabled'} aria-label="Move ${S.plan.days[d.k].name} a day later">&#8594;</button></div><button class="line" data-plan="${d.k}">Edit plan</button></li>`;
      return `<li class="d rest" data-day="${d.i}">${head}<h3>Rest</h3></li>`;
    }).join('')}</ol>`;
    dragDays();
  } else {
    el.innerHTML = `<p class="when">${when}</p>${loads(n.k, innerWidth < 350 ? 66 : 78)}<div class="stick">${startBtn(n)}<button class="line" data-plan="${n.k}">Edit</button></div>${sample}
    <h2>This week</h2><p class="when">${sum}</p><ol class="strip7">${days.map((d) => { const nm = d.done?.name || (d.k && S.plan.days[d.k].name); return `<li><button data-dayn="${d.i}" class="${d.done ? 'done' : ''} ${d.today ? 'today' : ''} ${nm ? '' : 'rest'}" aria-label="${WDL[d.i]}: ${nm ? `${nm}, ${d.done ? 'logged' : d.past ? 'not logged' : 'planned'}` : 'rest'}"><span class="bx"><i style="height:${nm ? 18 + (d.vol / max) * 58 : 3}px"></i></span><b>${WD[d.i]}</b><span>${nm ? short(nm) : 'Rest'}</span></button></li>`; }).join('')}</ol><p class="key"><i class="k1"></i> logged <i class="k2"></i> planned. Height is total weight lifted.</p>`;
  }
}
const block = (d, max) => `<p class="vol" style="height:${Math.round(34 + (d.vol / max) * 130)}px"><b>${D.big(d.vol, u())}</b> ${u()}</p>`;
function moveDay(a, b) {
  if (a === b || b < 0 || b > 6) return; checkpoint('Week changed'); const w = S.plan.week; [w[a], w[b]] = [w[b], w[a]]; save(); render();
  const nm = S.plan.days[w[b]].name; toast(`${nm} moved to ${WDL[b]}.`, 'Undo', L.doUndo); say(`${nm} moved to ${WDL[b]}`);
}
function dragDays() {
  $$('[data-dragday]').forEach((h) => h.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); const from = +h.dataset.dragday, li = h.closest('.d'), x0 = e.clientX, y0 = e.clientY, r = h.getBoundingClientRect(); let ghost, over, vel = new Velocity(); h.setPointerCapture(e.pointerId);
    const mv = (q) => {
      if (!ghost) { if (Math.hypot(q.clientX - x0, q.clientY - y0) < 6) return; ghost = document.createElement('div'); ghost.className = 'ghostday'; ghost.textContent = h.textContent; ghost.style.cssText = `left:${r.left}px;top:${r.top}px`; document.body.append(ghost); li.classList.add('from'); }
      vel.add(q); ghost.style.transform = `translate(${q.clientX - x0}px,${q.clientY - y0}px) rotate(${Math.max(-5, Math.min(5, vel.get().x * 0.006))}deg)`;
      const t = $$('.board7 > .d').find((d) => { const b = d.getBoundingClientRect(); return q.clientX >= b.left && q.clientX <= b.right; }); if (t !== over) { over?.classList.remove('over'); over = t; if (t && t !== li) t.classList.add('over'); }
    };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); ghost?.remove(); li.classList.remove('from'); over?.classList.remove('over'); if (ghost && over) moveDay(from, +over.dataset.day); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }));
}

// --- strength ----------------------------------------------------------------
function trained() { const ids = new Set(S.history.flatMap((s) => s.ex.map((e) => e.id))); const l = Object.keys(EX).filter((k) => ids.has(k)); return l.length ? l : ['squat', 'bench', 'dead', 'ohp']; }
function renderStrength() {
  const el = $('#strength'), ids = trained(), order = ['squat', 'bench', 'dead', 'ohp'].filter((k) => ids.includes(k)).concat(ids.filter((k) => !['squat', 'bench', 'dead', 'ohp'].includes(k)));
  if (!order.includes(S.lift)) S.lift = order[0];
  const rec = (id) => { const r = D.records(S.history, id); if (!r) return ''; return `<dl class="recs">${D.isBelt(id) ? '' : `<div><dt>Best estimate</dt><dd><b>${D.num(Math.round(D.toUnit(r.est.est, u()) * 2) / 2)}</b> ${u()}<span>${W(r.est.b.kg)} × ${r.est.b.reps}, ${day(r.est.t)}</span></dd></div>`}<div><dt>Heaviest</dt><dd><b>${W(r.heavy.heavy, id)}</b> ${u()}<span>${day(r.heavy.t)}</span></dd></div><div><dt>Most in a session</dt><dd><b>${D.big(r.vol.vol, u())}</b> ${u()}<span>${D.reps(r.vol.e)}, ${day(r.vol.t)}</span></dd></div></dl>`; };
  const list = desk() ? order.slice(0, 8) : [S.lift];
  el.innerHTML = `<div class="wk-h"><h2>Strength</h2><p>${desk() ? 'Point at any chart to read every lift at that date. ' : ''}Estimated one-rep max from each session's best set.</p></div>${desk() ? '' : `<label class="pick"><span>Lift</span><select id="lift-pick">${order.map((k) => `<option value="${k}" ${k === S.lift ? 'selected' : ''}>${EX[k].n}</option>`).join('')}</select></label>`}
  <div class="charts">${list.map((k) => `<div class="cell">${chartHTML(k)}${desk() ? '' : rec(k)}</div>`).join('')}</div><p class="key"><i class="k3"></i> a new best. Estimates use weight × (1 + reps ÷ 30), for sets of 10 or fewer. Belt lifts show added weight only.</p>`;
  mountCharts(el); $('#lift-pick')?.addEventListener('change', (e) => { S.lift = e.target.value; save(); renderStrength(); $('#lift-pick').focus(); });
}

// --- log -----------------------------------------------------------------------
let filter = '', more = false;
const mins = (s) => Math.max(1, Math.round((s.end - s.start) / 6e4));
function renderLog() {
  const el = $('#log-view'), ids = trained(), all = [...S.history].sort((a, b) => b.start - a.start), rows = all.filter((s) => !filter || s.ex.some((e) => e.id === filter)), cut = more ? rows : rows.slice(0, 12);
  const kinds = { est: 'estimate', heavy: 'heaviest', vol: 'most lifted' };
  const recs = (s) => D.sessionRecords(S.history, s).filter((r) => !filter || r.id === filter), rt = (s) => { const r = recs(s).filter((x) => x.kinds.includes('est')); return r.length ? r.map((x) => EX[x.id].n).join(', ') : ''; };
  const exs = (s) => s.ex.filter((e) => !filter || e.id === filter);
  const head = `<div class="wk-h"><h2>Training log</h2><label class="pick"><span>Show</span><select id="flt"><option value="">All lifts</option>${ids.map((k) => `<option value="${k}" ${k === filter ? 'selected' : ''}>${EX[k].n}</option>`).join('')}</select></label></div>`;
  if (!all.length) { el.innerHTML = `<div class="wk-h"><h2>Training log</h2></div><div class="paper first"><p>Finished workouts are written here, one line per lift, like this:</p><p class="eg"><span>Back squat</span> <b>60 × 5 5 5</b></p></div>`; return; }
  el.innerHTML = head + (desk() ? `<div class="paper"><table><caption class="sr">Sessions, newest first</caption><thead><tr><th scope="col">Date</th><th scope="col">Session</th><th scope="col">Lifts, ${u()} × reps</th><th scope="col" class="n">Total, ${u()}</th><th scope="col" class="n">Minutes</th><th scope="col">New best estimate</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${cut.map((s) => `<tr><th scope="row">${day(s.start, { weekday: 'short', day: 'numeric', month: 'short' })}</th><td>${s.name}</td><td class="lf">${exs(s).map((e) => `<span>${EX[e.id].n} <b>${D.notation(e, u())}</b></span>`).join('')}</td><td class="n">${D.big(D.sessVolume(s), u())}</td><td class="n">${mins(s)}</td><td>${rt(s)}</td><td><button class="line" data-sess="${s.id}" aria-label="Open ${s.name}, ${day(s.start)}">Open</button></td></tr>`).join('')}</tbody></table></div>`
    : `<ol class="paper entries">${cut.map((s) => `<li><button data-sess="${s.id}"><span class="eh"><b>${day(s.start, { weekday: 'short', day: 'numeric', month: 'short' })}</b><span>${s.name}</span></span>${exs(s).map((e) => `<span class="el"><span>${EX[e.id].n}</span><b>${D.notation(e, u())}</b></span>`).join('')}${rt(s) ? `<span class="er">New best: ${rt(s)}</span>` : ''}</button></li>`).join('')}</ol>`)
    + (rows.length > cut.length ? `<button class="line wide" id="more">Show all ${rows.length} sessions</button>` : '');
  $('#flt').onchange = (e) => { filter = e.target.value; renderLog(); $('#flt').focus(); }; $('#more')?.addEventListener('click', () => { more = true; renderLog(); $$('#log-view [data-sess]')[12]?.focus(); });
}

// --- summary ---------------------------------------------------------------------
function sessionBody(s) {
  const before = S.history.filter((h) => h.start < s.start && h.day === s.day).at(-1), v = D.sessVolume(s), dv = before ? v - D.sessVolume(before) : 0;
  const recs = D.sessionRecords(S.history, s);
  return { recs, v, html: `<p class="sumline"><b>${D.big(v, u())} ${u()}</b> over ${s.ex.reduce((a, e) => a + e.sets.length, 0)} sets in ${mins(s)} ${mins(s) === 1 ? 'minute' : 'minutes'}.${before ? ` ${Math.abs(dv) < 1 ? 'Same total as' : `${D.big(Math.abs(dv), u())} ${u()} ${dv > 0 ? 'more' : 'less'} than`} ${day(before.start)}.` : ''}</p>
  <ol class="res">${s.ex.map((e) => { const h = D.liftHistory(S.history, e.id), i = h.findIndex((p) => p.sid === s.id), a = h[i - 1], p = h[i], top = D.bestSet(e) || e.sets[0], d = a && p ? D.toUnit(p.heavy - a.heavy, u()) : 0, r = p?.rec || []; return `<li><span class="lb">${miniBar(D.platesFor(e.id, D.toUnit(top.kg, u()), u(), S.light), u(), EX[e.id].kind, 60, true)}</span><div><h3>${EX[e.id].n}</h3><p><b>${D.notation(e, u())}</b></p><p class="lc">${!a ? 'First time logged' : Math.abs(d) > 0.05 ? `${D.num(Math.round(Math.abs(d) * 4) / 4)} ${u()} ${d > 0 ? 'more' : 'less'} than ${day(a.t)}` : `Same weight as ${day(a.t)}, ${D.doneSets(e).reduce((q, x) => q + x.reps, 0)} reps against ${D.doneSets(a.e).reduce((q, x) => q + x.reps, 0)}`}</p>${r.includes('est') ? `<p class="best">Best ${D.isBelt(e.id) ? 'added weight' : `estimate yet: ${D.num(Math.round(D.toUnit(p.est, u()) * 2) / 2)} ${u()}`}</p>` : ''}</div></li>`; }).join('')}</ol>` };
}
function renderSummary(id) {
  const s = S.history.find((x) => x.id === id), el = $('#summary'); if (!s) { location.replace('#today'); return; }
  const b = sessionBody(s), n = b.recs.filter((r) => r.kinds.includes('est')).length;
  $('#title').textContent = `${s.name} logged`;
  el.innerHTML = `<div class="lights ${n ? 'on' : ''}" aria-hidden="true"><i></i><i></i><i></i></div><p class="verdict">${n ? `${n} new ${n === 1 ? 'best' : 'bests'}` : 'Work done'}</p>${b.html}<div class="d-f"><a class="go" href="#today">Done</a>${canUndo() ? '<button class="line" data-act="undofinish">Reopen workout</button>' : ''}</div>`;
}

// --- sheets -------------------------------------------------------------------------
function detailsSheet(id) {
  const pts = D.liftHistory(S.history, id).slice(-6).reverse(), t = D.target(S.history, id, { sets: 3, reps: 5 }, u(), S.light), r = D.records(S.history, id);
  const go = () => openSheet(EX[id].n, `<p class="sumline">${t.last ? `Next: <b>${W(t.kg, id)} ${u()}</b>. Last time ${t.why}.` : t.why}</p><div class="bigbar">${miniBar(D.platesFor(id, D.toUnit(t.kg, u()), u(), S.light), u(), EX[id].kind, 110)}</div>${r ? `<h3>Last ${pts.length} sessions</h3><ol class="hist">${pts.map((p) => `<li><span>${day(p.t)}</span><b>${D.notation(p.e, u())}</b><span>${p.rec.includes('est') ? 'best then' : ''}</span></li>`).join('')}</ol>` : '<p>Nothing logged yet.</p>'}<button class="line wide" data-tostrength="${id}">See it over time</button>`);
  go();
}
function planSheet(k) {
  const d = S.plan.days[k], at = S.plan.week.indexOf(k), sel = (name, i, v, opts, lab, f = (x) => x) => `<label><span>${lab}</span><select data-pl="${i}:${name}">${opts.map((o) => `<option value="${o}" ${o === v ? 'selected' : ''}>${f(o)}</option>`).join('')}</select></label>`;
  const rng = (a, b, v) => { const o = Array.from({ length: b - a + 1 }, (_, i) => a + i); return o.includes(v) ? o : [...o, v]; };
  const body = openSheet(d.name, `<fieldset class="days"><legend>Day</legend>${WD.map((w, i) => `<button data-to="${i}" aria-pressed="${i === at}" aria-label="${WDL[i]}${S.plan.week[i] && i !== at ? `, swaps with ${S.plan.days[S.plan.week[i]].name}` : ''}">${w}</button>`).join('')}</fieldset>
  <ol class="pl" id="pl">${d.ex.map((e, i) => `<li data-item><div class="pl-h"><button class="grab" data-grab aria-label="Move ${EX[e.id].n}. Drag, or use the up and down arrow keys"><i></i></button><select class="exs" data-pl="${i}:id" aria-label="Exercise ${i + 1}">${Object.keys(EX).map((x) => `<option value="${x}" ${x === e.id ? 'selected' : ''} ${x !== e.id && d.ex.some((q) => q.id === x) ? 'disabled' : ''}>${EX[x].n}</option>`).join('')}</select><button class="sq" data-plrm="${i}" ${d.ex.length > 1 ? '' : 'disabled'} aria-label="Remove ${EX[e.id].n}">&#215;</button></div><div class="pl-s">${sel('sets', i, e.sets, rng(1, 8, e.sets), 'Sets')}${sel('reps', i, e.reps, rng(1, 15, e.reps), 'Reps')}${sel('rest', i, e.rest, [60, 90, 120, 150, 180, 210, 240, 300], 'Rest', (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`)}</div></li>`).join('')}</ol><button class="line wide" data-pladd>Add an exercise</button><button class="go" data-start="${k}">${S.active ? 'Resume workout' : 'Start this session'}</button>`, { full: true });
  const again = (msg, focus) => { save(); const y = body.scrollTop; planSheet(k); body.scrollTop = y; renderToday(); if (msg) say(msg); if (focus != null) $$('#pl [data-grab]')[focus]?.focus(); };
  reorder($('#pl'), (i, j, key) => { checkpoint('Plan order changed'); d.ex.splice(j, 0, d.ex.splice(i, 1)[0]); again(`${EX[d.ex[j].id].n} is now ${j + 1}`, key ? j : null); });
  body.onchange = (e) => { const [i, f] = (e.target.dataset.pl || '').split(':'); if (!f) return; checkpoint('Plan changed'); d.ex[i][f] = f === 'id' ? e.target.value : +e.target.value; const sel = e.target.dataset.pl; again(); $(`[data-pl="${sel}"]`)?.focus(); };
  body.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if ('plrm' in t.dataset) { checkpoint('Exercise removed from plan'); const [x] = d.ex.splice(+t.dataset.plrm, 1); again(`${EX[x.id].n} removed`); toast(`${EX[x.id].n} removed from ${d.name}.`, 'Undo', () => { undo(); closeSheet().then(render); }); } else if ('pladd' in t.dataset) { const id = Object.keys(EX).find((x) => !d.ex.some((q) => q.id === x)); if (!id) return; checkpoint('Exercise added'); d.ex.push({ id, sets: 3, reps: 8, rest: 120 }); again(`${EX[id].n} added`); $(`[data-pl="${d.ex.length - 1}:id"]`).focus(); } else if ('to' in t.dataset) { const b = +t.dataset.to, w = S.plan.week, a = w.indexOf(k); checkpoint('Week changed'); if (a < 0) w[b] = k; else [w[a], w[b]] = [w[b], w[a]]; again(`${d.name} is on ${WDL[b]}`); $(`[data-to="${b}"]`).focus(); } };
}
function daySheet(i) {
  const d = weekDays()[i]; if (d.done) return sessSheet(d.done.id); if (d.k) return planSheet(d.k);
  openSheet(`${WDL[i]}: rest`, `<p>Move a session here:</p><div class="acts">${Object.entries(S.plan.days).map(([k, x]) => `<button data-put="${k}:${i}">${x.name}</button>`).join('')}</div>`);
}
function sessSheet(id) {
  const s = S.history.find((x) => x.id === id); if (!s) return;
  openSheet(`${s.name}, ${day(s.start)}`, `${s.sample ? '<p class="when">Sample data</p>' : ''}${sessionBody(s).html}<button class="line wide" data-delsess="${id}">Delete this session</button>`, { full: true });
}
function seg(name, label, opts) { return `<fieldset class="seg"><legend>${label}</legend>${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${String(S[name]) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`; }
const tog = (name, label, hint) => `<label class="tog"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" role="switch" name="${name}" ${S[name] ? 'checked' : ''}></label>`;
let installEvt; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
function settings() {
  const b = openSheet('Settings', `${seg('unit', 'Units', [['kg', 'Kilograms'], ['lb', 'Pounds']])}<p class="hint">Logged lifts convert exactly. Sets still to do move to the nearest weight your plates can make.</p>${seg('light', 'Bar', [['false', D.BARS[u()][0] + ' ' + u()], ['true', D.BARS[u()][1] + ' ' + u()]])}${seg('wall', 'Colours', [['auto', 'As device'], ['day', 'Day'], ['night', 'Night']])}
  ${tog('sound', 'Sound', 'Plates clank, and a bell ends the rest.')}${canBuzz ? tog('vib', 'Vibration') : ''}${'wakeLock' in navigator ? tog('awake', 'Keep the screen on', 'Only while a workout is open. A web page cannot ring once the phone is locked, but the timer stays right.') : ''}
  <div class="acts"><button data-act="export">Save a copy of my log</button>${S.sample ? '<button data-act="own">Start my own log</button>' : '<button data-act="sample">Load sample data</button>'}${installEvt ? '<button data-act="install">Install Pulse</button>' : ''}</div><p class="hint">Everything stays in this browser. <a href="../../index.html#demos">Demo index</a></p>`);
  b.onclick = null; b.onchange = (e) => {
    const { name, type, value, checked } = e.target; S[name] = type === 'checkbox' ? checked : name === 'light' ? value === 'true' : value;
    if (name === 'unit' || name === 'light') { L.resnap(); render(); const f = name, val = value; settings(); $(`input[name="${f}"][value="${val}"]`)?.focus(); say(name === 'unit' ? (value === 'lb' ? 'Pounds' : 'Kilograms') : `${value === 'true' ? D.BARS[u()][1] : D.BARS[u()][0]} ${u()} bar`); }
    if (name === 'wall') theme(); if (name === 'sound' && checked) clank(20); if (name === 'vib' && checked) buzz([30, 40, 30]); if (name === 'awake') (checked ? L.startWake : L.stopWake)(); save();
  };
}

// --- shell ------------------------------------------------------------------------------
const nightQ = matchMedia('(prefers-color-scheme: dark)');
function theme() { const n = S.wall === 'night' || (S.wall === 'auto' && nightQ.matches); document.documentElement.dataset.wall = n ? 'night' : 'day'; $('meta[name=theme-color]').content = n ? '#1d2823' : '#c4d3c8'; }
nightQ.addEventListener('change', theme);

let view = '';
function render() {
  const h = location.hash.slice(1), v = h === 'lift' && S.active ? 'lift' : h.startsWith('summary-') ? 'summary' : h === 'strength' || h === 'log' ? h : 'today', was = view;
  if (h === 'lift' && !S.active) { history.replaceState(null, '', '#today'); }
  view = document.body.dataset.view = v; const d = desk(), home = ['today', 'strength', 'log'].includes(v);
  $('#today').hidden = !(v === 'today' || (d && home)); $('#strength').hidden = !(v === 'strength' || (d && home)); $('#log-view').hidden = !(v === 'log' || (d && home)); $('#lift').hidden = v !== 'lift'; $('#summary').hidden = v !== 'summary';
  $$('[data-nav]').forEach((a) => { if (a.dataset.nav === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (home) { if (d || v === 'today') renderToday(); if (d || v === 'strength') renderStrength(); if (d || v === 'log') renderLog(); $('#title').textContent = d ? `Week of ${day(weekDays()[0].t, { day: 'numeric', month: 'long' })}` : v === 'today' ? $('#today').dataset.name : v === 'strength' ? 'Strength' : 'Training log'; }
  if (v === 'lift') L.enterLift(); if (v === 'summary') renderSummary(h.slice(8));
  if (was && was !== v) { const sec = d && home ? { strength: '#strength', log: '#log-view' }[v] : null; if (sec) $(sec).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); else scrollTo(0, 0); }
  L.tickRest();
}
function go(where) { if (where === 'refresh' || location.hash === where) render(); else location.hash = where; }
const act = {
  own() { checkpoint('Sample data cleared'); S.history = []; S.sample = false; S.active = null; save(); const f = () => { go('refresh'); toast('Sample data cleared. This log is yours.', 'Undo', L.doUndo); }; sheetOpen() ? closeSheet().then(f) : f(); },
  sample() { checkpoint('Sample data loaded'); const f = fresh(true); Object.assign(S, { history: f.history, plan: f.plan, sample: true }); save(); closeSheet().then(() => { go('refresh'); toast('Sample data loaded.', 'Undo', L.doUndo); }); },
  export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ unit: 'kg', plan: S.plan, history: S.history }, null, 1)], { type: 'application/json' })); a.download = 'pulse-log.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Log saved as pulse-log.json.'); },
  install() { installEvt?.prompt(); installEvt = null; },
  undofinish() { undo(); L.startWake(); go('#lift'); },
  settings,
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if (d.act) act[d.act]?.(); else if (d.start) { const f = () => { if (!S.active) L.begin(d.start); go('#lift'); }; sheetOpen() ? closeSheet().then(f) : f(); } else if (d.details && !t.closest('#card')) detailsSheet(d.details); else if (d.plan) planSheet(d.plan); else if (d.dayn) daySheet(+d.dayn); else if (d.sess) sessSheet(d.sess); else if (d.shift) { const [a, s] = d.shift.split(':').map(Number); moveDay(a, a + s); $(`[data-shift="${a + s}:${s}"]`)?.focus(); } else if (d.put) { const [k, i] = d.put.split(':'); checkpoint('Week changed'); const a = S.plan.week.indexOf(k); if (a >= 0) S.plan.week[a] = null; S.plan.week[i] = k; save(); closeSheet().then(() => { render(); toast(`${S.plan.days[k].name} moved to ${WDL[i]}.`, 'Undo', L.doUndo); }); } else if (d.delsess) { checkpoint('Session deleted'); S.history = S.history.filter((s) => s.id !== d.delsess); save(); closeSheet().then(() => { render(); toast('Session deleted.', 'Undo', L.doUndo); }); } else if (d.tostrength) { S.lift = d.tostrength; save(); closeSheet().then(() => { if (view === 'strength') render(); else go('#strength'); }); }
});
longPress(document, detailsSheet);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); else L.closeCard(); }
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.closest('input:not([type=radio]):not([type=checkbox])') && !sheetOpen()) { e.preventDefault(); L.doUndo(); }
});
$('#sheet-x').onclick = () => closeSheet(); $('#scrim').onclick = () => closeSheet();
addEventListener('popstate', () => onPop()); addEventListener('hashchange', render);
let wasDesk = desk(); addEventListener('resize', () => { if (desk() !== wasDesk) { wasDesk = desk(); render(); } });
const warn = () => { $('#nosave').hidden = saving; }; onFail(warn); warn();
addEventListener('storage', (e) => { if (e.key === 'pulse.v1' && e.newValue) { Object.assign(S, JSON.parse(e.newValue)); render(); } });

L.initLift({ go, details: detailsSheet }); theme(); save(); warn(); document.body.classList.add('js'); render();
document.fonts?.load('800 20px "Sofia Sans Extra Condensed"').then(() => { if (view === 'lift') L.enterLift(); });
if (S.active && view !== 'lift') toast(`${S.active.name} is still open.`, 'Resume', () => go('#lift'));
if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
