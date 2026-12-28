import { ANALYSIS } from './analysis.js';

export const RELEASES = [
  { id: 'last-tram-home', title: 'Last Tram Home', artist: 'The Night Depot', note: 'Electric piano, upright bass and brushes for the ride back.', tracks: ['platform-lights', 'depot-cat', 'terminus'] },
  { id: 'moth-hours', title: 'Moth Hours', artist: 'Ilse Marrow', note: 'Felt piano, thumb piano and a few quiet strings.', tracks: ['paper-wings', 'lampshade', 'window-3am'] },
  { id: 'signal-station', title: 'Signal Station', artist: 'Low Water', note: 'Two long pieces for synthesiser, fog and a slow kick.', tracks: ['fog-signals', 'nine-fathoms'] },
];
const TITLES = { 'platform-lights': 'Platform Lights', 'depot-cat': 'Depot Cat', terminus: 'Terminus', 'paper-wings': 'Paper Wings', lampshade: 'Lampshade in Five', 'window-3am': 'Window, 3 a.m.', 'fog-signals': 'Fog Signals', 'nine-fathoms': 'Nine Fathoms' };

export const RELEASE = Object.fromEntries(RELEASES.map((r) => [r.id, r]));
export const TRACK = {};
for (const r of RELEASES) r.tracks.forEach((id, i) => { TRACK[id] = { id, n: i + 1, title: TITLES[id], release: r, ...ANALYSIS[id] }; });
export const ALL = Object.keys(TRACK);
export const cover = (r, small) => `assets/covers/${r.id}${small ? '-s' : ''}.webp`;
export const audioUrl = (id) => `assets/audio/${id}.mp3`;
export const releaseBytes = (r) => r.tracks.reduce((a, id) => a + TRACK[id].bytes, 0);

export const time = (s) => { s = Math.max(0, Math.floor(s + .02)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const spoken = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return [m && `${m} minute${m > 1 ? 's' : ''}`, (r || !m) && `${r} second${r === 1 ? '' : 's'}`].filter(Boolean).join(' '); };
export const mb = (b) => `${(b / 1048576).toFixed(1)} MB`;
export const sectionAt = (t, pos) => { let k = 0; t.sections.forEach((s, i) => { if (pos >= s[0] - .05) k = i; }); return k; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
