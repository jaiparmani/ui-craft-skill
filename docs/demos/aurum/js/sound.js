// Quiet, synthesised, off until asked for.
let ctx, out, noise;
export const sound = { on: false };
export function enable(v) {
  sound.on = v; if (!v || ctx) { ctx?.[v ? 'resume' : 'suspend'](); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.004));
  } catch { sound.on = false; }
}
export function click(freq = 3200, gain = 0.5, ring = 0.018) {
  if (!sound.on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), h = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2.5; g.gain.value = gain; s.connect(f).connect(g).connect(out); s.start(t);
  o.frequency.value = freq * 1.9; h.gain.setValueAtTime(gain * 0.12, t); h.gain.exponentialRampToValueAtTime(0.0001, t + ring); o.connect(h).connect(out); o.start(t); o.stop(t + ring + 0.01);
}
