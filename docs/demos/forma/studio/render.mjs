// node studio/render.mjs jobs.json   Renders the site's pictures from the models. Needs Playwright (FDE_PLAYWRIGHT=<folder that has it>).
// A job: { "out": "assets/x.webp", "b": "wall", "shot": "slot", "w": 1600, "h": 1000, "ms": 40000 } or { "out": ..., "b": ..., "probes": true, "hour": 12 }
import { createServer } from 'node:http'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { dirname, extname, join, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(join(process.env.FDE_PLAYWRIGHT, 'x.js'))('playwright'), here = dirname(fileURLToPath(import.meta.url)), docs = resolve(here, '../../..');
const jobs = JSON.parse(await readFile(process.argv[2], 'utf8')), type = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = createServer(async (q, s) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const b = await readFile(join(docs, p)); s.writeHead(200, { 'content-type': type[extname(p)] || 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0); await new Promise((r) => srv.once('listening', r));
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const pg = await br.newPage(); pg.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 1500))); pg.on('pageerror', (e) => console.log('ERR', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/demos/forma/studio/studio.html`); await pg.waitForFunction('window.ready', null, { timeout: 15000 });
  for (const { out, ...j } of jobs) { const r = await pg.evaluate((o) => o.probes ? window.probes(o) : window.render(o), j); const f = resolve(here, '..', out); await mkdir(dirname(f), { recursive: true }); const b = Buffer.from(r.url.split(',')[1], 'base64'); await writeFile(f, b); delete r.url; console.log(out, `${b.length >> 10}K`, JSON.stringify(r)); }
} finally { await br.close(); srv.close(); }
