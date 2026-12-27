# Demo contract (flagship demos)

Each demo is a different fictional product and must not share a layout, type choice or palette with another. Folder: `docs/demos/<slug>/` with `index.html`, `style.css`, `main.js` (ES modules, split if large), own `fonts/` and `assets/`. No build step, relative paths only, works from any sub-path on GitHub Pages.

**Read first** (in `frontend-design-excellence/references/`, moved into subfolders during this upgrade, use `find`): `ai-tells.md` §2 and §4, `interaction.md` §1-6 and §14, and `expressive.md` §7. Write the brief before code and put it, short, in an HTML comment at the top: audience, template refused, material, three departures, signature interaction, input map.

**Libraries.** Only `docs/vendor/` (`../../vendor/three.min.js`, `three-addons.min.js`, GSAP, ScrollTrigger, SplitText, Flip, Lenis) and only if needed. `three-addons.min.js` imports bare `three`, so use `<script type="importmap">{"imports":{"three":"../../vendor/three.min.js"}}</script>`. No CDN, no network requests, no new dependencies.

**Fonts.** Self-host 1-3 woff2 files from Fontsource (`npm pack @fontsource-variable/<name>` or `@fontsource/<name>` in a temp folder, copy the subset files and the LICENSE). OFL only. Not Inter, Geist, Space Grotesk, Instrument Serif, Playfair, JetBrains Mono. Check no other demo already uses it: `ls docs/demos/*/fonts`.

**Assets.** Make everything: geometry, canvas textures, SVG, synthesised audio. No stock photos, no third-party models, no real brands, no fake press quotes, ratings or statistics.

**Must hold**
- Every visible control works. State that a person would expect to survive a reload is in `localStorage` (wrap in try/catch).
- 320px to 3440px wide, and short landscape. The phone layout is its own composition. Desktop uses its space.
- Keyboard path and visible button for every gesture; 44px touch targets; WCAG 2.2 AA contrast; one `h1`; landmarks; `lang`; live region for results.
- `prefers-reduced-motion`: complete and still beautiful, all interaction kept. `prefers-reduced-transparency` where glass is used.
- The h1 and the core message are in the HTML and visible without JavaScript. With WebGL off, a designed static fallback (SVG, CSS or a rendered still saved as WebP), never an empty canvas.
- 3D: cap pixel ratio, adaptive quality driven by measured frame time, render on demand when idle, pause offscreen and when hidden, dispose, handle `webglcontextlost`/`restored`. Never call something photorealistic that is not.
- No scroll-jacking, no blocking preloader, native back button works. No cursor followers, eyebrow labels over every heading, launch-video copy, or emoji.
- A small text link "Demo index" back to `../../index.html#demos`.

**Prove it.** `export FDE_PLAYWRIGHT=/private/tmp/claude-501/s/633149742957/scratchpad/qa`, then from the repo root (`--root docs` is required so `../../vendor` resolves):
- `node frontend-design-excellence/scripts/audit.mjs docs/demos/<slug>/index.html --root docs --sizes full` must end with 0 fail
- `shots.mjs` at 390x844, 768x1024, 1440x900, 3440x1440, several scroll positions, plus `--reduced`, `--no-webgl`, `--no-js`. READ the PNGs (use `--out` in your scratch folder). Look hard: is it something a design director would show? Redo weak composition instead of adding decoration. At least three critique rounds.
- `docs/demos/<slug>/flows.json`: named flows for `flow.mjs` covering every primary control, with at least one drag, one keyboard-only path and one persistence-after-reload check. All pass at 1440x900 and 390x844.
- Run one browser at a time; other agents share this machine.

**Do not** touch files outside your demo folder, commit, push, or start servers that outlive you.

**Report** (under 300 words): concept, signature interaction, techniques, what you fixed after looking, remaining weaknesses stated plainly, final audit line, and up to five lessons that should change the skill, each with the concrete value or code that worked.
