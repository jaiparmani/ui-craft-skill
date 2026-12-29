#!/usr/bin/env node
// Every relative link, image, script, anchor and `references/...` mention in Markdown and HTML must exist. No dependencies.
//   node check-links.mjs <dir> [more dirs or files] [--external] [--ignore regex]    --external also requests http(s) links
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { parseArgs } from './lib.mjs';

const a = parseArgs(), files = [], bad = [], external = new Map(); let count = 0;
const ignore = a.ignore ? new RegExp(a.ignore) : null;
async function walk(p) {
  if (/(^|\/)(node_modules|\.git)(\/|$)/.test(p) || ignore?.test(p)) return;
  if ((await stat(p)).isDirectory()) for (const f of await readdir(p)) await walk(join(p, f));
  else if (['.md', '.html'].includes(extname(p))) files.push(p);
}
for (const p of a._.length ? a._ : ['.']) await walk(resolve(p));
const cache = new Map();
const read = async (p) => { if (!cache.has(p)) cache.set(p, await readFile(p, 'utf8').catch(() => null)); return cache.get(p); };
const slug = (s) => s.toLowerCase().replace(/<[^>]+>|[`*_~]/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
const exists = (p) => stat(p).then(() => true, () => false);

for (const file of files) {
  const raw = await read(file), md = file.endsWith('.md');
  const src = md ? raw.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/<!--[\s\S]*?-->/g, '') : raw.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script(?![^>]*\bsrc)[^>]*>)[\s\S]*?<\/script>/g, '$1</script>');
  const links = new Set();
  if (md) {
    for (const m of src.replace(/`[^`\n]*`/g, '').matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) links.add(m[1]);
    // Paths in backticks are how SKILL.md routes; they are resolved from the skill root as well.
    for (const m of src.matchAll(/`((?:references|examples|assets|scripts|evals)\/[\w./-]+\.\w+)`/g)) links.add('~' + m[1]);
  }
  const tags = md ? src.replace(/`[^`\n]*`/g, '') : src;   // HTML inside inline code is an example, not a link
  for (const m of tags.matchAll(/<(?!base)[a-z][^>]*?\s(?:href|src|poster)\s*=\s*["']([^"'${}]+)["']/gi)) links.add(m[1]);
  for (const m of src.matchAll(/<use[^>]*href=["'](#[^"']+)/g)) links.delete(m[1]);
  for (let link of links) {
    count++;
    if (/^https?:/.test(link)) { external.set(link, file); continue; }
    if (/^(mailto|tel|data|javascript|blob|sms):|^\/\//i.test(link)) { count--; continue; }
    const say = () => bad.push(`${relative(process.cwd(), file)} -> ${link.replace('~', '')}`);
    if (link.startsWith('~')) {
      let d = dirname(file), ok = false;
      for (let i = 0; i < 6 && !ok; i++, d = dirname(d)) ok = await exists(join(d, link.slice(1))) || await exists(join(d, 'references', link.slice(1))) || await exists(join(d, 'frontend-design-excellence', link.slice(1)));
      if (!ok) say(); continue;
    }
    if (link.startsWith('#/')) continue; // a route inside a single-page app, not an anchor
    const [path, hash] = link.split('#'); const clean = decodeURIComponent(path.split('?')[0]);
    let dest = clean ? resolve(dirname(file), clean) : file;
    if (!await exists(dest)) { say(); continue; }
    if ((await stat(dest)).isDirectory()) { if (file.endsWith('.html')) { dest = join(dest, 'index.html'); if (!await exists(dest)) { say(); continue; } } else continue; }
    if (hash && /\.(md|html)$/.test(dest) && hash !== 'top') {
      const t = await read(dest); const id = decodeURIComponent(hash);
      const ok = dest.endsWith('.md') ? [...t.matchAll(/^#{1,6}\s+(.+)$/gm)].some((m) => slug(m[1]) === id) || t.includes(`id="${id}"`) : new RegExp(`(?:id|name)=["']?${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'\\s>]`).test(t);
      // Anchors handled by a script (hash routes) are allowed when the page reads location.hash.
      if (!ok && !/location\.hash|hashchange/.test(t)) say();
    }
  }
}
if (a.external) {
  const list = [...external]; let i = 0;
  await Promise.all(Array.from({ length: 12 }, async () => { while (i < list.length) { const [u, f] = list[i++];
    try { const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 link-check' } }); if ([404, 410].includes(r.status) || r.status >= 500) bad.push(`${relative(process.cwd(), f)} -> ${r.status} ${u}`); }
    catch (e) { bad.push(`${relative(process.cwd(), f)} -> ${e.cause?.code || e.name} ${u}`); } } }));
}
bad.forEach((b) => console.log('BROKEN', b));
console.log(`${files.length} files, ${count} links, ${external.size} external${a.external ? '' : ' (not requested)'}, ${bad.length} broken`);
process.exit(bad.length ? 1 : 0);
