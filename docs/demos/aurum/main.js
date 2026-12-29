// Page state, controls and readings. The 3D scene lives in js/scene.js and is only loaded when WebGL is there.
import { TAU, clamp, lerp } from './js/util.js';
import { click, enable, sound } from './js/sound.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
const KEY = 'aurum-79', FULL = 52, FLOOR = 3;
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify({ ...store.get(), ...v })); } catch { /* private mode */ } } };
const say = (t) => { $('#say').textContent = ''; requestAnimationFrame(() => { $('#say').textContent = t; }); };
const METAL = { yellow: ['Y', 'Yellow gold'], red: ['R', 'Red gold'], steel: ['S', 'Steel'] }, DIAL = { silver: ['S', 'silver'], salmon: ['P', 'salmon'], blue: ['M', 'midnight'] };
const uncode = (o, c) => Object.keys(o).find((k) => o[k][0] === c);

const saved = store.get(), S = { metal: 'yellow', dial: 'silver', hours: 9, slow: true, crown: 0, pending: 0, reduced: false };
const reducedQ = matchMedia('(prefers-reduced-motion: reduce)'); S.reduced = reducedQ.matches; reducedQ.addEventListener('change', (e) => { S.reduced = e.matches; wake(); });
if (saved.metal in METAL) S.metal = saved.metal; if (saved.dial in DIAL) S.dial = saved.dial; if (saved.slow === false) S.slow = false;
const link = /^#ref=79\.([YRS])\.([SPM])$/.exec(location.hash); if (link) { S.metal = uncode(METAL, link[1]); S.dial = uncode(DIAL, link[2]); }
if (Number.isFinite(saved.hours)) S.hours = clamp(saved.hours - Math.max(0, Date.now() - (saved.at || Date.now())) / 36e5, FLOOR, FULL);   // it kept running while you were away
let scene = null; const wake = () => scene?.wake();

// ---- reserve, swing, rate
const swing = () => lerp(172, 306, Math.pow(clamp((S.hours - FLOOR) / (FULL - FLOOR)), 0.62)), rate = () => Math.round(lerp(-14, 2, Math.pow(S.hours / FULL, 0.7)));
const crownEl = $('#crown'), whole = () => Math.floor(S.hours + 0.001);
function readings() {
  const h = whole(), r = rate(), a = Math.round(swing()); $('#r-hours').textContent = h; $('#r-amp').textContent = a; $('#r-rate').textContent = (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r);
  crownEl.setAttribute('aria-valuenow', h); crownEl.setAttribute('aria-valuetext', h >= FULL ? '52 hours, fully wound' : `${h} hours, balance swings ${a} degrees`);
}
let saveT = 0, full = false;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => store.set({ hours: S.hours, at: Date.now() }), 120); };
// Upwards winds, one click an hour. Downwards slips back through the ratchet, as it does on a real watch.
function turnCrown(d) {
  const before = Math.floor(S.crown / TAU * 24);
  if (d > 0) {
    if (S.hours >= FULL) { S.crown += d * 0.06; if (!full) { full = true; say('Fully wound. 52 hours.'); click(900, 0.5, 0.05); navigator.vibrate?.(20); } wake(); return; }
    S.hours = Math.min(FULL, S.hours + d / TAU * 24); root.classList.add('wound');
    if (S.hours >= FULL && !full) { full = true; say('Fully wound. 52 hours.'); click(900, 0.5, 0.05); navigator.vibrate?.(20); }
  }
  S.crown += d; const now = Math.floor(S.crown / TAU * 24);
  if (now !== before) { d > 0 ? click(2900 + 900 * S.hours / FULL, 0.55) : click(1900, 0.16, 0.01); navigator.vibrate?.(d > 0 ? 7 : 3); }
  if (S.hours < FULL) full = false; readings(); save(); wake();
}
const stored = () => say(S.hours >= FULL ? 'Fully wound. 52 hours.' : `${whole()} hours stored.`);
function windBy(h) {
  if (h < 0) { S.pending = 0; S.hours = Math.max(FLOOR, S.hours + h); full = false; readings(); save(); wake(); return; }
  if (S.hours >= FULL) { full = false; turnCrown(0.01); } else if (S.reduced || !scene) { turnCrown(h / 24 * TAU); stored(); } else { S.pending += h; wake(); }
}
$('#wind').addEventListener('click', () => windBy(6));
$('#letdown').addEventListener('click', () => { windBy(-FULL); say('Let down to 3 hours.'); });
crownEl.addEventListener('keydown', (e) => { const k = { ArrowUp: 1, ArrowRight: 1, PageUp: 6, End: FULL, ArrowDown: -1, ArrowLeft: -1, PageDown: -6, Home: -FULL }[e.key]; if (!k) return; e.preventDefault(); k > 0 ? turnCrown(Math.max(0.0004, Math.min(k, FULL - S.hours)) / 24 * TAU) : windBy(k); });
{ let y = 0, r = 60;
  crownEl.addEventListener('pointerdown', (e) => { if (e.button) return; crownEl.setPointerCapture(e.pointerId); y = e.clientY; r = Math.max(26, scene?.crownR || 40); e.preventDefault(); crownEl.focus({ preventScroll: true }); });
  crownEl.addEventListener('pointermove', (e) => { if (!crownEl.hasPointerCapture(e.pointerId)) return; const dy = y - e.clientY; y = e.clientY; if (dy) turnCrown(dy / r); });
  crownEl.addEventListener('pointerup', stored); }
$('#slow').addEventListener('click', (e) => { S.slow = !S.slow; e.currentTarget.setAttribute('aria-pressed', S.slow); store.set({ slow: S.slow }); wake(); }); $('#slow').setAttribute('aria-pressed', S.slow);
$('#sound').addEventListener('click', (e) => { enable(!sound.on); e.currentTarget.setAttribute('aria-pressed', sound.on); if (sound.on) setTimeout(() => click(), 60); });

// ---- timing tape: tick and tock as two lines of dots, level when the spring is full
const tape = $('#tape'), tc = tape.getContext('2d'), dots = []; let beatNo = 0, drift = 56;
function beat(draw = true) {
  beatNo++; const p = S.hours / FULL, gap = lerp(24, 3, Math.pow(p, 0.6)), n = (Math.random() - 0.5) * lerp(7, 0.8, p);
  drift -= rate() * 0.05; dots.push([beatNo, drift + (beatNo % 2 ? gap : -gap) + n]); if (dots.length > 120) dots.shift(); if (draw) drawTape();
}
function drawTape() {
  const W = tape.width, H = tape.height, B = H - 22; tc.clearRect(0, 0, W, H); tc.fillStyle = 'rgba(16,33,26,.16)'; for (let x = W - (beatNo % 10) * 6; x > 0; x -= 60) tc.fillRect(x, 0, 1.5, H);
  tc.fillStyle = '#17315f'; for (const [i, y] of dots) { tc.beginPath(); tc.arc(W - 10 - (beatNo - i) * 6, ((y - 6) % B + B) % B + 7, 2.7, 0, TAU); tc.fill(); }
}
for (let i = 0; i < 118; i++) beat(false); drawTape(); readings();

// ---- case and dial
const form = $('#opts');
function options(quiet) {
  const ref = `79.${METAL[S.metal][0]}.${DIAL[S.dial][0]}`; $('#ref').textContent = ref; form.elements.metal.value = S.metal; form.elements.dial.value = S.dial;
  store.set({ metal: S.metal, dial: S.dial }); scene?.style(); if (!quiet) say(`${METAL[S.metal][1]} case, ${DIAL[S.dial][1]} dial. Reference ${ref}.`);
}
form.addEventListener('change', (e) => { S[e.target.name] = e.target.value; options(); }); options(true);
$('#copy').addEventListener('click', async (e) => {
  const b = e.currentTarget, url = location.href.split('#')[0] + '#ref=' + $('#ref').textContent; let ok = true;
  try { await navigator.clipboard.writeText(url); } catch { ok = false; history.replaceState(null, '', url); }
  b.textContent = ok ? 'Link copied' : 'Link is in the address bar'; say(b.textContent); setTimeout(() => { b.textContent = 'Copy link to this one'; }, 2200);
});
let shownTime = ''; const clock = (d) => { const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); if (t !== shownTime) { shownTime = t; $('.clock').textContent = t; } };

// ---- chapters
const chapters = $$('.ch'), links = $$('.ruler a'), needle = $('.needle'), panels = chapters.map((c) => c.querySelector('.copy')); let marks = [], vw = 0, vh = 0;
function measure() { vw = root.clientWidth; vh = innerHeight; marks = chapters.map((c) => { const t = c.offsetTop; return [t, t + c.offsetHeight - vh]; }); }
// 0, 1, 2... while a chapter is pinned, fractions while the camera travels to the next one.
function progress(y = scrollY) {
  for (let i = 0; i < marks.length; i++) {
    const a = marks[i][0], b = marks[i][1] - vh * 0.12, n = marks[i + 1];
    if (y <= b || !n) return { t: i, hold: clamp((y - a) / Math.max(1, b - a)) };
    const c = n[0]; if (y < c) return { t: i + (y - b) / (c - b), hold: 1 };
  }
  return { t: 0, hold: 0 };
}
let shownCh = -1;
function chrome(t) {
  const i = Math.round(t); if (i !== shownCh) { shownCh = i; links.forEach((l, k) => (k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'))); }
  needle.style.transform = `translateX(${t / links.length * vw}px)`;
}
function fades(t) { panels.forEach((el, k) => { const a = clamp(k === 3 ? 1 - (Math.abs(t - k) - 0.05) / 0.10 : 1 - (Math.abs(t - k) - 0.14) / 0.16); if (el._a !== a) { el._a = a; el.style.opacity = a; el.style.visibility = a < 0.02 ? 'hidden' : 'visible'; } }); }

function flat() {
  scene = null; root.classList.remove('gl', 'live', 'turnable'); root.classList.add('flat'); panels.forEach((p) => { p.style.opacity = p.style.visibility = ''; });
  const f = () => { vw = root.clientWidth; chrome(chapters.reduce((k, c, j) => (c.offsetHeight && c.getBoundingClientRect().top < innerHeight * 0.5 ? j : k), 0)); }; addEventListener('scroll', f, { passive: true }); f();
  if (!S.reduced) setInterval(() => { if (!document.hidden) beat(); }, 200);
}
if (root.classList.contains('gl')) requestAnimationFrame(() => setTimeout(async () => {
  try { const m = await import('./js/scene.js'); await m.start({ S, $, $$, root, say, turnCrown, stored, swing, beat, clock, measure, progress, chrome, fades, size: () => [vw, vh], ready: (api) => { scene = api; } }); }
  catch (e) { console.warn('Showing stills instead of the live scene:', e); flat(); }
}, 30)); else flat();
