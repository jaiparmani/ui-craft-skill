#!/usr/bin/env node
// Proves the detectors detect: audits a page with planted defects and a clean page. Run after changing any script.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HERE } from './lib.mjs';

const dir = await mkdtemp(join(tmpdir(), 'fde-'));
const run = (s, ...x) => new Promise((done) => { let out = ''; const c = spawn(process.execPath, [join(HERE, s), ...x]); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('close', (code) => done({ code, out })); });
await writeFile(join(dir, 'bad.html'), `<!doctype html><html><head><meta name="viewport" content="width=device-width,user-scalable=no"><style>
  h1{visibility:hidden}.js h1{visibility:visible} button:focus{outline:none} #w{width:1800px;height:9px;background:red} #s{width:14px;height:14px;padding:0;border:0} p{color:#bbb;background:#fff}
  @keyframes x{to{transform:translateX(90px)}} #l{width:20px;height:20px;background:blue;animation:x 1s infinite}</style></head>
  <body><h1>Bad</h1><p>Low contrast text here</p><div id="w"></div><button id="s"></button><input style="font-size:12px"><img src="missing.png" alt="x"><i id="l">&#x1F680;</i>
  <script>document.documentElement.className='js';setTimeout(()=>{throw new Error('planted')},50)</script></body></html>`);
await writeFile(join(dir, 'good.html'), `<!doctype html><html lang="en"><head><title>Good</title><meta name="viewport" content="width=device-width"></head><body style="color:#111;background:#fff"><main><h1>Good</h1>
  <button id="b" style="min-width:48px;min-height:48px" onclick="o.textContent=+o.textContent+1">Add</button><output id="o">0</output></main></body></html>`);
await writeFile(join(dir, 'ok.json'), JSON.stringify([{ changes: ['#o', { click: '#b' }] }, { text: ['#o', '1'] }]));
await writeFile(join(dir, 'no.json'), JSON.stringify([{ changes: ['h1', { click: '#b' }] }]));
await writeFile(join(dir, 'l.md'), '# A b\n[x](#a-b) [y](gone.md) [z](good.html)');

const t = [], ok = (name, pass, info = '') => t.push([pass, name, info]);
const f = (n) => join(dir, n);
// Independent checks run together, at most four browsers at once.
const [bad, good, links, pass, fail] = await Promise.all([
  run('audit.mjs', f('bad.html'), '--sizes', '390x844,1440x900'), run('audit.mjs', f('good.html'), '--sizes', '390x844'), run('check-links.mjs', f('l.md')),
  run('flow.mjs', f('good.html'), f('ok.json')), run('flow.mjs', f('good.html'), f('no.json'))]);
await Promise.all([run('shots.mjs', f('good.html'), '--sizes', '390x844', '--out', f('a')), run('shots.mjs', f('bad.html'), '--sizes', '390x844', '--out', f('b'))]);
const [same, changed] = await Promise.all([run('diff.mjs', f('a'), f('a'), '--out', f('d1')), run('diff.mjs', f('a'), f('b'), '--out', f('d2'))]);
for (const c of ['page-overflow', 'broken-asset', 'broken-image', 'script-error', 'target-under-24', 'field-under-16px', 'zoom-disabled', 'no-lang', 'no-title', 'focus-invisible', 'no-js-blank', 'reduced-motion-loop', 'emoji', 'axe:color-contrast', 'axe:button-name'])
  ok('audit finds ' + c, bad.out.includes(' ' + c + ' '), bad.out.includes('axe-missing') ? 'axe-core missing' : '');
ok('audit passes a clean page', good.code === 0, good.out);
ok('flow passes', pass.code === 0, pass.out); ok('flow fails when nothing changes', fail.code === 1, fail.out);
ok('diff: same is same', same.code === 0, same.out); ok('diff: changed is caught', changed.code === 1, changed.out);
ok('links: finds exactly the one broken link', /1 broken/.test(links.out) && links.out.includes('gone.md'), links.out);
await rm(dir, { recursive: true });
for (const [p, n, i] of t) console.log(p ? 'ok  ' : 'FAIL', n, p ? '' : i);
process.exit(t.every((x) => x[0]) ? 0 : 1);
