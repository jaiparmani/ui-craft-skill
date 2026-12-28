#!/usr/bin/env node
// Scores run.mjs output. Two separate things: measured checks (audit.mjs, facts) and a blinded visual judgement (a model's opinion).
//   node score.mjs --out <dir> [--judge claude-opus-5-6] [--judges 3] [--no-judge]
// Blinding: the judge sees the prompt and screenshots in folders named A, B, C in random order, never the arm names. Scores are averaged over judges.
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parseArgs } from '../../scripts/lib.mjs';

const run = promisify(execFile), here = dirname(fileURLToPath(import.meta.url)), S = resolve(here, '../../scripts'), a = parseArgs(), out = resolve(a.out);
const prompts = JSON.parse(await readFile(join(here, 'prompts.json'), 'utf8'));
const RUBRIC = { visual: 20, originality: 15, ux: 15, responsive: 10, motion: 10, functional: 10, accessibility: 8, performance: 7, code: 5 };
const json = async (f) => JSON.parse(await readFile(f, 'utf8')), has = (f) => stat(f).then(() => true, () => false);
const node = (s, ...x) => run(process.execPath, [join(S, s), ...x], { maxBuffer: 3e7, timeout: 240000 }).then((r) => r.stdout, (e) => e.stdout || '');
const rows = [];

for (const id of (await readdir(out)).filter((d) => prompts.some((p) => p.id === d))) {
  const p = prompts.find((x) => x.id === id), arms = [];
  for (const arm of await readdir(join(out, id))) {
    const dir = join(out, id, arm); if (!await has(join(dir, 'run.json'))) continue;
    const r = await json(join(dir, 'run.json')), page = join(dir, 'work', p.entry || 'index.html');
    if (r.made && !p.native) {
      if (!await has(join(dir, 'audit.json'))) await writeFile(join(dir, 'audit.json'), await node('audit.mjs', page, '--sizes', '320x568,390x844,1024x768,1440x900', '--json') || '{}');
      if (!await has(join(dir, 'shots/sheet.png'))) await node('shots.mjs', page, '--sizes', '390x844,1024x768,1440x900', '--scroll', '0,33,66,100', '--out', join(dir, 'shots'), '--wait', '2500');
    }
    if (p.maxChangedLines && r.made) {
      const [x, y] = await Promise.all([join(here, 'fixtures', p.entry), page].map((f) => readFile(f, 'utf8').then((t) => t.split('\n'))));
      r.changedLines = y.filter((l) => !x.includes(l)).length;
    }
    const audit = await has(join(dir, 'audit.json')) ? await json(join(dir, 'audit.json')).catch(() => ({})) : {};
    arms.push({ arm, dir, r, audit });
  }
  const seen = arms.filter((x) => x.r.made && !p.native);
  if (!a['no-judge'] && seen.length > 1) for (let j = 0; j < Number(a.judges || 3); j++) {
    const file = join(out, id, `judge-${j}.json`); if (await has(file)) continue;
    const order = seen.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), box = await mkdtemp(join(tmpdir(), 'judge-')), key = {};
    for (const [k, x] of order.entries()) {
      const L = 'ABCD'[k]; key[L] = x.arm; await mkdir(join(box, L)); await copyFile(join(x.dir, 'shots/sheet.png'), join(box, L, 'sheet.png'));
      for (const f of ['390x844-s000.png', '1440x900-s000.png', '1440x900-s066.png']) if (await has(join(x.dir, 'shots', f))) await copyFile(join(x.dir, 'shots', f), join(box, L, f));
    }
    const ask = `You are an exacting design director judging entries for the same brief. Brief given to every entrant:\n"""${p.prompt}"""\nEntries are the folders ${Object.keys(key).join(', ')}. In each, Read sheet.png (phone, tablet, desktop at four scroll positions) and then the individual PNGs. Look at every entry before scoring any.\nScore from the images only, using the whole range: 50% of the maximum is competent and generic, 75% is strong professional work, 95% is work you would hire for on sight. Judge fit to the brief: restraint is right for tools. Maximums: visual ${RUBRIC.visual} (quality and art direction), originality ${RUBRIC.originality} (identity that belongs to this product), ux ${RUBRIC.ux} (hierarchy, clarity, information), responsive ${RUBRIC.responsive} (each size composed on purpose). Give entries different totals.\nAnswer with JSON only: {"scores":{"A":{"visual":0,"originality":0,"ux":0,"responsive":0,"why":"one sentence naming what you saw"}},"ranking":["best","..."]}`;
    try {
      const { stdout } = await run('claude', ['-p', ask, '--model', a.judge || 'claude-opus-5-6', '--output-format', 'json', '--setting-sources', 'project', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--allowedTools', 'Read'], { cwd: box, maxBuffer: 3e7, timeout: 420000, env: { ...process.env, CLAUDECODE: '' } });
      const m = JSON.parse(stdout).result.match(/\{[\s\S]*\}/)[0]; await writeFile(file, JSON.stringify({ key, ...JSON.parse(m) }, null, 1));
    } catch (e) { console.log('judge failed', id, j, String(e.message).slice(0, 160)); }
  }
  const votes = []; for (const f of (await readdir(join(out, id))).filter((x) => x.startsWith('judge-'))) votes.push(await json(join(out, id, f)));
  for (const x of arms) {
    const mine = votes.map((v) => { const L = Object.keys(v.key).find((k) => v.key[k] === x.arm); return { s: v.scores[L], first: v.ranking[0] === L }; }).filter((v) => v.s);
    const avg = (k) => mine.length ? mine.reduce((n, v) => n + v.s[k], 0) / mine.length : null;
    const j = Object.fromEntries(['visual', 'originality', 'ux', 'responsive'].map((k) => [k, avg(k)]));
    rows.push({ id, arm: x.arm, made: x.r.made, seconds: x.r.seconds, usd: x.r.usd, turns: x.r.turns, changedLines: x.r.changedLines, fails: x.audit.fails ?? null, failed: [...new Set((x.audit.rows || []).filter((r) => r.level === 'fail').map((r) => r.check))], judged: mine.length, ...j, judgeOf60: mine.length ? j.visual + j.originality + j.ux + j.responsive : null, firsts: mine.filter((v) => v.first).length, why: mine.map((v) => v.s.why) });
  }
}
const f1 = (v) => v == null ? '-' : typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(1)) : v;
let md = `# Benchmark results\n\nMeasured columns are facts from \`audit.mjs\`. Judge columns are the mean opinion of blinded model judges on screenshots (60 of the 100 rubric points: visual, originality, ux, responsive). Motion, functional, accessibility, performance and code quality are not scored from screenshots; see RUBRIC.md.\n\n| Prompt | Arm | Made | Audit fails | Visual /20 | Original /15 | UX /15 | Resp /10 | Judge /60 | 1st places | Seconds | USD |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.id} | ${r.arm} | ${r.made ? 'yes' : 'NO'} | ${f1(r.fails)} | ${['visual', 'originality', 'ux', 'responsive', 'judgeOf60'].map((k) => f1(r[k])).join(' | ')} | ${r.judged ? r.firsts + '/' + r.judged : '-'} | ${f1(r.seconds)} | ${f1(r.usd)} |\n`;
md += '\n## By arm\n\n| Arm | Runs | Pages with 0 fails | Mean fails | Judge /60 | 1st places | Median seconds | Mean USD |\n|---|---|---|---|---|---|---|---|\n';
for (const arm of [...new Set(rows.map((r) => r.arm))]) { const q = rows.filter((r) => r.arm === arm), m = (k) => { const v = q.map((r) => r[k]).filter((v) => v != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; }, au = q.filter((r) => r.fails != null), sec = q.map((r) => r.seconds).sort((x, y) => x - y);
  md += `| ${arm} | ${q.length} | ${au.filter((r) => r.fails === 0).length}/${au.length} | ${f1(m('fails'))} | ${f1(m('judgeOf60'))} | ${q.reduce((n, r) => n + r.firsts, 0)}/${q.reduce((n, r) => n + r.judged, 0)} | ${sec[sec.length >> 1]} | ${f1(m('usd'))} |\n`; }
await writeFile(join(out, 'results.json'), JSON.stringify(rows, null, 1)); await writeFile(join(out, 'RESULTS.md'), md); console.log(md);
