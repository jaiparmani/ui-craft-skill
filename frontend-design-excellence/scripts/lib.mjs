// Shared helpers for the QA scripts. No install in the target project is required:
// Playwright is looked up in FDE_PLAYWRIGHT, the current project, then next to these scripts.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));

function lookup(name) {
  const roots = [process.env.FDE_PLAYWRIGHT, process.cwd(), HERE].filter(Boolean);
  for (const root of roots) {
    try { return createRequire(join(resolve(root), 'noop.js')).resolve(name); } catch { /* next */ }
  }
  return null;
}

export async function loadPlaywright() {
  const path = lookup('playwright') || lookup('playwright-core') || lookup('@playwright/test');
  if (!path) {
    console.error([
      'Playwright was not found. It is only needed for QA, so keep it out of the target project:',
      '  mkdir -p ~/.cache/fde-qa && cd ~/.cache/fde-qa && npm init -y && npm i playwright axe-core && npx playwright install chromium',
      '  export FDE_PLAYWRIGHT=~/.cache/fde-qa',
    ].join('\n'));
    process.exit(3);
  }
  const mod = await import(path);
  return mod.default?.chromium ? mod.default : mod;
}

export async function loadAxe() {
  const path = lookup('axe-core');
  return path ? readFile(path, 'utf8') : null;
}

export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const [k, v] = a.slice(2).split('=');
    if (v !== undefined) out[k] = v;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[k] = argv[++i];
    else out[k] = true;
  }
  return out;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.hdr': 'application/octet-stream',
  '.wasm': 'application/wasm', '.txt': 'text/plain', '.md': 'text/plain; charset=utf-8' };

// Static server so ES modules, service workers and fetch work. Loopback only.
export async function serve(root) {
  const base = resolve(root);
  const server = createServer(async (req, res) => {
    try {
      let file = normalize(join(base, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (file !== base && !file.startsWith(base + sep)) { res.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections?.(); server.close(); } };
}

// Accepts a URL, a file or a folder. --root sets the served folder when a page reaches into parent folders.
export async function openTarget(target, root) {
  if (!target) { console.error('Missing target: pass a URL, an .html file or a folder.'); process.exit(2); }
  if (/^https?:/.test(target)) return { url: target, close() {} };
  const abs = resolve(target);
  const isDir = (await stat(abs)).isDirectory();
  const base = resolve(root || (isDir ? abs : dirname(abs)));
  const server = await serve(base);
  const rel = abs.slice(base.length).split(sep).map(encodeURIComponent).join('/');
  return { url: server.url + (rel || '/') + (isDir && !rel.endsWith('/') && rel ? '/' : ''), close: server.close };
}

export const SIZES = {
  quick: ['390x844', '1024x768', '1440x900'],
  full: ['320x568', '375x667', '390x844', '430x932', '768x1024', '1024x768', '1280x720', '1440x900', '1920x1080', '2560x1440', '3440x1440'],
  edge: ['568x320', '844x390', '600x960', '884x1104', '1180x820', '1440x500'],
};
export const parseSize = (s) => { const [width, height] = s.split('x').map(Number); return { width, height }; };
export const sizeList = (arg, fallback = 'quick') => (SIZES[arg || fallback] || String(arg).split(',')).map(parseSize);

// GPU flags matter: without them headless Chromium renders WebGL in software and timings mean nothing.
export async function launch(pw, name = 'chromium', { webgl = true } = {}) {
  const args = name !== 'chromium' ? [] : ['--mute-audio', ...(webgl
    ? [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--disable-gpu', '--disable-3d-apis'])];   // muted: tests must never play through someone's speakers
  return pw[name].launch({ args });
}

export function contextOptions({ width, height }, { reduced = false, dark = false, js = true, scale } = {}, browser = 'chromium') {
  const phone = Math.min(width, height) <= 480;
  const o = { viewport: { width, height }, deviceScaleFactor: scale ? Number(scale) : phone ? 2 : 1, hasTouch: phone,
    reducedMotion: reduced ? 'reduce' : 'no-preference', colorScheme: dark ? 'dark' : 'light', javaScriptEnabled: js };
  if (browser !== 'firefox') o.isMobile = phone;
  return o;
}

export async function settle(page, ms = 1200) {
  await page.evaluate(() => Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 3000))])).catch(() => {});
  await page.waitForTimeout(ms);
}
