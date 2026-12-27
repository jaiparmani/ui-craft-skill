import { $, $$, clamp, h, reduced, say, store, svg } from './util.js';

export function scale({ label, min, max, step, value, ticks = 21, text = String, oninput }) {
  const s = svg('svg', { preserveAspectRatio: 'none', viewBox: `0 0 ${ticks - 1} 10`, 'aria-hidden': 'true' });
  for (let i = 0; i < ticks; i++) s.append(svg('line', { x1: i, x2: i, y1: i % 5 ? 5 : 1.5, y2: 10, 'vector-effect': 'non-scaling-stroke' }));
  const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label }), mark = h('i'), el = h('span', { class: 'scale' }, s, mark, input);
  const paint = () => { mark.style.setProperty('--v', (input.value - min) / (max - min)); input.setAttribute('aria-valuetext', text(+input.value)); };
  input.addEventListener('input', () => { paint(); oninput(+input.value); }); paint();
  return { el, input, set(v) { if (document.activeElement !== input || +input.value !== v) input.value = v; paint(); } };
}

// ------------------------------------------------------------------ Bench: the glass controls itself
export const GLASS0 = { ior: 1.52, disp: .03, frost: 12, depth: 1, round: 0 };
export function bench(desk) {
  const S = desk.state, two = (v) => v.toFixed(2);
  const defs = [
    ['Index', 'ior', 1, 2.42, .01, two], ['Dispersion', 'disp', 0, .12, .002, (v) => v.toFixed(3)], ['Frost', 'frost', 3, 30, 1, (v) => v + ' px'], ['Thickness', 'depth', .3, 2.2, .05, (v) => Math.round(v * 16) + ' mm'], ['Edge', 'round', 0, 1, .05, (v) => (v < .2 ? 'Cut' : v > .8 ? 'Rolled' : 'Eased')],
  ];
  const rows = {}, facts = h('div');
  const row = (key, label, min, max, step, text, get, set) => { const out = h('output', { text: text(get()) }); const sc = scale({ label, min, max, step, value: get(), text, oninput(v) { set(v); out.textContent = text(v); } }); rows[key] = () => { sc.set(get()); out.textContent = text(get()); }; facts.append(h('div', { class: 'fact' }, h('span', { text: label }), sc.el, out)); };
  for (const [label, k, a, b, st, t] of defs) row(k, label, a, b, st, t, () => S.glass[k], (v) => { S.glass[k] = v; desk.glassChanged(); presets(); });
  row('sx', 'Sun across', 0, 1, .01, (v) => Math.round(v * 100) + '%', () => S.sun.x, (v) => desk.setSun(v, S.sun.alt));
  row('sa', 'Sun height', -1, 1, .01, (v) => Math.round(v * 90) + '°', () => S.sun.alt, (v) => desk.setSun(S.sun.x, v));
  row('solid', 'Solidity', 0, 1, .01, (v) => (v < .15 ? 'Clear' : v > .85 ? 'Solid' : Math.round(v * 100) + '%'), () => S.solid, (v) => desk.setSolid(v));
  const kinds = [['Water', 1.33, .012], ['Crown', 1.52, .03], ['Flint', 1.72, .06], ['Diamond', 2.42, .088]];
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Kind of glass' }, kinds.map(([n, i, d]) => h('button', { type: 'button', 'data-ior': i, text: n, onclick() { S.glass.ior = i; S.glass.disp = d; desk.glassChanged(); sync(); say(`${n}, index ${i}`); } })));
  const presets = () => $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(b.dataset.ior - S.glass.ior) < .006)));
  const sync = () => { for (const k in rows) rows[k](); presets(); };
  const stat = h('span', { 'data-quiet': true, text: 'Measuring' });
  presets(); desk.on('sun', () => { rows.sx(); rows.sa(); }); desk.on('solid', () => rows.solid()); desk.on('stat', (t) => { if (stat.textContent !== t) stat.textContent = t; });
  return { title: 'Bench', min: [330, 440], size: [380, 640], status: () => (kinds.find((k) => Math.abs(k[1] - S.glass.ior) < .006)?.[0] || 'Index') + ' ' + two(S.glass.ior),
    nodes: [h('div', { class: 'clear', 'data-clear': true }, h('div', { class: 'lens', 'data-bead': 'lens' })), h('div', { class: 'body' }, seg, facts, h('div', { class: 'foot' }, stat, h('button', { class: 'btn', type: 'button', text: 'Reset glass', onclick() { Object.assign(S.glass, GLASS0); desk.glassChanged(); desk.setSolid(.3); sync(); say('Glass reset'); } })))] };
}

// ------------------------------------------------------------------ Notes
export function notes(desk) {
  let list = store.get('notes', [{ id: 1, text: 'Shopping\nLemons\nPutty\nA longer ladder' }, { id: 2, text: 'Window measurements\nKitchen 1180 by 940\nLanding 610 by 1320\nAsk about the cracked one' }]), cur = store.get('note', 1);
  const ul = h('ul', { class: 'list' }), area = h('textarea', { 'aria-label': 'Note text', placeholder: 'Write something', spellcheck: 'false' });
  const title = (n) => n.text.split('\n')[0].trim() || 'New note', save = () => { store.set('notes', list); store.set('note', cur); desk.emit('status'); };
  const draw = () => { ul.replaceChildren(...list.map((n) => h('li', {}, h('button', { type: 'button', 'aria-current': String(n.id === cur), text: title(n), onclick() { pick(n.id); } })))); const n = list.find((x) => x.id === cur); area.disabled = !n; if (area.value !== (n?.text || '')) area.value = n?.text || ''; };
  const pick = (id) => { cur = id; store.set('note', cur); draw(); };
  const add = () => { cur = Date.now(); list.unshift({ id: cur, text: '' }); save(); draw(); area.focus(); };
  const remove = () => { const i = list.findIndex((n) => n.id === cur); if (i < 0) return; const [gone] = list.splice(i, 1); cur = (list[i] || list[i - 1])?.id; save(); draw(); desk.toast(`Deleted ${title(gone)}`, 'Undo', () => { list.splice(i, 0, gone); cur = gone.id; save(); draw(); say('Note restored'); }); };
  area.addEventListener('input', () => { const n = list.find((x) => x.id === cur); if (!n) return; n.text = area.value; save(); const b = $('[aria-current=true]', ul); if (b) b.textContent = title(n); });
  draw();
  return { title: 'Notes', min: [360, 280], size: [500, 350], status: () => list.length + (list.length === 1 ? ' note' : ' notes'), find: () => list.map((n) => ({ name: title(n), kind: 'Note', text: n.text, run() { desk.open('notes'); pick(n.id); } })),
    nodes: [h('div', { class: 'body' }, h('div', { class: 'side' }, h('button', { class: 'btn', type: 'button', id: 'new-note', text: 'New note', onclick: add }), ul), h('div', { class: 'sheet' }, area, h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', id: 'del-note', text: 'Delete', onclick: remove }))))] };
}

// ------------------------------------------------------------------ Sums
export function calc(src) {
  const t = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').match(/\d*\.?\d+(?:e[+-]?\d+)?|\d+\.|[-+*/()%]/g) || []; let i = 0;
  const atom = () => { const k = t[i++]; if (k === '-') return -atom(); if (k === '+') return atom(); let v; if (k === '(') { v = sum(); if (t[i] === ')') i++; } else { v = parseFloat(k); if (Number.isNaN(v)) throw 0; } while (t[i] === '%') { v /= 100; i++; } return v; };
  const prod = () => { let v = atom(); while (t[i] === '*' || t[i] === '/' || t[i] === '(') { const o = t[i]; if (o !== '(') i++; const b = atom(); v = o === '/' ? v / b : v * b; } return v; };
  const sum = () => { let v = prod(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + prod() : v - prod(); return v; };
  const v = sum(); if (i < t.length) throw 0; return v;
}
export const fmt = (v) => (Number.isFinite(v) ? String(+v.toPrecision(12)).replace('-', '−') : null);
export function sums(desk) {
  let cur = store.get('sum', ''), last = store.get('sumlast', null), fresh = false;
  const now = h('bdi'), past = h('button', { type: 'button', class: 'past', onclick() { cur = last.v; fresh = false; draw(); } }), out = h('output', { class: 'now', 'aria-label': 'Result' }, now);
  const draw = (note) => { now.textContent = cur || '0'; out.style.fontSize = cur.length > 13 ? '26px' : ''; past.textContent = note || (last ? `${last.q} = ${last.v}` : 'Type or press'); past.disabled = !last; store.set('sum', cur); store.set('sumlast', last); desk.emit('status'); };
  const press = (k) => {
    if (k === '=') {
      let v; try { v = fmt(calc(cur)); } catch { say('Unfinished sum'); draw('Unfinished sum'); return; }
      fresh = true; if (v == null) { cur = ''; say('Cannot divide by zero'); draw('Cannot divide by zero'); return; }
      last = { q: cur, v }; cur = v; say(v); draw(); return;
    }
    if (k === 'C') cur = ''; else if (k === '⌫') cur = fresh ? '' : cur.slice(0, -1);
    else { if (fresh && /[\d.(]/.test(k)) cur = ''; if (/[×÷+)]/.test(k) && !cur) return; if (/[×÷+]/.test(k)) cur = cur.replace(/[×÷+−]+$/, ''); cur = (cur + k).slice(0, 40); }
    fresh = false; draw();
  };
  const names = { C: 'Clear', '⌫': 'Delete last', '÷': 'divide', '×': 'times', '−': 'minus', '+': 'plus', '=': 'equals', '(': 'open bracket', ')': 'close bracket', '.': 'point' };
  const wide = { 7: 1, 8: 2, 9: 3, '÷': 4, C: 5, 4: 6, 5: 7, 6: 8, '×': 9, '(': 10, 1: 11, 2: 12, 3: 13, '−': 14, ')': 15, 0: 16, '.': 17, '⌫': 18, '+': 19, '=': 20 };
  const btn = {}; const grid = h('div', { class: 'keys-g clear', 'data-clear': true }, [...'C()÷789×456−123+0.⌫='].map((k) => (btn[k] = h('button', { type: 'button', class: 'key' + (/[=÷×−+]/.test(k) ? ' eq' : ''), 'data-bead': 'key', style: `--o:${wide[k]}`, 'aria-label': names[k] || k, onclick: () => press(k) }, h('span', { class: 'e', text: k })))));
  draw();
  const map = { '*': '×', x: '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Delete: 'C', c: 'C', ',': '.' };
  return { title: 'Sums', min: [280, 420], size: [310, 470], status: () => (last ? '= ' + last.v : 'Ready'), nodes: [h('div', { class: 'body' }, h('div', { class: 'read' }, past, out), grid)],
    key(e) { const k = map[e.key] || e.key; if (!btn[k] || (e.key === 'Enter' && e.target.closest('button') && !e.target.closest('.grip'))) return false; press(k); desk.tap(btn[k]); return true; } };
}

// ------------------------------------------------------------------ Clock
export function clock(desk) {
  let T = store.get('timer', { dur: 300, left: 300, end: 0 }), iv = 0;
  const C = (f) => { const a = f * Math.PI * 2 - Math.PI / 2; return [100 + Math.cos(a) * 88, 100 + Math.sin(a) * 88]; };
  const face = svg('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' });
  for (let i = 0; i < 60; i++) { const a = i / 30 * Math.PI, big = i % 5 === 0, r = big ? 70 : 74; face.append(svg('line', { class: big ? 't1' : 't0', x1: 100 + Math.sin(a) * r, y1: 100 - Math.cos(a) * r, x2: 100 + Math.sin(a) * 79, y2: 100 - Math.cos(a) * 79 })); }
  const arc = svg('path', { class: 'arc' }), knob = svg('circle', { class: 'knob', r: 8 }), mk = (c, l, t = 0) => svg('path', { class: c, d: `M100 ${100 + t}V${100 - l}`, fill: 'none' });
  const hh = mk('hh', 38), mm = mk('mm', 60), ss = mk('ss', 66, 14); face.append(arc, knob, hh, mm); if (!reduced()) face.append(ss); face.append(svg('circle', { class: 'knob', cx: 100, cy: 100, r: 4 }));
  const left = h('p', { class: 'left' }), go = h('button', { class: 'btn', type: 'button', id: 'timer-go' }), dial = h('div', { class: 'dial', 'data-bead': 'dial', role: 'slider', tabindex: 0, 'aria-label': 'Timer, turn to set minutes', 'aria-valuemin': 0, 'aria-valuemax': 60 }, h('div', { class: 'e' }, face));
  const rest = () => (T.end ? Math.max(0, (T.end - Date.now()) / 1000) : T.left), mmss = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
  function draw() {
    const s = rest(), f = clamp(s / 3600, 0, .9999), [x, y] = C(f), d = new Date(), M = d.getMinutes() + d.getSeconds() / 60;
    arc.setAttribute('d', f ? `M100 12A88 88 0 ${f > .5 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}` : 'M100 12'); knob.setAttribute('cx', x); knob.setAttribute('cy', y);
    hh.setAttribute('transform', `rotate(${(d.getHours() % 12 + M / 60) * 30} 100 100)`); mm.setAttribute('transform', `rotate(${Math.floor(M * 6)} 100 100)`); ss.setAttribute('transform', `rotate(${d.getSeconds() * 6} 100 100)`);
    left.textContent = mmss(s); go.textContent = T.end ? 'Pause' : 'Start'; go.disabled = s <= 0; dial.setAttribute('aria-valuenow', Math.round(s / 60)); dial.setAttribute('aria-valuetext', mmss(s) + (T.end ? ' left, running' : ' set')); desk.emit('status');
    if (T.end && s <= 0) { T = { dur: T.dur, left: T.dur, end: 0 }; store.set('timer', T); chime(); desk.ripple(.5, 5); desk.toast('Timer finished', 'Open clock', () => desk.open('clock')); draw(); }
  }
  const set = (s) => { s = clamp(s, 0, 3600); T = T.end && s ? { dur: s, left: s, end: Date.now() + s * 1000 } : { dur: s, left: s, end: 0 }; store.set('timer', T); draw(); };
  const run = () => { clearInterval(iv); if (!document.hidden) { draw(); iv = setInterval(draw, reduced() && !T.end ? 15000 : 1000); } };
  go.onclick = () => { T = T.end ? { ...T, left: rest(), end: 0 } : { ...T, end: Date.now() + T.left * 1000 }; store.set('timer', T); run(); say(T.end ? 'Timer started' : 'Timer paused'); };
  const angle = (e) => { const r = dial.getBoundingClientRect(); return (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) / Math.PI / 2 + 1) % 1; };
  dial.addEventListener('pointerdown', (e) => {
    dial.setPointerCapture(e.pointerId); let last = angle(e), tot = rest() / 3600; const near = Math.abs(((last - tot + 1.5) % 1) - .5) < .06;
    if (!near) { tot = last; set(Math.round(tot * 60) * 60); } let was = Math.round(tot * 60);
    const mv = (ev) => { const a = angle(ev); let d = a - last; if (d > .5) d--; if (d < -.5) d++; last = a; tot = clamp(tot + d, 0, 1); const m = Math.round(tot * 60); if (m !== was) { was = m; navigator.vibrate?.(6); set(m * 60); } };
    const up = () => { dial.removeEventListener('pointermove', mv); say(mmss(rest()) + ' set'); }; dial.addEventListener('pointermove', mv); dial.addEventListener('pointerup', up, { once: true }); dial.addEventListener('pointercancel', up, { once: true });
  });
  dial.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) set((Math.round(rest() / 60) + d) * 60); else if (e.key === 'Home') set(0); else if (e.key === 'End') set(3600); else return; e.preventDefault(); e.stopPropagation(); });
  run(); document.addEventListener('visibilitychange', run);
  const bump = (n) => h('button', { class: 'btn', type: 'button', text: `+${n}`, 'aria-label': `+${n} ${n === 1 ? 'minute' : 'minutes'}`, onclick: () => set(rest() + n * 60) });
  return { title: 'Clock', min: [290, 350], size: [330, 410], status: () => (T.end ? mmss(rest()) + ' left' : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    nodes: [h('div', { class: 'body' }, h('div', { class: 'clear', 'data-clear': true }, dial), left, h('div', { class: 'row' }, go, bump(1), bump(5), h('button', { class: 'btn', type: 'button', text: 'Clear', onclick: () => { T.end = 0; set(0); } })))] };
}

// ------------------------------------------------------------------ Armonica
let ac, bus; function audio() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); bus = ac.createGain(); bus.gain.value = .5; const len = Math.round(ac.sampleRate * 2.2), ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } const v = ac.createConvolver(); v.buffer = ir; const w = ac.createGain(); w.gain.value = .35; bus.connect(ac.destination); bus.connect(v).connect(w).connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
function tone(f) { // a rubbed rim: slow bloom, almost pure, with a slight beat
  const a = audio(); if (!a) return () => {}; const t = a.currentTime, g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.26, t + .07); g.gain.exponentialRampToValueAtTime(.15, t + .9); g.connect(bus);
  const os = [[1, 1], [1.003, .5], [2.01, .16], [4.1, .035]].map(([m, v]) => { const o = a.createOscillator(), q = a.createGain(); o.frequency.value = f * m; q.gain.value = v; o.connect(q).connect(g); o.start(t); return o; });
  return () => { const n = a.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, .28); os.forEach((o) => o.stop(n + 2)); };
}
const chime = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => { const off = tone(f); setTimeout(off, 260); }, i * 190));
export function armonica(desk) {
  const N = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], names = ['Low C', 'D', 'E', 'F', 'G', 'A', 'B', 'High C'], F = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25], K = 'asdfghjk', on = {}, ptr = new Map();
  let tape = store.get('tape', []), rec = 0, timers = [], playing = false;
  const down = (i, who) => { if (on[i]) return; on[i] = tone(F[i]); el[i].classList.add('down'); desk.press(el[i], 1); desk.ripple((i + .5) / 8, 2.6); if (rec && who !== 'tape') tape.push([performance.now() - rec, i, 1]); };
  const up = (i, who) => { if (!on[i]) return; on[i](); on[i] = null; el[i].classList.remove('down'); desk.press(el[i], 0); if (rec && who !== 'tape') tape.push([performance.now() - rec, i, 0]); };
  const el = N.map((n, i) => h('button', { type: 'button', class: 'bar-g', style: `--i:${i}`, 'data-bead': 'bar', 'data-i': i, 'aria-label': `${names[i]}, key ${K[i].toUpperCase()}` }, h('span', { class: 'e', text: n })));
  const bars = h('div', { class: 'bars clear', 'data-clear': true }, el);
  const at = (e) => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.bar-g'); return b ? +b.dataset.i : -1; };
  bars.addEventListener('pointerdown', (e) => { const i = at(e); if (i < 0) return; bars.setPointerCapture(e.pointerId); ptr.set(e.pointerId, i); down(i); });
  bars.addEventListener('pointermove', (e) => { if (!ptr.has(e.pointerId)) return; const i = at(e), was = ptr.get(e.pointerId); if (i !== was) { if (was >= 0) up(was); if (i >= 0) down(i); ptr.set(e.pointerId, i); } });
  const off = (e) => { const i = ptr.get(e.pointerId); if (i >= 0) up(i); ptr.delete(e.pointerId); }; bars.addEventListener('pointerup', off); bars.addEventListener('pointercancel', off);
  el.forEach((b, i) => b.addEventListener('click', (e) => { if (e.detail === 0) { down(i); setTimeout(() => up(i), 420); } }));
  addEventListener('keyup', (e) => { const i = K.indexOf(e.key.toLowerCase()); if (i >= 0) up(i); }); addEventListener('blur', () => N.forEach((_, i) => up(i)));
  const stop = () => { timers.forEach(clearTimeout); timers = []; N.forEach((_, i) => up(i, 'tape')); playing = false; draw(); };
  const play = () => { if (playing) { stop(); return; } playing = true; draw(); const end = tape.at(-1)[0] + 500; const once = () => { timers = tape.map(([t, i, d]) => setTimeout(() => (d ? down : up)(i, 'tape'), t)); timers.push(setTimeout(once, end)); }; once(); say('Playing your loop'); };
  const rb = h('button', { class: 'btn', type: 'button', id: 'rec', onclick() {
    if (rec) { N.forEach((_, i) => up(i)); rec = 0; if (tape.length) { const t0 = tape[0][0]; tape = tape.map(([t, i, d]) => [Math.round(t - t0), i, d]); } store.set('tape', tape); say(tape.length ? 'Recording kept' : 'Nothing recorded'); } else { if (playing) stop(); tape = []; rec = performance.now(); say('Recording'); } draw(); } });
  const pb = h('button', { class: 'btn', type: 'button', id: 'loop', onclick: play }), hint = h('span', { text: 'Rub the bars, or A to K' });
  const draw = () => { rb.textContent = rec ? 'Stop' : 'Record'; rb.setAttribute('aria-pressed', String(!!rec)); pb.textContent = playing ? 'Stop loop' : 'Play loop'; pb.disabled = !tape.length || !!rec; pb.setAttribute('aria-pressed', String(playing)); desk.emit('status'); }; draw();
  return { title: 'Armonica', min: [360, 290], size: [540, 330], status: () => (playing ? 'Playing' : tape.length ? 'Loop kept' : '8 bars'), nodes: [h('div', { class: 'body' }, bars, h('div', { class: 'row' }, rb, pb, hint))], onfold: () => playing && stop(),
    key(e) { const i = K.indexOf(e.key.toLowerCase()); if (i < 0) return false; if (!e.repeat) down(i); return true; } };
}

export function guide(desk) {
  const body = $('#plain'); body.classList.remove('etch'); $('noscript', body)?.remove();
  const sw = h('button', { type: 'button', class: 'btn', onclick() { desk.state.keys = !desk.state.keys; desk.save(); lab(); say(sw.textContent); } }); const lab = () => { sw.textContent = desk.state.keys ? 'Single keys are on' : 'Single keys are off'; sw.setAttribute('aria-pressed', String(desk.state.keys)); }; lab();
  return { title: 'Guide', min: [320, 300], size: [480, 560], status: () => 'Panes and keys', nodes: [h('div', { class: 'body', tabindex: 0, role: 'region', 'aria-label': 'Guide text' }, h('div', { class: 'row switch' }, sw, h('button', { type: 'button', class: 'btn', text: 'Tidy panes', onclick: () => desk.tidy() })), body)] };
}
