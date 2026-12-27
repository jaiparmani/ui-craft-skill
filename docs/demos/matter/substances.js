// Four invented substances. Temperatures are kelvin, but the solver works in "reduced" units:
// 0 = coldest, 1 = melting point, 2 = boiling point, 3 = ionisation, 4 = hottest.
export const K_MIN = 100, K_MAX = 10000;

export const SUBSTANCES = [
  {
    id: 'ostrel', name: 'Ostrel', note: 'Runs like water. Freezes in six-sided branches.',
    melt: 390, boil: 1150, ionise: 4200,
    kind: 0, fold: 6, aniso: 0.03, mobility: [1, 1], latent: 1.05, growth: 0.9, nucleate: 1, annealing: 0.5,
    flip: 0.965, visc: 0, drag: 0.25, cohesion: 300, spacing: 1.3, ripple: 0.985, arms: 5,
    gamma: [620, 420], flowOrder: 0.35, tint: [0.16, 0.05, 0.035], metal: 0,
    ink: [0.20, 0.13, 0.42], halo: [0.78, 0.36, 0.52], vapour: [0.10, 0.045, 0.03],
  },
  {
    id: 'kessin', name: 'Kessin', note: 'A heavy metal. Beads up, then sets in square steps.',
    melt: 620, boil: 2600, ionise: 5200,
    kind: 1, fold: 4, aniso: 0, mobility: [0.42, 1], latent: 0.55, growth: 0.8, nucleate: 0.45, annealing: 0.3,
    flip: 0.985, visc: 0, drag: 0.12, cohesion: 1050, spacing: 1.7, ripple: 0.992, arms: 3,
    gamma: [260, 900], flowOrder: 0, tint: [0.5, 0.5, 0.5], metal: 1,
    ink: [0.10, 0.20, 0.24], halo: [0.40, 0.62, 0.60], vapour: [0.13, 0.12, 0.10],
  },
  {
    id: 'ambrel', name: 'Ambrel', note: 'Thick as syrup. Grows slow round fans, colours when stirred.',
    melt: 330, boil: 1700, ionise: 4800,
    kind: 2, fold: 1, aniso: 0, mobility: [1, 1], latent: 0.12, growth: 0.42, nucleate: 0.6, annealing: 0,
    flip: 0.2, visc: 10, drag: 2.2, cohesion: 170, spacing: 1.5, ripple: 0.86, arms: 4,
    gamma: [330, 210], flowOrder: 2.6, tint: [0.05, 0.22, 0.62], metal: 0,
    ink: [0.36, 0.12, 0.05], halo: [0.90, 0.58, 0.22], vapour: [0.03, 0.08, 0.17],
  },
  {
    id: 'sylphe', name: 'Sylphe', note: 'Barely holds together. Shoots needles, boils early.',
    melt: 240, boil: 520, ionise: 3000,
    kind: 3, fold: 2, aniso: 0, mobility: [0.07, 1], latent: 0.3, growth: 1, nucleate: 1.5, annealing: 0,
    flip: 0.98, visc: 0, drag: 0.1, cohesion: 90, spacing: 1.5, ripple: 0.98, arms: 8,
    gamma: [820, 420], flowOrder: 0.6, tint: [0.10, 0.03, 0.09], metal: 0,
    ink: [0.09, 0.27, 0.20], halo: [0.46, 0.74, 0.50], vapour: [0.075, 0.03, 0.07],
  },
];

const L = Math.log;
export const kToPos = (k) => L(k / K_MIN) / L(K_MAX / K_MIN);
export const posToK = (p) => K_MIN * Math.exp(p * L(K_MAX / K_MIN));
const stops = (s) => [K_MIN, s.melt, s.boil, s.ionise, K_MAX];
export function kToReduced(k, s) {
  const t = stops(s); let i = 0;
  while (i < 3 && k > t[i + 1]) i++;
  return i + L(k / t[i]) / L(t[i + 1] / t[i]);
}
export function reducedToK(r, s) {
  const t = stops(s), i = Math.max(0, Math.min(3, Math.floor(r)));
  return t[i] * Math.exp((r - i) * L(t[i + 1] / t[i]));
}
