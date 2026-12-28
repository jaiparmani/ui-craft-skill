// Where the watch is at each chapter. Every value is a function of scroll, so the story runs backwards as well as forwards.
import { clamp, lerp } from './geo.js';
const D = Math.PI / 180;
// yaw, pitch, roll in degrees; x, y = screen position of the focus point (-1..1); size = screen units per centimetre;
// f = focus point on the watch; e = layers apart; m = movement alone; s = strap slid off; lift = height above the mat
const wide = [
  { yaw: -16, pitch: -30, roll: -32, x: 0.42, y: 0.05, size: 0.205, f: [0, 0, 0], e: 0, m: 0, s: 0, lift: 0 },
  { yaw: 58, pitch: -20, roll: 14, x: 0.42, y: -0.02, size: 0.262, f: [0.35, 0, -0.1], e: 0, m: 0, s: 0, lift: 0.5 },
  { yaw: -10, pitch: -40, roll: -10, x: 0.80, y: 0.0, size: 0.43, f: [0, -0.30, 0], e: 0, m: 0, s: 0, lift: 0.35 },
  { yaw: -60, pitch: 14, roll: 0, x: 0.0, y: -0.04, size: 0.112, f: [0, 0, 0], e: 1, m: 0, s: 1, lift: 1 },
  { yaw: -188, pitch: -20, roll: 6, x: 0.385, y: 0.02, size: 0.236, f: [0.30, 0, -0.25], e: 0, m: 1, s: 1, lift: 0.3 },
  { yaw: -338, pitch: -14, roll: 20, x: 0.32, y: 0.0, size: 0.235, f: [0, 0, 0], e: 0, m: 0, s: 0, lift: 0.25 },
  { yaw: -360, pitch: -8, roll: 0, x: 0.36, y: 0.02, size: 0.205, f: [0, 0, 0], e: 0, m: 0, s: 0, lift: 0 },
];
const tall = [
  { yaw: -14, pitch: -22, roll: -34, x: 0.10, y: -0.36, size: 0.245, f: [0, 0, 0], e: 0, m: 0, s: 0, lift: 0 },
  { yaw: 54, pitch: -16, roll: 16, x: 0.02, y: 0.24, size: 0.262, f: [0.3, 0, 0], e: 0, m: 0, s: 1, lift: 0.5 },
  { yaw: -14, pitch: -36, roll: -10, x: 0.0, y: 0.26, size: 0.40, f: [0, -0.26, 0], e: 0, m: 0, s: 1, lift: 0.35 },
  { yaw: 0, pitch: -62, roll: 0, x: -0.22, y: -0.10, size: 0.145, f: [0, 0, 0], e: 1, m: 0, s: 1, lift: 1 },
  { yaw: -186, pitch: -14, roll: 0, x: 0.10, y: 0.46, size: 0.218, f: [0.30, 0, -0.25], e: 0, m: 1, s: 1, lift: 0.3 },
  { yaw: -340, pitch: -14, roll: 16, x: 0, y: 0.20, size: 0.235, f: [0, 0, 0], e: 0, m: 0, s: 0, lift: 0.25 },
  { yaw: -360, pitch: -8, roll: 0, x: -0.03, y: 0.50, size: 0.172, f: [0, 0, 0], e: 0, m: 0, s: 0, lift: 0 },
];
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10), span = (a, b, t) => ease(clamp((t - a) / (b - a)));
// Per-chapter timing: which part of the journey each value uses. Keeps the parts clear of each other and of the camera.
const timing = { 0: { s: [0.05, 0.75] }, 2: { e: [0.30, 1], s: [0.0, 0.55] }, 3: { m: [0, 0.62], e: [0.10, 0.72], yaw: [0.30, 1], pitch: [0.2, 1], size: [0.12, 0.86], x: [0.1, 0.9] }, 4: { m: [0.34, 1], s: [0.62, 1], yaw: [0, 0.82], e: [0, 1] } };

export function pose(t, tallness, drift = 0) {
  const set = tallness ? tall : wide, i = Math.min(set.length - 2, Math.floor(t)), u = t - i, a = set[i], b = set[i + 1], tm = timing[i] || {};
  const v = (k) => lerp(a[k], b[k], span(...(tm[k] || [0, 1]), u)), w = span(...(tm.size || [0, 1]), u);
  return { yaw: (v('yaw') + drift) * D, pitch: v('pitch') * D, roll: v('roll') * D, x: v('x'), y: v('y'), size: Math.exp(lerp(Math.log(a.size), Math.log(b.size), w)), f: a.f.map((q, k) => lerp(q, b.f[k], w)), e: v('e'), m: v('m'), s: v('s'), lift: v('lift') };
}

// Distance of each layer along the axis when fully apart, front to back.
export const STACK = { crystal: 5.7, bezel: 4.35, hands: 3.0, dial: 1.85, plate: 0.55, train: -0.65, balance: -1.7, bridges: -2.6, case: -4.1, back: -5.6 };
export const APART = { crystal: 1, bezel: 1, hands: 1, dial: 1, case: -1, back: -1 };
export const RADIUS = { crystal: 1.69, bezel: 1.96, hands: 1.2, dial: 1.62, plate: 1.5, train: 1.15, balance: 0.47, bridges: 1.45, case: 1.92, back: 1.73 };
