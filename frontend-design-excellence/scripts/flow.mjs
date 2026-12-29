#!/usr/bin/env node
// Functional checks: drive a page with a JSON list of steps and fail loudly.
//   node flow.mjs <url|file|folder> steps.json [--root dir] [--size 390x844] [--browser webkit] [--reduced] [--shots dir]
// A step is an object with one action:
//   {"click":"text=Play"} {"tap":"#x"} {"hover":"#x"} {"fill":["#name","Ana"]} {"press":"Meta+z"} {"focus":"#x"}
//   {"drag":["#knob",{"dx":120,"dy":0,"steps":12}]}  {"scroll":800} {"wait":300} {"shot":"open"} {"reload":true} {"offline":true}
//   {"expect":"#toast"} {"gone":"#dialog"} {"text":["#total","₹1,200"]} {"eval":"document.title.length>0"}
//   {"changes":["#total",{"press":"ArrowUp"}]}   the element's text or value must differ after the inner step
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { contextOptions, launch, loadPlaywright, openTarget, parseArgs, parseSize, settle } from './lib.mjs';

export const readSteps = async (file) => JSON.parse(await readFile(file, 'utf8'));
const read = (page, sel) => page.locator(sel).first().evaluate((e) => [e.value, e.getAttribute('aria-valuenow'), e.getAttribute('aria-pressed'), e.textContent].join('|'));

export async function runSteps(page, steps, { shots } = {}) {
  for (const [i, step] of steps.entries()) {
    const [action, v] = Object.entries(step)[0];
    const at = (s) => page.locator(s).first();
    try {
      if (action === 'click') await at(v).click({ timeout: 4000 });
      else if (action === 'tap') await at(v).tap({ timeout: 4000 });
      else if (action === 'hover') await at(Array.isArray(v) ? v[0] : v).hover({ timeout: 4000, force: Array.isArray(v) && v[1] === 'force' }); // force: the element lets the pointer through
      else if (action === 'focus') await at(v).focus();
      else if (action === 'fill') await at(v[0]).fill(v[1]);
      else if (action === 'press') await page.keyboard.press(v);
      else if (action === 'drag') {
        const box = await at(v[0]).boundingBox(); const { dx = 0, dy = 0, steps: n = 12, hold } = v[1];
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        await page.mouse.move(x, y); await page.mouse.down();
        for (let k = 1; k <= n; k++) { await page.mouse.move(x + dx * k / n, y + dy * k / n); await page.waitForTimeout(16); }
        if (hold && shots) await page.screenshot({ path: join(shots, `${hold}.png`) });
        await page.mouse.up();
      } else if (action === 'scroll') await page.mouse.wheel(0, v);
      else if (action === 'wait') await page.waitForTimeout(v);
      else if (action === 'reload') { await page.reload({ waitUntil: 'load' }); await settle(page, 800); }
      else if (action === 'offline') await page.context().setOffline(v);
      else if (action === 'shot') { if (shots) await page.screenshot({ path: join(shots, `${v}.png`) }); }
      else if (action === 'expect') await at(v).waitFor({ state: 'visible', timeout: 4000 });
      else if (action === 'gone') await at(v).waitFor({ state: 'hidden', timeout: 4000 });
      else if (action === 'text') { await page.waitForTimeout(150); const t = await at(v[0]).textContent(); if (!t.includes(v[1])) throw new Error(`"${t.trim().slice(0, 80)}" does not include "${v[1]}"`); }
      else if (action === 'eval') { if (!await page.evaluate(v)) throw new Error('evaluated to false'); }
      else if (action === 'changes') { const before = await read(page, v[0]); await runSteps(page, [v[1]], { shots }); await page.waitForTimeout(400); if (await read(page, v[0]) === before) throw new Error('nothing changed'); }
      else throw new Error('unknown action');
    } catch (e) { throw new Error(`step ${i + 1} ${JSON.stringify(step)}: ${e.message.split('\n')[0]}`); }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = parseArgs();
  const pw = await loadPlaywright();
  const target = await openTarget(a._[0], a.root);
  if (a.shots) await mkdir(a.shots, { recursive: true });
  const browser = await launch(pw, a.browser);
  let failed = 0;
  try {
    const all = await readSteps(a._[1]);
    const flows = Array.isArray(all) ? { flow: all } : all;   // a file may hold several named flows
    for (const [name, steps] of Object.entries(flows)) {
      const page = await (await browser.newContext(contextOptions(parseSize(a.size || '1440x900'), { reduced: a.reduced }, a.browser))).newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(target.url, { waitUntil: 'load' }); await settle(page, 1000);
      try { await runSteps(page, steps, { shots: a.shots }); if (errors.length) throw new Error('page error: ' + errors[0]); console.log('PASS', name, `(${steps.length} steps)`); }
      catch (e) { failed++; console.log('FAIL', name, '-', e.message); }
      await page.context().close();
    }
  } finally { await browser.close(); target.close(); }
  process.exit(failed ? 1 : 0);
}
