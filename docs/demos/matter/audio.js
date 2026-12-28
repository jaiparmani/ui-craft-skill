// Everything heard is synthesised. Solid: struck glass. Liquid: low moving water. Gas: breath. Plasma: mains hum and crackle.
export class Sound {
  constructor() { this.on = false; }
  async start() {
    if (!this.ctx) this.build();
    await this.ctx.resume(); this.on = true; this.master.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.25);
  }
  stop() { if (!this.ctx) return; this.on = false; this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12); clearTimeout(this.t); this.t = setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 700); }
  hush(h) { if (this.ctx && this.on) h ? this.ctx.suspend() : this.ctx.resume(); }
  build() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = c.createGain(); this.master.gain.value = 0;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; this.master.connect(lim).connect(c.destination);
    const len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.25 + b * 2.2; }
    const noise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.master); s.start(); return { fl, g }; };
    this.water = noise('lowpass', 260, 2.5); this.breath = noise('bandpass', 900, 0.7);
    this.hum = c.createGain(); this.hum.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; this.hum.connect(lp).connect(this.master);
    for (const [f, a] of [[50, 0.5], [100.4, 0.35], [150, 0.16], [299, 0.07]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = a; o.connect(g).connect(this.hum); o.start(); }
    this.last = 0;
  }
  ping(f, a, len = 0.9) {
    if (!this.on) return; const c = this.ctx, t = c.currentTime;
    for (const [m, k] of [[1, 1], [2.76, 0.4], [5.4, 0.18]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * k, t + 0.004); g.gain.exponentialRampToValueAtTime(1e-4, t + len / m); o.connect(g).connect(this.master); o.start(t); o.stop(t + len); }
  }
  // Called about ten times a second with what the instrument reads.
  map({ solid, gas, ion, energy, growing, stir, fold }) {
    if (!this.on) return; const t = this.ctx.currentTime, liq = Math.max(0, 1 - solid - gas), e = Math.min(1, energy / 90);
    this.water.g.gain.setTargetAtTime(liq * (0.02 + 0.5 * e), t, 0.12); this.water.fl.frequency.setTargetAtTime(170 + 900 * e, t, 0.15);
    this.breath.g.gain.setTargetAtTime(gas * (1 - ion) * (0.08 + 0.2 * e), t, 0.3); this.breath.fl.frequency.setTargetAtTime(500 + 900 * e + 500 * stir, t, 0.3);
    this.hum.gain.setTargetAtTime(ion * (0.11 + 0.1 * stir), t, 0.1);
    const scale = [0, 2, 5, 7, 9, 12, 14, 17], root = 520 * (1 + fold * 0.06);
    if (growing > 0.002 && Math.random() < Math.min(0.85, growing * 40)) this.ping(root * 2 ** (scale[Math.random() * 8 | 0] / 12 + (Math.random() < 0.3 ? 1 : 0)), 0.035 + 0.05 * Math.random());
    if (gas > 0.03 && gas < 0.9 && Math.random() < 0.5) this.ping(140 + Math.random() * 260, 0.05, 0.12);
    if (ion > 0.3 && Math.random() < 0.6) this.ping(1800 + Math.random() * 3200, 0.02 * ion, 0.04);
  }
}
