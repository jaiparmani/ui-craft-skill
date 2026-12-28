#!/usr/bin/env node
// Generates outputs for the benchmark. Costs real tokens: start small.
//   node run.mjs --out <dir> --ids crazy-music,ops-incidents --arms none,previous,current --previous <old skill folder> [--model claude-opus-5-6] [--jobs 3] [--budget 6] [--minutes 25]
// Each run gets an empty folder, the same prompt, model, tools and budget, and none of the user's own settings, skills or MCP servers.
// The only difference between arms is which skill (if any) sits in .claude/skills.
import { spawn } from 'node:child_process';
import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from '../../scripts/lib.mjs';

const here = dirname(fileURLToPath(import.meta.url)), a = parseArgs();
const SKILL = { none: null, previous: a.previous && resolve(a.previous), current: resolve(here, '../..') };
const all = JSON.parse(await readFile(join(here, 'prompts.json'), 'utf8'));
const ids = a.ids ? String(a.ids).split(',') : all.map((p) => p.id), arms = String(a.arms || 'none,current').split(',');
const out = resolve(a.out || 'bench-out'), model = a.model || 'claude-opus-5-6';
const jobs = [];
for (const id of ids) for (const arm of arms) {
  const p = all.find((x) => x.id === id); if (!p) throw new Error('unknown id ' + id);
  if (arm !== 'none' && !SKILL[arm]) throw new Error('arm ' + arm + ' needs a skill folder');
  jobs.push({ p, arm });
}
async function one({ p, arm }) {
  const dir = join(out, p.id, arm), work = join(dir, 'work');
  if (await stat(join(dir, 'run.json')).catch(() => null)) return console.log('skip', p.id, arm);
  await mkdir(work, { recursive: true });
  for (const f of p.files || []) await cp(join(here, 'fixtures', f), join(work, f));
  if (SKILL[arm]) await cp(SKILL[arm], join(work, '.claude/skills/frontend-design-excellence'), { recursive: true, filter: (s) => !/\/evals(\/|$)|node_modules/.test(s) });
  const t0 = Date.now();
  const child = spawn('claude', ['-p', p.prompt, '--model', model, '--output-format', 'json', '--setting-sources', 'project', '--strict-mcp-config', '--no-session-persistence',
    '--permission-mode', 'acceptEdits', '--allowedTools', 'Read,Write,Edit,Glob,Grep,Skill,Bash(node:*),Bash(ls:*),Bash(mkdir:*)', '--max-budget-usd', String(a.budget || 6)],
  { cwd: work, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CLAUDECODE: '', CLAUDE_CODE_ENTRYPOINT: '' } });
  let so = '', se = ''; child.stdout.on('data', (d) => { so += d; }); child.stderr.on('data', (d) => { se += d; });
  const timer = setTimeout(() => child.kill('SIGTERM'), Number(a.minutes || 25) * 6e4);
  const code = await new Promise((r) => child.on('close', r)); clearTimeout(timer);
  let r = {}; try { r = JSON.parse(so); } catch { r = { parse_error: so.slice(-400) }; }
  const text = (f) => readFile(f, 'utf8').catch(() => null), entry = p.entry || 'index.html', result = await text(join(work, entry));
  if (/not logged in|\/login/i.test(r.result || '') && r.is_error !== false) { console.error('The claude CLI is not logged in. Run `claude` once in a terminal, sign in, then start again.'); process.exit(4); }
  // An untouched fixture or a run that ended in an error is not an output.
  const made = !!result && !r.parse_error && r.is_error !== true && (!p.files || result !== await text(join(here, 'fixtures', entry)));
  await writeFile(join(dir, 'run.json'), JSON.stringify({ id: p.id, arm, model, exit: code, made, seconds: Math.round((Date.now() - t0) / 1000), usd: r.total_cost_usd, turns: r.num_turns, usage: r.usage, subtype: r.subtype, result: r.result, parse_error: r.parse_error, stderr: se.slice(-400) }, null, 1));
  console.log(made ? 'made' : 'MISSING', p.id, arm, Math.round((Date.now() - t0) / 1000) + 's', r.total_cost_usd?.toFixed?.(2));
}
let i = 0; await Promise.all(Array.from({ length: Number(a.jobs || 2) }, async () => { while (i < jobs.length) await one(jobs[i++]); }));
