// The light: one object the user drags. Its height sets day, dusk or night for everything.
const hex = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const K = [ // altitude, then colours for each keyframe
  { a: -.72, uPaperA: '#071a1c', uPaperB: '#0f2f30', uSea: '#08211f', uInkSky: '#2f7a70', uInkFar: '#3d8f82', uInkMid: '#2c6f68', uInkNear: '#1a4a48', uInkSea: '#3f9a8a', uSunC: '#ffcf8a', uGlow: '#c98a4a', light: '#ffd29a', sky: '#5f9c92', ground: '#04100f', k: .75, shadow: .75, caustic: .5 },
  { a: -.16, uPaperA: '#1a2a3a', uPaperB: '#7a4650', uSea: '#1b2f3a', uInkSky: '#d98a6a', uInkFar: '#e0a07e', uInkMid: '#8a4a52', uInkNear: '#3a2434', uInkSea: '#e39a72', uSunC: '#ff9a5a', uGlow: '#ff8a55', light: '#ffb27a', sky: '#c9808a', ground: '#140d16', k: .95, shadow: .8, caustic: .7 },
  { a: .12, uPaperA: '#f0c9a0', uPaperB: '#f7dcb0', uSea: '#eec79c', uInkSky: '#a8493a', uInkFar: '#b4573f', uInkMid: '#8a3340', uInkNear: '#5a2038', uInkSea: '#7a2c40', uSunC: '#d8341f', uGlow: '#ffd08a', light: '#ffe0b0', sky: '#fff0d8', ground: '#6a3a36', k: 1.15, shadow: .85, caustic: .8 },
  { a: .5, uPaperA: '#cfe0d6', uPaperB: '#f1ecd6', uSea: '#d6e4d8', uInkSky: '#2a6b6a', uInkFar: '#3f7f73', uInkMid: '#1f5f57', uInkNear: '#143f3f', uInkSea: '#17585c', uSunC: '#e2472b', uGlow: '#fbeec4', light: '#fff4dc', sky: '#ffffff', ground: '#3f5a55', k: 1.2, shadow: .8, caustic: .75 },
  { a: 1, uPaperA: '#dbe9e2', uPaperB: '#f4f1e2', uSea: '#dcebe2', uInkSky: '#2f7472', uInkFar: '#4a8a7c', uInkMid: '#266a60', uInkNear: '#184a48', uInkSea: '#1a6064', uSunC: '#ea5a30', uGlow: '#fff6d8', light: '#fffaf0', sky: '#ffffff', ground: '#4a6660', k: 1.25, shadow: .75, caustic: .75 },
];
const KEYS = Object.keys(K[0]).filter((k) => typeof K[0][k] === 'string');
for (const f of K) for (const k of KEYS) f[k] = hex(f[k]);
const mix = (a, b, t) => a + (b - a) * t;

export function mood(alt) {
  let i = 0; while (i < K.length - 2 && alt > K[i + 1].a) i++;
  const A = K[i], B = K[i + 1], t = Math.min(1, Math.max(0, (alt - A.a) / (B.a - A.a))), out = {};
  for (const k of KEYS) out[k] = A[k].map((v, j) => mix(v, B[k][j], t));
  for (const k of ['k', 'shadow', 'caustic']) out[k] = mix(A[k], B[k], t);
  return out;
}
export function describe(alt) { return alt > .7 ? 'High sun' : alt > .3 ? 'Day' : alt > .03 ? 'Low sun' : alt > -.12 ? 'On the horizon' : alt > -.45 ? 'Dusk' : 'Night'; }
