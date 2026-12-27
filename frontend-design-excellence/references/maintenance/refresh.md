# Keeping this skill true

For whoever maintains the skill. Not needed while designing.

## What goes stale

| Kind | Where | Check | How often |
|---|---|---|---|
| Browser support | `motion/`, `platforms/web.md`, `platforms/pwa.md`, `materials/glass.md`, `typography/` | `npm pack @mdn/browser-compat-data`, then the feature's `support` block; webstatus.dev | Quarterly |
| Library versions and APIs | `motion/tech-stack.md`, `three-dimensional/`, `docs/vendor/` | `npm view <pkg> version`, release notes and migration guide. three.js removes things without deprecation | Quarterly, and before any new 3D demo |
| Platform guidance | `platforms/mobile.md`, `desktop.md`, `form-factors.md` | Apple HIG and release notes, Material and Android docs, Fluent; type-check Swift snippets with Xcode | June (WWDC, I/O) and September |
| Standards and thresholds | `accessibility/`, `performance/` | w3.org/WAI, web.dev/vitals | Yearly |
| Licences and font availability | `assets/`, `typography/` | The licence page itself, `npm view @fontsource/<name>` | Yearly |
| Taste | `foundations/ai-tells.md` | See below | Every model release |

Every version-sensitive claim carries a URL and a date. `grep -rnE "20[2-9][0-9]-[01][0-9]" references` lists them; start with the oldest.

## The AI look moves

Each fix becomes the next cliché: banning the dark look produced the cream-and-serif look. After a model release run eight vague prompts from `evals/benchmark/prompts.json` without the skill, put the first screens side by side, and write down what repeats. Do the same with the skill: what repeats there is the skill's own house style, and it belongs in the catalogue too.

## Changing a rule

1. Say which observed failure it prevents. No failure, no rule.
2. Prefer a value, a snippet or an example to an adjective. Prefer a default with its reason to a ban.
3. Remove or merge something. SKILL.md stays under 200 lines and its description under 1,024 characters (the listing cuts at 1,536, checked 2026-12-27 at code.claude.com/docs/en/skills).
4. Test code by running it: `examples/recipes/` is the source of truth, references quote it.
5. Run the checks:

```bash
node scripts/selftest.mjs && node scripts/check-links.mjs . ../docs ../README.md
```

6. Rerun a few benchmark prompts against the previous version, with more than one run per cell, and record failures, time and cost along with the scores.
7. Add a line to `CHANGELOG.md`.

## Sources

`references/maintenance/sources.md` lists what the rules draw on. Study principles; never copy a product's layout, assets or identity into an example.
