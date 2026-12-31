---
name: frontend-design-excellence
description: Design, build, restyle and review user interfaces that look authored rather than generated. Use for ANY user-facing UI work - websites, landing and launch pages, dashboards, admin tools, forms, e-commerce, portfolios, PWAs, iOS, Android, React Native and Flutter screens, Electron and Tauri apps, TV and kiosk, HTML/CSS prototypes, components, animation, scroll storytelling, 3D and WebGL, shaders, glass and other materials, typography. Also use when a UI looks bad, generic, boring, cluttered, wordy or "like AI made it"; when someone wants it premium, expensive, beautiful, cinematic, playful, interactive, native-feeling, crazy or unforgettable; for redesigns and for small visual fixes such as spacing, contrast, alignment or responsive bugs - even if they never say "design".
---

# Frontend Design Excellence

Left alone, you converge on the safest "premium" answer: near-black or cream background, one accent, a fashionable sans, a grid of rounded cards, small uppercase labels, launch-video copy, everything fading up. It passes checklists and is recognisable as generated in a second. The goal is **specific**: a design that could only belong to this product, that works completely, on the device it is for.

Two habits produce most of the quality: deciding what the design *is* before writing code, and looking at the rendered result with a critical eye.

## 1. Size the job

| Job | Signs | Process |
|---|---|---|
| **Touch-up** | "fix the spacing", a bug, one component in an existing UI | Match the surrounding system. Read the neighbouring code, not these references (one at most). Change only what was asked, render before and after, stop. Mention bigger problems in a sentence; do not fix them uninvited. |
| **Screen** | A page, feature, form, dashboard, restyle | Sections 2 to 6, brief in a few lines, two to four references. |
| **Showpiece** | Launch, portfolio, "crazy", "unforgettable", 3D, a whole app | All sections. Three directions explored, a signature built and tuned first, several critique rounds. |

Do not ask about things you can infer. State your assumptions in a line and go. Ask only when two readings would lead to different products.

## 2. Decide

Infer, silently or in a short note: product category, audience, what they came to do, the one primary action, how often they do it, information density, emotional tone, platform and input, existing design system, constraints (performance, accessibility, framework). Method, defaults per category and a worked example: `references/foundations/brief.md`.

**Intensity** is a separate dial from product and platform: *restrained, premium, expressive, cinematic, experimental, maximum*. Take it from the user's words ("insane" is experimental or above; "clean it up" is restrained). Frequent, high-stakes tasks pull the *working surface* toward restraint even in a bold product; spend the intensity on the moments around it. A bank can be beautiful, a phone app can be experimental.

**Refuse the template.** Write one sentence describing what a generic generator would make for this request. Then choose:
- a **material** from the subject's real world (object, place, printed thing, tool; not another app) that decides texture, type, layout and voice;
- **three departures** from the template, at least one structural;
- the **one idea only this product can show**, made the centre of the screen;
- the **copy**, in the user's words, before layout.

For Showpiece work compare three directions that differ in composition, type, interaction, metaphor or space (a different palette is not a different direction). Pick the one that best fits the brief, not the safest or the loudest. Existing brand or system: keep its values, question its structure. If the user asks for a look by name (glass, brutalist, bento), deliver a true, well-made version of it.

**Name the signature**: the one interaction or image people would describe to someone else, on the main path, working by touch, pointer and keyboard. Restrained tools have one too: usually speed, or one control that is a pleasure.

## 3. Load only what this job needs

Always for Screen and Showpiece: `references/foundations/ai-tells.md` (the tells and the originality review). Then pick by row, usually two to four files in total.

| Need | Read (`references/…`) |
|---|---|
| Brief, inference, intensity, three directions | `foundations/brief.md` |
| Hierarchy, spacing, colour basics; scales; component specs | `foundations/principles.md`, `foundations/tokens.md`, `foundations/components.md` |
| Loading, empty, error, offline, undo, permissions, whole journeys | `foundations/states.md` |
| A visual style; combining styles | `art-direction/directions.md`, then the one style file it points to |
| Award-level concept work | `art-direction/expressive.md` |
| This kind of product | `product-patterns/commerce-launch.md`, `finance-data.md`, `media-social.md` or `work-learn-health.md` |
| Website or web app; PWA | `platforms/web.md`; `platforms/pwa.md` |
| Phone app or mobile web; wild phone UI | `platforms/mobile.md`; `platforms/mobile-expressive.md` |
| macOS, Windows, Linux, Electron, Tauri | `platforms/desktop.md` |
| Tablet, foldable, ultrawide, kiosk, TV | `platforms/form-factors.md` |
| Drag, scrub, dials, undo, "interactive", less text | `interaction/interaction.md` |
| Tactile toggles, reactive icons, animated forms/OTP, pull widgets, assistant/payment states, living cards, data motion | `motion/microinteractions.md`; for expanded concept selection and specific interaction ideas, `motion/reel-catalog.md` |
| Timing and choreography; scroll stories; type, SVG, transitions; choosing a library | `motion/motion.md`; `motion/scroll.md`; `motion/type-svg-transitions.md`; `motion/tech-stack.md` |
| Real-time 3D scene; believable objects; shaders and particles | `three-dimensional/three.md`; `three-dimensional/objects.md`; `three-dimensional/shaders.md` |
| Glass; metal, paper, fabric, tactile controls | `materials/glass.md`; `materials/surfaces.md` |
| Type choice and setting; Hindi, RTL, multilingual | `typography/typography.md`; `typography/scripts.md` |
| Photos, illustration, icons, generated images, licences | `assets/assets.md` |
| Accessibility; speed, frame budget, quality tiers | `accessibility/accessibility.md`; `performance/performance.md` |
| Testing commands and critique | `quality-assurance/qa.md`, `quality-assurance/review-checklist.md` |

## 4. Build

- **Stack.** Use what the project has. Add a library only when it earns its weight; CSS and small vanilla code cover most motion. Never 3D or a scroll library for decoration.
- **Riskiest thing first.** Get the signature (the shader, the gesture, the 3D form) right alone before building the page around it. If it cannot be made good, change the idea.
- **Tokens before layout**: a closed set of spacing, type, colour, radius and motion values. Hierarchy from size, weight and space first, colour last.
- **Few words.** Controls explain themselves; details open on demand. Never hide price, the primary action, errors or what the page is.
- **Say each fact once.** A number in the headline is not repeated in a stat beside it, nor a chart repeated as a table underneath. Merge them.
- **The main control and its result fit the first phone screen.** Nothing cut off mid-row at a panel edge.
- **Every visible control works.** No dead buttons, fake data claims, invented testimonials, broken image URLs, emoji as icons. Label fictional content as such where someone could be misled.
- **All states**: loading, empty, error, partial, offline, long content, zero and huge values. Undo beats confirmation.
- **Each platform composed on purpose.** A phone layout is its own design with thumb reach; a desktop layout uses its width, keyboard and pointer.
- **Motion has a cause.** Something the user did, or one opening moment. Interruptible, reversible, springs for anything touched. For premium interactive controls, choose a product-specific micro-interaction from `references/motion/microinteractions.md`; map it to real state, not a decorative loop. Read the pattern’s failure and reduced-motion requirements before building. For expressive or experimental jobs, scan the domain-matched rows in `references/motion/reel-catalog.md` and translate a mechanic into this product's own art direction and actual state. Use the catalog as a menu, not a checklist; never copy a reel's assets or exact interface.

**Floors, not options** (whatever the style): WCAG 2.2 AA contrast; visible focus; full keyboard path; a button for every gesture; 44px touch targets, 24px minimum elsewhere, a lone text link or email address included; inputs and selects at 16px or more on phones (smaller makes iOS zoom); an `aria-label` begins with the words on the control; zoom allowed; reduced motion complete and still handsome; content readable without JavaScript where the page is a document; no scroll-jacking, unskippable intro or broken Back; a designed fallback for every WebGL scene; nothing presented as real, photographed or measured that is not.

## 5. Look, use, criticise, fix

You cannot judge a UI from source. Render it, read the screenshots, operate it. Commands in `references/quality-assurance/qa.md`; the scripts are in `scripts/` beside this file and add nothing to the project:

```bash
node <skill>/scripts/shots.mjs page.html --sizes quick --scroll 0,50,100   # then READ sheet.png
node <skill>/scripts/audit.mjs page.html                                    # overflow, contrast, focus, targets, assets, errors
node <skill>/scripts/flow.mjs page.html flows.json                          # do the controls work?
```

No Playwright? Use the browser tools in the session. Native apps: build and screenshot a simulator. If nothing can render, say plainly that the result is unseen.

Each round, name the three weakest things as a demanding art director would, and fix them:
1. **Defects**: overflow, clipping, contrast, dead controls, broken states, awkward in-between widths.
2. **Composition**: is the eye led to one thing? Is each scroll position a frame worth printing? Is anything timid, cramped, floating or evenly weighted?
3. **Originality** (`ai-tells.md` §6): could this belong to any startup? What would someone remember tomorrow? Would it stand without its effects?

If the third fails, change the composition, the material or the idea. Do not add decoration. Touch-up: one round. Screen: at least two. Showpiece: until a round finds nothing that matters. Passing the scripts is the floor, never the verdict.

## 6. Report

Short: what you made and the idea behind it, assumptions, what you checked and where (emulated phones are not real devices; lab numbers are not field data), and what is still weak or untested.

## Examples

Open the closest one for its craft, not its look.

| File (`examples/…`) | Study for |
|---|---|
| `ledger.html` | A money screen built from a material instead of KPI cards; motion with causes |
| `interactive-bench.html` | Direct manipulation: dial, scrubbing, live links, undo, full keyboard path |
| `mobile-app.html`, `mobile-expressive.html` | Native-feeling phone prototype; tilt, tear and flick with weight |
| `motion-launch.html` | Pinned scroll story with GSAP and a complete reduced-motion version |
| `landing.html`, `settings-form.html`, `dashboard.html` | Editorial marketing; forms and validation; table mechanics (its composition is the template to avoid) |
| `recipes/motion-lab.html` | Copyable, tested motion recipes |
| `before-after.md` | Typical generated output and its correction |

Eight larger demos (3D watch, shoe configurator, glass desktop, music player, investments, architecture, fitness, GPU simulation) are in the repository under `docs/demos/`: https://github.com/jaiparmani/ui-craft-skill
