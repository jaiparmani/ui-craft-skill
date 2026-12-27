# Accessibility: WCAG 2.2 AA in design and code

Criteria from https://www.w3.org/TR/WCAG22/ (Recommendation of 12 Dec 2024), checked 2026-12-27. Conformance is a floor.

## Contents
1. Numbers
2. Keyboard models
3. Focus: dialogs, routes, virtual lists
4. Names and live regions
5. Contrast, user preferences, forced colours
6. Size, gestures, dragging
7. Zoom, reflow, text
8. Motion, media, canvas, charts
9. Testing and what automation misses

## 1. Numbers

| Rule | Value | SC |
|---|---|---|
| Text contrast | 4.5:1; large (24px, or 18.66px bold) 3:1 | 1.4.3 AA |
| Controls, focus indicators, meaningful graphics | 3:1 against adjacent | 1.4.11 AA |
| Pointer target | 24×24 CSS px, or spacing: 24px circles on undersized targets do not intersect others. Also exempt: inline, equivalent, user-agent, essential | 2.5.8 AA |
| Enhanced target | 44×44. Default for touch and primary actions | 2.5.5 AAA |
| Text resize | 200% without loss | 1.4.4 AA |
| Reflow | 320 CSS px wide without two-direction scrolling (maps, data tables, games excepted) | 1.4.10 AA |
| Text spacing override | line height 1.5, paragraph 2×, letter 0.12em, word 0.16em: nothing clips | 1.4.12 AA |
| Auto-moving content over 5s beside other content | pause/stop/hide | 2.2.2 A |
| Flashing | no more than 3 per second | 2.3.1 A |

Also: focused element not entirely hidden by sticky UI (2.4.11 AA); help in a consistent place (3.2.6 A); no redundant entry (3.3.7 A); no memory or puzzle test to sign in without an alternative or aid (3.3.8 AA); legal, financial and data submissions reversible, checked or confirmable (3.3.4 AA). 2.4.13 Focus Appearance and 2.3.3 Animation from Interactions are AAA: adopt them anyway.

## 2. Keyboard models
Use native elements first; they bring the model free. For custom widgets follow https://www.w3.org/WAI/ARIA/apg/patterns/ . One Tab stop per composite widget, arrows inside (roving `tabindex` or `aria-activedescendant`).

| Widget | Keys |
|---|---|
| Button / link | Enter and Space / Enter |
| Checkbox, switch | Space |
| Radio group, tabs, toolbar, menu | arrows move; Home/End; tabs may activate on arrow only if content is instant |
| Menu button | Enter/Space/Down opens on first item; Esc closes and returns focus |
| Listbox, combobox | arrows, type-ahead, Enter selects, Esc closes then clears; focus stays in the input for combobox |
| Dialog | Tab cycles inside; Esc closes |
| Slider | arrows step, PageUp/Down large step, Home/End |
| Grid | arrows between cells; Enter to interact, Esc to leave the cell |
| Tree | Right opens or enters, Left closes or goes to parent |
| Disclosure | Enter/Space; `aria-expanded` |

Do not use `role="menu"` for site navigation. No positive `tabindex`. Single-character shortcuts need off or remap (2.1.4). Provide a skip link.

## 3. Focus
- **Dialog:** `dialog.showModal()` makes the rest inert and handles Esc. Set initial focus deliberately (`autofocus` on the first field, or the least destructive button). If the opener was removed, focus the next logical thing yourself.
- **SPA route change:** update `document.title`, then focus the new view's `h1` (`tabindex="-1"`) and reset scroll; on Back restore scroll and focus. Test that the screen reader hears it once.
- **Deleted or replaced content:** never let focus drop to `body`.
- **Virtual lists:** keep the focused row mounted even when scrolled away; set `aria-setsize` and `aria-posinset` (or `aria-rowcount`/`aria-rowindex`); arrow and page keys scroll the target in before focusing; browser find will miss unmounted rows, so provide search.
- **Visible focus:** `:focus-visible { outline: 2px solid; outline-offset: 2px }` in a colour with 3:1 on every surface. Never a `box-shadow`-only ring (lost in forced colours). `scroll-padding` equal to sticky bar height.

## 4. Names and live regions
- Every control has a name; the accessible name contains the visible label (2.5.3). Prefer visible text, then `aria-labelledby`, then `aria-label`. `aria-label` on a plain `div` is unreliable.
- Icon buttons: name the action and object ("Delete invoice 204"). Decorative SVG `aria-hidden="true"`.
- State via `aria-expanded`, `aria-pressed`, `aria-selected`, `aria-current`, `aria-invalid`, `aria-busy`; do not also change the name.
- Status messages without focus move (4.1.3): `role="status"` (polite) for results and progress, `role="alert"` only for urgent errors. The region must exist in the DOM before the text goes in. Short, debounced ("12 results"), never per keystroke or per token.

## 5. Contrast, preferences, forced colours
- Over images or video: add a scrim or solid backing and measure against the worst pixel behind the text, at every crop. Over glass: measure with the darkest and lightest content that can scroll under; raise opacity until both pass.
- Placeholder and muted text are the usual failures. Disabled controls are exempt but must still be perceivable.
- Never colour alone (1.4.1): add text, shape, pattern.

```css
.glass { background: rgb(255 255 255 / .72); backdrop-filter: blur(16px); }
@media (prefers-reduced-transparency: reduce) { .glass { background: #fff; backdrop-filter: none; } }
@media (prefers-contrast: more) { :root { --text-muted: var(--text); --border: currentColor; } .glass { background: #fff; backdrop-filter: none; } }
@media (forced-colors: active) {
  .btn, .card, .input { border: 1px solid; }       /* backgrounds and shadows are removed */
  .selected { outline: 2px solid Highlight; }
  .icon { fill: currentColor; }
}
```
`prefers-reduced-transparency`: Chrome 118+, Firefox behind a flag, not Safari; so the default must already be legible. `prefers-contrast`: Chrome 96, Firefox 101, Safari 14.1. `forced-colors`: Chromium and Firefox 89+; `active` never matches in Safari. Source: https://github.com/mdn/browser-compat-data/blob/main/css/at-rules/media.json (checked 2026-12-27). Use `forced-color-adjust: none` only for colour that is the content (swatches), with a text label.

## 6. Size, gestures, dragging
- Enlarge small controls with padding or a pseudo-element, not by scaling the glyph. Keep 8px between touch targets (default).
- **Dragging (2.5.7):** every drag needs a single-pointer non-drag path, not just keyboard: move up/down buttons, "Move to…" menu, click source then destination, tap on a slider track, numeric input.
- Path or multi-finger gestures (swipe, pinch) need a single-tap alternative (2.5.1). Act on pointer up, allow sliding off to cancel (2.5.2). Shake or tilt needs a control and an off switch (2.5.4).
- Hover or focus content is dismissible (Esc), hoverable and persistent (1.4.13); nothing hover-only.

## 7. Zoom, reflow, text
- Test a 1280px window at 400% zoom (equals 320 CSS px) and 200% text only. No `maximum-scale` or `user-scalable=no`.
- Type in `rem`; `clamp()` must include a `rem` term and keep max at most 2.5× min, or zoom stalls. Containers use `min-height`, not fixed height.
- At 320px: `minmax(min(100%, 16rem), 1fr)`, `min-width: 0` on flex children, unstick tall sticky elements in short viewports, scroll wide tables inside their own labelled region.
- Set `lang` on the page and on foreign passages; support text direction.

## 8. Motion, media, canvas, charts
- **Reduced motion:** remove travel, zoom, parallax, spin and auto-play; keep short fades and state feedback. Gate JS animation too, and listen for changes:
```js
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const apply = () => mq.matches ? stopMotion() : startMotion();   // yours
mq.addEventListener('change', apply); apply();
```
- **Media:** captions for prerecorded video with sound (1.2.2), live captions (1.2.4), audio description (1.2.5), transcript for audio-only (1.2.1). Nothing autoplays with sound; give pause.
- **Canvas/WebGL:** the information and every action also exist in DOM: a parallel list or controls that drive the same state, `role="img"` with a name for static renders, static image fallback. A canvas alone is one unnamed box to assistive tech.
- **Charts:** title stating the takeaway, direct labels, series distinct without colour, data table available, points reachable by arrow keys if tooltips carry data.

## 9. Testing
Order: keyboard only (10 minutes finds most), axe or `scripts/audit.mjs`, 320px and 200%, forced colours and reduced motion emulation (Playwright `page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })`), then screen readers on the main journey.

| Reader | Basics |
|---|---|
| VoiceOver macOS (Safari) | Cmd+F5 on/off; VO = Ctrl+Option; VO+arrows read; VO+U rotor |
| VoiceOver iOS | swipe moves, double-tap activates, two-finger rotate = rotor |
| NVDA (Firefox or Chrome) | H headings, D landmarks, F form fields, Insert+F7 list, Insert+Space browse/focus mode |
| TalkBack (Chrome Android) | swipe moves, double-tap activates, reading controls gesture for headings and links |

Listen for: names that make sense out of context, state changes announced, dialog announced with title, errors heard, reading order matching visual order.

**Automation misses** most failures: whether alt text and names are meaningful, focus order and return, keyboard operability of custom widgets, traps, live announcements, contrast over images and gradients, reflow loss, drag alternatives, captions accuracy, comprehension. A clean axe run means "no detected errors", never "accessible". Say what was tested by hand and what was not. If screen readers were not run, say so.
