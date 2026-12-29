// The workout: board, bar, steppers, training card, rest timer.
import * as D from './data.js';
import { S, save, checkpoint, undo, canUndo } from './store.js';
import { Bar } from './bar.js';
import { buzz, clamp, bell, thud } from './feel.js';
import { $, $$, say, toast, detentPanel, swipe, reorder, desk } from './ui.js';

const { EX } = D, u = () => S.unit, plus = (id) => (D.isBelt(id) ? '+' : '');
export const W = (kg, id) => `${id ? plus(id) : ''}${D.fmt(kg, u())}`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let bar, card, nav, details, preview = null, openMenu = -1;
const A = () => S.active;
const curEx = () => A().ex[A().cur];
const nextSet = (e = curEx()) => e.sets.findIndex((s) => !s.done);
const allDone = (e) => e.sets.every((s) => s.done);

export function begin(dayId) {
  const day = S.plan.days[dayId];
  S.active = { start: Date.now(), day: dayId, name: day.name, cur: 0, plates: [], reps: 5, rest: null, ex: day.ex.map(prep) };
  loadFor(); save(); startWake();
}
function prep(p) {
  const t = D.target(S.history, p.id, p, u(), S.light);
  return { id: p.id, reps: p.reps, rest: p.rest, why: t.why, change: t.change, sets: Array.from({ length: p.sets }, () => ({ kg: t.kg, reps: p.reps, done: false })) };
}
/** Put the next set's weight on the bar. */
function loadFor() {
  const e = curEx(), i = nextSet(e), s = e.sets[i < 0 ? e.sets.length - 1 : i];
  A().plates = D.platesFor(e.id, D.toUnit(s.kg, u()), u(), S.light); A().reps = s.reps;
}
const kgNow = () => D.fromUnit(D.weightOf(curEx().id, A().plates, u(), S.light), u());

export function initLift(o) {
  nav = o.go; details = o.details;
  const stage = $('#stage'), cv = $('#bar');
  bar = new Bar(cv, {
    layout: (rack, r) => {
      $('#rack').innerHTML = rack.map((p) => `<button style="left:${p.x - r.col / 2}px;width:${r.col}px;top:${r.top}px;height:${r.h}px" data-plate="${p.v}" aria-label="Add ${p.v} ${u()}${D.isBelt(curEx()?.id || 'squat') ? '' : ' to each side'}"></button>`).join('');
    },
    preview: (pl) => { preview = pl; paintWeight(); },
  });
  if (!('ResizeObserver' in window)) bar.resize();
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let byPointer = 0;
  stage.addEventListener('pointerdown', (e) => { if (e.button || !A()) return; if (bar.down(e, ...pos(e))) { try { stage.setPointerCapture(e.pointerId); } catch { /* fine */ } } });
  stage.addEventListener('pointermove', (e) => { bar.move(e, ...pos(e)); if (e.pointerType === 'mouse') stage.style.cursor = bar.drag?.moved ? 'grabbing' : bar.drag || bar.hitBar(...pos(e)) || bar.hitRack(...pos(e)) ? 'grab' : ''; });
  const end = (e) => {
    const r = bar.up(e, e.type === 'pointercancel'); preview = null; if (!r) { paintWeight(); return; } byPointer = performance.now();
    if (r.tap === 'rack') addPlate(r.v); else if (r.tap === 'bar') takePlate(r.v); else { A().plates = r.set; changed(); }
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  stage.addEventListener('click', (e) => { const b = e.target.closest('[data-plate]'); if (b && performance.now() - byPointer > 500) addPlate(+b.dataset.plate); }); // keyboard and assistive tech
  stage.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-plate]'), list = D.PLATES[u()];
    if (b && (e.key === 'Backspace' || e.key === 'Delete')) { e.preventDefault(); takePlate(+b.dataset.plate); return; }
    const n = /^Digit([1-7])$/.exec(e.code)?.[1]; if (n && list[n - 1] && !e.metaKey && !e.ctrlKey) { e.preventDefault(); (e.shiftKey ? takePlate : addPlate)(list[n - 1].v); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); nudge(e.key === 'ArrowUp' ? 1 : -1); }
    if (e.key === 'Enter' && e.target === stage) { e.preventDefault(); primary(); }
  });
  holdRepeat($('#w-dn'), () => nudge(-1)); holdRepeat($('#w-up'), () => nudge(1));
  holdRepeat($('#r-dn'), () => setReps(A().reps - 1)); holdRepeat($('#r-up'), () => setReps(A().reps + 1));
  const wi = $('#w'), ri = $('#r');
  wi.addEventListener('focus', () => wi.select()); ri.addEventListener('focus', () => ri.select());
  wi.addEventListener('change', () => typed(wi.value)); ri.addEventListener('change', () => { const v = parseInt(ri.value, 10); setReps(Number.isFinite(v) ? v : A().reps); });
  for (const i of [wi, ri]) i.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const s = e.key === 'ArrowUp' ? 1 : -1; if (i === wi) { if (wi.value !== shown()) typed(wi.value); nudge(s); } else setReps(A().reps + s); }
    if (e.key === 'Enter') { e.preventDefault(); if (i === wi) typed(wi.value); else ri.dispatchEvent(new Event('change')); i.blur(); $('#log').focus(); }
  });
  $('#strip').onclick = () => { if (!A().plates.length) return; A().plates = []; bar.set([]); changed(true); say('Plates off. ' + weightWords()); };
  $('#log').onclick = primary;
  $('#rest-less').onclick = () => addRest(-15); $('#rest-more').onclick = () => addRest(15); $('#rest-skip').onclick = skipRest;
  $('#board').addEventListener('click', (e) => { const b = e.target.closest('[data-lamp]'); if (b) { card.to(1); } if (e.target.closest('#b-undo')) doUndo(); });
  $('#card-btn').onclick = () => card.to(card.i > 0 ? 0 : 1);
  const cEl = $('#card');
  card = detentPanel(cEl, $('#card-grip'), {
    detents: () => { const h = cEl.offsetHeight, peek = innerHeight < 480 ? 0 : $('#card-grip').offsetHeight + 6 + safe(); return innerHeight < 480 ? [0, h] : [peek, Math.round(innerHeight * 0.56), h]; },
    onDrag: (v) => { const p = card?.pk ?? 60, f = clamp((v - p) / (innerHeight * 0.4), 0, 1); $('#card-scrim').style.opacity = f; $('#card-scrim').hidden = f < 0.02 || desk(); $('#card-body').style.maxHeight = desk() ? '' : Math.max(0, v - $('#card-grip').offsetHeight) + 'px'; },
    onRest: (n) => { const open = n > 0 && !desk(); $$('#lift .work').forEach((x) => { x.inert = open; }); $('#card-toggle').setAttribute('aria-expanded', String(open)); $('#card-toggle .t').textContent = open ? 'Close card' : 'Training card'; $('#card-body').inert = !open && !desk(); $('#card-btn').setAttribute('aria-expanded', String(open)); },
  });
  $('#card-toggle').onclick = () => { if (!$('#card-grip').dataset.dragged) card.to(card.i > 0 ? 0 : 1); };
  $('#card-scrim').onclick = () => card.to(0);
  cEl.addEventListener('click', cardClick);
  setInterval(tickRest, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickRest(); startWake(); } });
}
const safe = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0;
export const closeCard = () => { if (card?.i > 0 && !desk()) { card.to(0); $('#card-toggle').focus({ preventScroll: true }); return true; } return false; };

function holdRepeat(b, f) {
  let t, n; const stop = () => clearTimeout(t);
  b.addEventListener('pointerdown', (e) => { if (e.button) return; f(); n = 0; const again = () => { f(); n++; t = setTimeout(again, Math.max(55, 170 - n * 14)); }; t = setTimeout(again, 420); b.dataset.p = '1'; });
  for (const k of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(k, stop);
  b.addEventListener('click', (e) => { if (e.detail === 0) f(); });
}

// --- weight and reps -------------------------------------------------------
const shown = () => D.num(D.weightOf(curEx().id, preview || A().plates, u(), S.light));
function weightWords() { const p = A().plates, id = curEx().id; return `${plus(id) ? 'Added weight ' : ''}${shown()} ${u() === 'kg' ? 'kilograms' : 'pounds'}, ${p.length ? (D.isBelt(id) ? '' : 'each side ') + p.map(D.num).join(', ') : D.isBelt(id) ? 'bodyweight' : 'empty bar'}`; }
let sayT;
function changed(quiet) { const s = curEx().sets[nextSet()]; if (s) s.kg = kgNow(); save(); paintWeight(); paintPrimary(); clearTimeout(sayT); if (!quiet) sayT = setTimeout(() => say(weightWords()), 700); }
function addPlate(v) { const p = [...A().plates, v].sort((a, b) => b - a); if (p.reduce((a, b) => a + b, 0) > D.MAX_SIDE[u()]) { toast('The sleeve is full.'); return; } A().plates = p; bar.set(p); buzz(8); changed(); }
function takePlate(v) { const p = [...A().plates], i = p.indexOf(v); if (i < 0) { say(`No ${v} on the bar`); return; } p.splice(i, 1); A().plates = p; bar.set(p); buzz(8); changed(); }
function setWeight(v) { const id = curEx().id, p = D.platesFor(id, v, u(), S.light); if (String(p) !== String(A().plates)) { A().plates = p; bar.set(p); } changed(); }
function nudge(s) { const id = curEx().id; setWeight(D.weightOf(id, A().plates, u(), S.light) + s * D.stepOf(id, u())); buzz(6); }
function typed(t) {
  const v = parseFloat(String(t).replace(',', '.')); if (!Number.isFinite(v) || v < 0) { paintWeight(); return; }
  setWeight(v); const got = +shown(); if (Math.abs(got - v) > 0.01) toast(v < got && !A().plates.length ? `The empty bar is ${got} ${u()}.` : `Nearest these plates can make: ${got} ${u()}.`);
}
function setReps(n) { A().reps = clamp(n, 0, 50); const s = curEx().sets[nextSet()]; if (s) s.reps = A().reps; save(); $('#r').value = A().reps; paintPrimary(); buzz(5); }
const tally = (p) => PL(p).map(([v, n]) => (n > 2 ? `${n}×${D.num(v)}` : Array(n).fill(D.num(v)).join(' + '))).join(' + ');
const PL = (p) => [...new Set(p)].map((v) => [v, p.filter((x) => x === v).length]);
function paintWeight() {
  if (!A()) return; const id = curEx().id, p = preview || A().plates;
  if (document.activeElement !== $('#w') || preview) $('#w').value = shown(); $('#w').value = shown();
  $('#each').textContent = p.length ? `${D.isBelt(id) ? 'On the belt' : 'Each side'} ${tally(p)}` : D.isBelt(id) ? 'Bodyweight only' : `Empty bar, ${D.baseOf(id, u(), S.light)} ${u()}`;
  $('#strip').disabled = !A().plates.length; $('#weight-box').classList.toggle('pre', !!preview);
}

// --- logging ---------------------------------------------------------------
function primary() {
  const a = A(); if (!a) return; const e = curEx(), i = nextSet(e);
  if (i < 0) { const n = a.ex.findIndex((x, k) => k > a.cur && !allDone(x)), m = n < 0 ? a.ex.findIndex((x) => !allDone(x)) : n; if (m < 0) finish(); else jump(m); return; }
  logSet(i);
}
export function logSet(i, at = A().cur) {
  const a = A(); if (at !== a.cur) jump(at, true); const e = curEx(), s = e.sets[i]; checkpoint('Set logged');
  const isNext = i === nextSet(e); if (isNext) { s.kg = kgNow(); s.reps = a.reps; }
  const prior = priorBest(e.id, s);
  s.done = true; s.t = Date.now();
  for (const x of e.sets) if (!x.done && isNext) x.kg = s.kg;
  const est = D.isBelt(e.id) ? (s.reps ? s.kg : 0) : D.e1rm(s.kg, s.reps); s.best = prior > 0 && est > prior + 0.05;
  const left = a.ex.some((x) => !allDone(x)), nx = nextSet(e);
  a.rest = left ? { start: s.t, end: s.t + e.rest * 1000, rang: false, on: s.t } : null;
  if (nx >= 0) { a.reps = e.sets[nx].reps; if (!isNext) loadFor(); }
  save(); bar.lift(); buzz([20, 40, Math.min(90, 20 + Math.round(s.kg / 3))]); setTimeout(() => thud(s.kg), 260);
  paintLift(); flashLamp(i);
  const words = `Set ${i + 1} logged, ${W(s.kg, e.id)} for ${s.reps}.`;
  say(`${words}${s.best ? ' Best so far.' : ''} ${left ? `Rest ${mmss(e.rest)}.` : 'That was the last set.'}`);
  const high = D.toUnit(prior, u()); if (prior > 0 && (est > prior * 1.25 || s.reps > 30)) toast(`${W(s.kg)} ${u()} × ${s.reps} is far above your best (about ${D.num(Math.round(high))}). Logged as typed.`, 'Undo', doUndo);
}
function priorBest(id, except) { let b = 0; for (const p of D.liftHistory(S.history, id)) b = Math.max(b, p.est); const e = A().ex.find((x) => x.id === id); for (const s of e?.sets || []) if (s.done && s !== except) b = Math.max(b, D.isBelt(id) ? s.kg : D.e1rm(s.kg, s.reps)); return b; }
export function doUndo() { const l = undo(); if (!l) { toast('Nothing to undo.'); return; } nav('refresh'); toast(`Undone: ${l.toLowerCase()}.`); say(`Undone: ${l}`); }
function jump(i, quiet) { const a = A(); a.cur = i; openMenu = -1; loadFor(); save(); configBar(); paintLift(); if (!quiet) { say(`${EX[curEx().id].n}. ${weightWords()}.`); if (!desk()) card.to(0); } }
function finish() {
  const a = A(), ex = a.ex.map((e) => ({ id: e.id, reps: e.reps, sets: e.sets.filter((s) => s.done).map(({ kg, reps, t }) => ({ kg, reps, t })) })).filter((e) => e.sets.length);
  if (!ex.length) { discard(); return; }
  checkpoint('Workout finished'); const s = { id: 'w' + a.start, start: a.start, end: Date.now(), day: a.day, name: a.name, ex };
  S.history.push(s); S.active = null; save(); stopWake(); nav('#summary-' + s.id); bell(); buzz([30, 60, 30, 60, 90]);
}
export { finish };
export function discard() { checkpoint('Workout discarded'); S.active = null; save(); stopWake(); nav('#today'); toast('Workout discarded.', 'Undo', () => { undo(); nav('#lift'); say('Workout restored.'); startWake(); }); say('Workout discarded. Undo is available.'); }

// --- rest ------------------------------------------------------------------
function addRest(n) { const r = A().rest; if (!r) return; r.end = Math.max(Date.now(), r.end + n * 1000); if (r.end > Date.now()) r.rang = false; save(); tickRest(); buzz(6); say(`${mmss(Math.max(0, (r.end - Date.now()) / 1000))} left`); }
function skipRest() { A().rest = null; save(); paintLift(); $('#log').focus({ preventScroll: true }); say(`Rest ended. ${setWords()}`); }
const setWords = () => { const e = curEx(), i = nextSet(e); return i < 0 ? `Next, ${nextName()}` : `Set ${i + 1}, ${W(kgNow(), e.id)} ${u()} for ${A().reps}`; };
const nextName = () => { const n = A().ex.find((x, k) => k > A().cur && !allDone(x)) || A().ex.find((x) => !allDone(x)); return n ? EX[n.id].n : ''; };
let lastTick = Date.now(), tenAt = 0;
export function tickRest() {
  const a = A(), strip = $('#strip-rest'), now = Date.now(), gap = now - lastTick; lastTick = now;
  if (!a) { strip.hidden = true; if (document.title !== 'Pulse training log') document.title = 'Pulse training log'; return; }
  const r = a.rest, inLift = document.body.dataset.view === 'lift', left = r ? (r.end - now) / 1000 : 0;
  strip.hidden = inLift; $('#strip-text').innerHTML = !r ? `<b>Workout open</b> ${EX[curEx().id].n}` : left > 0 ? `<b class="t">${mmss(Math.ceil(left))}</b> rest, then ${EX[curEx().id].n}` : `<b>Rest over</b> ${ago(-left)}`;
  document.title = r ? (left > 0 ? `${mmss(Math.ceil(left))} rest` : 'Rest over') + ', Pulse' : 'Pulse training log';
  if (!r) return;
  if (left <= 0 && !r.rang) {
    r.rang = true; save(); if (!document.hidden && -left < 3 && gap < 3000) { bell(); buzz([200, 90, 200]); say(`Rest over. ${setWords()}.`); } else say(`Rest ended ${ago(-left)}. ${setWords()}.`);
    if (inLift) paintBoard();
  }
  if (left > 0 && left <= 10 && tenAt !== r.end) { tenAt = r.end; say('10 seconds'); }
  if (inLift) paintClock(left, r);
}
const ago = (s) => (s < 60 ? `${Math.floor(s)} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`);
function paintClock(left, r) {
  const over = left <= 0, late = -left > 600, txt = over ? (late ? 'Go' : `+${mmss(-left)}`) : mmss(Math.ceil(left)), total = (r.end - r.start) / 1000;
  const b = $('#board'); b.dataset.state = over ? 'over' : 'rest'; const f = clamp(left / total, 0, 1);
  b.style.setProperty('--left', (f * 100).toFixed(2) + '%'); $$('.clock b').forEach((x) => { if (x.textContent !== txt) x.textContent = txt; });
  $('#rest-skip').textContent = over ? 'Clear' : 'Skip rest'; $('#clock-label').textContent = over ? (late ? `Rest ended ${ago(-left)}` : 'Rest over') : 'Rest';
}

// --- painting ---------------------------------------------------------------
export function configBar() { const e = curEx(); bar.configure({ kind: EX[e.id].kind, unit: u(), base: D.baseOf(e.id, u(), S.light), plates: A().plates }); }
export function enterLift() { if (!A()) return; configBar(); paintLift(); card.pk = $('#card-grip').offsetHeight; card.jump(desk() ? 0 : 0); startWake(); tickRest(); bar.resize(); }
/** Units or bar changed: logged sets convert exactly, sets still to do move to plates that exist. */
export function resnap() { const a = A(); if (!a) return; for (const e of a.ex) for (const s of e.sets) if (!s.done) s.kg = D.snapKg(e.id, s.kg, u(), S.light); loadFor(); save(); }

export function paintLift() {
  const e = curEx(); $('#title').textContent = EX[e.id].n; $('#pos').textContent = `${A().cur + 1} of ${A().ex.length}`;
  $('#w-unit').textContent = u(); $('#w').setAttribute('aria-label', `${D.isBelt(e.id) ? 'Added weight' : 'Weight'}, ${u() === 'kg' ? 'kilograms' : 'pounds'}`); $('#r').value = A().reps;
  paintWeight(); paintPrimary(); paintBoard(); paintCard();
}
function paintPrimary() {
  const e = curEx(), i = nextSet(e), b = $('#log'), more = A().ex.some((x) => !allDone(x));
  $('#controls').classList.toggle('off', i < 0); $$('#controls :is(button:not(#log),input)').forEach((x) => { x.disabled = i < 0; });
  b.innerHTML = i >= 0 ? `<span>Log set ${i + 1}</span> <span class="v">${W(kgNow(), e.id)} × ${A().reps}</span>` : more ? `<span>Next</span> <span class="v">${nextName()}</span>` : '<span>Finish workout</span>';
  b.dataset.do = i >= 0 ? 'log' : more ? 'next' : 'finish';
}
function paintBoard() {
  const a = A(), e = curEx(), i = nextSet(e), hist = D.liftHistory(S.history, e.id).at(-1), b = $('#board'), last = [...e.sets].reverse().find((s) => s.done);
  $('#lamps').innerHTML = e.sets.map((s, k) => `<li><button class="lamp ${s.done ? (s.reps >= e.reps ? 'good' : 'miss') : ''} ${k === i ? 'now' : ''}" data-lamp="${k}" aria-label="Set ${k + 1}: ${s.done ? `${W(s.kg, e.id)} for ${s.reps}${s.reps < e.reps ? `, ${e.reps - s.reps} short` : ''}${s.best ? ', best so far' : ''}` : `to do, ${W(s.kg, e.id)} for ${s.reps}`}. Open the card">${s.reps}</button></li>`).join('');
  $('#rest-btns').hidden = !a.rest; $('#clock').hidden = !a.rest; $('#call').hidden = !!a.rest;
  if (!a.rest) { b.dataset.state = i < 0 ? 'done' : 'call'; $('#call').innerHTML = i < 0 ? `<p class="huge">Done</p>` : `<p class="huge">Set ${i + 1}<small> of ${e.sets.length}</small></p>`; } else paintClock((a.rest.end - Date.now()) / 1000, a.rest);
  const best = last?.best ? `<strong class="best">Best yet: ${W(last.kg, e.id)} × ${last.reps}</strong>` : '';
  $('#note').innerHTML = a.rest && last ? `${best || `Set ${e.sets.indexOf(last) + 1}: ${W(last.kg, e.id)} × ${last.reps}`} <button id="b-undo" class="link">Undo</button>`
    : hist ? `Last time, ${new Date(hist.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: <b>${D.notation(hist.e, u())}</b>.${e.change > 0.01 && i === 0 ? ` <span class="up">Today ${D.num(Math.round(D.toUnit(e.change, u()) * 4) / 4)} ${u()} more.</span>` : ''}` : 'No history for this lift. Start light and log what you do.';
}
function flashLamp(i) { const l = $(`[data-lamp="${i}"]`); l?.classList.add('lit'); if (curEx().sets[i].best) $('#board').classList.add('rec'); setTimeout(() => $('#board').classList.remove('rec'), 1600); }

function paintCard() {
  const a = A(), un = canUndo();
  $('#card-sum').textContent = `${a.ex.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)} of ${a.ex.reduce((n, e) => n + e.sets.length, 0)} sets`;
  $('#card-list').innerHTML = a.ex.map((e, k) => `<li data-item class="cx ${k === a.cur ? 'cur' : ''}"><div class="cx-h" data-hold="${e.id}"><button class="grab" data-grab aria-label="Move ${EX[e.id].n}. Drag, or use the up and down arrow keys"><i></i></button>
    <button class="cx-n" data-jump="${k}" ${k === a.cur ? 'aria-current="true"' : ''}><b>${EX[e.id].n}</b><span>${allDone(e) ? D.notation({ ...e, sets: e.sets }, u()) : `${e.sets.length} × ${e.reps} at ${W(e.sets.find((s) => !s.done).kg, e.id)} ${u()}`}</span></button>
    <button class="sq more" data-menu="${k}" aria-expanded="${openMenu === k}" aria-label="Options for ${EX[e.id].n}">&#8943;</button></div>
    ${openMenu === k ? `<div class="acts"><button data-details="${e.id}">Details</button><button data-up="${k}" ${k ? '' : 'disabled'}>Move up</button><button data-down="${k}" ${k < a.ex.length - 1 ? '' : 'disabled'}>Move down</button><button data-rm="${k}" ${a.ex.length > 1 ? '' : 'disabled'}>Remove</button>${e.sets.some((s) => s.done) ? '<p>Sets already logged here, so it cannot be swapped.</p>' : `<p>Swap for</p>${alts(e.id, a.ex.map((x) => x.id)).map((id) => `<button data-swap="${k}:${id}">${EX[id].n}</button>`).join('')}`}</div>` : ''}
    ${k === a.cur ? `<ol class="sets">${e.sets.map((s, j) => `<li class="set ${s.done ? 'done' : ''}" data-set="${j}"><span class="under r">Done</span><span class="under l">Delete</span><div class="face"><span class="sn">${j + 1}</span><span class="sv"><b>${W(s.kg, e.id)}</b> × <b>${s.reps}</b>${s.done && s.reps < e.reps ? `<em>${e.reps - s.reps} short</em>` : ''}${s.best ? '<em>best yet</em>' : ''}</span><button class="sq" data-del="${j}" aria-label="Delete set ${j + 1}">&#215;</button><button class="ck" data-check="${j}" aria-pressed="${s.done}" aria-label="Set ${j + 1} done">${s.done ? '&#10003;' : ''}</button></div></li>`).join('')}</ol><button class="line" data-addset>Add a set</button>` : ''}</li>`).join('');
  $('#card-undo').disabled = !un;
  const list = $('#card-list'); reorder(list, moveEx);
  $$('.set', list).forEach((r) => { const j = +r.dataset.set; swipe(r, $('.face', r), { right: () => setTimeout(() => toggle(j, true), 160), left: () => delSet(j) }); });
}
export const alts = (id, used) => Object.keys(EX).filter((k) => !used.includes(k)).sort((a, b) => (EX[b].g === EX[id]?.g) - (EX[a].g === EX[id]?.g)).slice(0, 5);
function toggle(j, on) { const s = curEx().sets[j]; if (!s || (on && s.done)) return; if (s.done) { checkpoint('Set reopened'); s.done = false; s.best = false; A().rest = null; loadFor(); save(); configBar(); paintLift(); say(`Set ${j + 1} is open again`); } else { logSet(j); $(`[data-check="${j}"]`)?.focus({ preventScroll: true }); } }
function delSet(j) {
  const e = curEx(); if (e.sets.length < 2) { toast('An exercise keeps at least one set. Remove the exercise instead.'); paintCard(); return; }
  checkpoint('Set deleted'); e.sets.splice(j, 1); loadFor(); save(); configBar(); paintLift(); toast(`Set ${j + 1} deleted.`, 'Undo', doUndo); say(`Set ${j + 1} deleted`);
}
function moveEx(i, j, key) {
  const a = A(), c = a.ex[a.cur]; checkpoint('Order changed'); a.ex.splice(j, 0, a.ex.splice(i, 1)[0]); a.cur = a.ex.indexOf(c); if (openMenu === i) openMenu = j; save(); paintLift();
  say(`${EX[a.ex[j].id].n} is now ${j + 1} of ${a.ex.length}`); if (key) $$('#card-list [data-grab]')[j].focus();
}
function cardClick(ev) {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset, a = A(); if (!a) return;
  if ('jump' in d) jump(+d.jump); else if ('check' in d) toggle(+d.check); else if ('del' in d) delSet(+d.del);
  else if ('addset' in d) { const e = curEx(), s = e.sets.at(-1); checkpoint('Set added'); e.sets.push({ kg: s.kg, reps: e.reps, done: false }); loadFor(); save(); configBar(); paintLift(); say('Set added'); } else if ('menu' in d) { openMenu = openMenu === +d.menu ? -1 : +d.menu; paintCard(); $(`[data-menu="${d.menu}"]`).focus({ preventScroll: true }); } else if ('details' in d) details(d.details); else if ('up' in d) moveEx(+d.up, d.up - 1); else if ('down' in d) moveEx(+d.down, +d.down + 1);
  else if ('swap' in d) { const [k, id] = d.swap.split(':'), old = a.ex[k]; checkpoint('Exercise swapped'); a.ex[k] = prep({ id, sets: old.sets.length, reps: old.reps, rest: old.rest }); openMenu = -1; if (+k === a.cur) { loadFor(); configBar(); } save(); paintLift(); toast(`${EX[old.id].n} swapped for ${EX[id].n}.`, 'Undo', doUndo); say(`Swapped for ${EX[id].n}`); } else if ('rm' in d) { const k = +d.rm, n = EX[a.ex[k].id].n; checkpoint('Exercise removed'); a.ex.splice(k, 1); if (k < a.cur || a.cur >= a.ex.length) a.cur--; openMenu = -1; loadFor(); save(); configBar(); paintLift(); toast(`${n} removed from today.`, 'Undo', doUndo); } else if (t.id === 'card-undo') doUndo(); else if (t.id === 'card-finish') { if (a.ex.some((e) => e.sets.some((s) => s.done))) finish(); else toast('Nothing logged yet. Log a set, or discard the workout.'); } else if (t.id === 'card-discard') discard();
}

// --- keep the screen on -----------------------------------------------------
let lock;
export async function startWake() { if (!A() || !S.awake || document.hidden) return; try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* battery saver, or not supported */ } }
export function stopWake() { try { lock?.release(); } catch { /* already gone */ } lock = null; }
