// Binned-SAH bounding volume hierarchy, packed for texelFetch.
export function build({ count, pos }) {
  const c = new Float32Array(count * 3), lo = new Float32Array(count * 3), hi = new Float32Array(count * 3), id = new Uint32Array(count);
  for (let i = 0; i < count; i++) { id[i] = i; for (let k = 0; k < 3; k++) { const a = pos[i * 9 + k], b = pos[i * 9 + 3 + k], d = pos[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, d); hi[i * 3 + k] = Math.max(a, b, d); c[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  const nodes = []; const B = 12, area = (b) => { const x = Math.max(0, b[3] - b[0]), y = Math.max(0, b[4] - b[1]), z = Math.max(0, b[5] - b[2]); return x * y + y * z + z * x; };
  const empty = () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  const grow = (b, i) => { for (let k = 0; k < 3; k++) { if (lo[i * 3 + k] < b[k]) b[k] = lo[i * 3 + k]; if (hi[i * 3 + k] > b[k + 3]) b[k + 3] = hi[i * 3 + k]; } };
  const join = (a, b) => { for (let k = 0; k < 3; k++) { if (b[k] < a[k]) a[k] = b[k]; if (b[k + 3] > a[k + 3]) a[k + 3] = b[k + 3]; } };
  const make = (s, e, depth) => {
    const me = nodes.length; nodes.push(null); const bb = empty(), cb = empty();
    for (let i = s; i < e; i++) { grow(bb, id[i]); for (let k = 0; k < 3; k++) { const q = c[id[i] * 3 + k]; if (q < cb[k]) cb[k] = q; if (q > cb[k + 3]) cb[k + 3] = q; } }
    const n = e - s; let best = n * area(bb) * 1.0, ax = -1, at = 0;
    if (n > 2 && depth < 27) for (let k = 0; k < 3; k++) {
      const w = cb[k + 3] - cb[k]; if (w < 1e-6) continue;
      const bins = Array.from({ length: B }, empty), num = new Array(B).fill(0);
      for (let i = s; i < e; i++) { const q = Math.min(B - 1, (c[id[i] * 3 + k] - cb[k]) / w * B | 0); num[q]++; grow(bins[q], id[i]); }
      const R = new Array(B); let acc = empty(), m = 0; for (let q = B - 1; q > 0; q--) { join(acc, bins[q]); m += num[q]; R[q] = m ? area(acc) * m : 0; }
      acc = empty(); m = 0; for (let q = 0; q < B - 1; q++) { join(acc, bins[q]); m += num[q]; if (!m || m === n) continue; const cost = area(acc) * m + R[q + 1] + area(bb) * 0.8; if (cost < best || (n > 8 && ax < 0)) { best = cost; ax = k; at = q; } }
    }
    if (ax < 0) { nodes[me] = { bb, s, n }; return me; }
    const w = cb[ax + 3] - cb[ax]; let i = s, j = e - 1;
    while (i <= j) { const q = Math.min(B - 1, (c[id[i] * 3 + ax] - cb[ax]) / w * B | 0); if (q <= at) i++; else { const t = id[i]; id[i] = id[j]; id[j--] = t; } }
    if (i === s || i === e) { nodes[me] = { bb, s, n }; return me; }
    make(s, i, depth + 1); const r = make(i, e, depth + 1); nodes[me] = { bb, r, n: 0 }; return me;
  };
  if (count) make(0, count, 0); else nodes.push({ bb: empty(), s: 0, n: 0, r: 0 });
  return { nodes, id };
}
const W = 2048, tex = (n) => ({ w: W, h: Math.max(1, Math.ceil(n / W)) });
export function pack(T) {
  const { nodes, id } = build(T), nt = tex(nodes.length * 2), N = new Float32Array(nt.w * nt.h * 4);
  nodes.forEach((q, i) => N.set([q.bb[0], q.bb[1], q.bb[2], q.n ? q.s : q.r, q.bb[3], q.bb[4], q.bb[5], q.n], i * 8));
  const tt = tex(T.count * 6), D = new Float32Array(tt.w * tt.h * 4), p = T.pos;
  for (let k = 0; k < T.count; k++) {
    const i = id[k], a = i * 9, o = k * 24, u = i * 6, n0 = T.oct([T.nrm[a], T.nrm[a + 1], T.nrm[a + 2]]), n1 = T.oct([T.nrm[a + 3], T.nrm[a + 4], T.nrm[a + 5]]), n2 = T.oct([T.nrm[a + 6], T.nrm[a + 7], T.nrm[a + 8]]);
    D.set([p[a], p[a + 1], p[a + 2], T.attr[i * 2], p[a + 3] - p[a], p[a + 4] - p[a + 1], p[a + 5] - p[a + 2], T.attr[i * 2 + 1], p[a + 6] - p[a], p[a + 7] - p[a + 1], p[a + 8] - p[a + 2], 0,
      T.uv[u], T.uv[u + 1], T.uv[u + 2], T.uv[u + 3], T.uv[u + 4], T.uv[u + 5], n0[0], n0[1], n1[0], n1[1], n2[0], n2[1]], o);
  }
  return { nodes: { data: N, ...nt }, tris: { data: D, ...tt }, count: T.count };
}
