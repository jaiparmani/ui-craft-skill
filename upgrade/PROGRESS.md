# Progress (resume here)

Branch `feat/universal-design-upgrade`. Commit and push at every checkpoint (owner, 27 Dec). `main` publishes the site: merge only when checks pass.
QA harness: `export FDE_PLAYWRIGHT=<folder with playwright + axe-core>`; see `frontend-design-excellence/scripts/lib.mjs`.

- [x] 1 Audit: `upgrade/AUDIT.md`
- [x] 2 Decision system in SKILL.md, `foundations/`
- [x] 3 Platforms
- [x] 4 Art direction, 30 styles
- [x] 5 Motion, recipe lab passes the audit
- [x] 6 3D
- [x] 7 Materials
- [x] 8 Product patterns, states
- [x] 9 Assets, typography
- [x] 10 Anti-generic
- [x] 11 Accessibility, performance
- [x] 12 QA scripts and guide
- [x] 13 Architecture and routing
- [x] 14 Demos: eight live, audited, flows pass in Chromium, load in Firefox and WebKit. Site shows real benchmark pages
- [x] 15 Benchmark: 6 prompts x 3 arms, 3 blinded judges, `evals/benchmark/results`. The other 30 prompts have not been run
- [x] 16 Sources and refresh process (`references/maintenance`)
- [x] Existing examples repaired
- [x] Afterwards: applied to Afterhours, live

Still open: 30 benchmark prompts not run; no real devices tested; VELOCITY and AURUM block the main thread 1.6 s and 0.8 s at start (lab, 4x CPU slowdown).
