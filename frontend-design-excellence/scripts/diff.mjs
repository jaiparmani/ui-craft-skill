#!/usr/bin/env node
// Visual regression: compare two folders of screenshots made by shots.mjs. Pixels are compared inside the browser, so there is no image dependency.
//   node diff.mjs <baseline-dir> <current-dir> [--out diff] [--threshold 0.5]   threshold is the % of pixels allowed to change
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, loadPlaywright, parseArgs } from './lib.mjs';

const a = parseArgs(), [base, cur] = a._, limit = Number(a.threshold ?? 0.5), out = a.out || 'diff';
if (!base || !cur) { console.error('Usage: diff.mjs <baseline-dir> <current-dir>'); process.exit(2); }
await mkdir(out, { recursive: true });
const pngs = async (d) => (await readdir(d)).filter((f) => f.endsWith('.png') && !f.startsWith('sheet'));
const [was, now] = [await pngs(base), await pngs(cur)];
const browser = await launch(await loadPlaywright()); let failed = 0;
try {
  const page = await browser.newPage();
  for (const f of now.filter((x) => !was.includes(x))) console.log('NEW ', f);
  for (const f of was) {
    if (!now.includes(f)) { failed++; console.log('GONE', f); continue; }
    const uri = async (d) => 'data:image/png;base64,' + (await readFile(join(d, f))).toString('base64');
    const r = await page.evaluate(async ([p, q]) => {
      const load = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; };
      const [A, B] = [await load(p), await load(q)], w = Math.max(A.width, B.width), h = Math.max(A.height, B.height);
      const px = (i) => { const c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, w, h).data; };
      const [x, y] = [px(A), px(B)], c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), o = g.createImageData(w, h); let n = 0;
      for (let i = 0; i < x.length; i += 4) {
        const d = Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 48; if (d) n++;
        const l = 200 + (y[i] + y[i + 1] + y[i + 2]) / 3 * .2; o.data.set(d ? [230, 0, 60, 255] : [l, l, l, 255], i);
      }
      g.putImageData(o, 0, 0); return { pct: n / (w * h) * 100, size: A.width === B.width && A.height === B.height, png: c.toDataURL() };
    }, [await uri(base), await uri(cur)]);
    const bad = r.pct > limit || !r.size; if (bad) { failed++; await writeFile(join(out, f), Buffer.from(r.png.split(',')[1], 'base64')); }
    console.log(bad ? 'DIFF' : 'SAME', f, r.pct.toFixed(2) + '%', r.size ? '' : '(size changed)');
  }
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
