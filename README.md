# frontend-design-excellence

A [Claude Code](https://claude.com/claude-code) skill that makes Claude build frontends at the level of top product teams and award-winning studios: from clean, premium product UI (Linear, Stripe, Apple, Raycast quality) to expressive, motion-rich sites with scroll storytelling, kinetic typography, pinned sections, micro-interactions, page transitions and 3D, native-feeling mobile apps (iOS, Android, React Native, Flutter) and mobile web, and very interactive, iconic interfaces built on direct manipulation.

## See it live

**[jaiparmani.github.io/ui-craft-skill](https://jaiparmani.github.io/ui-craft-skill/)** — the skill's website, built with the skill itself.

| Page | What it shows |
|---|---|
| [Tidewise mobile app](https://jaiparmani.github.io/ui-craft-skill/examples/mobile-app.html) | Native-feeling app prototype: scrub the tide curve, drag the sheet, tap a spot |
| [Proof interactive bench](https://jaiparmani.github.io/ui-craft-skill/examples/interactive-bench.html) | Very interactive: spin the scale dial, scrub any number, poke the dough, drag the bake schedule, undo with ⌘Z |
| [Encore expressive app](https://jaiparmani.github.io/ui-craft-skill/examples/mobile-expressive.html) | "Crazy" but native mobile: tilt the foil ticket, pull the stub until it rips into your pile, flick the deck |
| [Meridian One launch](https://jaiparmani.github.io/ui-craft-skill/examples/motion-launch.html) | Expressive scroll storytelling with GSAP and Lenis |
| [Ledger](https://jaiparmani.github.io/ui-craft-skill/examples/ledger.html) | A spending dashboard as a passbook page, not KPI cards |
| [Fieldnote landing](https://jaiparmani.github.io/ui-craft-skill/examples/landing.html) | Editorial marketing page |
| [Settings form](https://jaiparmani.github.io/ui-craft-skill/examples/settings-form.html) | Forms done right |
| [With vs without the skill](https://jaiparmani.github.io/ui-craft-skill/#tested) | The same prompts built by plain Claude and with the skill, side by side |

## What it does

First the skill picks a **mode**: Product UI (apps, dashboards, forms), Premium marketing (product and launch pages), or Expressive (portfolios, studio and campaign sites). Interactivity is a third axis: when you ask for UI that is "interactive", "playful" or "iconic" (and on every marketing or expressive page) the main object on screen becomes the control — drag, scrub, spin or flick it, with springs that carry your velocity, live updates while you drag, undo everywhere, one named signature interaction, and a button and key for every gesture. Platform is a second axis: for phones it also applies mobile rules (native skeleton with a branded skin, thumb-first layout, springs that follow the finger, shared-element transitions, meaningful haptics, simulator screenshots); for expressive phone UI it goes further — a signature gesture driven by the finger, tilt or the user's data, physics with weight, haptic choreography and GPU shaders, inside calm native structure. Then it follows six steps:

1. **Brief.** Audience, the one primary action, density, a single named visual style, and an anti-template pass: name the generic version, borrow a real-world material, commit to three departures (one structural), write the copy first. Expressive work adds a concept and one signature moment.
2. **Tokens.** A closed set of spacing, type, color, radius, shadow and motion values.
3. **Hierarchy.** Size, weight, spacing and contrast first, color last. Every state designed.
4. **Motion plan.** Only motion that shows hierarchy, creates continuity or rewards interaction, built with the right tool: CSS, GSAP, Motion, Lenis, Three.js/React Three Fiber or Lottie.
5. **Render & critique.** Screenshot at 1440, 1024 and 390px, at several scroll positions and with reduced motion; run the checklist; fix; repeat.
6. **Report.** Briefly.

Step 5 is the one that matters: models can't judge a UI from its source code.

It also includes a catalog of "AI look" tells, including the newer, tasteful-looking ones (dark bento cards, one electric blue, Geist/Inter, eyebrow labels, launch-voice copy, motion on every element), an anti-template pass that runs before any code, an AI-look audit that runs on screenshots, nine visual directions, a reference library of award-winning and premium sites (Locomotive, Active Theory, Resn, Bruno Simon, Apple, Linear, Stripe, Raycast, Godly, Awwwards, Codrops, Minimal Gallery) with what to study in each, recipes for six motion patterns, a tech-stack guide, design tokens, component patterns, a mobile guide with SwiftUI, Jetpack Compose, React Native/Expo and Flutter recipes, an expressive-mobile guide (14 native-only signature moments, matched spring values across frameworks, Metal/AGSL/Skia/Flutter shaders, Core Haptics and vibration choreography, 120Hz performance, the "crazy" mobile template), an interaction guide (the three laws of very interactive UI, a direct-manipulation pattern catalog, how to design an iconic signature interaction, spring/velocity/rubber-band/detent recipes, keyboard paths, the "interactive" template and an interaction audit), a review checklist, and eight complete example pages (including a very interactive sourdough formula bench, a native-feeling mobile app prototype and an expressive "crazy but native" one).

## Install

```bash
git clone https://github.com/jaiparmani/ui-craft-skill
```

```bash
cp -r ui-craft-skill/frontend-design-excellence ~/.claude/skills/
```

Then ask Claude Code for any UI. The skill triggers on its own, or type `/frontend-design-excellence`.

## Repository layout

| Path | What it is |
|---|---|
| `frontend-design-excellence/` | The skill itself: `SKILL.md`, `references/`, `examples/`, `assets/`, `evals/` |
| `docs/` | The GitHub Pages website |
| `frontend-design-excellence-workspace/` | Test runs comparing Claude with and without the skill (open `review.html`) |

## Sources

The guidance draws on *Refactoring UI*, *Practical Typography*, Laws of UX, WCAG 2.2, Apple HIG, Material 3, Vercel Geist, Radix, shadcn/ui, and products known for design quality such as Linear and Stripe. The full annotated list is in [`frontend-design-excellence/references/sources.md`](frontend-design-excellence/references/sources.md).

## Test results

**Round 1, everyday screens** (pricing page, admin users table, signup-form restyle): with and without the skill, both versions passed all 22 objective checks. On everyday screens plain Claude already avoids the obvious mistakes. Every run with the skill screenshotted its own page and fixed real problems; this took about 3.8× longer.

**Round 2, expressive pages** (Awwwards-style studio portfolio, Apple-style earbuds launch, Linear/Raycast-style SaaS hero): **with the skill 31/31, plain Claude 28/31.** Two of plain Claude's failures are the same bug: content hidden until JavaScript runs, so a slow CDN or a script error leaves a blank page (a preloader stuck at "0", an invisible hero headline). Visually both versions are strong; the skill's runs each fixed 5–8 problems they found in their own screenshots.

**Round 3, mobile** (iPhone habit-app prototype, mobile-first restaurant booking page, Expo/React Native budgeting screen): **with the skill 25/27, plain Claude 22/27.** Plain Claude's booking page is 967px wide on a 375px phone, so iPhones load it zoomed out; the skill's run hit the same bug, saw it in its own screenshot and fixed it. Both Expo screens rendered a growing list with `ScrollView` + `map`, a gap now fixed in the skill's mobile guide.

See the side-by-side samples on the [website](https://jaiparmani.github.io/ui-craft-skill/#tested), or open `frontend-design-excellence-workspace/review-iteration-2.html` for every output and grade.
