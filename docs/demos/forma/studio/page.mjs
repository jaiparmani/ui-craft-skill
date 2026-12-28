// node studio/page.mjs   Writes index.html from content.mjs and the models' own numbers, so the page works without JavaScript.
import { writeFile, readFile } from 'node:fs/promises'; import { projects } from './content.mjs'; import { sun } from '../js/sky.js';
const vb = JSON.parse(await readFile(new URL('../assets/viewboxes.json', import.meta.url))), r = (n) => +n.toFixed(2), B = {}; for (const p of projects) B[p.id] = await import(`../js/buildings/${p.id}.js`);
const crop = (id, f, x, y, w, h) => `assets/${id}/${f}.svg#svgView(viewBox(${x},${y},${w},${h}))`;
const pic = (id, s, alt, sizes, eager) => `<img src="assets/${id}/${s}-1600.webp" srcset="assets/${id}/${s}-800.webp 800w, assets/${id}/${s}-1600.webp 1600w" sizes="${sizes}" width="1600" height="1000" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
const hh = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const ruler = { wall: ['elevation', -480, 620], library: ['long', -1290, 1640], shed: ['elevation', -900, 1200], baths: ['long', -680, 980] };
const cutFig = (p, hero) => {
  const b = B[p.id], c = b.cut, k = b.block, ax = c.axis === 'x' ? [k.x0, k.x1] : [k.z0, k.z1], pc = (v) => r((v - ax[0]) / (ax[1] - ax[0]) * 100), rtl = c.to < c.from, start = Math.round((c.start - c.from) / (c.to - c.from) * 100), i = Math.round(start / 10), [f, y, h] = ruler[p.id], a = pc(Math.max(ax[0], Math.min(ax[1], c.from))), z = pc(c.to);
  return `<figure class="cut" data-cut="${p.id}" data-start="${start}" style="--v:${start / 100};--l:${Math.min(a, z)};--w:${Math.abs(a - z)};--dir:${rtl ? -1 : 1}">
<div class="cut-stage"><picture><source media="(max-width: 700px)" srcset="assets/${p.id}/cutp-${i}.webp" width="900" height="1012"><img src="assets/${p.id}/cut-${i}.webp" width="1440" height="810" alt="Model of ${p.name} on its block of ground, cut open. Cut masonry is red, cut timber yellow, cut metal blue."${hero ? ' fetchpriority="high"' : ' loading="lazy"'}></picture></div>
<div class="cut-control js"><div class="ruler" style="aspect-ratio:${(ax[1] - ax[0]) * 100}/${h}"><img src="${crop(p.id, f, ax[0] * 100, y, (ax[1] - ax[0]) * 100, h)}" alt="" width="${(ax[1] - ax[0]) * 100}" height="${h}"${hero ? '' : ' loading="lazy"'}><span class="gone"></span><i class="knife"></i><input type="range" min="0" max="100" value="${start}"${rtl ? ' dir="rtl"' : ''} aria-label="Where to cut ${p.name}"></div>
<div class="stops" role="group" aria-label="Cut at">${c.stops.map(([v, n]) => `<button type="button" data-v="${Math.round((v - c.from) / (c.to - c.from) * 100)}">${n}</button>`).join('')}</div></div>
${hero ? '' : `<figcaption><p>Drag the red line through the drawing. Red is cut masonry, yellow timber, blue metal: the wash colours draughtsmen used for sections.</p><a class="act js" href="#/${p.slug}/model" data-model="whole">Open the model</a></figcaption>`}</figure>`;
};
const sunpath = (p) => { const b = B[p.id], P = (s) => { const q = (Math.PI / 2 - s.alt) / (Math.PI / 2) * 46; return [50 + q * Math.sin(s.az), 50 - q * Math.cos(s.az)]; }, d = (day) => { let o = ''; for (let h = 2; h <= 22.01; h += 0.25) { const s = sun(b.lat, day, h); if (s.alt < 0) continue; o += (o ? 'L' : 'M') + P(s).map(r).join(); } return o; };
  const ticks = [6, 9, 12, 15, 18].map((h) => { const s = sun(b.lat, 172, h); if (s.alt < 0) return ''; const [x, y] = P(s); return `<circle cx="${r(x)}" cy="${r(y)}" r="1"/><text x="${r(x)}" y="${r(y - 2.4)}">${h}</text>`; }).join('');
  return `<svg class="sunpath" viewBox="0 0 100 100" role="img" aria-label="Sun path at ${p.lat}: the sun’s height and direction by hour in June, at the equinox and in December."><g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" stroke-width=".5"/><circle cx="50" cy="50" r="30.7" stroke-width=".2"/><circle cx="50" cy="50" r="15.3" stroke-width=".2"/><path stroke-width=".2" d="M50 4V96M4 50H96"/><path stroke="#a3162f" stroke-width="1.3" d="${d(172)}"/><path stroke-width=".7" d="${d(81)}"/><path stroke-width=".7" stroke-dasharray="1.6 1.4" d="${d(355)}"/></g><g fill="currentColor" font-size="4.2" text-anchor="middle">${ticks}<text x="50" y="3">N</text></g></svg>`; };
const bar = (id, k, m) => `<span class="bar" style="width:${r(m * 10000 / vb[id][k][2])}%">${m} m</span>`;
const sheet = (p) => { const id = p.id, b = B[id], v = vb[id].plan, vs = Object.entries(b.shots);
  return `<div class="sheet"><figure class="d-plan"><div class="plan-wrap"><img src="assets/${id}/plan.svg" loading="lazy" width="${v[2]}" height="${v[3]}" alt="Plan of ${p.name}, cut 1.2 metres above the floor. North is up."><div class="stand js">${vs.map(([k, s], i) => `<a href="#/${p.slug}/model/${k}" data-model="${k}" data-from="plan" style="left:${r((s.pos[0] * 100 - v[0]) / v[2] * 100)}%;top:${r((s.pos[2] * 100 - v[1]) / v[3] * 100)}%;--a:${r(Math.atan2(s.look[0] - s.pos[0], -(s.look[2] - s.pos[2])))}rad"><span class="cone"></span><b>${i + 1}</b><span class="lab">${p.views[k]}</span></a>`).join('')}</div></div><figcaption>Plan. ${bar(id, 'plan', 10)} <span class="js">Step onto a number to stand there.</span></figcaption></figure>
${[['section', 'Cross section'], ['long', id === 'wall' || id === 'shed' ? 'Long section' : 'Section, looking east'], ['elevation', id === 'baths' ? 'Sea elevation' : 'South elevation'], ['axon', 'Axonometric, roof lifted']].map(([k, n]) => `<figure class="d-${k}"><img src="assets/${id}/${k}.svg" loading="lazy" width="${vb[id][k][2]}" height="${vb[id][k][3]}" alt="${n} of ${p.name}."><figcaption>${n}${k === 'axon' ? '' : `. ${bar(id, k, 5)}`}</figcaption></figure>`).join('\n')}</div>`; };
const shot = (p, k, cls, sizes, eager) => `<figure class="shot ${cls}">${pic(p.id, k, p.alt[k], sizes, eager)}<figcaption><span>${p.capt[k]}</span> <a class="act js" href="#/${p.slug}/model/${k}" data-model="${k}">Stand here</a></figcaption></figure>`;
const article = (p, i) => { const n = projects[(i + 1) % 4], b = B[p.id], [a, c, d, e] = Object.keys(b.shots), H = b.hours;
  return `<article class="project p-${p.id}" id="/${p.slug}" data-id="${p.id}" aria-labelledby="t-${p.id}">
<header><h2 id="t-${p.id}" tabindex="-1">${p.name}</h2><p class="line">${p.line}</p></header>
${shot(p, a, 'lead', '100vw')}
<section class="idea" aria-label="Idea"><p class="big">${p.idea}</p><dl class="facts"><div><dt>What</dt><dd>${p.type}</dd></div><div><dt>Where</dt><dd>${p.place}, ${p.lat}</dd></div><div><dt>Size</dt><dd>${p.area}</dd></div><div><dt>Year</dt><dd>${p.year}</dd></div><div><dt>Status</dt><dd>${p.status}</dd></div></dl></section>
<section aria-labelledby="c-${p.id}"><h3 id="c-${p.id}">Cut it open</h3>${cutFig(p)}</section>
${shot(p, c, 'side', '(max-width: 700px) 100vw, 60vw')}
<section aria-labelledby="h-${p.id}" class="day js"><h3 id="h-${p.id}">One day in ${{ wall: 'the living room', library: 'the reading room', shed: 'the loom hall', baths: 'the water room' }[p.id]}</h3><figure class="hours" data-hours="${H.join()}" data-b="${p.id}"><div class="hour-stage"><img src="assets/${p.id}/hour-${H[3]}.webp" width="1120" height="700" loading="lazy" alt="The same view through the day. ${p.alt[a]}"></div><div class="dial"><input type="range" min="0" max="${H.length - 1}" step="0.01" value="3" aria-label="Hour of the day" aria-valuetext="${hh(H[3])}"><div class="ticks">${H.map((h, k) => `<button type="button" data-v="${k}" style="left:${r(k / (H.length - 1) * 100)}%">${hh(h)}</button>`).join('')}</div></div></figure></section>
<section aria-labelledby="d-${p.id}"><h3 id="d-${p.id}">Drawings</h3>${sheet(p)}</section>
<section aria-labelledby="m-${p.id}" class="materials"><h3 id="m-${p.id}">Materials</h3><ul>${p.mats.map(([m, t, x]) => `<li><img src="assets/${p.id}/m-${m}.webp" width="600" height="450" loading="lazy" alt="Rendered sample of ${t.toLowerCase()}."><h4>${t}</h4><p>${x}</p></li>`).join('')}</ul></section>
${shot(p, d, 'wide', '100vw')}
<section aria-labelledby="s-${p.id}" class="site"><h3 id="s-${p.id}">Site</h3><img class="survey" src="assets/${p.id}/site.svg" width="144" height="108" loading="lazy" alt="Site survey with contours at ${{ wall: '50 cm', library: '1 metre', shed: '25 cm', baths: '50 cm' }[p.id]}, trees, and the building in red. North is up; the sheet is 144 metres wide."><div class="site-t"><p>${p.site}</p><dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><figure>${sunpath(p)}<figcaption>Sun path. Red is June, dashed is December.</figcaption></figure></div></section>
${shot(p, e, 'last', '(max-width: 700px) 100vw, 70vw')}
<nav class="next" aria-label="Next building"><a href="#/${n.slug}"><span>Next building</span><b>${n.name}</b><img src="${crop(n.id, 'section', ...strip[n.id])}" alt="" width="${strip[n.id][2]}" height="${strip[n.id][3]}" loading="lazy"></a><a class="back" href="#/">All buildings</a></nav>
</article>`; };
const strip = { wall: [-320, -1300, 1440, 1550], library: [-1030, -1300, 2060, 1550], shed: [-900, -1300, 2430, 1550], baths: [-1100, -1300, 2250, 1550] };
const P = Object.fromEntries(projects.map((p) => [p.id, p])), li = (id) => `<li style="--m:${strip[id][2] / 100}"><a href="#/${P[id].slug}"><img src="${crop(id, 'section', ...strip[id])}" width="${strip[id][2]}" height="${strip[id][3]}" alt="Section through ${P[id].name}."><b>${P[id].name}</b><span>${P[id].place}, ${P[id].year}</span></a></li>`;
const spread = (id, k, cls, sizes) => `<li class="${cls}"><a href="#/${P[id].slug}">${pic(id, k, P[id].alt[k], sizes)}<span class="t"><b>${P[id].name}</b> ${P[id].line}</span></a></li>`;
const views = Object.fromEntries(projects.map((p) => [p.id, { slug: p.slug, name: p.name, short: p.short, views: p.views, alt: p.alt, hours: B[p.id].hours, cut: B[p.id].cut, block: B[p.id].block, planCut: 1.2, plan: vb[p.id].plan, ruler: ruler[p.id], pos: Object.fromEntries(Object.entries(B[p.id].shots).map(([k, s]) => [k, [s.pos[0], s.pos[2], Math.atan2(s.look[0] - s.pos[0], -(s.look[2] - s.pos[2])), s.hour]])) }]));
await writeFile(new URL('../index.html', import.meta.url), `<!doctype html>
<!--
FORMA, a fictional architecture and interiors practice. Every picture is a rendering of a model in js/buildings/, drawn by js/pt.js.
Audience: someone choosing an architect, and architects who will judge the drawings first.
Template refused: white page, tiny grey sans, fullscreen slideshow of photographs.
Material: the drawing board. Its green vinyl is the page; the old wash code colours the cut (masonry carmine, timber yellow, metal blue).
Departures: 1 structure, four sections on one ground line at one scale are the index. 2 type, a condensed Caslon with a sign-painter's gothic.
3 information, drawings come from the same solids as the pictures, and a number on the plan is a place to stand.
Signature: cut the building. Input map: pointer, drag the red line on the drawing or drag across the model; touch, the same; keyboard, arrows on
the slider; buttons, named stops. In the model: drag or arrows to look, named viewpoints, hour slider, Esc or Back to leave.
Generated by studio/page.mjs from studio/content.mjs.
-->
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Forma, architecture and interiors</title>
<meta name="description" content="Forma is a fictional architecture and interiors practice. Cut its four buildings open, walk in, and change the hour."><meta name="theme-color" content="#c6d0c3">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23c6d0c3' d='M0 0h16v16H0z'/%3E%3Cpath fill='%23a3162f' d='M3 2h3v12H3zM6 2h7v3H6zM6 7h5v2H6z'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/libre-caslon-condensed-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css">
<script>document.documentElement.className='has-js'</script><script type="importmap">{"imports":{"three":"../../vendor/three.min.js"}}</script><script type="module" src="main.js"></script></head>
<body><a class="skip" href="#main">Skip to the buildings</a>
<header class="top"><a class="mark" href="#/" aria-label="Forma, home">Forma</a><nav aria-label="Main"><a href="#buildings">Buildings</a><a href="#practice">Practice</a><a href="#contact">Contact</a></nav></header>
<main id="main" tabindex="-1">
<div class="home" id="/">
<section class="hero" aria-labelledby="h1"><h1 id="h1">Architecture, cut open.</h1><p class="lede">Forma designs buildings and the rooms inside them. This is House on a Long Wall. <span class="js">Drag the red line through it.</span></p>
${cutFig(P.wall, true)}
<p class="hero-act"><a class="act js" href="#/long-wall/model/slot" data-model="slot" data-id="wall">Walk in</a> <a class="act plain" href="#/long-wall">Read about the house</a></p></section>
<section id="buildings" class="line-up" aria-labelledby="h-b"><h2 id="h-b">Four buildings on one ground line, at one scale</h2><ol>${['wall', 'library', 'shed', 'baths'].map(li).join('')}</ol></section>
<section aria-label="Renderings"><ul class="spreads">${spread('wall', 'slot', 'a', '100vw')}${spread('library', 'chimney', 'b', '(max-width: 700px) 100vw, 45vw')}${spread('shed', 'tank', 'c', '(max-width: 700px) 100vw, 65vw')}${spread('baths', 'water', 'd', '100vw')}</ul></section>
<section id="practice" class="practice" aria-labelledby="h-p"><h2 id="h-p">Practice</h2><p class="big">We are eleven people in one room in Porto. We draw the section first, because that is where the light comes in.</p>
<dl class="how"><div><dt>What we take on</dt><dd>Houses, small public buildings, and interiors in buildings that already stand. Four or five at a time.</dd></div><div><dt>How a project goes</dt><dd>A visit, a section, a model at 1:50. You can cut the model before you sign anything.</dd></div><div><dt>What it costs</dt><dd>The first visit and the first section are 1,800 euros. After that, 11 to 14 per cent of the building cost.</dd></div><div><dt>Interiors</dt><dd>We draw the shelves, the lamps and the handles. If we did not draw it, we tell you who did.</dd></div></dl></section>
<section id="contact" class="contact" aria-labelledby="h-c"><div><h2 id="h-c">Tell us about a place</h2><p>This is a demo. The form checks your message and writes it out as a letter for you to copy. Nothing is sent.</p></div>
<form novalidate><div class="f"><label for="f-name">Your name</label><input id="f-name" name="name" autocomplete="name" required></div><div class="f"><label for="f-mail">Email</label><input id="f-mail" name="email" type="email" autocomplete="email" required></div>
<fieldset><legend>What is it?</legend><label><input type="radio" name="kind" value="a house" checked> A house</label><label><input type="radio" name="kind" value="a public building"> A public building</label><label><input type="radio" name="kind" value="an interior"> An interior</label></fieldset>
<div class="f"><label for="f-where">Where is it?</label><input id="f-where" name="where" required></div><div class="f"><label for="f-msg">What should we know?</label><textarea id="f-msg" name="msg" rows="5" required></textarea></div><button class="act js" type="submit">Write the letter</button><noscript><p>The form needs JavaScript.</p></noscript>
<div class="letter" hidden><h3 tabindex="-1">Your letter</h3><p class="letter-body"></p><button type="button" class="act" data-copy>Copy the letter</button> <button type="button" class="act plain" data-edit>Change it</button></div><p class="say" role="status"></p></form></section>
</div>
${projects.map(article).join('\n')}
</main>
<footer><p>Forma, its people, clients and buildings are invented. Every picture is a rendering of a model made for this page; there are no photographs.</p><p><a href="../../index.html#demos">Demo index</a></p></footer>
<dialog class="model" aria-labelledby="m-name"><h2 id="m-name" class="vh">Model</h2><div class="stage" tabindex="0" role="group" aria-label="View of the model. Drag or use the arrow keys to look around."></div><img class="ghost" alt="" hidden><p class="wait" role="status"></p>
<button type="button" class="close">Close<span class="vh"> the model</span></button>
<div class="look" role="group" aria-label="Look around"><button type="button" data-look="-1,0" aria-label="Look left"></button><button type="button" data-look="0,1" aria-label="Look up"></button><button type="button" data-look="0,-1" aria-label="Look down"></button><button type="button" data-look="1,0" aria-label="Look right"></button></div>
<div class="panel"><div class="where" role="group" aria-label="Where to stand"></div><div class="mini" aria-hidden="true"><img alt=""><i></i></div>
<div class="dials"><div class="dial cutdial"><label for="m-cut">Cut <output></output></label><input id="m-cut" type="range" min="0" max="100" step="0.5" value="0"></div><div class="dial hourdial"><label for="m-hour">Hour <output></output></label><input id="m-hour" type="range" min="7" max="18" step="0.05" value="13"></div></div></div></dialog>
<p class="vh" id="live" role="status"></p><script type="application/json" id="data">${JSON.stringify(views)}</script></body></html>
`);
