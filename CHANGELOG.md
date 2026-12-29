# Changelog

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
