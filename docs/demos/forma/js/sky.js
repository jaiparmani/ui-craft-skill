// Sun position from latitude, day and hour, and a single-scattering sky (Nishita) baked into a small equirect texture.
export function sun(lat, day, hour, north = 0) {
  const r = Math.PI / 180, dec = 23.44 * r * Math.sin(2 * Math.PI * (day - 81) / 365), H = (hour - 12) * 15 * r, f = lat * r;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(f) - Math.cos(dec) * Math.cos(H) * Math.sin(f)); // clockwise from north
  const a = az + north; return { alt, az, dir: [Math.sin(a) * Math.cos(alt), Math.sin(alt), -Math.cos(a) * Math.cos(alt)] };
}
const Rg = 6360e3, Rt = 6420e3, bR = [5.8e-6, 13.5e-6, 33.1e-6], bO = [0.65e-6, 1.88e-6, 0.085e-6];
const hit = (y, m, r) => { const b = y * m, d = b * b - y * y + r * r; return d < 0 ? -1 : -b + Math.sqrt(d); };
function depth(r0, mu, haze) { // optical depth to the top of the atmosphere from radius r0 along cos(zenith)=mu
  const L = hit(r0, mu, Rt), n = 10, ds = L / n; let R = 0, Mi = 0;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) * ds, h = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * mu) - Rg; if (h < 0) return null; R += Math.exp(-h / 7994) * ds; Mi += Math.exp(-h / 1200) * ds; }
  return bR.map((b, k) => (b + bO[k]) * R + 21e-6 * 1.1 * haze * Mi);
}
// haze: 1 clear, 3+ milky. cloud: 0..1 overcast. Returns linear radiance, sun irradiance colour.
export function bakeSky(dir, { haze = 1, cloud = 0, w = 192, h = 96 } = {}) {
  const data = new Float32Array(w * h * 4), E = 21, r0 = Rg + 60;
  const direct = (() => { const o = dir[1] > -0.02 ? depth(r0, Math.max(dir[1], 0.012), haze) : null; const f = Math.min(1, Math.max(0, (dir[1] + 0.01) / 0.03)); return o ? o.map((q) => E * Math.exp(-q) * f * (1 - cloud * 0.97)) : [0, 0, 0]; })();
  let amb = [0, 0, 0], aw = 0;
  for (let j = 0; j < h; j++) {
    const v = (j + 0.5) / h, el = (v * v) * Math.PI / 2 + 0.0015; // upper dome only, denser near the horizon
    for (let i = 0; i < w; i++) {
      const a = (i + 0.5) / w * 2 * Math.PI, d = [Math.sin(a) * Math.cos(el), Math.sin(el), -Math.cos(a) * Math.cos(el)];
      const L = hit(r0, d[1], Rt), n = 14, ds = L / n, mu = d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]; let oR = 0, oM = 0; const sR = [0, 0, 0], sM = [0, 0, 0];
      for (let s = 0; s < n; s++) {
        const t0 = (s / n) ** 2 * L, t1 = ((s + 1) / n) ** 2 * L, dt = t1 - t0, t = (t0 + t1) / 2, r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * d[1]), ht = r - Rg, hr = Math.exp(-ht / 7994) * dt, hm = Math.exp(-ht / 1200) * dt; oR += hr; oM += hm;
        const sm = (r0 * dir[1] + t * mu) / r, o = depth(r, sm, haze); if (!o) continue;
        for (let k = 0; k < 3; k++) { const tr = Math.exp(-((bR[k] + bO[k]) * oR + 23e-6 * haze * oM + o[k])); sR[k] += tr * hr; sM[k] += tr * hm; }
      }
      const pr = 3 / (16 * Math.PI) * (1 + mu * mu), g = 0.76, pm = 3 / (8 * Math.PI) * ((1 - g * g) * (1 + mu * mu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)), q = (j * w + i) * 4;
      for (let k = 0; k < 3; k++) { data[q + k] = E * (sR[k] * bR[k] * pr * 1.55 + sM[k] * 21e-6 * haze * Math.min(pm, 1.6)); amb[k] += data[q + k] * Math.sin(el) * Math.cos(el) * v; }
      aw += Math.sin(el) * Math.cos(el) * v; data[q + 3] = 1;
    }
  }
  amb = amb.map((q) => q / aw); const g = (amb[0] * 0.3 + amb[1] * 0.5 + amb[2] * 0.2) + (dir[1] > 0 ? 0.9 * dir[1] : 0) + 0.004;
  if (cloud) for (let j = 0; j < h; j++) { const z = Math.sin(((j + 0.5) / h) ** 2 * Math.PI / 2); for (let i = 0; i < w; i++) { const q = (j * w + i) * 4, L = g * (1 + 2 * z) / 3 * 1.35; [0.98, 1, 1.05].forEach((t, k) => { data[q + k] += (L * t - data[q + k]) * cloud; }); } }
  return { data, w, h, sun: direct, ambient: amb };
}
