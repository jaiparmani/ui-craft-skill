import { RELEASES, RELEASE, TRACK, ALL, cover, time, mb, esc, releaseBytes } from './data.js';
import { state } from './store.js';
import { themes, cssVars } from './colour.js';
import * as P from './player.js';
import { offline, keptBytes } from './offline.js';

export const ic = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const img = (r, cls = '') => `<img class="${cls}" src="${cover(r, true)}" width="240" height="240" alt="" loading="lazy">`;
const total = (ids) => { const s = ids.reduce((a, id) => a + TRACK[id].dur, 0); return `${ids.length} piece${ids.length === 1 ? '' : 's'}, ${time(s)}`; };

/** One row per piece, the same everywhere. */
export function row(id, { n, sleeve, sub, ctx, i, note, pl } = {}) {
  const t = TRACK[id], lost = !offline.canPlay(t);
  return `<li class="row${lost ? ' lost' : ''}" data-id="${id}"${pl ? ` data-pl="${pl}" data-i="${i}"` : ''}><button class="main" data-act="play" data-ctx="${ctx || ''}" data-i="${i ?? ''}" data-key="play-${ctx}-${i}">${sleeve ? img(t.release) : `<span class="n">${n}</span>`}<span class="tt"><b>${esc(t.title)}</b>${sub === false ? '' : `<small>${lost ? 'Needs a connection' : esc(sub || t.release.artist)}</small>`}</span>${note ? `<span class="note">${esc(note)}</span>` : ''}<span class="d">${time(t.dur)}</span></button><button class="ic" data-act="menu" aria-haspopup="menu" aria-label="More for ${esc(t.title)}" data-key="menu-${ctx}-${i}">${ic('more')}</button></li>`;
}
export const lists = { all: () => ALL, liked: () => state.liked };
export function resolve(ctx) { const [type, id] = (ctx || '').split(':'); if (type === 'release') return [{ type, id }, RELEASE[id].tracks]; if (type === 'playlist') return [{ type, id }, state.playlists.find((p) => p.id === id).tracks]; if (type === 'liked') return [{ type }, state.liked]; return [{ type: 'all', list: ALL }, ALL]; }

function home() {
  return `<h2 class="sr">Library</h2><ul class="shelf">${RELEASES.map((r) => `<li><a href="#/r/${r.id}" data-key="rel-${r.id}"><img data-cover="${r.id}" src="${cover(r)}" width="1000" height="1000" alt="">
    <b>${r.title}</b><small>${r.artist}${offline.kept.has(r.id) ? ', kept offline' : offline.on ? ', online only' : ''}</small></a></li>`).join('')}</ul>
  <div class="two"><h3>Your lists</h3><button class="tx" data-act="new-list" data-key="new-list">New list</button></div>
  <ul class="lists"><li><a href="#/liked"><b>Liked</b><span>${state.liked.length ? total(state.liked) : 'Nothing yet'}</span></a></li>${state.playlists.map((p) => `<li><a href="#/l/${p.id}"><b>${esc(p.name)}</b><span>${p.tracks.length ? total(p.tracks) : 'Empty'}</span></a></li>`).join('')}</ul>
  <div class="two"><h3>All pieces</h3></div><ol class="rows">${ALL.map((id, i) => row(id, { sleeve: 1, ctx: 'all', i })).join('')}</ol>
  <footer class="about"><p>${storage()}</p><p>The artists are invented. The music was composed and synthesised for this demo by a script in its folder.</p></footer>`;
}
const storage = () => { if (!offline.supported) return 'This browser cannot keep music offline here.'; const q = offline.usage?.quota, k = keptBytes(); return `${k ? `${mb(k)} of music kept on this device.` : 'No music kept on this device yet. Open a release to keep it.'}${q ? ` The browser allows about ${q > 1e9 ? `${Math.round(q / 1e9)} GB` : mb(q)}.` : ''}`; };

export function keepBox(r) {
  const b = offline.busy[r.id], size = mb(releaseBytes(r)); if (!offline.supported) return '';
  if (b) return `<div class="keep"><label>Keeping ${size} <progress max="1" value="${b.p}" data-keep="${r.id}"></progress></label><button class="tx" data-act="keep-stop" data-r="${r.id}" data-key="keep">Stop</button></div>`;
  if (offline.kept.has(r.id)) return `<div class="keep"><span>Kept offline, ${size}</span><button class="tx" data-act="keep-drop" data-r="${r.id}" data-key="keep">Remove</button></div>`;
  return `<div class="keep"><button class="tx" data-act="keep" data-r="${r.id}" data-key="keep"${offline.on ? ' disabled' : ''}>Keep offline</button><span>${offline.on ? 'when you are back online' : size}</span></div>`;
}
function release(r) {
  return `<div class="page-top"><a class="ic" href="#/" data-act="up" aria-label="Back to the library">${ic('back')}</a></div>
  <div class="rel"><img class="hero" data-cover="${r.id}" src="${cover(r)}" width="1000" height="1000" alt=""><div class="rel-t"><h2 class="fit">${r.title}</h2><p>${r.artist}</p><p class="nt">${r.note}</p>
  <div class="acts"><button class="solid" data-act="play" data-ctx="release:${r.id}" data-i="0" data-id="${r.tracks[0]}" data-key="play-all">Play</button></div>${keepBox(r)}</div></div>
  <ol class="rows">${r.tracks.map((id, i) => row(id, { n: i + 1, sub: TRACK[id].sections.map((s) => s[1]).join(', '), ctx: `release:${r.id}`, i })).join('')}</ol>`;
}
function liked() {
  return `<div class="page-top"><a class="ic" href="#/" data-act="up" aria-label="Back to the library">${ic('back')}</a><h2>Liked</h2></div>${state.liked.length ? `<ol class="rows">${state.liked.map((id, i) => row(id, { sleeve: 1, ctx: 'liked', i })).join('')}</ol>`
    : `<p class="empty">Press the heart beside a playing piece, or <kbd>F</kbd>, and it stays here.</p>${P.track() ? `<button class="solid" data-act="like-now">Like ${esc(P.track().title)}</button>` : ''}`}`;
}
function playlist(p) {
  const rest = ALL.filter((id) => !p.tracks.includes(id));
  return `<div class="page-top"><a class="ic" href="#/" data-act="up" aria-label="Back to the library">${ic('back')}</a><h2 class="sr">${esc(p.name)}</h2><input class="rename" value="${esc(p.name)}" maxlength="60" aria-label="List name" data-rename="${p.id}" data-key="rename"></div>
  ${p.tracks.length ? `<div class="acts"><button class="solid" data-act="play" data-ctx="playlist:${p.id}" data-i="0" data-id="${p.tracks[0]}" data-key="play-all">Play</button><button class="tx" data-act="del-list" data-p="${p.id}">Delete list</button></div><ol class="rows">${p.tracks.map((id, i) => row(id, { sleeve: 1, ctx: `playlist:${p.id}`, i, pl: p.id })).join('')}</ol>`
    : `<p class="empty">Nothing in this list. Add a piece below.</p><button class="tx" data-act="del-list" data-p="${p.id}">Delete list</button>`}
  ${rest.length ? `<div class="two"><h3>Add to this list</h3></div><ul class="rows add">${rest.map((id) => `<li class="row"><button class="main" data-act="list-add" data-p="${p.id}" data-id="${id}" data-key="add-${id}">${img(TRACK[id].release)}<span class="tt"><b>${esc(TRACK[id].title)}</b><small>${TRACK[id].release.artist}</small></span>${ic('plus')}</button></li>`).join('')}</ul>` : ''}`;
}
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function search(q) {
  const f = fold(q.trim()); const hint = `<div class="tries">${['Clarinet', 'Strings', 'Bass', 'Lead'].map((w) => `<button class="tx" data-act="try" data-w="${w}">${w}</button>`).join('')}</div>`;
  if (!f) return `<h2 class="sr">Search</h2><p class="empty">Search by title or artist, or by what is playing inside a piece.</p>${hint}`;
  const words = f.split(/\s+/), hit = (s) => words.every((w) => fold(s).includes(w)), pcs = ALL.filter((id) => hit(`${TRACK[id].title} ${TRACK[id].release.artist} ${TRACK[id].release.title}`)), secs = ALL.flatMap((id) => TRACK[id].sections.filter((s) => hit(s[1])).map((s) => ({ id, s })));
  if (!pcs.length && !secs.length) return `<h2>No match for \u201c${esc(q.trim())}\u201d</h2><p class="empty">Try an instrument instead, or <button class="tx" data-act="clear-q">clear the search</button>.</p>${hint}`;
  return `<h2 class="sr">Results for ${esc(q)}</h2>${pcs.length ? `<div class="two"><h3>Pieces</h3></div><ol class="rows">${pcs.map((id) => row(id, { sleeve: 1, ctx: 'all', i: ALL.indexOf(id) })).join('')}</ol>` : ''}
  ${secs.length ? `<div class="two"><h3>Inside a piece</h3></div><ul class="rows">${secs.map(({ id, s }) => `<li class="row" data-id="${id}"><button class="main" data-act="play" data-ctx="release:${TRACK[id].release.id}" data-i="${TRACK[id].n - 1}" data-pos="${s[0]}">${img(TRACK[id].release)}<span class="tt"><b>${esc(s[1])}</b><small>${esc(TRACK[id].title)}</small></span><span class="d">at ${time(s[0])}</span></button></li>`).join('')}</ul>` : ''}`;
}

export function page(route, q) {
  if (route.name === 'release') { const r = RELEASE[route.id]; return { html: release(r), title: r.title, vars: themes[r.id] ? cssVars(themes[r.id]) : '' }; }
  if (route.name === 'list') { const p = state.playlists.find((x) => x.id === route.id); if (p) return { html: playlist(p), title: p.name }; }
  if (route.name === 'liked') return { html: liked(), title: 'Liked' };
  if (route.name === 'search') return { html: search(q), title: 'Search' };
  return { html: home(), title: '' };
}

export function queue() {
  const now = P.track(), up = state.queue.slice(state.idx + 1);
  const left = up.reduce((a, e) => a + TRACK[e.id].dur, 0) + (now ? now.dur - P.position() : 0);
  return `<div class="two"><h2>Up next</h2>${up.length ? `<button class="tx" data-act="clear" data-key="clear">Clear</button>` : ''}</div>
  ${up.length ? `<ol class="rows q" id="qlist">${up.map((e, i) => { const t = TRACK[e.id], lost = !offline.canPlay(t); return `<li class="row${lost ? ' lost' : ''}" data-u="${e.u}" data-id="${e.id}"><button class="ic grip" data-act="grip" aria-label="Move ${esc(t.title)}, position ${i + 1} of ${up.length}. Use up and down arrows." data-key="grip-${e.u}">${ic('grip')}</button><button class="main" data-act="jump" data-key="jump-${e.u}">${img(t.release)}<span class="tt"><b>${esc(t.title)}</b><small>${lost ? 'Needs a connection' : e.src === 'you' ? 'Added by you' : esc(t.release.artist)}</small></span></button><button class="ic" data-act="remove" aria-label="Remove ${esc(t.title)}" data-key="rm-${e.u}">${ic('close')}</button></li>`; }).join('')}</ol><p class="total">Ends in ${Math.max(1, Math.round(left / 60))} min${state.repeat !== 'off' ? ', then repeats' : ''}. From ${esc(P.contextName() || 'your picks')}.</p>`
    : `<p class="empty">${now ? `Silence after ${esc(now.title)}.` : 'Nothing is lined up.'} Add a piece from its menu, or carry on with a release:</p><ul class="rows">${RELEASES.filter((r) => r !== now?.release).map((r) => `<li class="row"><button class="main" data-act="queue-release" data-r="${r.id}">${img(r)}<span class="tt"><b>${r.title}</b><small>${r.artist}</small></span>${ic('plus')}</button></li>`).join('')}</ul>`}`;
}
