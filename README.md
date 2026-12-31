# frontend-design-excellence

A [Claude Code](https://claude.com/claude-code) skill that makes Claude build frontends at the level of top product teams and award-winning studios: from clean, premium product UI (Linear, Stripe, Apple, Raycast quality) to expressive, motion-rich sites with scroll storytelling, kinetic typography, pinned sections, micro-interactions, page transitions and 3D, native-feeling mobile apps (iOS, Android, React Native, Flutter) and mobile web, and very interactive, iconic interfaces built on direct manipulation.

## See it live

**[jaiparmani.github.io/ui-craft-skill](https://jaiparmani.github.io/ui-craft-skill/)** — the skill's website, built with the skill itself.

**[Motion inspiration library](https://jaiparmani.github.io/ui-craft-skill/inspiration/)** — search and filter all 54 credited reel entries, including their original implementation directions and source links.

| Page | What it shows |
|---|---|
| [AURUM watch](https://jaiparmani.github.io/ui-craft-skill/demos/aurum/) | Wind a mechanical watch by hand; the movement stores the hours. WebGL, scroll scenes, sound |
| [VELOCITY shoe](https://jaiparmani.github.io/ui-craft-skill/demos/velocity/) | Set up a running shoe part by part on a live 3D model |
| [PRISM desktop](https://jaiparmani.github.io/ui-craft-skill/demos/prism/) | A desktop made of cut glass: drag the sun and every window bends the light again |
| [NOCTURNE player](https://jaiparmani.github.io/ui-craft-skill/demos/nocturne/) | A record player with eight original pieces; installs and works offline |
| [ATLAS](https://jaiparmani.github.io/ui-craft-skill/demos/atlas/) | One question for a portfolio: what would hurt me most? Pull a border to try another mix. |
| [FORMA](https://jaiparmani.github.io/ui-craft-skill/demos/forma/) | Four buildings by a fictional practice: cut them open, walk in, change the hour |
| [PULSE](https://jaiparmani.github.io/ui-craft-skill/demos/pulse/) | A strength log you load like a bar: plates on, set done, rest. |
| [MATTER](https://jaiparmani.github.io/ui-craft-skill/demos/matter/) | One substance, four states. Heat it, stir it, and the same particles boil or freeze. |
| [Tidewise mobile app](https://jaiparmani.github.io/ui-craft-skill/examples/mobile-app.html) | Native-feeling app prototype: scrub the tide curve, drag the sheet, tap a spot |
| [Proof interactive bench](https://jaiparmani.github.io/ui-craft-skill/examples/interactive-bench.html) | Very interactive: spin the scale dial, scrub any number, poke the dough, drag the bake schedule, undo with ⌘Z |
| [Encore expressive app](https://jaiparmani.github.io/ui-craft-skill/examples/mobile-expressive.html) | "Crazy" but native mobile: tilt the foil ticket, pull the stub until it rips into your pile, flick the deck |
| [Meridian One launch](https://jaiparmani.github.io/ui-craft-skill/examples/motion-launch.html) | Expressive scroll storytelling with GSAP and Lenis |
| [Ledger](https://jaiparmani.github.io/ui-craft-skill/examples/ledger.html) | A spending dashboard as a passbook page, not KPI cards |
| [Fieldnote landing](https://jaiparmani.github.io/ui-craft-skill/examples/landing.html) | Editorial marketing page |
| [Settings form](https://jaiparmani.github.io/ui-craft-skill/examples/settings-form.html) | Forms done right |
| [With vs without the skill](https://jaiparmani.github.io/ui-craft-skill/#tested) | The same prompts built by plain Claude and with the skill, side by side |

The demos were operated with automated tests in Chromium, and loaded and checked in Firefox and WebKit at desktop and phone sizes. They have not been tested on real phones.

## What it does

The skill decides before it draws. It works out the product, the audience, the one main action, the platform and how bold to be (six steps from restrained to maximum), then follows this loop:

1. **Decide.** Name the generic version of the request and refuse it. Pick a real-world material, three departures from the template, and one signature interaction.
2. **Load only what the job needs.** `SKILL.md` is short and points to two to four reference files per job.
3. **Build.** Riskiest part first, closed token sets, few words, every visible control working, every state designed.
4. **Look, use, criticise, fix.** It screenshots the page at several sizes, operates it, and runs an accessibility and layout audit. Models cannot judge a UI from its source code, so this step matters most.
5. **Report.** What was checked, and what was not.

What the references cover:

| Area | Contents |
|---|---|
| Platforms | Web, PWA, iOS, Android, Flutter, React Native, desktop apps, tablets, foldables, ultrawide, kiosk, TV |
| Styles | 34 visual styles, with what each is for and how it goes wrong |
| Motion | Timing, scroll stories, type and SVG, page transitions, working recipes, and a [54-reel design inspiration catalog](frontend-design-excellence/references/motion/reel-catalog.md) with all exposed reel captions, sampled playback observations, and [original implementation recipes](frontend-design-excellence/references/motion/microinteractions.md) for tactile controls, authentication, dynamic widgets, icons, charts and app states |
| 3D and materials | three.js scenes, believable objects, shaders, glass, metal, paper, fabric |
| Products | Commerce, finance and data, media and social, work, learning, health; loading, empty, error and offline states |
| Type and assets | Typography, Hindi and other scripts, right-to-left, photos, icons, licences |
| Floors | WCAG 2.2 AA, performance budgets, five quality tiers |

## Install

```bash
git clone https://github.com/jaiparmani/ui-craft-skill
```

```bash
mkdir -p ~/.claude/skills && cp -r ui-craft-skill/frontend-design-excellence ~/.claude/skills/
```

Updating from an older copy: delete `~/.claude/skills/frontend-design-excellence` first, because reference files moved into subfolders. For one project only, copy the folder into that project's `.claude/skills/` instead.

Then ask Claude Code for any UI. The skill triggers on its own, or type `/frontend-design-excellence`.

## Checking a page yourself

The scripts need [Playwright](https://playwright.dev) and add nothing to your project:

```bash
npm install --prefix ~/.fde-tools playwright axe-core && npx --prefix ~/.fde-tools playwright install chromium
```

```bash
FDE_PLAYWRIGHT=~/.fde-tools node frontend-design-excellence/scripts/audit.mjs page.html
```

## Benchmark

Three AI judges scored unlabelled screenshots for five prompts. Average out of 60: no skill 30, previous version 40, this version 47. This version came first in 11 of 15 judgements and lost the dashboard prompt to the previous one. One run per prompt, so an indication, not proof: [results, judges' notes and limits](frontend-design-excellence/evals/benchmark/results/README.md).

## Repository layout

| Path | What it is |
|---|---|
| `frontend-design-excellence/` | The skill itself: `SKILL.md`, `references/`, `examples/`, `scripts/`, `evals/` |
| `docs/` | The GitHub Pages website |
| `upgrade/` | Working notes for version 2: audit, contracts, progress |
| `frontend-design-excellence-workspace/` | Test runs comparing Claude with and without the skill (open `review.html`) |

## Sources

The guidance draws on *Refactoring UI*, *Practical Typography*, Laws of UX, WCAG 2.2, Apple HIG, Material 3, Vercel Geist, Radix, shadcn/ui, and products known for design quality such as Linear and Stripe. The full annotated list is in [`frontend-design-excellence/references/maintenance/sources.md`](frontend-design-excellence/references/maintenance/sources.md).

## Test results

These three rounds tested version 1. Version 2 has its own benchmark in `frontend-design-excellence/evals/benchmark`; its results are not published yet.

**Round 1, everyday screens** (pricing page, admin users table, signup-form restyle): with and without the skill, both versions passed all 22 objective checks. On everyday screens plain Claude already avoids the obvious mistakes. Every run with the skill screenshotted its own page and fixed real problems; this took about 3.8× longer.

**Round 2, expressive pages** (Awwwards-style studio portfolio, Apple-style earbuds launch, Linear/Raycast-style SaaS hero): **with the skill 31/31, plain Claude 28/31.** Two of plain Claude's failures are the same bug: content hidden until JavaScript runs, so a slow CDN or a script error leaves a blank page (a preloader stuck at "0", an invisible hero headline). Visually both versions are strong; the skill's runs each fixed 5–8 problems they found in their own screenshots.

**Round 3, mobile** (iPhone habit-app prototype, mobile-first restaurant booking page, Expo/React Native budgeting screen): **with the skill 25/27, plain Claude 22/27.** Plain Claude's booking page is 967px wide on a 375px phone, so iPhones load it zoomed out; the skill's run hit the same bug, saw it in its own screenshot and fixed it. Both Expo screens rendered a growing list with `ScrollView` + `map`, a gap now fixed in the skill's mobile guide.

See the side-by-side samples on the [website](https://jaiparmani.github.io/ui-craft-skill/#tested), or open `frontend-design-excellence-workspace/review-iteration-2.html` for every output and grade.
