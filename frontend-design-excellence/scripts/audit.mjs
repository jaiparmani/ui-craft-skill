#!/usr/bin/env node
// Measurable checks only. Passing does not mean the design is good: look at the screenshots too.
//   node audit.mjs <url|file|folder> [--root dir] [--sizes quick|full|edge|...] [--browser chromium] [--json] [--skip-external]
// Checks: page overflow, broken assets, console errors, axe (WCAG 2.2 AA, when axe-core is available), target size, phone field size,
// clipped text, keyboard focus, content without JavaScript, movement under reduced motion, WebGL-off fallback, emoji used as icons.
import { contextOptions, launch, loadAxe, loadPlaywright, openTarget, parseArgs, settle, sizeList } from './lib.mjs';

const a = parseArgs();
const pw = await loadPlaywright();
const axe = await loadAxe();
const target = await openTarget(a._[0], a.root);
const name = a.browser || 'chromium';
const results = [];
const add = (level, check, where, detail) => results.push({ level, check, where, detail });

function measure() {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.01; };
  const label = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : ''} "${(e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 28)}"`;
  const vw = document.documentElement.clientWidth;
  const clippedBy = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
  // scrollWidth is hidden by overflow-x: clip/hidden on the root, so elements past the edge are reported too.
  const wide = [...document.body.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && r.left < vw && getComputedStyle(e).position !== 'fixed' && vis(e) && !clippedBy(e) && !e.closest('svg,[aria-hidden=true]'); });
  const controls = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=slider],[role=switch],[role=option]')].filter(vis);
  const inline = (e) => e.tagName === 'A' && getComputedStyle(e).display === 'inline' && (e.parentElement.innerText || '').trim().length > (e.innerText || '').trim().length + 12;
  const box = (e) => { const l = e.closest('label'); const r = e.getBoundingClientRect(); if (!l) return r; const q = l.getBoundingClientRect(); return q.width * q.height > r.width * r.height ? q : r; };
  const small = (min) => controls.filter((e) => !inline(e) && (box(e).width < min - 0.5 || box(e).height < min - 0.5)).map((e) => `${label(e)} ${Math.round(box(e).width)}x${Math.round(box(e).height)}`);
  const clipped = [...document.querySelectorAll('h1,h2,h3,button,a,label,p,td,th')].filter((e) => { const s = getComputedStyle(e); return vis(e) && e.children.length === 0 && s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && s.webkitLineClamp === 'none' && e.scrollWidth > e.clientWidth + 2; }).map(label);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let text = '';
  while (walker.nextNode()) if (!walker.currentNode.parentElement.closest('script,style,noscript,template')) text += walker.currentNode.data;
  return {
    overflow: document.documentElement.scrollWidth - vw, wide: wide.slice(0, 5).map((e) => `${label(e)} right=${Math.round(e.getBoundingClientRect().right)}`),
    small24: small(24), small44: small(44), clipped: clipped.slice(0, 5),
    smallFields: [...document.querySelectorAll('input:not([type=hidden],[type=checkbox],[type=radio],[type=range],[type=color],[type=file]),select,textarea')].filter((e) => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).map(label),
    images: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src').slice(0, 90)),
    emoji: [...new Set((text.match(/\p{Emoji_Presentation}/gu) || []))].join(''),
    lang: document.documentElement.lang, title: document.title, h1: document.querySelectorAll('h1').length,
    noZoom: /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\b/.test(document.querySelector('meta[name=viewport]')?.content || ''),
    words: (document.body.innerText || '').split(/\s+/).filter(Boolean).length,
  };
}

const browser = await launch(pw, name);
try {
  for (const size of sizeList(a.sizes)) {
    const where = `${size.width}x${size.height}`, touch = Math.min(size.width, size.height) <= 480;
    const ctx = await browser.newContext(contextOptions(size, {}, name));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => add('fail', 'script-error', where, e.message.slice(0, 200)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) add('fail', 'console-error', where, m.text().slice(0, 200)); });
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) add('fail', 'broken-asset', where, `${r.status()} ${r.url()}`); });
    page.on('requestfailed', (r) => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') add('fail', 'broken-asset', where, `${r.failure()?.errorText} ${r.url()}`); });
    if (a['skip-external']) await page.route((u) => !u.href.startsWith(new URL(target.url).origin) && /^http/.test(u.protocol), (r) => r.abort('aborted'));
    await page.goto(target.url, { waitUntil: 'load' });
    await settle(page);
    const m = await page.evaluate(measure);
    if (m.overflow > 1) add('fail', 'page-overflow', where, `${m.overflow}px wider than the viewport: ${m.wide.join('; ')}`);
    else if (m.wide.length) add('warn', 'past-right-edge', where, m.wide.join('; '));
    if (m.small24.length) add('fail', 'target-under-24', where, m.small24.slice(0, 6).join('; '));
    if (touch && m.small44.length) add('warn', 'touch-target-under-44', where, `${m.small44.length}: ${m.small44.slice(0, 6).join('; ')}`);
    if (touch && m.smallFields.length) add('fail', 'field-under-16px', where, m.smallFields.slice(0, 5).join('; '));
    if (m.clipped.length) add('warn', 'clipped-text', where, m.clipped.join('; '));
    for (const src of m.images) add('fail', 'broken-image', where, src);
    if (m.emoji) add('warn', 'emoji', where, m.emoji);
    if (!m.lang) add('fail', 'no-lang', where, 'html has no lang');
    if (!m.title) add('fail', 'no-title', where, 'document has no title');
    if (m.h1 !== 1) add('warn', 'h1-count', where, String(m.h1));
    if (m.noZoom) add('fail', 'zoom-disabled', where, 'viewport meta blocks zoom');
    if (axe) {
      await page.evaluate(axe);
      const r = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
      // axe cannot see the shapes behind SVG text: it compares with the page background. Those need eyes, not a verdict.
      const inSvg = await page.evaluate((t) => t.filter((q) => { try { return document.querySelector(q)?.closest('svg'); } catch { return false; } }), r.violations.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes.map((n) => n.target.join(' '))));
      const c = r.violations.find((v) => v.id === 'color-contrast');
      if (inSvg.length) { c.nodes = c.nodes.filter((n) => !inSvg.includes(n.target.join(' '))); add('warn', 'svg-text-contrast', where, `${inSvg.length} text(s) over shapes: check by eye`); if (!c.nodes.length) r.violations = r.violations.filter((v) => v !== c); }
      for (const v of r.violations) add(['serious', 'critical'].includes(v.impact) ? 'fail' : 'warn', 'axe:' + v.id, where, `${v.nodes.length} node(s): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ') + (n.any[0]?.data?.contrastRatio ? ` ${n.any[0].data.contrastRatio}:1` : '')).join('; ')}`);
    }
    await ctx.close();
  }
  if (!axe) add('warn', 'axe-missing', '-', 'axe-core not installed: contrast, names and roles were NOT checked');

  { // Keyboard: Tab through the page, focus must move, be visible and never get stuck.
    const page = await (await browser.newContext(contextOptions({ width: 1440, height: 900 }, {}, name))).newPage();
    await page.goto(target.url, { waitUntil: 'load' }); await settle(page);
    const seen = []; let invisible = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press(name === 'webkit' ? 'Alt+Tab' : 'Tab');
      const f = await page.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        window.__ids ??= new Map(); if (!window.__ids.has(e)) window.__ids.set(e, window.__ids.size);
        const ring = (n) => { const s = getComputedStyle(n); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; };
        const style = (n) => { const s = getComputedStyle(n); return [s.backgroundColor, s.borderColor, s.color, s.textDecorationLine].join(); };
        let ok = ring(e) || (e.parentElement && ring(e.parentElement)) || [...e.children].some(ring) || (e.nextElementSibling && ring(e.nextElementSibling));
        if (!ok) { const on = style(e); e.blur(); const off = style(e); e.focus({ preventScroll: true }); ok = on !== off; }
        return { id: window.__ids.get(e), ok, parts: /^(date|time|datetime-local|month|week)$/.test(e.type) || /^(IFRAME|VIDEO|AUDIO)$/.test(e.tagName), tag: `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : ''}` };
      });
      if (!f) break;
      if (f.parts && seen.at(-1) === f.id) continue;   // several stops inside one control
      if (seen.at(-1) === f.id && seen.at(-2) === f.id) { add('fail', 'focus-stuck', '1440x900', f.tag); break; }
      if (seen.includes(f.id) && seen[0] === f.id) break;
      seen.push(f.id); if (!f.ok) invisible.push(f.tag);
    }
    if (!seen.length) add('warn', 'nothing-focusable', '1440x900', 'Tab reached no element');
    if (invisible.length) add('fail', 'focus-invisible', '1440x900', [...new Set(invisible)].slice(0, 6).join('; '));
    await page.context().close();
  }
  { // Without JavaScript the page should still say what it is.
    const page = await (await browser.newContext(contextOptions({ width: 1280, height: 800 }, { js: false }, name))).newPage();
    await page.goto(target.url, { waitUntil: 'load' }); await page.waitForTimeout(400);
    const h = page.locator('h1').first();
    const shown = await h.count() && await h.isVisible() && (await h.boundingBox())?.height > 2;
    if (!shown) add('warn', 'no-js-blank', '1280x800', 'no visible h1 without JavaScript');
    await page.context().close();
  }
  { // Reduced motion: two frames taken apart should match once the page is at rest.
    const page = await (await browser.newContext(contextOptions({ width: 1280, height: 800 }, { reduced: true }, name))).newPage();
    await page.goto(target.url, { waitUntil: 'load' }); await settle(page, 2500);
    const one = await page.screenshot(); await page.waitForTimeout(900); const two = await page.screenshot();
    const endless = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect?.getComputedTiming().iterations === Infinity).length);
    if (endless) add('fail', 'reduced-motion-loop', '1280x800', `${endless} endless animation(s) still running`);
    else if (!one.equals(two)) add('warn', 'reduced-motion-moves', '1280x800', 'pixels still change at rest; confirm it is not decorative movement');
    await page.context().close();
  }
} finally { await browser.close(); }

if (name === 'chromium') { // WebGL off: canvases must have something behind them, and nothing may throw.
  const b = await launch(pw, name, { webgl: false });
  const page = await (await b.newContext(contextOptions({ width: 1280, height: 800 }))).newPage();
  page.on('pageerror', (e) => add('fail', 'webgl-off-error', '1280x800', e.message.slice(0, 200)));
  await page.goto(target.url, { waitUntil: 'load' }); await settle(page);
  if (!(await page.evaluate(() => (document.body.innerText || '').trim().length))) add('fail', 'webgl-off-blank', '1280x800', 'no text without WebGL');
  await b.close();
}
target.close();

const merged = new Map();
for (const r of results) { const k = r.level + r.check + r.detail; merged.has(k) ? merged.get(k).where.add(r.where) : merged.set(k, { ...r, where: new Set([r.where]) }); }
const rows = [...merged.values()].map((r) => ({ ...r, where: [...r.where].join(',') })).sort((x, y) => x.level.localeCompare(y.level));
const fails = rows.filter((r) => r.level === 'fail').length;
if (a.json) console.log(JSON.stringify({ target: a._[0], browser: name, fails, warns: rows.length - fails, rows }, null, 1));
else { for (const r of rows) console.log(`${r.level.toUpperCase()} ${r.check} [${r.where}] ${r.detail}`); console.log(`${fails} fail, ${rows.length - fails} warn (${name})`); }
process.exit(fails ? 1 : 0);
