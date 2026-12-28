// Installing, keeping releases on the device, connection changes, and updates that wait for silence.
import { RELEASES, TRACK, audioUrl, releaseBytes } from './data.js';
import { emit } from './store.js';
const CACHE = 'nocturne-audio-v1';
export const offline = {
  on: typeof navigator !== 'undefined' && navigator.onLine === false, kept: new Set(), busy: {}, usage: null, update: null, install: null,
  canPlay(t) { return !t || !this.on || this.kept.has(t.release.id); },
  supported: 'caches' in globalThis,
};
const url = (id) => new URL(audioUrl(id), document.baseURI).href;
export async function readKept() {
  if (!offline.supported) return; try { const c = await caches.open(CACHE), have = new Set((await c.keys()).map((r) => r.url)); offline.kept = new Set(RELEASES.filter((r) => r.tracks.every((id) => have.has(url(id)))).map((r) => r.id)); await measure(); } catch { offline.supported = false; } emit('offline');
}
async function measure() { try { offline.usage = await navigator.storage?.estimate?.(); } catch { offline.usage = null; } }
export const keptBytes = () => RELEASES.filter((r) => offline.kept.has(r.id)).reduce((a, r) => a + releaseBytes(r), 0);

export async function keep(r) {
  const ctl = new AbortController(), total = releaseBytes(r); let got = 0; offline.busy[r.id] = { p: 0, ctl }; emit('offline');
  try {
    const c = await caches.open(CACHE); navigator.storage?.persist?.().catch(() => {});
    for (const id of r.tracks) {
      const res = await fetch(url(id), { signal: ctl.signal }); if (!res.ok) throw new Error(res.status); const parts = [], rd = res.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; const p = Math.min(1, got / total), b = offline.busy[r.id]; if (b && p - b.p > .02) { b.p = p; document.dispatchEvent(new CustomEvent('keep', { detail: { id: r.id, p, got } })); } }
      const blob = new Blob(parts, { type: 'audio/mpeg' }); if (blob.size !== TRACK[id].bytes) throw new Error('incomplete'); await c.put(url(id), new Response(blob, { headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(blob.size), 'Accept-Ranges': 'bytes' } }));
    }
    offline.kept.add(r.id); delete offline.busy[r.id]; await measure(); emit('offline'); return 'kept';
  } catch (e) { delete offline.busy[r.id]; await drop(r); return e.name === 'AbortError' ? 'stopped' : e.name === 'QuotaExceededError' ? 'full' : 'failed'; }
}
export async function drop(r) { offline.kept.delete(r.id); try { const c = await caches.open(CACHE); await Promise.all(r.tracks.map((id) => c.delete(url(id)))); await measure(); } catch { /* nothing stored */ } emit('offline'); }

export function startWorker() {
  if (!('serviceWorker' in navigator)) return; let asked = false;
  navigator.serviceWorker.register('sw.js', { scope: './' }).then((reg) => {
    const ready = (w) => { if (w && navigator.serviceWorker.controller) { offline.update = w; emit('offline'); } };
    ready(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !offline.on) reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  offline.apply = () => { asked = true; offline.update?.postMessage('activate'); };
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offline.install = e; emit('offline'); });
addEventListener('appinstalled', () => { offline.install = null; emit('offline'); });
