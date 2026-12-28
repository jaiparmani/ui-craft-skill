export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = {}, fmt = (dp) => nf[dp] ??= new Intl.NumberFormat('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const num = (x, dp = 0) => { const s = fmt(dp).format(Math.abs(x)); return (x < 0 && /[1-9]/.test(s) ? '−' : '') + s; };
export const pct = (x, dp = 1) => (Number.isFinite(x) ? num(x * 100, dp) + '%' : 'n/a');
export const spct = (x, dp = 1) => { const s = pct(x, dp); return x > 0 && /[1-9]/.test(s) ? '+' + s : s; };
export const SYM = { EUR: '€', USD: '$', GBP: '£', JPY: '¥' };
export const CNAME = { EUR: 'Euro', USD: 'US dollar', GBP: 'Pound sterling', JPY: 'Japanese yen' };
export const money = (x, c) => (x < 0 ? '−' : '') + SYM[c] + fmt(0).format(Math.abs(Math.round(x)));
export const smoney = (x, c) => (Math.round(x) > 0 ? '+' : '') + money(x, c);
export const short = (x, c) => { const a = Math.abs(x), s = a >= 1e9 ? num(a / 1e9, 2) + 'bn' : a >= 1e6 ? num(a / 1e6, 2) + 'm' : a >= 1e4 ? num(a / 1e3, 0) + 'k' : num(a, 0); return (x < 0 ? '−' : '') + SYM[c] + s; };
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (iso) => `${+iso.slice(8)} ${M[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
export const mon = (iso) => `${M[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
export const store = {
  get(k, d) { try { const v = localStorage.getItem('atlas.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('atlas.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
let liveT; export const say = (t) => { clearTimeout(liveT); liveT = setTimeout(() => { $('#live').textContent = t; }, 180); };
export function toast(msg, label, fn) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<span>${esc(msg)}</span>`;
  let t, held = 0; const close = () => { clearTimeout(t); el.remove(); }, arm = () => { clearTimeout(t); if (!held) t = setTimeout(close, 9000); };
  const b = (txt, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = txt; x.onclick = () => { close(); f?.(); }; el.append(x); };
  if (label) b(label, fn); b('Close');
  for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) { el.addEventListener(on, () => { held++; arm(); }); el.addEventListener(off, () => { held = Math.max(0, held - 1); arm(); }); }
  $('#toasts').replaceChildren(el); arm();
}
// loss is depth (blue, then ruled lines), gain is land (buff, then stipple)
const STEPS = { shock: [.01, .05, .1, .2, .35], ret: [.02, .1, .25, .5, .8] };
export function shade(v, mode) {
  if (mode === 'risk') { const k = v < .5 ? 0 : v < .9 ? 1 : v < 1.2 ? 2 : v < 1.6 ? 3 : v < 2 ? 4 : 5; return k ? 'l' + k : 'z'; }
  const s = STEPS[mode], a = Math.abs(v); let k = 0; for (const x of s) if (a >= x) k++;
  if (!k) return 'z'; return v < 0 ? 'l' + k : 'g' + Math.min(3, k);
}
export const LEGEND = {
  shock: [['g2', 'Gains'], ['z', 'Under 1%'], ['l1', '1'], ['l2', '5'], ['l3', '10'], ['l4', '20'], ['l5', 'over 35% fall']],
  ret: [['g3', '+25% or more'], ['g2', '+10'], ['g1', '+2'], ['z', '0'], ['l1', '−2'], ['l2', '−10'], ['l3', '−25% or less']],
  risk: [['z', 'Under half'], ['l1', '0.5'], ['l2', '0.9'], ['l3', '1.2'], ['l4', '1.6'], ['l5', 'over 2 times its weight']],
};
export const hatch = (k) => ({ l4: 'h1', l5: 'h2', g2: 'dots', g3: 'dots' })[k];
