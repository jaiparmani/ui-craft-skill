// Paste into a page at a 375x812 viewport. Returns mobile measurements for grading.
(() => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const ctrls = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch], [role=checkbox], [onclick], label[for]')].filter(vis);
  const small = ctrls.map(e => { const r = e.getBoundingClientRect(); return { e, w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter(o => o.w < 44 && o.h < 44 || Math.min(o.w, o.h) < 32)
    .map(o => `${o.e.tagName.toLowerCase()}${o.e.className ? '.' + String(o.e.className).split(' ')[0] : ''} "${(o.e.innerText || o.e.getAttribute('aria-label') || o.e.value || '').trim().slice(0, 24)}" ${o.w}x${o.h}`);
  const fields = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea')]
    .map(e => ({ name: e.name || e.id || e.type, fs: parseFloat(getComputedStyle(e).fontSize), type: e.type, inputmode: e.inputMode, autocomplete: e.autocomplete }));
  const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText); } catch { return []; } }).join('\n');
  const html = document.documentElement.outerHTML;
  return {
    viewport: [innerWidth, innerHeight], docWidth: document.documentElement.scrollWidth,
    controls: ctrls.length, smallTargets: small.slice(0, 12), smallCount: small.length,
    fields, smallFields: fields.filter(f => f.fs < 16).length,
    viewportFitCover: /viewport-fit\s*=\s*cover/.test(html), safeAreaEnv: /safe-area-inset/.test(css + html),
    dvh: /\d(dvh|svh|lvh)/.test(css), vh100: /100vh/.test(css),
    reducedMotion: /prefers-reduced-motion/.test(css + html), hoverMedia: /hover:\s*hover/.test(css), activeStates: /:active/.test(css) || /pointerdown|touchstart/.test(html),
    emoji: (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).filter(c => !'©®™'.includes(c)).join(''),
  };
})()
