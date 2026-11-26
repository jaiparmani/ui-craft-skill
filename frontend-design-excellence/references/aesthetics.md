# Aesthetic Directions

Pick exactly one direction per project (or follow the existing brand). Each is a coherent bundle of type, color, radius, density, and detail. Mixing them is what makes UIs look accidental.

Fonts listed are free (Google Fonts / Fontsource / Vercel) unless noted. Load at most 2 families and only the weights you use.

> **Convergence warning.** Directions 1, 5 and 7 below are the most imitated looks on the web and the core of the second-generation AI look (near-black, one blue, Geist/Inter, rounded cards). They are still valid — but if you pick one, you must add a material and three departures from `ai-tells.md` §4, or the result will read as generated. When in doubt, start from a **material-led direction** (10–13) and borrow the precision of 1 only where it helps.
>
> **Typeface fatigue.** Inter, Geist, Space Grotesk, Satoshi, and Instrument Serif/Playfair italics used for one word are now default choices. Use them when the brand already does, or when you can say why; otherwise reach for type that belongs to the subject: IBM Plex Sans/Serif/Mono, Public Sans, Schibsted Grotesk, Hanken Grotesk, Bricolage Grotesque, Familjen Grotesk, Newsreader, Source Serif 4, Young Serif, Courier Prime, Martian Mono, Recursive.

---

## 1. Precise Product (Linear, Vercel, Raycast)
**Use for:** dev tools, SaaS apps, dashboards, anything "serious software".
- **Type:** Inter, Geist, or IBM Plex Sans; Geist Mono / JetBrains Mono for code & IDs. Tight heading tracking.
- **Color:** near-monochrome neutrals (cool, hue ~260); one restrained accent (blue, indigo, or violet). Dark mode is first-class.
- **Shape:** 6–8px radius, 1px hairline borders, minimal shadows.
- **Density:** compact; 14px base; 32–36px controls.
- **Details:** keyboard shortcut hints (`⌘K`), subtle hover fills, monospaced numbers, crisp 1px dividers.

## 2. Editorial (Stripe Press, Medium-era magazines, Substack premium)
**Use for:** content sites, blogs, portfolios, thoughtful marketing pages, docs.
- **Type:** a serif for display (Fraunces, Newsreader, Source Serif 4, Instrument Serif) + a clean sans for UI (Inter, Geist). Large, confident headlines; generous body (17–19px).
- **Color:** warm off-white paper (`oklch(0.985 0.008 85)`), deep ink text, one rich accent (oxblood, forest, deep blue).
- **Shape:** low radius (0–6px), rules/lines instead of cards.
- **Density:** airy; long measure discipline (65ch).
- **Details:** asymmetry, pull quotes, small caps overlines, hanging punctuation.

## 3. Warm Friendly (Notion, Airbnb, Duolingo-lite)
**Use for:** consumer apps, onboarding, productivity for non-technical users, education.
- **Type:** rounded or humanist sans — Nunito Sans, Figtree, Plus Jakarta Sans, DM Sans.
- **Color:** warm neutrals (stone, hue ~60), a cheerful but not neon accent (coral, green, sunflower), soft tinted section backgrounds.
- **Shape:** 12–16px radius, pill buttons, soft shadows.
- **Density:** comfortable; 16px base; 40–44px controls.
- **Details:** friendly microcopy, illustrations used sparingly, generous empty states.

## 4. Swiss / Brutalist-lite (Teenage Engineering, Are.na, agency sites)
**Use for:** portfolios, creative tools, events, products that want to feel bold and opinionated.
- **Type:** grotesk — Space Grotesk, Neue Montreal (paid), Archivo, Inter Tight; huge display sizes; mono for metadata.
- **Color:** stark black/white or off-white + one loud spot color (signal orange, electric blue, acid yellow).
- **Shape:** 0 radius, thick rules, visible grid.
- **Density:** variable — dramatic scale contrast between huge headlines and tiny labels.
- **Details:** uppercase mono labels, numbered sections, grid-aligned everything.

## 5. Premium Dark (Apple product pages, Arc, high-end fintech)
**Use for:** launches, premium products, media apps.
- **Type:** SF Pro / Inter Display / Geist, large and light-ish (500) on dark.
- **Color:** deep near-black (`oklch(0.14 0.01 270)`), layered surfaces, one luminous accent; a single soft glow at most.
- **Shape:** 12–20px radius on large media cards.
- **Density:** very airy, cinematic.
- **Details:** large product imagery, subtle gradient borders, restrained motion on scroll.

## 6. Data-Dense Pro (Bloomberg-lite, Retool, Datadog, spreadsheets)
**Use for:** internal tools, admin panels, analytics, ops consoles.
- **Type:** Inter or IBM Plex Sans at 13px; tabular numbers mandatory; IBM Plex Mono for IDs.
- **Color:** neutral; semantic colors carry meaning (status, deltas); accent only for selection/focus.
- **Shape:** 4–6px radius, tight borders.
- **Density:** very compact; 28–32px rows; sticky headers; zebra or hover rows.
- **Details:** right-aligned numbers, inline sparklines, filters as chips, bulk actions bar.

## 7. Soft Modern / Fintech (Mercury, Ramp, Wise)
**Use for:** finance, B2B products that need trust and warmth.
- **Type:** Inter / Geist / Manrope; large numerals for balances.
- **Color:** light warm-cool neutrals, one deep trustworthy accent (navy, deep green, ink purple).
- **Shape:** 10–12px radius, soft layered shadows.
- **Density:** medium.
- **Details:** clean charts, clear money formatting, calm success states.

## 8. Immersive Studio (Active Theory, Bruno Simon, Resn)
**Use for:** agency/studio sites, campaigns, portfolios where the experience *is* the message.
- **Type:** a distinctive display face (wide/condensed grotesk like Unbounded, Syne, Space Grotesk, or a mono like JetBrains Mono for HUD-style labels) at extreme scale; tiny uppercase labels.
- **Color:** dark stage (`oklch(0.12 0.01 260)`) or one saturated full-bleed color; light comes from the 3D scene or imagery.
- **Shape:** minimal chrome — corner-anchored nav, thin pills, little else.
- **Density:** one idea per screen.
- **Motion:** the signature is a WebGL/3D scene or a playful interaction (drag, hold, drive); transitions between scenes instead of page loads.
- **Must:** a fast static fallback, a skip/contents path, and readable text over the scene.

## 9. Kinetic Editorial (Locomotive, editorial portfolios, Minimal Gallery)
**Use for:** studio sites, case studies, culture/brand storytelling.
- **Type:** huge grotesk or high-contrast serif headlines (Inter Tight, Neue Montreal-like grotesks, Instrument Serif, Fraunces) that run off the viewport; refined small text.
- **Color:** off-white paper or near-black, plus one accent or full-bleed imagery.
- **Shape:** rules and hairlines, no cards; asymmetric grid with big negative space.
- **Motion:** smooth scroll (Lenis), mask-revealed lines, marquees, image clip/scale reveals, sticky stacking sections, page transitions.
- **Details:** grain overlay, numbered sections, custom cursor with a label on media.

---

## 10. Ledger / Print (passbooks, receipts, invoices, timetables, forms)
**Use for:** money, bookings, logistics, anything people already understand as a printed record.
- **Type:** a sober grotesk or serif for text (IBM Plex Sans/Serif, Public Sans, Source Serif 4) + a mono with honest figures for amounts and dates (IBM Plex Mono, Courier Prime, Martian Mono).
- **Color:** paper (warm off-white or pale green/blue tint), ink black or ink blue, one stamp color (red, violet) for emphasis. Dark mode = carbon copy, not neon.
- **Shape:** 0–4px radius; ruled lines, columns, perforations, margins — no cards.
- **Density:** medium–high; rows like ledger lines; totals as closing lines.
- **Details:** running balances in a margin column, rubber-stamp marks for categories/status, serial numbers, date stamps, a single signature interaction ("stamping" a new entry).

## 11. Field Notebook / Annotated (journals, research, learning, health logs)
**Use for:** personal tracking, notes, study tools, anything reflective.
- **Type:** a humanist text face (Newsreader, Literata, Source Serif) + a handwriting-adjacent or mono accent used sparingly for annotations.
- **Color:** paper, graphite, one highlighter color.
- **Shape:** grid or dot paper, margin notes, arrows and brackets drawn in SVG.
- **Details:** annotations pointing at the data ("biggest day"), underlines, circled numbers — commentary layered on content instead of extra cards.

## 12. Signage / Wayfinding (transit, events, venues, ops)
**Use for:** status boards, schedules, dashboards people glance at from a distance.
- **Type:** a DIN-like or transport grotesk (Barlow, Overpass, Public Sans, Archivo) in heavy weights; big numerals.
- **Color:** one strong field color per meaning (as transit lines do), black/white text, high contrast.
- **Shape:** bands, arrows, pictograms, strict modules.
- **Details:** information ordered by when you need it (now → next → later), not by data type.

## 13. Vernacular / Local (regional markets, local commerce, community)
**Use for:** products rooted in a place or culture.
- **Type & color:** taken from the local visual world — shop signs, packaging, tickets, textiles, hand-painted lettering — not from Silicon Valley products. Research it; avoid stereotypes and costume.
- **Details:** local number formatting and scripts done properly (₹1,23,456; bilingual labels where users read both), local metaphors (khata, passbook, receipt) for structure.

---

## Choosing quickly

| Building… | Default direction |
|---|---|
| SaaS dashboard / dev tool | Precise Product + a material and three departures |
| Internal admin / analytics | Data-Dense Pro |
| Landing page for a dev tool | Precise Product (dark) or Swiss |
| Landing page for a consumer app | Warm Friendly |
| Blog / docs / personal site | Editorial |
| Finance / banking | Ledger / Print, Soft Modern (with departures), or Vernacular |
| Personal tracking (money, habits, health) | Ledger / Print or Field Notebook |
| Status / ops board, schedules | Signage / Wayfinding |
| Product launch / premium hardware | Premium Dark |
| Portfolio / creative studio | Kinetic Editorial, Swiss or Immersive Studio |
| Campaign / award-submission / experiential site | Immersive Studio or Kinetic Editorial |
| Premium product launch | Premium Dark or Precise Product + scroll storytelling |

If the user gives a reference ("like Linear", "like Stripe"), study what makes that product distinctive (see `sources.md`) and match the *principles* (spacing rhythm, type choices, restraint) — don't clone their branding, logos, or copy.
