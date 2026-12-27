// Everything a person would expect to find again after a reload.
const KEY = 'nocturne.v1';
const fresh = () => ({ queue: [], idx: -1, pos: 0, ctx: null, shuffle: false, repeat: 'off', volume: .8, muted: false, tuneSound: true, liked: [], playlists: [{ id: 'p1', name: 'Can\u2019t sleep', tracks: ['window-3am', 'terminus'] }], uid: 1 });
export const state = fresh();
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* private mode or damaged data: start fresh */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep playing */ } };

const subs = new Set();
export const on = (fn) => { subs.add(fn); return () => subs.delete(fn); };
/** Tell the interface what changed: 'track' | 'play' | 'queue' | 'library' | 'offline' | 'fault' */
export const emit = (...what) => { save(); for (const fn of subs) fn(new Set(what)); };
