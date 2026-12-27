// The room takes its colour from the sleeve. Colours are measured from the artwork, then
// moved in lightness until every pair meets its contrast target. Nothing is hand-picked.
const lin = (v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const gam = (v) => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
function toLab([r, g, b]) {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function raw([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
// Reduce chroma, never clip channels: clipping would shift the hue and the measured contrast.
function rgb(lab) { let k = 1, c; do { c = raw([lab[0], lab[1] * k, lab[2] * k]); k -= .04; } while (k > 0 && c.some((v) => v < -.0005 || v > 1.0005)); return c.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))))); }
const lum = (c) => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const at = (lab, L, c = 1) => [L, lab[1] * c, lab[2] * c];
const chroma = (l) => Math.hypot(l[1], l[2]);

/** Move lightness away from the backgrounds until all of them reach the target ratio. */
function reach(lab, bgs, ratio, dir) {
  let L = lab[0];
  for (let i = 0; i < 200; i++) { const c = rgb(at(lab, L)); if (bgs.every((b) => contrast(c, b) >= ratio)) return c; L += dir * .006; if (L > 1 || L < 0) break; }
  return dir > 0 ? [255, 255, 255] : [0, 0, 0];
}

function clusters(img) {
  const n = 44, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data, px = []; for (let i = 0; i < d.length; i += 4) px.push(toLab([d[i], d[i + 1], d[i + 2]]));
  const dist = (a, b) => (a[0] - b[0]) ** 2 + 2 * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  const seeds = [px[0]]; while (seeds.length < 7) seeds.push(px.reduce((best, p) => { const v = Math.min(...seeds.map((s) => dist(p, s))); return v > best[1] ? [p, v] : best; }, [px[0], -1])[0]);
  let cs = seeds.map((s) => ({ lab: s, n: 0 }));
  for (let k = 0; k < 9; k++) { const sum = cs.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0, bd = 9; cs.forEach((q, i) => { const v = dist(p, q.lab); if (v < bd) { bd = v; b = i; } }); const s = sum[b]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; } cs = cs.map((q, i) => sum[i][3] ? { lab: sum[i].slice(0, 3).map((v) => v / sum[i][3]), n: sum[i][3] / px.length } : { ...q, n: 0 }); }
  return cs.filter((q) => q.n > .003);
}

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
export function themeFrom(img) {
  const cs = clusters(img), ground0 = cs.reduce((a, b) => b.n > a.n ? b : a).lab, dark = ground0[0] < .58;
  // Keep the ground out of the middle greys where no text colour can pass.
  const gl = dark ? Math.min(ground0[0], .4) : Math.max(ground0[0], .76), ground = rgb(at(ground0, gl)), panel = rgb(at(ground0, gl + (dark ? .045 : .045))), edge = rgb(at(ground0, gl - .055));
  const bgs = [ground, panel, edge], dir = dark ? 1 : -1;
  const accent0 = cs.map((c) => ({ ...c, s: chroma(c.lab) * Math.min(1, .62 + 3 * c.n) * Math.min(1, 3 * Math.hypot(c.lab[0] - ground0[0], c.lab[1] - ground0[1], c.lab[2] - ground0[2])) })).reduce((a, b) => b.s > a.s ? b : a).lab;
  const deep = cs.reduce((a, b) => b.lab[0] < a.lab[0] ? b : a).lab, pale = cs.reduce((a, b) => b.lab[0] > a.lab[0] ? b : a).lab;
  const ink0 = dark ? pale : deep, ink = reach(ink0, bgs, 8, dir), ink2 = reach(at(ink0, gl + dir * .2, .7), bgs, 4.9, dir);
  const accent = reach(accent0, bgs, 3.1, dir), accentText = reach(accent0, bgs, 4.6, dir), onAccent = contrast(rgb(at(deep, .18)), accent) >= 4.6 ? rgb(at(deep, .18)) : reach(at(pale, .9), [accent], 4.6, 1);
  const safeAccent = contrast(onAccent, accent) >= 4.5 ? accent : accentText;
  const glass = rgb(at(deep, .2, .8)), lamp = reach(at(accent0, Math.max(.68, accent0[0])), [glass], 6, 1), glassInk = reach(at(pale, .93, .8), [glass], 11, 1), glassInk2 = reach(at(pale, .66, .7), [glass], 5, 1);
  return { ground, panel, edge, ink, ink2, accent: safeAccent, 'accent-text': accentText, 'on-accent': onAccent, glass, lamp, 'glass-ink': glassInk, 'glass-ink2': glassInk2, scheme: dark ? 'dark' : 'light' };
}
/** Ratios the theme promises; the test suite reads this. */
export const audit = (t) => ({ ink: Math.min(contrast(t.ink, t.ground), contrast(t.ink, t.panel), contrast(t.ink, t.edge)), ink2: Math.min(contrast(t.ink2, t.ground), contrast(t.ink2, t.panel), contrast(t.ink2, t.edge)), accent: contrast(t.accent, t.ground), accentText: contrast(t['accent-text'], t.ground), onAccent: contrast(t['on-accent'], t.accent), lamp: contrast(t.lamp, t.glass), glassInk: contrast(t['glass-ink'], t.glass), glassInk2: contrast(t['glass-ink2'], t.glass) });

export const themes = {};
export async function loadTheme(release, src) {
  if (themes[release.id]) return themes[release.id];
  const img = new Image(); img.src = src; await img.decode();
  return themes[release.id] = themeFrom(img);
}
export const cssVars = (t) => Object.entries(t).map(([k, v]) => k === 'scheme' ? `color-scheme:${v}` : `--${k}:${hex(v)}`).join(';');
