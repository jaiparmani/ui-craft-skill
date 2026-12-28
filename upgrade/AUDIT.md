# Audit, 2026-12-27

Scope: every reference, the examples (measured), evals, graders, benchmark files, site and history at `f1d2c3e`.

## Keep
- The anti-template pass and AI-look audit (`ai-tells.md`). The strongest part of the skill.
- `interaction.md`: three laws, interaction brief, input map, spring recipes, text budget.
- `mobile.md` / `mobile-expressive.md`: matched springs across frameworks, haptics, shaders.
- The render-critique loop. Installation path, skill name and all published URLs.

## Findings, by priority

| # | Finding | Evidence | Fix |
|---|---|---|---|
| P0 | Shipped examples fail checks the skill preaches | `audit.mjs`: 7 of 8 examples fail. `dashboard.html` is 380px too wide at 390px; contrast 3.76:1 in `mobile-app`, 4.25:1 in `ledger`, 4.08:1 in `landing`; 20px targets in `interactive-bench` | Fix the examples; make the checks executable |
| P0 | Review step has no tooling | Only prose commands and three ad-hoc scripts in the workspace folder, which is not installed with the skill | `scripts/` with self-tests |
| P0 | 3D is a 6-line snippet | `tech-stack.md`: no lighting, materials, loading, quality tiers, disposal, context loss | `three-dimensional/` |
| P0 | No material guidance for the web beyond "avoid glass" | Blanket ban in the anti-slop table; no way to do glass well when asked | `materials/` |
| P1 | No desktop, tablet, foldable, TV, or PWA lifecycle guidance | grep: Electron, Tauri, macOS menus, hinge, service worker absent | `platforms/` |
| P1 | No product knowledge or journeys | One generic page-recipe list | `product-patterns/`, `foundations/states.md` |
| P1 | Typography is one section; no scripts beyond Latin | No Devanagari, RTL, variable axes or fallback metrics | `typography/` |
| P1 | No asset sourcing or licensing | absent | `assets/` |
| P1 | "Pick exactly one direction" forbids useful combination | `aesthetics.md` line 3 | Lead + accent rule for mixing |
| P1 | Contradiction: `components.md` recommends the KPI-row dashboard, blurred sticky nav, letter avatars and dot badges that `ai-tells.md` calls template tells | both files | Rewrite the page recipes |
| P1 | Contradiction: "always read" list and the full brief apply to a one-line CSS fix | SKILL.md steps are unconditional | Size the process to the task (three tiers) |
| P0 | Trigger text is cut off | `description` is 1,757 characters; Claude Code truncates at 1,536 (code.claude.com/docs/en/skills, checked 2026-12-27), so "too wordy", "details on click" and "asks for a redesign" were never visible | Rewrite under 1,024, most important first |
| P2 | Context cost | SKILL.md 22 KB, reference blurbs duplicate the files | Route table, one line each |
| P2 | Dated claims | "Chromium & Safari 26+" for scroll timelines; three 0.170; `ScrollTrigger.matchMedia` is legacy | Recheck, date every version claim |
| P2 | Universal rules that are really defaults | "never pure black", "body never below 13px", "one glow at most" | Mark as defaults with the reason |
| P2 | Evals saturate | Round 1: 22/22 both ways; single runs; assertion count, no visual judgement | 30+ prompts, rubric, blinded pairwise judging |

## Honest limits of the earlier benchmark
One run per cell, `<model-name>` never filled in, and 3 to 5 times the time and about twice the tokens with the skill. It shows fewer defects, not better design.
