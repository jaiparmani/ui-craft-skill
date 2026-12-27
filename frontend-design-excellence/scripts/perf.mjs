#!/usr/bin/env node
// LAB performance: LCP, CLS, blocking time, transfer size, frame times while scrolling, heap growth. Not field data:
// INP and real Core Web Vitals need real users (CrUX or the web-vitals library).
//   node perf.mjs <url|file|folder> [--root dir] [--size 390x844] [--cpu 4] [--net fast4g|slow4g] [--runs 3] [--json]
import { contextOptions, launch, loadPlaywright, openTarget, parseArgs, parseSize } from './lib.mjs';

const a = parseArgs();
const pw = await loadPlaywright();
const target = await openTarget(a._[0], a.root);
const NET = { fast4g: [165, 9e6 / 8, 1.5e6 / 8], slow4g: [562, 1.6e6 / 8, 750e3 / 8] };
const browser = await launch(pw);
const runs = [];
try {
  for (let i = 0; i < Number(a.runs || 3); i++) {
    const ctx = await browser.newContext(contextOptions(parseSize(a.size || '390x844')));
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    if (a.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(a.cpu) });
    if (NET[a.net]) { const [latency, down, up] = NET[a.net]; await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: down, uploadThroughput: up }); }
    let bytes = 0, requests = 0; const types = new Map(), byType = {};
    cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; requests++; const t = types.get(e.requestId) || 'Other'; byType[t] = (byType[t] || 0) + e.encodedDataLength; });
    await page.addInitScript(() => {
      window.__m = { lcp: 0, cls: 0, tbt: 0 };
      const on = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch { /* unsupported */ } };
      on('largest-contentful-paint', (e) => { window.__m.lcp = e.startTime; window.__m.el = e.element?.tagName + (e.element?.className ? '.' + String(e.element.className).split(' ')[0] : ''); });
      on('layout-shift', (e) => { if (!e.hadRecentInput) window.__m.cls += e.value; });
      on('longtask', (e) => { window.__m.tbt += Math.max(0, e.duration - 50); });
    });
    await page.goto(target.url, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const load = await page.evaluate(() => ({ ...window.__m }));
    const heap0 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
    const frames = await page.evaluate(() => new Promise((done) => {
      const max = document.documentElement.scrollHeight - innerHeight, t = [], ms = 4000; let last = performance.now(); const start = last;
      const step = (now) => { t.push(now - last); last = now; const p = (now - start) / ms; if (max > 0) scrollTo({ top: max * Math.min(1, p < .5 ? p * 2 : 2 - p * 2), behavior: 'instant' }); p < 1 ? requestAnimationFrame(step) : done(t.slice(2)); };
      requestAnimationFrame(step);
    }));
    const heap1 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
    const sorted = [...frames].sort((x, y) => x - y), at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
    runs.push({ lcp: load.lcp, lcpElement: load.el, cls: await page.evaluate(() => window.__m.cls), tbt: load.tbt, kb: bytes / 1024, requests,
      byType: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024)])), fps: 1000 / (frames.reduce((x, y) => x + y, 0) / frames.length), p95: at(.95), over33: frames.filter((f) => f > 33.4).length / frames.length * 100, heapMB: (heap1 - heap0) / 1e6 });
    await ctx.close();
  }
} finally { await browser.close(); target.close(); }
const med = (k) => { const v = runs.map((r) => r[k]).sort((x, y) => x - y); return Math.round(v[v.length >> 1] * 1000) / 1000; };
const out = { target: a._[0], kind: 'lab', size: a.size || '390x844', cpu: Number(a.cpu || 1), net: a.net || 'none', runs: runs.length, lcpMs: med('lcp'), lcpElement: runs[0].lcpElement, cls: med('cls'), blockingMs: med('tbt'),
  transferKB: med('kb'), requests: med('requests'), byTypeKB: runs[0].byType, scrollFps: med('fps'), frameP95Ms: med('p95'), framesOver33msPct: med('over33'), heapGrowthMB: med('heapMB') };
if (a.json) console.log(JSON.stringify(out)); else console.table(Object.entries(out).map(([metric, value]) => ({ metric, value: typeof value === 'object' ? JSON.stringify(value) : value })));
