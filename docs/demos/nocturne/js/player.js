// The running order. The queue is the dial: every entry is a station on it.
import { TRACK, RELEASE, RELEASES, cover, sectionAt } from './data.js';
import { state, emit, save } from './store.js';
import { Engine } from './audio.js';

export const engine = new Engine();
export const current = () => state.queue[state.idx] || null;
export const track = () => TRACK[current()?.id] || null;
export const position = () => engine.cur.id === current()?.id ? engine.time : state.pos;
export const playing = () => engine.wanted;
const entry = (id, src) => ({ u: state.uid++, id, src });
const shuffled = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let snaps = [];
export function snapshot(label) { snaps.push({ label, queue: [...state.queue], idx: state.idx, u: current()?.u }); if (snaps.length > 30) snaps.shift(); }
export function undoQueue() {
  const s = snaps.pop(); if (!s) return null; const u = current()?.u; state.queue = s.queue; const i = s.queue.findIndex((e) => e.u === u);
  if (i >= 0) state.idx = i; else { state.idx = s.idx; if (current()) go(state.idx, 0, playing()); }
  refresh(); return s.label;
}
const refresh = () => { engine.preload(state.queue[nextIndex()]?.id); emit('queue'); };
const nextIndex = () => state.idx + 1 < state.queue.length ? state.idx + 1 : state.repeat === 'all' && state.queue.length ? 0 : -1;

export function go(i, pos = 0, play = true) {
  const e = state.queue[i]; if (!e) return; state.idx = i; state.pos = pos; engine.load(e.id, pos, play);
  engine.preload(state.queue[nextIndex()]?.id); emit('track', 'play', 'queue'); media();
}
export function playList(ctx, list, at = 0, pos = 0) {
  const mine = state.queue.slice(state.idx + 1).filter((e) => e.src === 'you'), first = list[at];
  let q = list.map((id) => entry(id, 'list')), i = at;
  if (state.shuffle) { const f = q[at]; q = [f, ...shuffled(q.filter((e) => e !== f))]; i = 0; }
  q.splice(i + 1, 0, ...mine); state.queue = q; state.ctx = ctx; snaps = []; if (first) go(i, pos, true);
}
export function toggle() {
  if (!current()) return playList({ type: 'release', id: RELEASES[0].id }, RELEASES[0].tracks);
  if (engine.wanted) { engine.pause(); state.pos = engine.time; emit('play'); }
  else if (engine.cur.id !== current().id || engine.status === 'failed') go(state.idx, state.pos, true); else { engine.start(); emit('play'); }
}
export function next(user = true) {
  const i = nextIndex(); if (i < 0) { if (!user) { engine.pause(); go(state.idx, 0, false); } return false; }
  go(i, 0, user ? engine.wanted || engine.status === 'failed' : true); return true;
}
export function prev() { if (position() > 4 || state.idx <= 0) return seek(0); go(state.idx - 1, 0, engine.wanted); }
export function seek(pos) { if (!current()) return; if (engine.cur.id === current().id) engine.seek(pos); state.pos = pos; emit('time'); media(); }
export function jumpSection(d) {
  const t = track(); if (!t) return; const p = position(), k = sectionAt(t, p);
  if (d > 0) { if (t.sections[k + 1]) return seek(t.sections[k + 1][0]); return next(); }
  if (p - t.sections[k][0] > 2 || !k) return seek(t.sections[k][0]); seek(t.sections[k - 1][0]);
}
export const retry = () => go(state.idx, state.pos, true);

export function playNext(id) { snapshot('Play next'); if (!current()) { state.queue = [entry(id, 'you')]; return go(0, 0, true); } state.queue.splice(state.idx + 1, 0, entry(id, 'you')); refresh(); }
export function addToQueue(id) {
  snapshot('Add to queue'); if (!current()) { state.queue = [entry(id, 'you')]; return go(0, 0, false); }
  let i = state.idx + 1; while (state.queue[i]?.src === 'you') i++; state.queue.splice(i, 0, entry(id, 'you')); refresh();
}
export function remove(u) { const i = state.queue.findIndex((e) => e.u === u); if (i <= state.idx) return; snapshot('Remove'); state.queue.splice(i, 1); refresh(); }
export function move(u, to, quiet) { const i = state.queue.findIndex((e) => e.u === u); to = Math.max(state.idx + 1, Math.min(state.queue.length - 1, to)); if (i < 0 || i === to) return false; if (!quiet) snapshot('Move'); const [e] = state.queue.splice(i, 1); state.queue.splice(to, 0, e); refresh(); return true; }
export function clearNext() { snapshot('Clear'); state.queue.length = state.idx + 1; refresh(); }

export function setShuffle(v) {
  state.shuffle = v; const head = state.queue.slice(0, state.idx + 1), rest = state.queue.slice(state.idx + 1), mine = rest.filter((e) => e.src === 'you'), list = rest.filter((e) => e.src !== 'you');
  if (v) { const before = head.slice(0, -1).filter((e) => e.src !== 'you'); state.queue = [...head.slice(-1), ...mine, ...shuffled([...before, ...list])]; state.idx = Math.min(state.idx, 0); }
  else { const order = contextTracks(), k = order.indexOf(current()?.id); if (k >= 0) { state.queue = [...order.slice(0, k).map((id) => entry(id, 'list')), current(), ...mine, ...order.slice(k + 1).map((id) => entry(id, 'list'))]; state.idx = k; } }
  refresh();
}
export function contextTracks() { const c = state.ctx; if (!c) return []; if (c.type === 'release') return RELEASE[c.id]?.tracks || []; if (c.type === 'playlist') return state.playlists.find((p) => p.id === c.id)?.tracks || []; if (c.type === 'liked') return state.liked; return c.list || []; }
export function contextName() { const c = state.ctx; if (!c) return ''; if (c.type === 'release') return RELEASE[c.id].title; if (c.type === 'playlist') return state.playlists.find((p) => p.id === c.id)?.name || 'a playlist'; return c.type === 'liked' ? 'Liked' : 'All pieces'; }
export function setRepeat() { state.repeat = { off: 'all', all: 'one', one: 'off' }[state.repeat]; refresh(); }
export function like(id) { const i = state.liked.indexOf(id); i < 0 ? state.liked.unshift(id) : state.liked.splice(i, 1); emit('library'); return i < 0; }

// ---- sleep timer ----
export const sleep = { mode: 'off', end: 0 };
export function setSleep(m) { sleep.mode = m; sleep.end = +m ? Date.now() + m * 6e4 : 0; engine.dim = 1; engine.volume(); }
setInterval(() => { if (!sleep.end || !engine.wanted) return; const left = sleep.end - Date.now(); if (left < 20000) { engine.dim = Math.max(0, left / 20000); engine.volume(); } if (left <= 0) { engine.pause(); state.pos = engine.time; setSleep('off'); emit('play', 'sleep'); } }, 500);

engine.addEventListener('ended', () => { if (sleep.mode === 'piece') { setSleep('off'); if (nextIndex() >= 0) go(nextIndex(), 0, false); else go(state.idx, 0, false); emit('play', 'sleep'); return; } if (state.repeat === 'one') { go(state.idx, 0, true); return; } next(false); });
let last = 0;
engine.addEventListener('time', () => { if (engine.tuning) return; state.pos = engine.time; if (Math.abs(state.pos - last) > .8) { last = state.pos; save(); media(true); } });
engine.addEventListener('status', () => { emit('play'); media(true); });
addEventListener('pagehide', () => { if (current() && engine.cur.id === current().id) state.pos = engine.time; save(); });

// ---- lock screen, headphones, media keys ----
const ms = navigator.mediaSession;
function media(light) {
  if (!ms) return; const t = track(); if (!t) return;
  if (!light && window.MediaMetadata) ms.metadata = new MediaMetadata({ title: t.title, artist: t.release.artist, album: t.release.title, artwork: [{ src: new URL(cover(t.release), location.href).href, sizes: '1000x1000', type: 'image/webp' }, { src: new URL(cover(t.release, true), location.href).href, sizes: '240x240', type: 'image/webp' }] });
  ms.playbackState = engine.wanted ? 'playing' : 'paused';
  try { ms.setPositionState?.({ duration: t.dur, position: Math.min(t.dur, Math.max(0, position())), playbackRate: 1 }); } catch { /* older Safari */ }
}
if (ms) for (const [k, f] of Object.entries({ play: () => engine.wanted || toggle(), pause: () => engine.wanted && toggle(), stop: () => engine.wanted && toggle(), previoustrack: prev, nexttrack: () => next(), seekto: (d) => seek(d.seekTime), seekbackward: (d) => seek(position() - (d.seekOffset || 10)), seekforward: (d) => seek(position() + (d.seekOffset || 10)) })) { try { ms.setActionHandler(k, f); } catch { /* unsupported action */ } }

/** After a reload: same piece, same second, silent until asked. */
export function restore() { state.queue = state.queue.filter((e) => TRACK[e.id]); state.idx = Math.min(state.idx, state.queue.length - 1); const e = current(); if (!e) return; engine.assign(engine.cur, e.id); engine.pending = state.pos; engine.status = 'ready'; media(); }
