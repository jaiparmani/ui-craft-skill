import { RELEASES, RELEASE, TRACK, ALL, cover, time, sectionAt, esc } from './js/data.js';
import { state, on, emit, save } from './js/store.js';
import { loadTheme, themes, cssVars, audit } from './js/colour.js';
import { canSetVolume } from './js/audio.js';
import * as P from './js/player.js';
import { createDial } from './js/dial.js';
import { createSheet } from './js/sheet.js';
import * as V from './js/views.js';
import { offline, readKept, keep, drop, startWorker } from './js/offline.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, phoneQ = matchMedia('(max-width: 719.98px)'), wideQ = matchMedia('(min-width: 1180px)'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
const isPhone = () => phoneQ.matches;
const say = (t) => { const el = $('#say'); el.textContent = ''; requestAnimationFrame(() => { el.textContent = t; }); };
const setIcon = (b, n) => $('use', b).setAttribute('href', `#i-${n}`);
const text = (sel, t) => { const e = $(sel); if (e.textContent !== t) e.textContent = t; };

// ---- toasts with undo ----
let undoLast = null;
function toast(msg, undo, label = 'Undo') {
  const host = $('#toasts'), el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<span>${esc(msg)}</span>`; let timer, held = false;
  const close = () => { clearTimeout(timer); el.remove(); if (undoLast === run) undoLast = null; }, run = () => { close(); undo(); }, arm = () => { clearTimeout(timer); if (!held) timer = setTimeout(close, undo ? 9000 : 4500); };
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tx'; b.textContent = label; b.onclick = run; el.append(b); if (label === 'Undo') undoLast = run; }
  for (const [a, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) el.addEventListener(a, () => { held = v; arm(); });
  while (host.children.length > 1) host.firstChild.remove(); host.append(el); arm(); return close;
}
const undoQueue = () => { P.undoQueue(); say('Undone'); };

// ---- the room takes the sleeve's colour ----
let room = null;
async function paint(r) {
  if (room === r.id) return; room = r.id; const t = await loadTheme(r, cover(r)).catch(() => null); if (!t || room !== r.id) return;
  const css = cssVars(t); root.style.cssText = css; try { localStorage.setItem('nocturne.room', css); } catch { /* fine */ }
  dial.recolour(); document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--ground').trim();
}
const ALT = { 'last-tram-home': 'Sleeve of Last Tram Home: sodium street lamps recede towards a small lit tram', 'moth-hours': 'Sleeve of Moth Hours: a large patterned moth below a pale lamp, small moths circling', 'signal-station': 'Sleeve of Signal Station: a striped lighthouse engraved in wavy lines before a red sun' };
// Titles are set in one line that fills the column: the letters widen or narrow, like a faceplate.
function fit(el, max = 150) { const w = el.parentElement.clientWidth; if (!w) return; el.style.fontStretch = '100%'; el.style.fontSize = ''; const range = document.createRange(); range.selectNodeContents(el); const m = (s) => { el.style.fontStretch = `${s}%`; return range.getBoundingClientRect().width; }; const base = el.offsetWidth ? 1 : 0; if (!base) return; const sc = isPhone() ? 1 : 1, a = m(50) * sc, b = m(max) * sc; const s = 50 + (w - a) / (b - a) * (max - 50); el.style.fontStretch = `${Math.max(50, Math.min(max, s * .985))}%`; if (a > w) el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * w / a * .97}px`; }

// ---- now playing ----
let shownTrack = null, tuningView = null;
function showTrack(t) {
  if (!t) return; if (shownTrack !== t.id) {
    shownTrack = t.id; text('#t-title', t.title); text('#t-artist', t.release.artist); const a = $('#t-release'); a.textContent = t.release.title; a.href = `#/r/${t.release.id}`; text('#m-title', t.title); const im = $('#art'), src = cover(t.release); if (!im.src.endsWith(src)) { im.src = src; im.alt = ALT[t.release.id]; } paint(t.release);
    $('#sections').innerHTML = t.sections.map(([s, n], i) => `<li><button data-act="section" data-pos="${s}" data-key="sec-${i}"><span>${time(s)}</span>${esc(n)}</button></li>`).join(''); fit($('#t-title'));
  }
  const liked = state.liked.includes(t.id), l = $('#like'); l.setAttribute('aria-pressed', liked);
}
const sub = (t) => P.engine.status === 'failed' ? 'Didn\u2019t load' : offline.on ? `${t.release.artist}, offline` : t.release.artist;
const dial = createDial({ glass: $('#glass'), canvas: $('#scale'), knob: $('#knob'), ghost: $('#ghost'), onTune(d) {
  tuningView = d.tuning ? d : null; showTrack(d.track); text('#r-time', time(d.pos)); text('#r-left', `-${time(d.track.dur - d.pos)}`); text('#r-sect', d.gap ? 'static' : d.track.sections[d.section][1]);
  $('.mini-line').style.transform = `scaleX(${d.pos / d.track.dur})`; const li = $$('#sections button'); li.forEach((b, i) => { if (i === d.section) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
} });
let busyT;
function showPlay() {
  const p = P.playing(), st = P.engine.status; for (const b of [$('#play'), $('#m-play')]) { b.setAttribute('aria-label', p ? 'Pause' : 'Play'); setIcon(b, p ? 'pause' : 'play'); }
  clearTimeout(busyT); if (st === 'loading') busyT = setTimeout(() => $('#play').setAttribute('aria-busy', 'true'), 300); else $('#play').removeAttribute('aria-busy'); root.classList.toggle('playing', p);
  const t = P.track(), f = $('#fault'), bad = st === 'failed' && t; if (bad !== !f.hidden || bad && f.dataset.id !== t.id) { f.hidden = !bad; if (bad) { f.dataset.id = t.id; const j = state.queue.findIndex((e, i) => i > state.idx && offline.canPlay(TRACK[e.id])), n = TRACK[state.queue[j]?.id]; f.innerHTML = `<p>${offline.on ? `${esc(t.title)} is not kept on this device, and you are offline.` : `${esc(t.title)} didn\u2019t load. Your place is saved.`}</p><button class="solid" data-act="retry">Try again</button>${n ? `<button class="tx" data-act="skip" data-to="${j}">Skip to ${esc(n.title)}</button>` : ''}`; if (isPhone() && !sheet.open) toast(`${t.title} didn\u2019t load.`, () => P.retry(), 'Try again'); } }
  if (t) text('#m-sub', sub(t));
}
function showModes() {
  const s = $('#shuffle'), r = $('#repeat'); s.setAttribute('aria-pressed', state.shuffle); r.setAttribute('aria-label', `Repeat: ${{ off: 'off', all: 'the queue', one: 'this piece' }[state.repeat]}`); r.classList.toggle('on', state.repeat !== 'off'); $('i', r).textContent = state.repeat === 'one' ? '1' : '';
  const m = $('#mute'); m.setAttribute('aria-pressed', state.muted); m.setAttribute('aria-label', state.muted ? 'Unmute' : 'Mute'); $('#volume').value = state.muted ? 0 : state.volume * 100; $('#volume').style.setProperty('--v', `${state.muted ? 0 : state.volume * 100}%`); $('#sleep').value = P.sleep.mode;
}
function mark() { const c = P.current(); $$('#page .row').forEach((r) => { const on = r.dataset.id === c?.id && !r.closest('.add'); r.classList.toggle('on', on); const b = $('.main', r); if (on) b?.setAttribute('aria-current', 'true'); else b?.removeAttribute('aria-current'); }); }

// Re-render a region without losing keyboard focus.
function renderInto(el, html) { const a = document.activeElement, k = el.contains(a) ? a.dataset.key : null, inside = el.contains(a) && a !== el; el.innerHTML = html; if (k) (el.querySelector(`[data-key="${CSS.escape(k)}"]`) || el.querySelector('button, a'))?.focus({ preventScroll: true }); else if (inside) el.focus?.(); }
const showQueue = () => { if (!dragging) renderInto($('#queue'), V.queue()); };

// ---- routes: real links, real Back button ----
let route = { name: 'home' }, q = '';
const parse = () => { const h = location.hash.replace(/^#\/?/, '').split('/'); if (h[0] === 'r' && RELEASE[h[1]]) return { name: 'release', id: h[1] }; if (h[0] === 'l') return { name: 'list', id: h[1] }; return { name: ['liked', 'search', 'queue'].includes(h[0]) ? h[0] : 'home' }; };
let fly = null;
function flyCover(id, from) { // shared element: always starts from where the sleeve is on screen right now
  const el = $(`#page [data-cover="${id}"]`); if (!el || !from || reduced.matches) return; const b = el.getBoundingClientRect(); if (!b.width) return; fly?.stop(); let x = from.left - b.left, y = from.top - b.top, s = from.width / b.width, vx = 0, vy = 0, vs = 0, last = performance.now(), raf;
  el.style.transformOrigin = '0 0'; el.classList.add('fly'); const put = () => { el.style.transform = `translate(${x}px,${y}px) scale(${s})`; }; put();
  const step = (now) => { const dt = Math.min(.032, (now - last) / 1000); last = now; const f = (p, v) => (-230 * p - 28 * v) * dt; vx += f(x, vx); vy += f(y, vy); vs += f(s - 1, vs); x += vx * dt; y += vy * dt; s += vs * dt; if (Math.abs(x) + Math.abs(y) < .4 && Math.abs(vx) + Math.abs(vy) < 6 && Math.abs(s - 1) < .002) return stop(); put(); raf = requestAnimationFrame(step); };
  const stop = () => { cancelAnimationFrame(raf); el.style.transform = ''; el.classList.remove('fly'); fly = null; }; fly = { stop }; raf = requestAnimationFrame(step);
}
const scrolls = {};
function render(nav) {
  const lib = $('#lib'), pg = $('#page'), scroller = isPhone() ? document.scrollingElement : lib; let from = null, id = null;
  if (nav) { const next = parse(); id = next.name === 'release' ? next.id : route.name === 'release' && next.name === 'home' ? route.id : null; const el = id && $(`#page [data-cover="${id}"]`); from = el?.getBoundingClientRect(); if (from && (from.bottom < 0 || from.top > innerHeight)) from = null; scrolls[JSON.stringify(route)] = scroller.scrollTop; route = next; }
  document.body.dataset.route = route.name; const v = V.page(route.name === 'queue' ? { name: 'home' } : route, q); pg.style.cssText = ''; lib.style.cssText = v.vars || ''; lib.classList.toggle('own', !!v.vars);
  nav ? (pg.innerHTML = v.html) : renderInto(pg, v.html); document.title = v.title ? `${v.title}, Nocturne` : 'Nocturne, a record player for late listening';
  $$('.fit', pg).forEach((e) => fit(e, 125)); mark(); $$('.tabs a').forEach((a) => { const on = a.dataset.tab === ({ search: 'search', queue: 'queue' }[route.name] || 'home'); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (nav) { scroller.scrollTop = nav === 'pop' ? scrolls[JSON.stringify(route)] || 0 : 0; flyCover(id, from); if (route.name === 'queue' && !isPhone()) $('#queue').scrollIntoView({ block: 'nearest' }); }
}
let clicked = false;
function navigate() { const n = parse(), same = JSON.stringify(n) === JSON.stringify(route); if (!same) { closeMenu(); render(clicked ? 'click' : 'pop'); if (clicked && route.name !== 'search') { $('#page').focus({ preventScroll: true }); } } clicked = false; }
addEventListener('popstate', () => { const open = !!history.state?.player; if (open !== sheet.open) sheet.to(open ? 1 : 0); navigate(); });
addEventListener('hashchange', navigate);

// ---- mini player and full player ----
let lastFocus = null;
const sheet = createSheet({ root: $('#player'), sleeve: $('#sleeve'), mini: $('#mini'), slot: $('#mini .slot'), isPhone, onChange(open) { for (const e of [$('main'), $('.tabs'), $('.brand')]) e.inert = open; root.classList.toggle('sheet-open', open); } });
function openPlayer() { if (!history.state?.player) history.pushState({ player: 1 }, ''); lastFocus = $('#mini-open'); $('#toasts').textContent = ''; sheet.to(1); setTimeout(() => sheet.open && $('#shut').focus({ preventScroll: true }), 60); }
function closePlayer() { if (history.state?.player) history.back(); else sheet.to(0); setTimeout(() => lastFocus?.focus({ preventScroll: true }), 60); }
sheet.settle = (goal, vel) => { sheet.to(goal, vel); if (goal && !history.state?.player) history.pushState({ player: 1 }, ''); if (!goal && history.state?.player) history.back(); };
sheet.drag($('#mini')); sheet.drag($('#sleeve')); sheet.drag($('.now .label'), (e) => !e.target.closest('button, a'));
$('#mini-open').onclick = () => { if (performance.now() - sheet.swallow > 300) openPlayer(); }; $('#shut').onclick = closePlayer;
$('#player').addEventListener('click', (e) => { if (isPhone() && e.target.closest('a')) { const h = e.target.closest('a').getAttribute('href'); e.preventDefault(); sheet.to(0); clicked = true; history.replaceState(null, '', h); navigate(); } }); // the player's history entry becomes the new page
phoneQ.addEventListener('change', () => { if (!isPhone() && history.state?.player) history.back(); sheet.to(0); sheet.reset(); render(); });

// ---- menu ----
let menuFrom = null;
function openMenu(id, at, from, extra = {}) {
  const t = TRACK[id], m = $('#menu'), liked = state.liked.includes(id), items = [['play-next', 'Play next'], ['add', 'Add to queue'], ['like', liked ? 'Remove from Liked' : 'Like']];
  for (const p of state.playlists) if (!p.tracks.includes(id)) items.push(['to-list', `Add to ${p.name}`, p.id]);
  if (extra.pl) { const L = state.playlists.find((p) => p.id === extra.pl); if (extra.i > 0) items.push(['l-up', 'Move up', extra.pl]); if (extra.i < L.tracks.length - 1) items.push(['l-down', 'Move down', extra.pl]); items.push(['l-remove', `Remove from ${L.name}`, extra.pl]); }
  if (route.id !== t.release.id) items.push(['release', `Go to ${t.release.title}`]);
  m.innerHTML = `<p aria-hidden="true">${esc(t.title)}</p>` + items.map(([a, l, x]) => `<button role="menuitem" tabindex="-1" data-m="${a}" data-x="${x || ''}">${esc(l)}</button>`).join(''); m.setAttribute('aria-label', `${t.title}`); m.hidden = false; m.dataset.id = id; m.dataset.i = extra.i ?? ''; menuFrom = from;
  if (isPhone()) m.style.cssText = ''; else { const r = m.getBoundingClientRect(); m.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, at.x))}px`; m.style.top = `${Math.max(8, Math.min(innerHeight - r.height - 8, at.y))}px`; } $('button', m).focus({ preventScroll: true });
}
function closeMenu(back) { const m = $('#menu'); if (m.hidden) return; m.hidden = true; if (back) (menuFrom?.isConnected ? menuFrom : $('#page')).focus({ preventScroll: true }); }
$('#menu').addEventListener('keydown', (e) => { const b = $$('#menu button'), i = b.indexOf(document.activeElement); const k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: b.length - 1 }[e.key]; e.stopPropagation(); if (k != null) { e.preventDefault(); b[(k + b.length) % b.length].focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(true); } else if (e.key.length === 1 && e.key !== ' ') b.find((x) => x.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus(); });
$('#menu').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const id = $('#menu').dataset.id, i = +$('#menu').dataset.i, t = TRACK[id], L = state.playlists.find((p) => p.id === b.dataset.x); closeMenu(true);
  switch (b.dataset.m) {
    case 'play-next': P.playNext(id); toast(`${t.title} plays next`, undoQueue); break;
    case 'add': P.addToQueue(id); toast(`${t.title} added to the queue`, undoQueue); break;
    case 'like': toggleLike(id); break;
    case 'to-list': L.tracks.push(id); emit('library'); toast(`${t.title} added to ${L.name}`, () => { L.tracks.splice(L.tracks.lastIndexOf(id), 1); emit('library'); }); break;
    case 'l-up': case 'l-down': { const j = i + (b.dataset.m === 'l-up' ? -1 : 1); [L.tracks[i], L.tracks[j]] = [L.tracks[j], L.tracks[i]]; emit('library'); say(`${t.title}, position ${j + 1} of ${L.tracks.length}`); break; }
    case 'l-remove': L.tracks.splice(i, 1); emit('library'); toast(`${t.title} removed from ${L.name}`, () => { L.tracks.splice(i, 0, id); emit('library'); }); break;
    case 'release': clicked = true; if (sheet.open && isPhone()) { sheet.to(0); history.replaceState(null, '', `#/r/${t.release.id}`); navigate(); } else location.hash = `#/r/${t.release.id}`;
  }
});
document.addEventListener('pointerdown', (e) => { if (!$('#menu').hidden && !e.target.closest('#menu')) { e.stopPropagation(); closeMenu(); if (isPhone()) e.preventDefault(); } }, true);
document.addEventListener('contextmenu', (e) => { const r = e.target.closest('.row[data-id], .now, .mini'); if (!r || !P.track() || e.target.closest('input')) return; const id = r.dataset.id || P.track().id; e.preventDefault(); openMenu(id, { x: e.clientX, y: e.clientY }, $('.main, #now-more', r), { pl: r.dataset.pl, i: +r.dataset.i }); });
let pressT; document.addEventListener('pointerdown', (e) => { const r = e.pointerType === 'touch' && e.target.closest('.row[data-id] .main'); clearTimeout(pressT); if (!r) return; const x = e.clientX, y = e.clientY; pressT = setTimeout(() => { const li = r.closest('.row'); swallowClick = performance.now() + 700; openMenu(li.dataset.id, { x, y }, r, { pl: li.dataset.pl, i: +li.dataset.i }); navigator.vibrate?.(10); }, 520); });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => clearTimeout(pressT)); document.addEventListener('pointermove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 4) clearTimeout(pressT); });
let swallowClick = 0;

function toggleLike(id) { const now = P.like(id); say(now ? `${TRACK[id].title} liked` : `${TRACK[id].title} removed from Liked`); if (!now) toast(`${TRACK[id].title} removed from Liked`, () => P.like(id)); }

// ---- clicks ----
document.addEventListener('click', async (e) => {
  if (performance.now() < swallowClick && !e.target.closest('#menu')) { swallowClick = 0; e.preventDefault(); e.stopPropagation(); return; }
  if (e.target.closest('a[href^="#"]')) clicked = true; const b = e.target.closest('[data-act]'); if (!b) return; const li = b.closest('.row'), d = b.dataset;
  if (/^(play|jump|section|skip|retry)$/.test(d.act)) dial.cancel();
  switch (d.act) {
    case 'play': { const id = d.id || li.dataset.id; if (id === P.track()?.id && P.engine.status !== 'failed' && !d.pos && d.key !== 'play-all') { P.toggle(); break; } const [ctx, list] = V.resolve(d.ctx); P.playList(ctx, list, +d.i || 0, +d.pos || 0); break; }
    case 'menu': { const r = b.getBoundingClientRect(); openMenu(li.dataset.id, { x: r.right - 230, y: r.bottom + 4 }, b, { pl: li.dataset.pl, i: +li.dataset.i }); break; }
    case 'jump': P.go(state.queue.findIndex((x) => x.u === +li.dataset.u), 0, true); break;
    case 'remove': removeRow(li); break;
    case 'clear': P.clearNext(); toast('Queue cleared', undoQueue); break;
    case 'queue-release': { const c = [...state.queue], i = state.idx; RELEASE[d.r].tracks.forEach((id) => P.addToQueue(id)); toast(`${RELEASE[d.r].title} added to the queue`, () => { state.queue = c; state.idx = i; emit('queue'); }); break; }
    case 'section': P.seek(+d.pos); if (!P.playing()) dial.refresh(); break;
    case 'retry': P.retry(); break; case 'skip': P.go(+d.to, 0, true); break;
    case 'like-now': toggleLike(P.track().id); break;
    case 'new-list': { const p = { id: `p${Date.now()}`, name: 'New list', tracks: [] }; state.playlists.push(p); emit('library'); clicked = true; location.hash = `#/l/${p.id}`; setTimeout(() => { const i = $('.rename'); i?.focus(); i?.select(); }, 80); break; }
    case 'del-list': { const i = state.playlists.findIndex((p) => p.id === d.p), p = state.playlists[i]; state.playlists.splice(i, 1); location.hash = '#/'; emit('library'); toast(`${p.name} deleted`, () => { state.playlists.splice(i, 0, p); emit('library'); }); break; }
    case 'list-add': { const p = state.playlists.find((x) => x.id === d.p); p.tracks.push(d.id); emit('library'); say(`${TRACK[d.id].title} added`); break; }
    case 'try': setQuery(d.w); break; case 'clear-q': setQuery(''); $('#q').focus(); break;
    case 'keep': { const r = RELEASE[d.r], res = await keep(r); if (res === 'kept') toast(`${r.title} plays without a connection now`); else if (res === 'full') toast('Not enough space. Remove another release and try again.'); else if (res === 'failed') toast(`Couldn\u2019t keep ${r.title}. Nothing was stored.`, () => keep(r), 'Try again'); break; }
    case 'keep-stop': offline.busy[d.r]?.ctl.abort(); break;
    case 'keep-drop': await drop(RELEASE[d.r]); toast(`${RELEASE[d.r].title} removed from this device`, () => keep(RELEASE[d.r]), 'Keep again'); break;
    case 'update': if (P.playing()) { updateAsked = true; showNotice(); } else offline.apply(); break;
    case 'install': offline.install?.prompt(); break;
  }
});
document.addEventListener('keep', (e) => { const p = $(`progress[data-keep="${e.detail.id}"]`); if (p) p.value = e.detail.p; });
$('#page').addEventListener('input', (e) => { const p = state.playlists.find((x) => x.id === e.target.dataset.rename); if (p) { p.name = e.target.value.trim() || 'New list'; save(); } });
$('#page').addEventListener('keydown', (e) => { if (e.target.matches('.rename') && e.key === 'Enter') e.target.blur(); });

// ---- search ----
function setQuery(v) { $('#q').value = v; q = v; if (route.name !== 'search') { clicked = true; location.hash = '#/search'; } else render(); if (v) setTimeout(() => say(`${$$('#page .row').length} results`), 500); }
$('#q').addEventListener('input', (e) => { const v = e.target.value; if (!v && !isPhone()) { q = ''; location.hash = '#/'; } else setQuery(v); });
$('#find').addEventListener('submit', (e) => { e.preventDefault(); $('#page .row .main')?.focus(); });
$('.tabs [data-tab=search]').addEventListener('click', () => setTimeout(() => $('#q').focus(), 0));

// ---- queue: drag, arrows, swipe ----
let dragging = null;
function removeRow(li) { const t = TRACK[li.dataset.id], next = li.nextElementSibling || li.previousElementSibling, k = next?.dataset.u; P.remove(+li.dataset.u); (k ? $(`[data-key="rm-${k}"]`) : $('#queue button'))?.focus({ preventScroll: true }); toast(`${t.title} removed`, undoQueue); }
$('#queue').addEventListener('keydown', (e) => { const g = e.target.closest('.grip'); if (!g || !/Arrow(Up|Down)/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); const u = +g.closest('.row').dataset.u, i = state.queue.findIndex((x) => x.u === u), before = rects(); if (P.move(u, i + (e.key === 'ArrowUp' ? -1 : 1))) { slide(before); const j = state.queue.findIndex((x) => x.u === u); say(`${TRACK[state.queue[j].id].title}, position ${j - state.idx} of ${state.queue.length - state.idx - 1}`); } });
const rects = () => new Map($$('#qlist .row').map((r) => [r.dataset.u, r.getBoundingClientRect().top]));
function slide(before) { if (reduced.matches) return; for (const r of $$('#qlist .row')) { const a = before.get(r.dataset.u), d = a == null ? 0 : a - r.getBoundingClientRect().top; if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
$('#queue').addEventListener('pointerdown', (e) => {
  if (e.button) return; const li = e.target.closest('#qlist .row'); if (!li) return; const grip = e.target.closest('.grip'), rows = $$('#qlist .row'), i = rows.indexOf(li);
  if (!grip && e.pointerType !== 'touch') return; dragging = { li, rows, i, to: i, x: e.clientX, y: e.clientY, id: e.pointerId, h: li.offsetHeight, mode: grip ? 'move' : null, scroll: 0 }; if (grip) { li.classList.add('lift'); li.setPointerCapture(e.pointerId); e.preventDefault(); grip.focus({ preventScroll: true }); }
});
$('#queue').addEventListener('pointermove', (e) => {
  const d = dragging; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.mode) { if (Math.abs(dy) > 8) { dragging = null; return; } if (Math.abs(dx) < 10) return; d.mode = 'swipe'; d.li.setPointerCapture(e.pointerId); }
  if (d.mode === 'swipe') { d.dx = Math.min(0, dx); d.li.style.transform = `translateX(${d.dx}px)`; d.li.classList.toggle('drop', d.dx < -110); return; }
  d.li.style.transform = `translateY(${Math.max(-d.i * d.h - 14, Math.min((d.rows.length - 1 - d.i) * d.h + 14, dy))}px)`; const to = Math.max(0, Math.min(d.rows.length - 1, d.i + Math.round(dy / d.h))); if (to !== d.to) { d.to = to; navigator.vibrate?.(6); d.rows.forEach((r, k) => { if (r !== d.li) r.style.transform = k > d.i && k <= to ? `translateY(${-d.h}px)` : k < d.i && k >= to ? `translateY(${d.h}px)` : ''; }); }
});
const dropRow = (e) => { const d = dragging; if (!d || e.pointerId !== d.id) return; dragging = null; if (d.mode === 'swipe') { swallowClick = performance.now() + 60; if (d.dx < -110 && e.type === 'pointerup') return removeRow(d.li); d.li.classList.remove('drop'); d.li.animate([{ transform: d.li.style.transform }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); d.li.style.transform = ''; return; } if (d.mode !== 'move') return; const before = rects(); if (e.type === 'pointerup' && P.move(+d.li.dataset.u, state.idx + 1 + d.to)) { say(`${TRACK[d.li.dataset.id].title}, position ${d.to + 1} of ${d.rows.length}`); if (Math.abs(d.to - d.i) > 0) toast(`${TRACK[d.li.dataset.id].title} moved`, undoQueue); } else showQueue(); slide(before); };
$('#queue').addEventListener('pointerup', dropRow); $('#queue').addEventListener('pointercancel', dropRow);

// ---- transport ----
const press = (sel, fn) => { $(sel).onclick = () => { P.engine.wake(); dial.cancel(); fn(); }; };
press('#play', P.toggle); press('#m-play', P.toggle); press('#next', () => P.next() || say('That was the last piece in the queue')); press('#m-next', () => P.next()); press('#prev', P.prev); press('#s-prev', () => { P.jumpSection(-1); P.engine.detent(false); }); press('#s-next', () => { P.jumpSection(1); P.engine.detent(false); });
press('#shuffle', () => { P.setShuffle(!state.shuffle); showModes(); say(state.shuffle ? 'Shuffle on' : 'Shuffle off'); }); press('#repeat', () => { P.setRepeat(); showModes(); say($('#repeat').getAttribute('aria-label')); });
press('#like', () => P.track() && toggleLike(P.track().id)); $('#now-more').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(); if (P.track()) openMenu(P.track().id, { x: r.right - 230, y: r.bottom + 4 }, e.currentTarget); };
const setVol = (v) => { state.volume = Math.max(0, Math.min(1, v)); state.muted = false; P.engine.volume(); showModes(); save(); }; const mute = () => { state.muted = !state.muted; P.engine.volume(); showModes(); save(); say(state.muted ? 'Muted' : 'Sound on'); };
$('#volume').oninput = (e) => { P.engine.wake(); setVol(e.target.value / 100); }; press('#mute', mute); if (!canSetVolume) $('.vol').hidden = true;
$('#sleep').onchange = (e) => { P.setSleep(e.target.value); say(e.target.value === 'off' ? 'Sleep timer off' : `Stops ${e.target.selectedOptions[0].textContent}`); };
const help = $('#help'); const openHelp = () => { $('#tunesound').checked = state.tuneSound; const ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone; $('#install').innerHTML = offline.install ? '<button class="solid" data-act="install">Install Nocturne</button>' : ios ? '<p class="hint">To install: Share, then Add to Home Screen.</p>' : ''; help.showModal(); }; $('#settings').onclick = openHelp; $('#tunesound').onchange = (e) => { state.tuneSound = e.target.checked; save(); }; help.addEventListener('click', (e) => { if (e.target === help) help.close(); });

addEventListener('keydown', (e) => {
  const typing = e.target.matches?.('input:not([type=range]):not([type=checkbox]), textarea, select'), mod = e.metaKey || e.ctrlKey; if (help.open || e.defaultPrevented) return; if (e.key !== 'Escape') dial.cancel();
  if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undoLast ? undoLast() : undoQueue(); return; } if (mod || e.altKey) return;
  if (e.key === 'Escape') { if (typing && e.target.id === 'q') { e.target.blur(); return; } if (sheet.open && isPhone()) closePlayer(); return; } if (typing) return;
  const range = e.target.matches?.('input[type=range]'), btn = e.target.closest?.('button, a, [role=menu]'); const k = e.key;
  if (k === ' ' && !btn) { e.preventDefault(); P.engine.wake(); P.toggle(); } else if (k === 'k') P.toggle(); else if (/^Arrow(Left|Right)$/.test(k) && !range) { e.preventDefault(); const s = k === 'ArrowRight' ? 1 : -1; e.shiftKey ? P.jumpSection(s) : P.seek(P.position() + 5 * s); dial.refresh(); }
  else if (k === 'n') $('#next').click(); else if (k === 'p') P.prev(); else if (k === 'm') mute(); else if (k === '-' || k === '_') setVol(state.volume - .05); else if (k === '+' || k === '=') setVol(state.volume + .05); else if (k === 's') $('#shuffle').click(); else if (k === 'r') $('#repeat').click(); else if (k === 'f') $('#like').click();
  else if (k === '/') { e.preventDefault(); if (isPhone() && sheet.open) return; if (isPhone()) { clicked = true; location.hash = '#/search'; } setTimeout(() => { $('#q').focus(); $('#q').select(); }, 0); } else if (k === 'q') { if (isPhone()) { clicked = true; location.hash = '#/queue'; } else ($('#queue .main') || $('#queue button'))?.focus(); } else if (k === '?') openHelp();
});

// ---- tooltips for icon buttons (mouse only; labels already exist for everyone else) ----
let tipT; document.addEventListener('pointerover', (e) => { const b = e.pointerType === 'mouse' && e.target.closest?.('[data-tip]'), tip = $('#tip'); clearTimeout(tipT); if (!b) { tip.hidden = true; return; } tipT = setTimeout(() => { tip.textContent = b.dataset.tip; tip.hidden = false; const r = b.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))}px`; tip.style.top = `${r.bottom + 34 > innerHeight ? r.top - 32 : r.bottom + 6}px`; }, 500); }); document.addEventListener('pointerdown', () => { clearTimeout(tipT); $('#tip').hidden = true; });

// ---- connection and updates ----
let updateAsked = false, notice = null;
function showNotice() { if (!offline.update) return; notice ||= Object.assign(document.createElement('div'), { className: 'notice' }); notice.innerHTML = updateAsked ? '<span>The new version loads when you pause.</span>' : '<span>A new version is ready. Your place is kept.</span><button class="tx" data-act="update">Load it</button>'; $('.brand').after(notice); root.classList.add('has-notice'); }
addEventListener('offline', () => { offline.on = true; emit('offline'); toast(offline.kept.size ? 'Offline. Kept releases still play.' : 'Offline. What is already loaded keeps playing.'); });
addEventListener('online', () => { offline.on = false; emit('offline'); toast('Back online'); if (P.engine.status === 'failed') P.retry(); });

on((c) => {
  if (c.has('track')) { showTrack(P.track()); mark(); } if (c.has('play')) { showPlay(); if (updateAsked && !P.playing()) offline.apply(); } if (c.has('sleep')) { say('Stopped by the sleep timer'); showModes(); }
  if (c.has('queue') || c.has('offline')) { showQueue(); showModes(); } if (c.has('library')) { render(); if (P.track()) showTrack(P.track()); } if (c.has('offline')) { root.classList.toggle('offline', offline.on); render(); showNotice(); showPlay(); }
  dial.refresh();
});
P.engine.addEventListener('blocked', () => toast('The browser held the sound back. Press play once more.'));

// ---- start ----
$('#knurl').innerHTML = Array.from({ length: 72 }, (_, i) => `<rect x="98.6" y="3" width="2.8" height="16" transform="rotate(${i * 5} 100 100)"/>`).join('');
if (!state.queue.length) { state.queue = RELEASES[0].tracks.map((id) => ({ u: state.uid++, id, src: 'list' })); state.idx = 0; state.ctx = { type: 'release', id: RELEASES[0].id }; }
P.restore(); route = parse(); if (route.name === 'search') q = ''; if (history.state?.player) history.replaceState(null, '');
render(); showTrack(P.track()); showQueue(); showPlay(); showModes(); dial.recolour(); dial.refresh(); sheet.reset();
Promise.all(RELEASES.map((r) => loadTheme(r, cover(r)))).then(() => { room = null; paint(P.track().release); if (route.name === 'release') render(); });
document.fonts.ready.then(() => { fit($('#t-title')); $$('.fit').forEach((e) => fit(e, 125)); }); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit($('#t-title')); $$('.fit').forEach((e) => fit(e, 125)); }, 80); });
readKept(); startWorker(); showPlay(); root.classList.toggle('offline', offline.on);
window.nocturne = { P, state, dial, sheet, themes, audit, offline }; // for the test flows
