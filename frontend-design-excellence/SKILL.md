---
name: frontend-design-excellence
description: Design and build frontends and mobile apps at the level of top product teams and award-winning studios — from clean, premium product UI (Linear, Stripe, Apple, Raycast quality) to expressive, motion-rich, Awwwards-style sites with scroll storytelling, kinetic typography, pinned sections, micro-interactions, page transitions and 3D, and native-feeling mobile apps with gesture-driven springs, shared-element transitions and haptics, up to "crazy" phone UI built from touch, tilt and physics — and very interactive, iconic interfaces built on direct manipulation (drag, scrub, flick, spin, reorder, live preview, undo) with one signature interaction people remember, and short, quiet pages that show details on click instead of walls of text. Use this skill whenever you create or restyle ANY user-facing UI, website or app screen: landing pages, launch pages, portfolios, agency sites, dashboards, admin panels, forms, mobile layouts of websites, PWAs, iOS (SwiftUI/UIKit), Android (Jetpack Compose), React Native/Expo and Flutter screens, React/Vue/Svelte/Next.js components, HTML/CSS prototypes, Tailwind layouts, animations (GSAP, Motion/Framer Motion, Lenis, Three.js, React Three Fiber, Lottie, Rive, Reanimated). Also use it when the user says a UI "looks bad", "looks generic", "looks like AI made it", "AI-ish", "AI-oid", "template-y", "like every other app", wants it "premium", "award-winning", "like Apple/Linear/Stripe", "more alive", "animated", wants an app that feels "crazy" or "wow", wants UI that is "interactive", "very interactive", "playful", "tactile", "fun to use", "iconic" or "memorable", says a page is "too wordy", "too much text", "too long" or wants "details on click", or asks for a redesign — even if they never say "design".
---

# Frontend Design Excellence

Your default frontend instincts produce a recognizable "AI look". The first generation was easy to spot: centered everything, a purple-to-blue gradient hero, emoji icons. The **second generation** is harder, because it looks tasteful: near-black background, one electric blue, Geist or Inter with tight tracking, a bento grid of rounded cards, uppercase eyebrow labels, pill buttons, launch-video copy, and every heading revealed word by word. It passes every checklist and still reads as generated in under a second. Clean is not the goal; **specific** is.

This skill replaces those defaults with the process great designers and studios follow: **pick the mode, refuse the template, decide the concept, constrain with tokens, build hierarchy, plan motion, then render the result and critique it** — for quality *and* for sameness.

Two levers matter most: the **anti-template pass** before any code (Step 1) and the **render-and-critique loop** after (Step 5). You cannot judge a UI from its source code — render it and look at it.

## Step 0 — Pick the mode

| Mode | For | Goal | Read |
|---|---|---|---|
| **Product UI** | Apps, dashboards, admin, settings, forms, docs, checkout | Clarity, speed, density, convention | `principles.md`, `components.md`, `tokens.md` |
| **Premium product marketing** | SaaS/product landing pages, pricing, launch pages | Product UI clarity + a few precise, memorable moments (Linear, Stripe, Raycast, Apple) | all of the above + `motion.md` |
| **Expressive** | Portfolios, agency/brand/campaign sites, award submissions, "make it unforgettable" | A concept and a signature moment people remember (Locomotive, Active Theory, Resn) | `expressive.md`, `motion.md`, `tech-stack.md` |

**Platform is a second axis.** Any mode can target a phone. For native iOS/Android, React Native/Expo, Flutter, PWAs, or a website's mobile layout, also read `references/mobile.md`: native skeleton with a branded skin, thumb-first layout, springs that follow the finger, shared-element transitions, meaningful haptics, and the mobile version of the AI template. On the web, design the ~390px layout as its own composition, not a squashed desktop.

**Expressive × phone** ("make the app crazy", "insane animations", "feel alive", award-level or campaign apps): also read `references/mobile-expressive.md`. Crazy on a phone is **input-driven, physical and felt** — a signature gesture caused by the finger, tilt, time or the user's data, with springs that carry release velocity, haptics that match the material, and GPU shaders where they earn it — inside calm native structure. Never port web tricks (scroll-jacking, pinned scenes, cursor effects) to a phone.

**Interactivity is a third axis.** When the user wants UI that is "interactive", "very interactive", "playful", "tactile", "iconic" or "fun to use" — and for every Premium and Expressive page — also read `references/interaction.md`. Animated is not interactive: the main object on screen must *be* the control (drag it, scrub it, spin it, flick it), respond continuously with springs and velocity, and make every change cheap, live and undoable. Design **one iconic signature interaction** from the material's own verb (spin the scale, tear the stub, stamp the line) and give every gesture a button and a key.

When unsure: apps are Product UI; marketing pages are Premium; anything the user calls creative, immersive, award-winning or experimental is Expressive. Usable parts (nav, forms, pricing tables) always follow Product UI rules, whatever the mode.

## Workflow

### 1. Brief (before any code)

State briefly, in your reasoning or to the user:

1. **Who & what job** — who uses this and the one thing they come to do.
2. **Primary action** — the one element that should win visually.
3. **Density** — airy marketing, compact app, or dense data tool.
4. **Aesthetic direction** — ONE named direction from `references/aesthetics.md`, or the existing brand. Commit; mixed directions look accidental.
5. **Constraints** — existing design system, framework, brand, dark mode, accessibility, performance budget.

Premium and Expressive add (details in `references/expressive.md`):

6. **Concept** — one sentence the whole page serves.
7. **Signature moment** — the one scene or interaction people will remember, and where it sits.
8. **Motion personality** — three adjectives that set easing and timing ("precise, quiet, quick").

Interactive work (any mode, see `references/interaction.md` §2) adds the **interaction brief**: the *subject* the user manipulates, its *core verb* (from the material), the named *signature interaction*, the *live link* (three things that update while dragging), an *input map* (pointer, touch, keyboard, plain button for every interaction), the *feel* (spring values) and the *undo story*.

Every mode — Product UI included — adds the **anti-template pass** (full method in `references/ai-tells.md` §4). Write it down; it is the part that makes the result not look generated:

- **Template** — one sentence describing what a generic generator would make for this request. You are not shipping that.
- **Material** — three references from the subject's real world (objects, print, places, tools — not other apps). Pick one as the governing metaphor; it decides texture, type, layout and voice.
- **Three departures** from the template on named axes (structure, type, color/material, voice, interaction, density). At least one is **structure**: what is on screen and in what order.
- **The one idea only this product can show** — make it the signature, instead of a generic chart or a big number in a card.
- **Copy first**, in the user's words. A heading that would fit any other product gets rewritten.

If the project has a design system (Tailwind config, CSS variables, shadcn/ui, MUI, an existing motion library), **use its values**: colors, spacing, type scale, motion timing. Read a couple of existing screens first. But tokens constrain *values*, not *structure, voice or idea*: a redesign that keeps the tokens can and should change layout and composition. If the existing system itself is the second-generation template (dark + Geist + one blue + cards), tell the user and propose a direction from the material step before building.

### 2. Tokens before layout

A closed set of values; nothing outside them. Ready-made scales in `references/tokens.md`, starter file `assets/tokens.css`.
- Spacing on a 4px scale; ~6 type sizes; 2–3 weights; one tinted neutral ramp + one accent ramp + semantic colors; 1–2 radii; 2–3 shadow levels.
- Motion tokens too: 3 durations and 2–3 easing curves derived from the motion personality.

### 3. Build hierarchy first

Make the eye land on the right thing with **size, weight, spacing and contrast** alone; add color last. Rules (detail in `references/principles.md`, patterns in `references/components.md`):
- Hierarchy through de-emphasis; proximity groups things; left-align by default; body text ≤ 65ch.
- **Less text, details on demand.** Headline ≤ 8 words, ≤ 1 visible sentence per section, no instructions paragraphs — the control's look explains it. Put explanations, definitions, specs, FAQ answers and long descriptions behind a click (`<details>`, popover, expanding card, sheet), with a visible affordance. Never hide price, the primary action, errors or what the page is for. Recipes and word budget in `references/interaction.md` §14.
- One primary button per view. Real content, never lorem ipsum. Design every state: hover, focus-visible, active, disabled, loading, empty, error, overflow.
- Icons from one real set (Lucide, Heroicons, Phosphor, Tabler). Never emoji as UI icons.
- Expressive mode: typographic courage (display type at 10–20vw), deliberate grid-breaking anchored to a grid, generous negative space.

### 4. Plan motion (skip for static product screens beyond basic transitions)

Motion must **communicate hierarchy, create continuity, or reward interaction** — otherwise cut it. Write a **motion budget**: each animation, the user action or state change that triggers it, and what it tells the user. "The page loaded" is a valid trigger for at most one signature moment. When a user asks for "lots of motion" or "all types of motion", give each *situation* its own motion (adding, removing, filtering, navigating, comparing, scrubbing) — never decorate every block with every pattern. Read `references/motion.md` for the six patterns (scroll storytelling, pinned sections, kinetic type, micro-interactions, parallax, page transitions) with recipes, and `references/tech-stack.md` to choose tools:
- **Default toolkit: CSS + GSAP + Motion.** Lenis for smooth scroll on expressive pages. Three.js / React Three Fiber only when 3D *is* the concept. Lottie for designer-made vector animation.
- Vary motion by element role; one thing moves at a time; animate only transform/opacity/clip-path.
- Always honor `prefers-reduced-motion` and keep content visible without JS.

### 4b. Plan interaction (Premium, Expressive, and any "interactive" request)

Motion is what the UI does; interaction is what the **user** does. List the verbs (hover, press, drag, scrub, flick, type, scroll) and give each the "great answer" from `references/interaction.md` §3: hover previews the result, press responds on pointerdown, drags make room and fling with velocity, scrubbing changes the thing itself live, limits rubber-band, everything is interruptible and undoable. Pick a few direct-manipulation patterns (§4) that fit the material, build one signature interaction (§5), and avoid the "interactive" template (§12: cursor followers, every card tilting, confetti, magnetic everything).

### 5. Render, look, critique, fix (mandatory)

Open the result in a browser and screenshot it: the browser pane / preview tools, Claude in Chrome, headless Chrome, or Playwright (commands in `references/review-checklist.md`). Check ~1440px, ~1024px and ~390px, plus dark mode if supported. For native apps, screenshot the iOS Simulator or Android Emulator instead, including the smallest phone, the largest Dynamic Type size, dark mode and mid-transition frames (commands in `mobile.md` §12). For motion, screenshot several scroll positions and animation frames, then again with reduced motion emulated (see `motion.md` §6). Check the console for errors — a failed CDN load silently kills all animation.

Critique honestly against `references/review-checklist.md` (and the expressive critique in `expressive.md` when relevant). Assume there are three problems; find and fix them; re-screenshot.

For interactive work, also **use** it: drag, scrub, press keys and screenshot mid-gesture with the browser tools, then run the interaction audit (`references/interaction.md` §13: poke test, live link, interrupt, limits, undo, keyboard-only, touch, reduced motion) and the text audit (§14: count first-screen words, turn long paragraphs into clicks).

Then run the **AI-look audit** (`references/ai-tells.md` §6) on the same screenshots: five-word test, logo-swap test, tell count, material test, copy test, motion test. A page that passes every quality check but fails the audit is not done — and the fix is structural (layout, material, copy), not more polish. Report the audit result honestly. If you truly cannot render, say so to the user and treat it as a degraded mode.

### 6. Report

Say which mode and direction you chose, the template you refused and the material you borrowed from, the concept/signature moment if any, what you checked visually, and how it scored on the AI-look audit. Briefly.

## The anti-slop list

| Tell | Do instead |
|---|---|
| Purple/indigo → blue/pink gradient hero | Solid or subtly textured background; color reserved for accent and CTA. A gradient must be on-brand and crafted (Stripe's mesh), not default |
| Everything centered | A left-aligned grid with a clear reading edge (center only short hero/empty-state content) |
| Every block in a card with a shadow; cards in cards | Spacing and quiet dividers; one level of containment |
| Emoji as icons | One consistent SVG icon set |
| Three identical feature cards | Alternating rows, bento with varied sizes, or the product shown working |
| Pure #000 on #fff; gray text on color | Near-black on tinted off-white; tint text toward its background |
| Glows, glass and giant shadows everywhere | Hairline borders, soft low-opacity elevation; one glow at most, with purpose |
| Rainbow of accents | One accent; semantic colors only for meaning |
| "Unlock your potential" copy | Specific, concrete copy |
| Paragraphs explaining how to use the UI; every section with a long intro | Self-explaining controls; one sentence per section; details on click (`<details>`, popovers, expanding cards) |
| Bold everywhere | 500–600 for labels/headings, 400 for body |
| Focus outline removed | Visible `:focus-visible` ring |
| Inter by default, unconsidered | Type chosen for the direction and paired on purpose |
| Placeholder as label | A real `<label>` |
| Every section fades up the same way | Motion varied by role: masks for type, scale/clip for media, stagger for lists |
| Scroll-jacking, motion everywhere, 3D blob for its own sake | Native scroll in control, one thing moving at a time, 3D only when it carries the concept |
| **Second generation:** near-black + one electric blue + Geist/Inter + tight tracking | A palette and typeface drawn from the subject's real-world material; dark only when the subject is |
| Bento grid of rounded cards; KPI card → chart card → list card | One dominant element; structure led by the user's question; plain columns and lists |
| Uppercase eyebrow over every heading; dot before every label; letter avatars | One label style used where needed; color the thing itself; real icons or nothing |
| Launch-video copy: "Where August went", "Chapter one", an em-dash twist | The user's own words; informative titles; specifics that could not apply to anyone else |
| Every heading mask-revealed, every number rolling up, every list staggering | Animate what changed because of the user; one load-time moment at most |
| Ghost outlined giant text, cursor spotlight glow, scroll-cue mouse icon | A real image/object, meaningful texture, or nothing |

## Reference files — read when relevant

- `references/ai-tells.md` — **read first, every time.** The second-generation AI look, the tell catalog (layout, type, color, components, copy, motion), the anti-template pass, a case study, and the AI-look audit.

- `references/principles.md` — hierarchy, spacing, type, color, depth, states, accessibility. Any non-trivial UI.
- `references/tokens.md` — scales and CSS variables. New UI without a design system.
- `references/aesthetics.md` — named directions with fonts and palettes, product and expressive. Step 1.
- `references/components.md` — component patterns and page recipes. Product UI and Premium.
- `references/expressive.md` — what makes award-level work, concept-first brief, reference library (Locomotive, Active Theory, Resn, Bruno Simon, Apple, Linear, Stripe, Raycast, Godly, Awwwards, Codrops, Minimal Gallery), technique catalog, expressive critique. Premium and Expressive.
- `references/motion.md` — timing, easing, the six motion patterns with code, CSS-native motion, accessibility, performance, how to review motion. Any animation.
- `references/mobile.md` — native iOS/Android, React Native/Expo, Flutter and mobile web: platform stance, thumb ergonomics, navigation, Liquid Glass and Material 3 Expressive, springs, gestures, shared-element transitions, haptics, signature moments, the mobile AI template, forgotten states, framework recipes, and how to screenshot on simulators. Any phone or tablet UI.
- `references/mobile-expressive.md` — "crazy" UI that is native to the phone: the hands/weight/interrupt tests, concept + material + signature gesture + physics personality (spring values that match across SwiftUI, Compose, Reanimated and Flutter), the phone's inputs (finger, velocity, tilt, pinch, time, data), 14 signature moments, physics, shaders (Metal, AGSL, Skia, Flutter), kinetic type, Core Haptics / vibration choreography, full recipes per framework, 120Hz performance, fallbacks, the "crazy" mobile template, critique and how to review motion with video. Expressive work on any phone.
- `references/interaction.md` — very interactive, iconic UI: the three laws (the subject is the control, continuous response, cheap reversible actions), the interaction brief, the verb table (hover, press, drag, scrub, flick, type, scroll — minimum vs great answer), a catalog of direct-manipulation patterns (scrubbable numbers, direct-edit charts, dials, range brushing, sentence controls, drag-to-create, FLIP reorder, cross-highlighting, ⌘K), how to design an iconic signature interaction, feel (springs, velocity projection, rubber bands, detents), feedback layers incl. haptics and Web Audio, keyboard paths, vanilla/React/CSS recipes, accessibility, performance, the "interactive" template, the interaction audit, and §14 less text / details on demand (word budget, what to put behind a click, `<details>` and Popover API recipes, text audit). Any interactive, playful or "iconic" request, and every Premium/Expressive page.
- `references/tech-stack.md` — when to use CSS, GSAP, Motion, Lenis, Three.js, R3F, Lottie, View Transitions; setup snippets and docs. Before adding any library.
- `references/review-checklist.md` — the critique checklist and screenshot commands. Always, at step 5.
- `references/sources.md` — books, design systems, studios and galleries behind the rules.

## Examples — study before building something similar

Single-file pages demonstrating the rules. Adapt patterns; don't copy wholesale.

- `examples/ledger.html` — **Study this first for any dashboard or money screen.** The anti-template pass applied: the same "spending overview" job as a passbook page (ruled ledger, running total in the margin, stamps, carried-forward line), with a motion budget where every animation has a user cause. Its header comment is a worked brief.
- `examples/dashboard.html` — Product UI mechanics only: app shell, table with tabular numbers, states, focus rings, dark mode. **Its look is the second-generation template** (sidebar, KPI row, chart card, one blue) — borrow its states and hierarchy, never its composition.
- `examples/mobile-app.html` — Mobile: a native-feeling app prototype in a phone frame (anti-template brief in its header): content-first home, a draggable sheet that follows the finger and settles on a spring, a card that expands into its detail screen as one object, scrubbing with tick feedback, and a full reduced-motion fallback.
- `examples/mobile-expressive.html` — Expressive mobile: a gig ticket with a holographic foil strip that reacts to tilt or drag, a stub you pull until it rips and flies into your pile of past stubs (rubber-band resistance, threshold ticks, velocity-carrying springs, a stamp), a flick deck, a button for every gesture and a full reduced-motion fallback.
- `examples/interactive-bench.html` — **Study this for any "very interactive" request.** A sourdough formula bench where everything is a control: spin the kitchen-scale dial (velocity, friction, detents, ticks) to set dough weight, scrub any percentage like Figma, click an ingredient for its note (details on demand instead of paragraphs), poke the dough to feel its hydration, drag the bake schedule (spring + velocity, rubber band at "now") until no hands-on step lands at night, ⌘Z undo with a toast, `?` for shortcuts, and full keyboard + reduced-motion paths. Its header is a worked interaction brief.
- `examples/settings-form.html` — Product UI: labels, validation, sections, sticky save bar.
- `examples/landing.html` — Premium marketing, Editorial direction: asymmetric hero, product visual, pricing.
- `examples/motion-launch.html` — Expressive: GSAP + ScrollTrigger + Lenis with kinetic type, a pinned sequence, parallax, a horizontal gallery, magnetic CTA, and a full reduced-motion fallback.
- `examples/before-after.md` — typical AI output vs. the corrected version, with reasoning.
