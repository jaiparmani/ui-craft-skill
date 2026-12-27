import { defaultPlan, sampleHistory } from './data.js';
const KEY = 'pulse.v1';

export let saving = true;
function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function probe() { try { localStorage.setItem('pulse.probe', '1'); localStorage.removeItem('pulse.probe'); return true; } catch { return false; } }

export function fresh(sample = true) {
  const plan = defaultPlan();
  return { v: 1, unit: 'kg', sound: false, vib: true, awake: true, wall: 'auto', light: false, plan, history: sample ? sampleHistory(plan) : [], sample, active: null, lift: 'squat' };
}
saving = probe();
const old = read();
export const S = old?.v === 1 && old.plan ? { ...fresh(false), ...old } : fresh(true);

const failed = new Set();
export const onFail = (f) => failed.add(f);
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); if (!saving) { saving = true; } }
  catch { if (saving) { saving = false; failed.forEach((f) => f()); } }
}

// Undo keeps whole snapshots of the data (not preferences). Small, and impossible to get half right.
const stack = [];
const pick = () => JSON.stringify({ plan: S.plan, history: S.history, active: S.active, sample: S.sample });
export function checkpoint(label) { stack.push({ label, data: pick() }); if (stack.length > 30) stack.shift(); }
export function undo() {
  const u = stack.pop();
  if (!u) return null;
  Object.assign(S, JSON.parse(u.data)); save();
  return u.label;
}
export const canUndo = () => stack.length > 0;
