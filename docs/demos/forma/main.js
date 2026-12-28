import { figures, still } from './js/figures.js';
import { contact } from './js/contact.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = JSON.parse($('#data').textContent), bySlug = Object.fromEntries(Object.entries(D).map(([id, p]) => [p.slug, id])), home = $('.home'), live = $('#live'), title = document.title;
const reduced = matchMedia('(prefers-reduced-motion: reduce)'); let model = null, opener = null, key = history.state?.k ?? 0, top = key;
history.scrollRestoration = 'manual';
const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
addEventListener('scroll', () => { clearTimeout(store.t); const k = key; store.t = setTimeout(() => { if (k === key && !model?.open) store('forma-y' + k, scrollY); }, 120); }, { passive: true });

const parse = () => { const h = decodeURIComponent(location.hash.slice(1)); const [, slug, m, view] = h.split('/'); return h.startsWith('/') && bySlug[slug] ? { id: bySlug[slug], model: m === 'model' ? view || 'whole' : null } : { id: null, at: h && !h.startsWith('/') ? h : null }; };
let shown;
function page(r) { // show the building or the home page
  if (shown === r.id) return; shown = r.id; home.classList.toggle('off', !!r.id);
  for (const a of $$('.project')) { const on = a.dataset.id === r.id, h = $('h2', a); a.classList.toggle('on', on); if (on) { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '1'); } }
  document.title = r.id ? `${D[r.id].name}, Forma` : title;
}
async function go({ back = false } = {}) {
  const r = parse(), change = shown !== r.id; if (model?.open && !r.model) model.close();
  const render = () => { page(r); if (r.model && !change) return; const y = back ? +store('forma-y' + key) || 0 : 0; if (r.at && !back) document.getElementById(r.at)?.scrollIntoView(); else if (change || !r.model) scrollTo({ top: y, behavior: 'instant' }); };
  if (change && shown !== undefined && !r.model && document.startViewTransition && !reduced.matches) {
    const from = opener?.querySelector?.('img'), t = r.id && $(`.p-${r.id} .lead img`); if (from) from.style.viewTransitionName = 'plate';
    const v = document.startViewTransition(() => { if (from) from.style.viewTransitionName = ''; render(); if (from && t && !back) t.style.viewTransitionName = 'plate'; }); v.finished.finally(() => { if (t) t.style.viewTransitionName = ''; }); await v.updateCallbackDone;
  } else if (!(r.model && !change)) render();
  if (change && !r.model && !first) { const h = r.id ? $('#t-' + r.id) : $('#main'); h?.focus({ preventScroll: true }); live.textContent = r.id ? D[r.id].name : 'Forma, home'; }
  if (r.model) { const el = opener; opener = null; await openModel(r.id, r.model, el); } else opener = null;
}
async function openModel(id, view, from) { model ??= (await import('./js/model.js')).create(D, { leave, moved }); if (model.open && model.id === id) model.stand(view); else model.show(id, view, from); }
function moved(id, view) { const h = `#/${D[id].slug}/model${view === 'whole' ? '' : '/' + view}`; if (location.hash !== h) history.replaceState(history.state, '', h); }
function leave() { if (history.state?.m) history.back(); else { history.replaceState({ k: key }, '', `#/${D[model.id].slug}`); go(); } }
let first = true;
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; const h = a.getAttribute('href'); e.preventDefault(); if (a.classList.contains('skip')) { $('#main').focus(); return; }
  store('forma-y' + key, scrollY); first = false; opener = a; if (h === location.hash) { opener = null; const t = document.getElementById(h.slice(1)); if (t && !h.startsWith('#/')) t.scrollIntoView(); else scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' }); return; }
  const m = /\/model/.test(h); if (!m) key = ++top; history.pushState({ k: key, m }, '', h === '#/' ? location.pathname + location.search : h); if (!m && !h.startsWith('#/') && shown) { go().then(() => document.getElementById(h.slice(1))?.scrollIntoView()); } else go();
});
addEventListener('popstate', (e) => { first = false; key = e.state?.k ?? 0; go({ back: true }); });
if (history.state?.k == null) history.replaceState({ k: 0 }, '');
go({ back: performance.getEntriesByType('navigation')[0]?.type === 'reload' }).then(() => { first = false; });
figures(D, reduced); contact($('.contact form'), live);
