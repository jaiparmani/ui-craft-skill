#!/usr/bin/env node
// Screenshots across sizes, scroll positions and modes, plus a contact sheet you can read in one look.
//   node shots.mjs <url|file|folder> [--root dir] [--out shots] [--sizes quick|full|edge|390x844,1440x900]
//     [--scroll 0,25,50,75,100] [--full] [--reduced] [--dark] [--no-webgl] [--no-js] [--browser chromium|firefox|webkit] [--wait 1200]
//     [--do steps.json]   run interactions first; see flow.mjs for the step format
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { contextOptions, launch, loadPlaywright, openTarget, parseArgs, settle, sizeList } from './lib.mjs';
import { readSteps, runSteps } from './flow.mjs';

const a = parseArgs();
const pw = await loadPlaywright();
const target = await openTarget(a._[0], a.root);
const out = resolve(a.out || 'shots');
await mkdir(out, { recursive: true });
const name = a.browser || 'chromium';
const mode = [a.reduced && 'reduced', a.dark && 'dark', a['no-webgl'] && 'nowebgl', a['no-js'] && 'nojs', name !== 'chromium' && name].filter(Boolean).join('-');
const browser = await launch(pw, name, { webgl: !a['no-webgl'] });
const shots = [];
try {
  for (const size of sizeList(a.sizes)) {
    const ctx = await browser.newContext(contextOptions(size, { reduced: a.reduced, dark: a.dark, js: !a['no-js'], scale: a.scale }, name));
    const page = await ctx.newPage();
    await page.goto(target.url, { waitUntil: 'load' });
    await settle(page, Number(a.wait || 1200));
    if (a.do) await runSteps(page, await readSteps(a.do));
    for (const pct of String(a.scroll ?? '0').split(',').map(Number)) {
      if (pct) {
        // Scroll in steps so scroll-linked scenes and lazy content behave as they do for a person.
        const [from, to] = await page.evaluate((p) => [scrollY, (document.documentElement.scrollHeight - innerHeight) * p / 100], pct);
        for (let i = 1; i <= 12; i++) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from + (to - from) * i / 12); await page.waitForTimeout(40); }
        await page.waitForTimeout(700);
      }
      const file = `${size.width}x${size.height}${mode ? '-' + mode : ''}-s${String(pct).padStart(3, '0')}.png`;
      await page.screenshot({ path: join(out, file), fullPage: !!a.full });
      shots.push({ file, ...size, pct });
    }
    await ctx.close();
  }
  const height = Number(a.thumb || 420);
  const html = `<body style="margin:16px;background:#777;font:12px system-ui;color:#fff;display:flex;flex-wrap:wrap;gap:12px;width:1800px">${shots.map((s) =>
    `<figure style="margin:0"><img src="file://${join(out, s.file)}" style="height:${height}px;max-width:1760px;object-fit:contain;object-position:top;display:block"><figcaption>${s.width}x${s.height} @${s.pct}%</figcaption></figure>`).join('')}`;
  const sheetHtml = join(out, 'sheet.html');
  await writeFile(sheetHtml, html);
  if (name === 'chromium') {
    const page = await browser.newPage({ viewport: { width: 1832, height: 900 } });
    await page.goto('file://' + sheetHtml, { waitUntil: 'load' });
    const sheet = join(out, `sheet${mode ? '-' + mode : ''}.png`);
    await page.screenshot({ path: sheet, fullPage: true });
    console.log('sheet', sheet);
  }
  for (const s of shots) console.log(join(out, s.file));
} finally { await browser.close(); target.close(); }
