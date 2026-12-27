// Everything a person can choose. Order matters: index positions are written into share links.
export const COLORS = [
  ['Chalk', '#f1f2ee'], ['Lane grey', '#a4afb5'], ['Cinder', '#262a2f'], ['Cobalt', '#1f47b4'],
  ['Sky', '#9fcbe3'], ['Tartan', '#c63d24'], ['Marigold', '#f3a712'], ['Infield', '#2c7a50'],
].map(([name, hex]) => ({ name, hex }));
export const ZONES = [
  { id: 'upper', name: 'Upper', parts: ['knit', 'tongue'], finishes: ['Knit', 'Mesh', 'Ripstop'], price: [0, 0, 10], view: 'side' },
  { id: 'overlay', name: 'Overlays', parts: ['stay', 'toe', 'eyelets'], finishes: ['Suede', 'Nubuck', 'Film'], price: [0, 0, 0], view: 'front' },
  { id: 'clip', name: 'Heel clip', parts: ['clip', 'mark'], finishes: ['Clear', 'Frosted', 'Solid'], price: [0, 0, 0], view: 'rear' },
  { id: 'laces', name: 'Laces', parts: ['lace', 'thread', 'tab'], finishes: ['Flat', 'Waxed', 'Reflective'], price: [0, 0, 5], view: 'top' },
  { id: 'foam', name: 'Foam', parts: ['foamTop', 'foamLow'], finishes: ['Soft', 'Medium', 'Firm'], price: [0, 0, 0], view: 'side' },
  { id: 'plate', name: 'Plate', parts: ['plate'], finishes: ['Carbon', 'Glass', 'Nylon'], price: [0, -20, -45], view: 'low' },
  { id: 'outsole', name: 'Outsole', parts: ['outsole', 'lugs'], finishes: ['Blown', 'Gum', 'Clear'], price: [0, 0, 0], view: 'sole' },
];
export const BASE = 245;
// Foam behaviour. depth in mm under full press, k and c drive the spring you feel when it lets go.
export const FOAMS = [
  { name: 'Soft', density: 95, depth: 10, k: 260, c: 9, weight: 201 },
  { name: 'Medium', density: 130, depth: 7, k: 480, c: 15, weight: 214 },
  { name: 'Firm', density: 175, depth: 4, k: 900, c: 34, weight: 231 },
];
export const SIZES = [['38', 1], ['39', 1], ['40', 0], ['41', 1], ['42', 1], ['43', 1], ['44', 0], ['45', 1], ['46', 1], ['47', 0]].map(([eu, ok]) => ({ eu, ok: !!ok }));
// [finish, colour] per zone
export const KITS = [
  { name: 'Heats', fit: [[0, 0], [0, 3], [0, 5], [0, 0], [0, 0], [0, 2], [0, 2]] },
  { name: 'Semi', fit: [[1, 4], [1, 0], [1, 6], [0, 2], [1, 0], [0, 2], [1, 6]] },
  { name: 'Final', fit: [[0, 6], [2, 2], [2, 2], [2, 0], [0, 0], [0, 5], [0, 5]] },
  { name: 'Rain day', fit: [[2, 2], [2, 7], [0, 0], [1, 6], [2, 1], [1, 0], [2, 1]] },
];
export const clone = (fit) => fit.map((z) => [...z]);
export const encode = (fit) => fit.map((z) => z.join('')).join('');
export function decode(s) {
  if (!/^[0-9]{14}$/.test(s || '')) return null;
  const fit = ZONES.map((_, i) => [+s[i * 2], +s[i * 2 + 1]]);
  return fit.every(([f, c]) => f < 3 && c < COLORS.length) ? fit : null;
}
export const priceOf = (fit) => fit.reduce((s, [f], i) => s + ZONES[i].price[f], BASE);
