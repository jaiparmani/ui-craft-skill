// node tools/covers.mjs   (FDE_PLAYWRIGHT must point at a folder with Playwright)  renders the sleeves and icons
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launch, loadPlaywright, serve } from '../../../../frontend-design-excellence/scripts/lib.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), s = await serve(root), b = await launch(await loadPlaywright());
const p = await b.newPage({ viewport: { width: 1830, height: 610 } }); p.on('pageerror', (e) => console.error(e.message));
await p.goto(s.url + '/tools/covers.html'); const files = await p.evaluate(() => build());
for (const [f, d] of Object.entries(files)) { const buf = Buffer.from(d.split(',')[1], 'base64'); await writeFile(`${root}assets/${f}`, buf); console.log(f, buf.length >> 10, 'KB'); }
if (process.argv[2]) { await p.addStyleTag({ content: 'body{display:flex;gap:10px}' }); await p.screenshot({ path: process.argv[2] }); }
await b.close(); s.close();
