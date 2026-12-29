import { ZONES, COLORS, FOAMS, SIZES, KITS, clone, encode, decode, priceOf } from './shoe/data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement; root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const KEY = 'velocity.v1', money = (n) => '$' + n.toLocaleString('en-US');
let stage = null;

// ---------- state ----------
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const fromHash = () => { const q = new URLSearchParams(location.hash.slice(1)); return { fit: decode(q.get('fit')), size: SIZES.find((s) => s.eu === q.get('size') && s.ok)?.eu }; };
const saved = load(), shared = fromHash();
const S = {
  fit: shared.fit || decode(saved.fit) || clone(KITS[0].fit), size: shared.size || (SIZES.some((s) => s.eu === saved.size && s.ok) ? saved.size : '42'), lane: 0,
  bag: Array.isArray(saved.bag) ? saved.bag.filter((b) => decode(b.fit) && SIZES.some((s) => s.eu === b.size) && b.qty > 0).map((b) => ({ fit: b.fit, size: b.size, qty: Math.min(9, b.qty | 0) })) : [],
  past: [], future: [],
};
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ fit: encode(S.fit), size: S.size, bag: S.bag })); } catch { /* private mode: the page still works */ }
  history.replaceState(null, '', `#fit=${encode(S.fit)}&size=${S.size}`);
}
const snap = () => ({ fit: clone(S.fit), size: S.size });
function commit(change, { say, zone = -1 } = {}) {
  const before = snap(); change(); if (encode(before.fit) === encode(S.fit) && before.size === S.size) return;
  S.past.push(before); if (S.past.length > 60) S.past.shift(); S.future = []; paint(); save(); if (zone >= 0) stage?.pulse(zone); if (say) announce(say);
}
function travel(from, to, word) { if (!from.length) return; to.push(snap()); Object.assign(S, from.pop()); paint(); save(); announce(word); }

// ---------- small helpers ----------
let toastT = 0; const toast = $('#toast');
function announce(text, undo) {
  const b = $('button', toast); $('span', toast).textContent = text; b.hidden = !undo; b.onclick = () => { undo?.(); toast.classList.remove('on'); };
  const host = $('#bag').open ? $('#bag') : document.body; if (toast.parentElement !== host) host.append(toast);
  toast.classList.toggle('quiet', !undo && !/copied|added|link|limit/i.test(text)); toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), undo ? 7000 : 2200);
}
const vars = (fit) => fit.map(([, c], i) => `--z${i}:${COLORS[c].hex}`).join(';');
const thumb = (fit) => { const d = $('#spaceA .still').cloneNode(true); d.style.cssText = vars(fit); return d; };

// ---------- build controls ----------
KITS.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.kit = i; b.append(thumb(k.fit), Object.assign(document.createElement('span'), { textContent: k.name })); b.onclick = () => commit(() => { S.fit = clone(k.fit); }, { say: `${k.name} setup` }); $('#kits').append(b); });
for (const s of SIZES) {
  const o = new Option(s.ok ? s.eu : `${s.eu} sold out`, s.eu); o.disabled = !s.ok; $('#size').append(o);
  const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="sz" value="${s.eu}"${s.ok ? '' : ' disabled'}><span>${s.eu}${s.ok ? '' : '<small>Sold out</small>'}</span>`; $('#sizeGrid').append(l);
}
$('#size').onchange = (e) => commit(() => { S.size = e.target.value; });
$('#sizeGrid').onchange = (e) => commit(() => { S.size = e.target.value; });
function openLane(i, view = true) {
  S.lane = i; $$('.lane').forEach((b, k) => { b.setAttribute('aria-expanded', k === i); $('#opts' + k).hidden = k !== i; });
  stage?.pulse(i); if (view && stage) stage.view(ZONES[i].view);
}
$$('.lane').forEach((b) => { b.onclick = () => openLane(+b.dataset.i); });
$('.lanes').addEventListener('keydown', (e) => { // arrows walk the lanes, as on a list
  const b = e.target.closest('.lane'); if (!b || !['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); const n = (+b.dataset.i + (/Down|Right/.test(e.key) ? 1 : 6)) % 7; $('#lane' + n).focus(); openLane(n);
});
$('.lanes').addEventListener('change', (e) => { const i = +e.target.name.slice(1), k = e.target.name[0] === 'f' ? 0 : 1, v = +e.target.value; commit(() => { S.fit = clone(S.fit); S.fit[i][k] = v; }, { zone: i, say: `${ZONES[i].name}: ${k ? COLORS[v].name : ZONES[i].finishes[v]}` }); });
$('#dens').onchange = (e) => commit(() => { S.fit = clone(S.fit); S.fit[4][0] = +e.target.value; }, { say: `${FOAMS[+e.target.value].name} foam` });
$('#undo').onclick = () => travel(S.past, S.future, 'Undone'); $('#redo').onclick = () => travel(S.future, S.past, 'Redone');
addEventListener('keydown', (e) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || $('#bag').open) return; e.preventDefault(); e.shiftKey ? travel(S.future, S.past, 'Redone') : travel(S.past, S.future, 'Undone'); });
$('#share').onclick = async () => { save(); try { await navigator.clipboard.writeText(location.href); announce('Link copied'); } catch { announce('Copy the link from the address bar'); } };
addEventListener('hashchange', () => { const h = fromHash(); if (h.fit) commit(() => { S.fit = h.fit; if (h.size) S.size = h.size; }); });

function paint() {
  root.style.cssText = vars(S.fit); stage?.setFit(S.fit);
  S.fit.forEach(([f, c], i) => { const b = $('#lane' + i); $('.lf', b).textContent = `${ZONES[i].finishes[f]}, ${COLORS[c].name.toLowerCase()}`; $('#opts' + i).dataset.t = `${ZONES[i].name}: ${ZONES[i].finishes[f].toLowerCase()}, ${COLORS[c].name.toLowerCase()}`; $('i', b).style.background = COLORS[c].hex; b.removeAttribute('aria-label'); $(`[name=f${i}][value="${f}"]`).checked = true; $(`[name=c${i}][value="${c}"]`).checked = true; });
  const foam = FOAMS[S.fit[4][0]], plate = ZONES[5].finishes[S.fit[5][0]], up = ZONES[0].finishes[S.fit[0][0]];
  $(`[name=dens][value="${S.fit[4][0]}"]`).checked = true; $('#size').value = S.size; $(`[name=sz][value="${S.size}"]`).checked = true;
  $('#price').textContent = $('#price2').textContent = money(priceOf(S.fit)); $('#bibNum').textContent = S.size;
  const kit = KITS.findIndex((k) => encode(k.fit) === encode(S.fit)); $$('#kits button').forEach((b, i) => b.setAttribute('aria-pressed', i === kit));
  $('#bibFit').textContent = kit >= 0 ? `${KITS[kit].name} setup, ${foam.name.toLowerCase()} foam, ${plate.toLowerCase()} plate` : `${up} upper, ${foam.name.toLowerCase()} foam, ${plate.toLowerCase()} plate`;
  const w = foam.weight + [0, 5, 2][S.fit[5][0]] + [0, -4, 3][S.fit[0][0]]; $$('[data-weight]').forEach((e) => { e.textContent = w; });
  $$('[data-foam-depth]').forEach((e) => { e.textContent = foam.depth + ' mm'; }); $$('[data-foam-name]').forEach((e) => { e.textContent = foam.name.toLowerCase(); }); $$('.step [data-plate-name]').forEach((e) => { e.textContent = plate.toLowerCase(); }); $('.layers [data-plate-name]').textContent = plate; $('[data-upper-name]').textContent = up;
  $('#undo').disabled = !S.past.length; $('#redo').disabled = !S.future.length; drawForce(); sync();
}

// ---------- bag ----------
const bag = $('#bag');
$$('[data-add]').forEach((b) => { b.onclick = () => {
  const fit = encode(S.fit), had = S.bag.find((x) => x.fit === fit && x.size === S.size); if (had && had.qty >= 9) return announce('Nine pairs is the limit');
  had ? had.qty++ : S.bag.unshift({ fit, size: S.size, qty: 1 }); save(); drawBag(); announce(`Size ${S.size} added to bag`);
  if (!reduce.matches) $('#openBag').animate([{ transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
}; });
function drawBag() {
  const list = $('#bagList'), n = S.bag.reduce((s, b) => s + b.qty, 0); list.replaceChildren(); $('#bagCount').textContent = n; $('#openBag').setAttribute('aria-label', `Bag ${n} ${n === 1 ? 'pair' : 'pairs'}`); $('#bagEmpty').hidden = !!n; $('.bagfoot').hidden = !n;
  $('#subtotal').textContent = money(S.bag.reduce((s, b) => s + b.qty * priceOf(decode(b.fit)), 0));
  S.bag.forEach((b, i) => {
    const fit = decode(b.fit), li = document.createElement('li'), name = `size ${b.size}`; li.innerHTML = `<p class="n"><span class="vh">Size EU </span>${b.size}</p><div class="pic"></div><p class="d">${ZONES[0].finishes[fit[0][0]]} upper, ${FOAMS[fit[4][0]].name.toLowerCase()} foam<b>${money(priceOf(fit) * b.qty)}</b></p><div class="q" role="group" aria-label="Quantity, ${name}"><button type="button" aria-label="One fewer"${b.qty < 2 ? ' disabled' : ''}>&minus;</button><output>${b.qty}</output><button type="button" aria-label="One more"${b.qty > 8 ? ' disabled' : ''}>+</button></div><button class="rm" type="button" aria-label="Remove ${name}">Remove</button>`;
    $('.pic', li).append(thumb(fit)); const [less, more] = $$('.q button', li), set = (d) => { b.qty += d; save(); drawBag(); const q = $$('.q button', $$('#bagList li')[i]); (q[d > 0 ? 1 : 0].disabled ? q[d > 0 ? 0 : 1] : q[d > 0 ? 1 : 0]).focus(); };
    less.onclick = () => set(-1); more.onclick = () => set(1);
    $('.rm', li).onclick = () => { S.bag.splice(i, 1); save(); drawBag(); ($('#bagList .rm') || $('#closeBag')).focus(); announce(`Removed ${name}`, () => { S.bag.splice(i, 0, b); save(); drawBag(); }); };
    list.append(li);
  });
}
$('#openBag').onclick = () => bag.showModal(); $('#closeBag').onclick = () => bag.close(); bag.onclick = (e) => { if (e.target === bag) bag.close(); }; bag.onclose = () => { if (toast.parentElement === bag) document.body.append(toast); };

// ---------- the story: scroll position is time ----------
const secs = ['build', 'step', 'layers', 'press', 'entry'].map((id) => $('#' + id)); let M = [], vw = 0, vh = 0;
const GROUND = ['#b23a26', '#e9ecea', '#f3a712', '#1d3f9e', '#b23a26'];
// load on the foam through the step, 0..1: a short landing peak, then the long push
const loadAt = (ms) => 0.55 * Math.exp(-(((ms - 30) / 15) ** 2)) + 1.0 * Math.exp(-(((ms - 88) / 36) ** 2)) * (1 - ss(120, 178, ms)) * ss(0, 30, ms);
function drawForce() { const d = FOAMS[S.fit[4][0]].depth / 10, p = Array.from({ length: 91 }, (_, i) => [i * 20, 296 - loadAt(i * 2) * 250 * (0.55 + 0.45 * d)].map((v) => v.toFixed(1)).join(' ')).join('L'); $('#force .line').setAttribute('d', 'M' + p); $('#force .area').setAttribute('d', `M0 300L${p}L1800 300Z`); }
function measure() {
  vw = root.clientWidth; vh = $('#stage').clientHeight || innerHeight;
  M = secs.map((e) => { const r = e.getBoundingClientRect(), top = r.top + scrollY; return { top, end: Math.max(top, top + r.height - vh) }; });
  boxes = [rel('#spaceA', 0), rel('#spaceE', 4)]; gaps = [gap('.head', '#splits', 0.62), gap('.layers h2', '#stack', 1), gap('.press h2', '#dens', 1)]; stage?.resize(vw, vh); sync();
}
let boxes = [], gaps = [];
// phones: the shoe takes the free band between the heading and the controls, whatever their height turns out to be
const gap = (a, b, k) => { const p = $(a).closest('.pin').getBoundingClientRect().top, y = $(a).getBoundingClientRect().bottom - p, e = $(b).getBoundingClientRect().top - p; return { y: y + 8, h: Math.max(90, (e - y) * k - 16) }; };
const band = (i, x, w) => ({ x: vw * x, w: vw * w, ...gaps[i] });
const wide = () => vw >= 900, land = () => vh < 520 && vw > 560;
const rel = (id, i) => { const r = $(id).getBoundingClientRect(); return { x: r.left, y: r.top + scrollY - M[i].top, w: r.width, h: r.height }; };
function poseOf(i, p) {
  const box = (x, y, w, h) => ({ x: vw * x, y: vh * y, w: vw * w, h: vh * h }), base = { a: 0, D: 1000, explode: 0, load: 0, loadX: 40, roll: 0, floor: 0, shadow: 1, zoom: 1 };
  if (i === 0) return { ...base, a: 1, D: 860, yaw: -34, pitch: 14, ...boxes[0], W: 335, H: 185, cy: 66, floor: 1 };
  if (i === 1) {
    if (reduce.matches) p = Math.round(p * 3.6) / 3.6; const ms = p * 180, f = FOAMS[S.fit[4][0]].depth;
    return { ...base, yaw: 0, pitch: 5, ...(land() ? box(0.4, 0.14, 0.56, 0.5) : wide() ? box(0.35, 0.17, 0.63, 0.46) : band(0, 0.02, 0.96)), W: 325, H: 190, cy: 74, load: loadAt(ms) * f * 1.15, loadX: lerp(38, 225, ss(20, 130, ms)), roll: 15 * (1 - ss(0, 42, ms)) - 25 * ss(105, 180, ms) };
  }
  if (i === 2) { const ex = ss(0, 0.2, p); return { ...base, yaw: -38, pitch: 15, ...(land() ? box(0.45, 0.1, 0.52, 0.85) : wide() ? box(0.44, 0.12, 0.52, 0.8) : band(1, 0.03, 0.94)), W: 320, H: lerp(200, 400, ex), cy: 66 + ex * 104, explode: ex }; }
  if (i === 3) return { ...base, yaw: 13, pitch: 7, ...(land() ? box(0.5, 0.12, 0.56, 0.6) : wide() ? box(0.36, 0.16, 0.66, 0.52) : band(2, -0.01, 1.12)), W: 262, H: 150, cy: 58 };
  return { ...base, yaw: 37, pitch: 17, ...boxes[1], W: 330, H: 190, cy: 66, floor: 1 };
}
const mixHex = (a, b, t) => '#' + [1, 3, 5].map((k) => Math.round(lerp(parseInt(a.slice(k, k + 2), 16), parseInt(b.slice(k, k + 2), 16), t)).toString(16).padStart(2, '0')).join('');
let at = { i: 0, p: 0 };
function sync() {
  if (!M.length) return; const y = scrollY; let i = 0; while (i < 4 && y >= M[i + 1].top - 0.5) i++;
  const p = M[i].end > M[i].top ? clamp((y - M[i].top) / (M[i].end - M[i].top)) : 0; at = { i, p };
  const layer = i !== 2 || p < 0.16 ? -1 : Math.min(3, Math.floor((p - 0.16) / 0.84 * 4));
  if (stage) {
    const pose = poseOf(i, i === 0 || i === 4 ? 0 : p); let ground = GROUND[i];
    if (y > M[i].end && i < 4) { // between two sections: the colour block slides behind while the shoe travels
      const t = (y - M[i].end) / (M[i + 1].top - M[i].end), e = reduce.matches ? +(t > 0.5) : ss(0.08, 0.92, t), n = poseOf(i + 1, 0); for (const k in pose) pose[k] = lerp(pose[k], n[k], e);
      pose.floor = Math.max(i === 0 ? 1 - ss(0, 0.45, t) : 0, i === 3 ? ss(0.55, 1, t) : 0); ground = mixHex(ground, GROUND[i + 1], e);
    }
    stage.setPose({ ...pose, ground, layer });
  }
  // step: clock, hairline and the split that is being run
  const ms = i === 1 ? p * 180 : i > 1 ? 180 : 0; $('#clock').textContent = (ms / 1000).toFixed(3); $('#hair').style.transform = `translateX(${ms / 180 * vw}px)`;
  const now = ms < 30 ? 0 : ms < 78 ? 1 : ms < 150 ? 2 : 3; $$('#splits button').forEach((b, k) => b.toggleAttribute('data-on', k === now));
  const l = i > 2 ? 3 : Math.max(0, layer); $$('#stack button').forEach((b, k) => { b.toggleAttribute('data-on', k === l); b.setAttribute('aria-expanded', k === l); });
}
const go = (y) => scrollTo({ top: y, behavior: reduce.matches ? 'instant' : 'smooth' });
$$('#splits button').forEach((b) => { b.onclick = () => go(M[1].top + (M[1].end - M[1].top) * (+b.dataset.ms / 180) + (b.dataset.ms === '0' ? 1 : 0)); });
$$('#stack button').forEach((b) => { b.onclick = () => go(M[2].top + (M[2].end - M[2].top) * (0.16 + 0.84 * (+b.dataset.l + 0.5) / 4)); });
const ANCHOR = [['knit', 232, 62, 42], ['foamTop', 215, 32, 52], ['plate', 170, 22, 40], ['outsole', 205, 1, 48]];
function leader() { // a rule from the open layer to the part itself
  const s = $('#lead'), b = $('#stack [data-on] strong'); if (at.i !== 2 || !wide() || at.p < 0.12 || !b) { s.classList.remove('on'); return; }
  const r = b.getBoundingClientRect(), o = s.getBoundingClientRect(), a = ANCHOR[+$('#stack [data-on]').dataset.l], [x, y] = stage.project(...a), x0 = r.right + 14 - o.left, y0 = r.top + r.height * 0.52 - o.top, X = x - o.left, Y = y - o.top;
  $('path', s).setAttribute('d', `M${x0} ${y0}H${Math.max(x0 + 20, X - Math.abs(Y - y0) * 0.6)}L${X} ${Y}`); $('circle', s).setAttribute('cx', X); $('circle', s).setAttribute('cy', Y); s.classList.add('on');
}

// ---------- press the foam ----------
const traces = [null, null, null], INKS = ['#ffffff', '#9fcbe3', '#f3a712']; let traceT = 0, fakeDepth = 0, holding = 0;
const foamNow = () => FOAMS[S.fit[4][0]];
function rebound(f, from) { // the same spring the shoe uses, sampled every 4 ms
  let d = from, v = 0, back = 0; const pts = []; for (let t = 0; t <= 420; t++) { if (t % 4 === 0) pts.push(d); if (!back && d < from * 0.1) back = t; for (let k = 0; k < 2; k++) { v += (-f.k * 3 * d - f.c * 2.2 * v) * 0.0005; d += v * 0.0005; } } return { pts, back };
}
function drawTrace(limit = 1) {
  const X = (i) => i / 105 * 1000, Y = (d) => 46 + d * 13.5; let h = ''; for (let k = 0; k <= 4; k++) h += `<path class="g" d="M${k * 238} 0V200"/>`; h += '<path class="z" d="M0 46H1000"/>';
  traces.forEach((t, k) => { if (!t) return; const cur = k === S.fit[4][0], n = cur ? Math.max(2, Math.ceil(t.pts.length * limit)) : t.pts.length; h += `<polyline points="${t.pts.slice(0, n).map((d, i) => `${X(i).toFixed(1)},${Y(d).toFixed(1)}`).join(' ')}" stroke="${INKS[k]}"${cur ? ' class="cur"' : ''}/>`; }); $('#trace').innerHTML = h;
}
const showDepth = (d) => { $('#rDepth').textContent = Math.max(0, d).toFixed(1); $('#holdFill').style.transform = `scaleX(${clamp(d / 10)})`; };
function pressStart(h) {
  if (stage) h ? stage.pressAt(h, foamNow()) : stage.pressSpot(foamNow()); holding = performance.now(); $('#hold').classList.add('on'); if (stage) return;
  const loop = () => { if (!holding) return; fakeDepth = foamNow().depth * (1 - Math.exp(-(performance.now() - holding) / 110)); showDepth(fakeDepth); requestAnimationFrame(loop); }; loop();
}
function pressEnd(record = true) {
  if (!holding) return; holding = 0; $('#hold').classList.remove('on'); const f = foamNow(), k = S.fit[4][0], peak = Math.min(f.depth, stage ? stage.release() : fakeDepth); if (!stage) showDepth(0); if (!record || peak < 0.3) return;
  traces[k] = rebound(f, peak); $('.trace figcaption').textContent = 'Depth after release. Each foam keeps its last trace.'; navigator.vibrate?.(8); $('#rDepth').textContent = peak.toFixed(1); $('#rBack').textContent = traces[k].back; $('span', toast).textContent = `${f.name} foam: ${peak.toFixed(1)} millimetres deep, back in ${traces[k].back} milliseconds`;
  cancelAnimationFrame(traceT); if (reduce.matches) return drawTrace(); const t0 = performance.now(), run = () => { const q = (performance.now() - t0) / 700; drawTrace(Math.min(1, q)); if (q < 1) traceT = requestAnimationFrame(run); }; run();
}
const hold = $('#hold'); hold.addEventListener('pointerdown', (e) => { if (e.button) return; try { hold.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } pressStart(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) hold.addEventListener(t, () => pressEnd());
hold.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) pressStart(); }); hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pressEnd(); } }); hold.addEventListener('contextmenu', (e) => e.preventDefault());
hold.addEventListener('click', (e) => { if (e.detail === 0 && !holding) { pressStart(); setTimeout(pressEnd, 420); } }); // assistive tech sends a bare click

// ---------- hands on the canvas ----------
const dist = (m) => { const [a, b] = [...m.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
function hands(c) {
  const pts = new Map(); let start = null, moved = false, pressed = false, pinch = 0, hist = [], hoverT = 0;
  const letGo = (rec) => { if (!pressed) return; pressed = false; holding ? pressEnd(rec) : stage.release(); };
  c.addEventListener('pointerdown', (e) => {
    if (e.button || !stage) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { pinch = dist(pts); letGo(false); return; }
    c.setPointerCapture(e.pointerId); const h = stage.hit(e.clientX, e.clientY); start = { x: e.clientX, y: e.clientY, h }; moved = false; hist = [[e.clientX, e.clientY, performance.now()]]; stage.grab(); c.classList.add('grab');
    if (h && h.zone === 4) { pressed = true; at.i === 3 ? pressStart(h) : stage.pressAt(h, foamNow()); }
  });
  c.addEventListener('pointermove', (e) => {
    if (!stage) return;
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && !hoverT) hoverT = requestAnimationFrame(() => { hoverT = 0; if (pts.size || !stage) return; const h = stage.hit(e.clientX, e.clientY), i = h && at.i === 0 ? h.zone : -1; c.style.cursor = i >= 0 || (h && at.i === 3 && h.zone === 4) ? 'pointer' : 'grab'; $$('.lane').forEach((b, k) => b.classList.toggle('hover', k === i)); }); return; }
    const last = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const d = dist(pts); if (at.i === 0 && pinch) stage.zoom(d / pinch); pinch = d; return; } if (!start) return;
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) { moved = true; if (at.i !== 3) letGo(false); }
    if (pressed) { const h = at.i === 3 && stage.hit(e.clientX, e.clientY); if (h && h.zone === 4) stage.pressMove(h); return; }
    if (moved) { stage.move(e.clientX - last[0], e.pointerType === 'touch' ? 0 : e.clientY - last[1], 0, 0, at.i === 0); hist.push([e.clientX, e.clientY, performance.now()]); if (hist.length > 8) hist.shift(); }
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return; pinch = 0; if (pts.size) { start = null; return; } c.classList.remove('grab'); letGo(e.type !== 'pointercancel');
    if (start && !moved && start.h && at.i === 0 && e.type === 'pointerup') { openLane(start.h.zone, false); announce(`${ZONES[start.h.zone].name} selected`); }
    const a = hist.find((h) => performance.now() - h[2] < 90); if (moved && a && at.i === 0) { const b = hist.at(-1), dt = Math.max(0.016, (b[2] - a[2]) / 1000); stage.move(0, 0, clamp((b[0] - a[0]) / dt, -1600, 1600), e.pointerType === 'touch' ? 0 : clamp((b[1] - a[1]) / dt, -900, 900), true); } start = null; stage.drop();
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', (e) => { if (!e.ctrlKey || at.i || !stage) return; e.preventDefault(); stage.zoom(Math.exp(-e.deltaY * 0.01)); }, { passive: false }); // a plain wheel always scrolls the page
  c.addEventListener('keydown', (e) => { if (at.i || !stage || e.metaKey || e.ctrlKey) return; const k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (k) stage.turn(...k); else if (e.key === '+' || e.key === '=') stage.zoom(1.2); else if (e.key === '-') stage.zoom(1 / 1.2); else if (e.key === '0') stage.reset(); else return; e.preventDefault(); });
}
$$('[data-view]').forEach((b) => { b.onclick = () => stage?.view(b.dataset.view); }); $$('[data-zoom]').forEach((b) => { b.onclick = () => stage?.zoom(+b.dataset.zoom); });

// ---------- start ----------
paint(); drawBag(); drawTrace(); save(); measure();
addEventListener('scroll', sync, { passive: true }); addEventListener('resize', measure); new ResizeObserver(measure).observe($('#run')); document.fonts?.ready.then(measure);
const flat = () => { root.classList.remove('gl'); root.classList.add('flat3d'); $('#stage').hidden = true; }; // stills, and no view buttons that could not work
async function begin() {
  const c = $('#stage'), probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return flat(); probe.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    const { createStage } = await import('./stage.js'), lite = Math.min(screen.width, screen.height) < 600 || (navigator.hardwareConcurrency || 8) < 4;
    const st = await createStage(c, { lite, reduced: reduce.matches, onLost: () => root.classList.remove('gl'), onRestored: () => root.classList.add('gl') }); let fit; do { fit = encode(S.fit); await st.prepare(S.fit); await st.warm(); } while (fit !== encode(S.fit)); // the design may change while this runs
    while (holding) await new Promise((r) => setTimeout(r, 60)); // never swap the picture under a finger
    stage = st; window.__velocity = { stage: st, S, at: () => at };
    st.setFit(S.fit); st.onFrame = (f) => { if (holding) showDepth(f.depth); else if (at.i === 3) $('#holdFill').style.transform = `scaleX(${clamp(f.depth / 10)})`; leader(); };
    c.addEventListener('painted', () => { root.classList.add('gl'); st.refine().catch((e) => console.info('keeping the plain clip', e)); }, { once: true }); measure(); hands(c);
    new IntersectionObserver(([e]) => st.show(e.isIntersecting)).observe(c); addEventListener('pagehide', (e) => { if (!e.persisted) st.destroy(); });
  } catch (err) { console.warn('3D view unavailable, showing stills', err); stage = null; flat(); }
}
begin();
