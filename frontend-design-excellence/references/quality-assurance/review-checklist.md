# Visual review checklist

For the critique in SKILL.md step 5. Run it against screenshots, not code. How to get them: `references/quality-assurance/qa.md`. Items the scripts already measure are marked (audit). The numbers are defaults: break one on purpose, not by accident.

## 1. The squint test (5 seconds)
- [ ] Blur your eyes: is the most important thing the most visually prominent?
- [ ] Is there exactly one primary action per view?
- [ ] Can you tell what the page is for within 5 seconds?

## 2. Spacing & alignment
- [ ] Gaps within groups are clearly smaller than gaps between groups.
- [ ] Shared left edges line up across sections; nothing is 2px off.
- [ ] Nothing feels cramped — especially card padding, button padding, table cells.
- [ ] Nothing floats in a sea of space either (unconstrained widths on large screens).
- [ ] All values come from the spacing scale.

## 3. Typography
- [ ] Few sizes (about 6) and weights (about 3), each clearly different from the next.
- [ ] Body lines ≤ ~75 characters.
- [ ] Headlines don't end in a single orphaned word; large headings have tightened tracking.
- [ ] Numbers in tables/stats are tabular and right-aligned.
- [ ] No all-caps body text; no ultra-thin weights.

## 4. Color & contrast
- [ ] Accent is used sparingly (≤ ~10% of the screen) and consistently means "interactive/primary".
- [ ] Muted text still passes 4.5:1 (check placeholder and meta text especially).
- [ ] Neutrals are chosen, not leftover gray. Pure black or white is a decision (OLED media, print contrast), not a default.
- [ ] Semantic colors only where they carry meaning.
- [ ] Dark mode (if present) isn't just inverted; elevated surfaces are lighter.

## 5. Surfaces & depth
- [ ] No card-in-card; no unnecessary boxes around sections.
- [ ] Shadows are subtle and consistent; borders are 1px and low contrast.
- [ ] Radii are consistent; nested radii look concentric.

## 6. Content & copy
- [ ] Realistic content (no lorem ipsum, no "Item 1, Item 2").
- [ ] Copy is specific; button labels are verbs.
- [ ] Long strings, zero values, and empty lists have been considered.

## 7. States
- [ ] Hover, focus-visible, active, disabled designed for buttons, links, inputs.
- [ ] Empty, loading, and error states exist for data views.
- [ ] Form validation errors are visible, near the field, and in text (not color alone).

## 8. Responsiveness
- [ ] At 390px: no horizontal scroll (audit), tap targets ≥ 44px, nav collapses sensibly, tables scroll or reflow.
- [ ] At 1440px+: content constrained, no comically wide lines or stretched buttons.
- [ ] Check the in-between width too (~1024px): logo strips, nav links and multi-column rows are what break there.
- [ ] Text never touches the viewport edge. Common cause: a section class using `padding: 96px 0` shorthand that silently overrides the container's side padding — use `padding-block` for vertical section spacing.
- [ ] Page width equals viewport width at 390px (check `document.documentElement.scrollWidth`). Common cause: a grid column of `1fr` containing a `<pre>`, code block or long URL — `1fr` won't shrink below its content. Use `minmax(0, 1fr)` and give long code its own `overflow-x: auto`.
- [ ] Visually hidden inputs (custom radios/checkboxes inside chips, date strips, segmented controls) don't escape their scroll container: an `position: absolute` input whose label isn't `position: relative` gets placed against a far ancestor and silently widens the whole page — on a phone the page then loads zoomed out. Give the label `position: relative` and re-check `scrollWidth`.
- [ ] Short UI strings (tabs, buttons, toolbar labels) never wrap mid-label; use `white-space: nowrap` and shorter copy.

## 9. Motion (if anything animates)
- [ ] Each animation communicates hierarchy, creates continuity, or rewards interaction. Cut the rest.
- [ ] Motion varies by role (type, media, lists differ); one thing moves at a time.
- [ ] Screenshots at several scroll positions show good compositions, no half-revealed limbo.
- [ ] With reduced motion emulated, the page is complete and still looks designed.
- [ ] Content is visible if JS or a CDN fails; console has no errors.
- [ ] Only transform/opacity/clip-path animate; no stutter on fast scroll; pinning and parallax are simplified on phones.

## 10. Originality
Run the review in `references/foundations/ai-tells.md` §6. Passing sections 1 to 9 does not mean it looks designed.

## 11. Interaction (if the UI should be interactive, and for every Premium/Expressive page)
Use it, don't just look at it: drag, scrub and press keys with the browser tools and screenshot mid-gesture. Full audit in `references/interaction/interaction.md` §13.
- [ ] Poke test: the five things the eye lands on first respond meaningfully; the main subject *is* a control.
- [ ] While dragging or scrubbing, at least three dependents update every frame; nothing waits for "Apply".
- [ ] One named signature interaction on the main path, with a threshold, momentum and a lasting result.
- [ ] Press feedback on pointerdown; drags rubber-band at limits; flying objects can be grabbed mid-flight.
- [ ] ⌘Z undoes; Esc cancels a drag; every gesture has a visible button and a keyboard path.
- [ ] Text audit: first screen ≤ ~60 words (≤ 40 for a hero); no instructions paragraph; ≤ 1 visible sentence per section; longer explanations sit behind a click with a visible affordance; price, primary action and errors are never hidden.
- [ ] No "interactive" template: cursor follower, tilt on every card, magnetic everything, confetti on every click.

## Output
Write down the three to five problems that matter most, fix them, look again. If originality fails, the fix is structural (`references/foundations/ai-tells.md` §7), not more polish on the same template.
