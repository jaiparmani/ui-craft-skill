# Changelog

## 2.2.1 (2026-12-31)

- Follow-up video playback sampling individually identifies all 10 geometric loaders, all 8 fluid-hover cards and all 6 liquid-glass widgets, replacing generic captions in the 54-reel inventory with actionable original design directions. Seven of nine payment-state labels now confirmed; two motifs remain inferred. Source audit is still not frame-by-frame, and no media was bundled.

## 2.2.0 (2026-12-31)

- Expanded Lottie Wizard coverage from 24 public previews to a 54-reel, individually linked caption-level source inventory after signing in. Added sampled playback findings for six selection controls, flat data motion and payment statuses. Remaining visual-only variants are marked rather than invented.
- Added 23 original implementation contracts covering duration switches, mixed selection, hold/fan/scrub gestures, direct-manipulation widgets, auth, semantic progress, charts, commerce, error screens, spatial workflows and material accents. Routed the domain-matched catalog through the main skill; no source videos or assets copied.
- Verified all 54 reel IDs are unique; documentation changes only, no runtime demo or performance claim.

## 2.1.0 (2026-12-31)

- Added the micro-interaction and living-interface guide with 24 individually credited public Lottie Wizard preview observations, supplemental portfolio references, original interaction briefs, platform choices and state/accessibility/performance acceptance tests.
- Routed tactile controls, animated forms, pull-to-configure widgets, reactive icons, assistant/payment states, animated data and living materials into the skill's normal reference selection. No source media bundled; individual reels were gated, so the index is preview-level, not a complete account archive.

## 2.0.2 (2026-12-29)

- VELOCITY and AURUM no longer freeze on a first visit, when no shaders are cached. In lab runs at desktop size the slowest tap while VELOCITY loaded fell from 4.6 s to 54 ms in Chromium (4x CPU slowdown) and from 12.8 s to 0.24 s in WebKit. VELOCITY shows its shoe sooner, then swaps in the see-through heel clip.
- Correction: the figures under 2.0.1 were measured with shaders already cached. A first visit could still freeze for seconds.
- The performance guide covers first-visit shader costs and how to test for them.

## 2.0.1 (2026-12-29)

- The VELOCITY and AURUM demos answer taps while their 3D scene starts. The slowest tap during start-up, in lab runs with a 4x CPU slowdown, fell from about 1.5 s to 40 ms and from 0.7 s to 30 ms.
- The performance guide explains how: build in slices, why `scheduler.yield()` is not enough, and what to measure.

## 2.0.0 (2026-12-29)

The skill keeps its name, install path and trigger, so installing over an older copy works. Delete the old folder first: reference files moved into subfolders.

**New**
- A decision step before any code: product category, audience, primary action, platform and an intensity dial from restrained to maximum (`references/foundations/brief.md`).
- Platform guides for web, PWA, iOS, Android and Flutter, desktop apps, tablets, foldables, ultrawide, kiosk and TV.
- 34 visual styles with what each is for, what it costs and how it goes wrong (`art-direction/`).
- Motion guides with a page of working recipes, `examples/recipes/motion-lab.html`.
- 3D, shader, glass and surface guides. Their web code blocks were run in Chromium; native code blocks were not.
- Product patterns for commerce, finance and data, media and social, work, learning and health.
- Typography and scripts (Hindi, Arabic, Hebrew, CJK), assets and licences, accessibility, performance and quality tiers.
- Scripts: `shots`, `audit`, `flow`, `perf`, `diff`, `check-links`, `selftest`. They need Playwright and add nothing to your project.
- A 36-prompt benchmark with blinded judging (`evals/benchmark`).
- Eight larger demos in `docs/demos`.
- First benchmark results: six prompts, three arms, three blinded judges (`evals/benchmark/results`). The new version averaged 47 of 60 against 40 for the previous one and 30 without a skill, and lost one prompt of five to the previous one. One run per prompt.

**Changed**
- `SKILL.md` is shorter and routes to two to four references per job instead of loading everything.
- The bundled examples were repaired after an audit: contrast, focus, target size, overflow.
- The rubber-band formula in the interaction guide and one example was missing a factor, so a drag past its limit met no resistance at first. Fixed.

**Moved**
- All reference files, from `references/*.md` to topic folders. Links to individual files from outside need updating.
