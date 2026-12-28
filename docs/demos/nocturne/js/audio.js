// Two <audio> decks (so the next piece is already waiting), one analyser, and a tuning
// voice: short grains of the real recording plus the static between stations.
import { TRACK, audioUrl } from './data.js';
import { state } from './store.js';

const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canSetVolume = !iOS; // iOS ignores element volume, so the control is not offered there

export class Engine extends EventTarget {
  constructor() {
    super();
    this.decks = [0, 1].map((n) => { const el = new Audio(); el.preload = 'auto'; const d = { n, el, id: null, gain: null, blob: null }; this.wire(d); return d; });
    this.cur = this.decks[0]; this.wanted = false; this.status = 'idle'; this.buffers = new Map(); this.token = 0;
  }
  say(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  set(status) { if (status !== this.status) { this.status = status; this.say('status'); } }
  wire(d) {
    const { el } = d, mine = (f) => (e) => { if (this.cur === d && d.id) f(e); };
    el.addEventListener('playing', mine(() => { if (this.wanted) this.set('playing'); }));
    el.addEventListener('waiting', mine(() => { if (this.wanted) this.set('loading'); }));
    el.addEventListener('pause', mine(() => { if (!el.ended && this.status === 'playing' && !this.tuning) { this.wanted = false; this.set('paused'); } })); // e.g. headphones pulled out
    el.addEventListener('ended', mine(() => this.say('ended')));
    el.addEventListener('error', mine(() => this.fail()));
    el.addEventListener('timeupdate', mine(() => { this.say('time'); this.arm(); }));
    el.addEventListener('loadedmetadata', () => this.ranges(d));
  }
  fail() { if (!this.cur.id || this.status === 'failed') return; this.cur.id = null; this.wanted = false; clearTimeout(this.slow); this.set('failed'); }

  /** Must be called from a user gesture the first time. */
  wake() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = this.ac = new AC(); this.master = ac.createGain(); this.master.connect(ac.destination);
      this.analyser = ac.createAnalyser(); this.analyser.fftSize = 512; this.analyser.smoothingTimeConstant = .6; this.bins = new Uint8Array(this.analyser.frequencyBinCount);
      this.music = ac.createGain(); this.music.connect(this.analyser); this.analyser.connect(this.master);
      // On iOS a routed element goes silent when the phone locks, so it stays unrouted there.
      if (!iOS) for (const d of this.decks) { d.gain = ac.createGain(); ac.createMediaElementSource(d.el).connect(d.gain).connect(this.music); }
      this.buildTuner(); this.volume();
    }
    if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
  }
  volume() { const v = state.muted ? 0 : state.volume ** 1.6; if (this.master) this.master.gain.setTargetAtTime(v * (this.dim ?? 1), this.ac.currentTime, .03); }
  /** 0..1 loudness of what is audible now, low end weighted: drives the dial lamp. */
  level() { if (!this.analyser || this.status !== 'playing') return 0; if (iOS) { const t = TRACK[this.cur.id]; return t ? (t.loud[Math.floor(this.time * 4)] || 0) / 130 : 0; } this.analyser.getByteFrequencyData(this.bins); let s = 0; for (let i = 1; i < 26; i++) s += this.bins[i]; return s / 25 / 255; }

  get time() { return this.pending ?? this.cur.el.currentTime ?? 0; }

  assign(d, id) { if (d.blob) { URL.revokeObjectURL(d.blob); d.blob = null; } d.id = id; d.el.src = audioUrl(id); d.el.load(); }
  // A server without byte ranges cannot seek: swap to the whole file in memory.
  async ranges(d) {
    const id = d.id, s = d.el.seekable, ok = s.length && s.end(s.length - 1) > 2;
    if (!ok && !d.blob && id) {
      try { const b = await this.bytes(id); if (d.id !== id) return; const at = d === this.cur ? this.time : 0; d.blob = URL.createObjectURL(b); d.el.src = d.blob; d.el.load(); if (d === this.cur) { this.pending = at; if (this.wanted) this.start(); } } catch { if (d === this.cur) this.fail(); }
      return;
    }
    if (d === this.cur && this.pending != null) { d.el.currentTime = this.pending; this.pending = null; }
  }
  async bytes(id) { const r = await fetch(audioUrl(id)); if (!r.ok) throw new Error(r.status); return r.blob(); }

  load(id, pos = 0, play = false) {
    this.disarm(); this.token++;
    const other = this.decks[1 - this.cur.n], old = this.cur;
    if (old.id !== id || this.status === 'failed') { if (other.id === id && other.el.readyState > 0 && !other.el.error) { old.el.pause(); this.cur = other; } else { old.el.pause(); this.assign(this.cur, id); } }
    this.wanted = play; this.seek(pos); this.status = 'paused';
    play ? this.start() : (this.set('ready'));
  }
  seek(pos) { const d = this.cur, dur = TRACK[d.id]?.dur ?? 0; pos = Math.max(0, Math.min(pos, dur - .05)); if (d.el.readyState > 0 && d.el.seekable.length && d.el.seekable.end(0) > 2) { this.pending = null; d.el.currentTime = pos; } else this.pending = pos; this.disarm(); this.say('time'); }
  start() {
    this.wanted = true; this.wake(); const d = this.cur, tk = ++this.token; if (!d.id) return;
    if (d.gain) { const g = d.gain.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.min(g.value, .2), t); g.linearRampToValueAtTime(1, t + .05); }
    if (this.status !== 'playing') this.set('loading');
    clearTimeout(this.slow); this.slow = setTimeout(() => { if (this.token === tk && this.status === 'loading' && d.el.readyState < 2) this.fail(); }, 12000);
    d.el.play().catch((e) => { if (this.token !== tk || this.cur !== d) return; if (e.name === 'NotAllowedError') { this.wanted = false; this.set('paused'); this.say('blocked'); } else if (e.name !== 'AbortError') this.fail(); });
  }
  pause() {
    this.wanted = false; const d = this.cur, tk = ++this.token; this.disarm(); this.set('paused');
    if (!d.gain) { d.el.pause(); return; }
    const g = d.gain.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .06);
    setTimeout(() => { if (this.token === tk) d.el.pause(); }, 70);
  }
  /** Keep the following piece ready on the other deck. */
  preload(id) { const o = this.decks[1 - this.cur.n]; if (id && o.id !== id && id !== this.cur.id) { o.el.pause(); this.assign(o, id); } }
  arm() { const left = (TRACK[this.cur.id]?.dur ?? 0) - this.cur.el.currentTime; if (this.edge || left > 1.1 || this.status !== 'playing') return; this.edge = setTimeout(() => { this.edge = null; if (this.status === 'playing') this.say('ended'); }, Math.max(0, left * 1000 - 30)); }
  disarm() { clearTimeout(this.edge); this.edge = null; }

  // ---- tuning voice ----
  async buffer(id) {
    if (this.buffers.has(id)) { const b = this.buffers.get(id); this.buffers.delete(id); this.buffers.set(id, b); return b; }
    const job = this.bytes(id).then((b) => b.arrayBuffer()).then((a) => this.ac.decodeAudioData(a)).then((b) => { job.ready = b; return b; }); job.catch(() => this.buffers.delete(id));
    this.buffers.set(id, job); if (this.buffers.size > 3) this.buffers.delete(this.buffers.keys().next().value); return job;
  }
  buildTuner() {
    const ac = this.ac, n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = y * .82 + (Math.random() * 2 - 1) * .18; d[i] = y * (1 + .5 * Math.sin(i / 3100)); }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .7; this.hissF = f;
    this.hiss = ac.createGain(); this.hiss.gain.value = 0; s.connect(f).connect(this.hiss).connect(this.master); s.start();
    this.grains = ac.createGain(); this.grains.connect(this.analyser);
  }
  beginTune() { this.tuning = true; this.resumeAfter = this.wanted; this.disarm(); this.token++; this.cur.el.pause(); this.wake(); this.nextGrain = 0; }
  /** id is null between stations. speed is in seconds of music per second. */
  tune(id, pos, speed, clarity) {
    const ac = this.ac; if (!ac || !state.tuneSound) return; const t = ac.currentTime, v = Math.abs(speed), move = Math.min(1, v / 3);
    this.hiss.gain.setTargetAtTime((1 - clarity) * .5 * Math.max(.25, move) + clarity * .02 * move, t, .03); this.hissF.frequency.setTargetAtTime(1000 + Math.min(2600, v * 26), t, .05);
    if (!id || move < .02) return; const job = this.buffer(id).catch(() => {}), b = this.buffers.get(id)?.ready; if (!b) return void job;
    while (this.nextGrain < t + .07) { const at = Math.max(t, this.nextGrain), g = ac.createGain(), s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = .82 + Math.min(.75, v / 70); const L = .11, peak = clarity * move * .8; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + L / 2); g.gain.linearRampToValueAtTime(0, at + L); s.connect(g).connect(this.grains); s.start(at, Math.max(0, Math.min(b.duration - .2, pos + (Math.random() - .5) * .03)), L * 1.6); s.stop(at + L); this.nextGrain = at + L / 2; }
  }
  detent(big) { const ac = this.ac; navigator.vibrate?.(big ? 14 : 7); if (!ac || !state.tuneSound) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(big ? 190 : 900, t); o.frequency.exponentialRampToValueAtTime(big ? 70 : 420, t + .03); g.gain.setValueAtTime(big ? .22 : .07, t); g.gain.exponentialRampToValueAtTime(.0001, t + (big ? .07 : .025)); o.connect(g).connect(this.master); o.start(t); o.stop(t + .08); }
  endTune() { this.tuning = false; if (this.hiss) this.hiss.gain.setTargetAtTime(0, this.ac.currentTime, .04); return this.resumeAfter; }
}
