# Components and page starting points

Values here are defaults for a new product with no system of its own; an existing design system wins. Page recipes start from the user's question, not a section list; check them against `references/foundations/ai-tells.md`. States and copy: `references/foundations/states.md`. Product specifics: `references/product-patterns/`.

## Contents
- Buttons, form fields, tables
- Navigation, cards and lists, figures
- Overlays
- Page starting points

## Buttons
- Heights 32 / 36 / 44px: 36 for pointer-dense apps, 44 for touch and primary actions. Horizontal padding about 14px at 36.
- Primary (accent fill), secondary (surface and 1px border), ghost, destructive (usually only in the confirmation). One primary per view so it means something.
- Verb-first label naming the object ("Create project").
- Loading: keep width, "Saving…" or spinner, block repeat clicks with `aria-disabled` rather than `disabled` so focus stays.
- Hover one ramp step darker; press one more. About 120ms.
- Dialog order follows the platform; be consistent within the product.

## Form fields
- Label above, 13–14px/500, 6px gap; scanning is fastest and it survives translation. Mark the rarer of optional or required.
- Help below in muted 13px; error text adds an icon and words, not colour alone.
- 36–40px tall (16px text on iOS web, or focusing zooms the page). Visible boundary at 3:1 where the boundary is what identifies the field. Focus ring that survives forced colours (`references/accessibility/accessibility.md`).
- Width suggests the expected content.
- Settings groups: description column plus fields column works; collapse to one column on narrow screens.
- Toggle applies immediately; checkbox applies on save.

## Tables
- Text left, numbers right, `tabular-nums`. Header 12px/500 muted.
- Rows 40–48px, or 32–36px for daily expert use. Horizontal rules only, until cells get misread across columns.
- The identifying column is strongest and stays visible when scrolling sideways. Wrap a wide table in its own scroll region (focusable, labelled), or restack on phones only if rows are read one at a time.
- Status as text, with shape or icon; a badge only where status is what people scan for.
- Sort state in `aria-sort`; empty, no-result and error states; bulk bar on selection. Row actions visible on touch.

## Navigation
- Choose by the number of destinations and how often people switch: 2–5 peers on a phone, bottom tabs; 3–7 on desktop, a top bar; many grouped destinations used all day, a sidebar (240–272px). Default to the lightest that fits.
- The current location is marked by more than colour and has `aria-current="page"`.
- Sticky bars are opaque with a rule by default; blur only when content passing under carries meaning, with a solid fallback. A sticky bar must not hide focused elements (WCAG 2.4.11): set `scroll-padding-top`.
- Tabs for sections of one object; segmented control for views of the same data. Breadcrumbs from depth 3. Command field for expert tools.

## Cards and lists
- A card is for an independent object that could be moved or compared. Sections of a page are not cards.
- Lists of like items: rows with rules beat a card grid for scanning; grids when the image is what is chosen.
- Lead a row with what tells it apart: the text, a real photo, a category icon that carries information. No letter tile just to fill the left edge; initials only when the row is a person without a photo.
- Dots and badges mark an exception (unread, failed), not every row.
- Whole card clickable or explicit actions, not nested clickables.

## Figures
- A number needs period, comparison and what to do about it. Often one sentence or a table column says it better than a tile: "₹40,308 spent in August, ₹5,020 more than July, mostly bills."
- Use a row of stat tiles only when several equally-weighted measures are monitored side by side and each has a target or baseline; then label, value, signed delta with words.
- Sparklines only from real data.

## Overlays
- Modal only when the task must block: `<dialog>` with `showModal()`, 400–560px, titled, Esc closes, focus returns. Long or reference-needing forms go in a page or side panel. Full-screen sheet on phones.
- Popovers: `popover` attribute where it fits; 32px items (44 on touch).
- Toast: brief, non-essential or with undo, pauses on hover and focus, never the only record of an error (code in `references/foundations/states.md`).

## Page starting points
Each begins with a question. Write the answer as the first screen, then add only what the next question needs.

**App home.** "What needs me now?" The queue, the document, the next event: the work itself, with its main action. Navigation and title stay small. Content width 1100–1200px for reading-scale work, full width for tables and canvases.

**Dashboard.** "Is anything wrong or different, and why?" Lead with one dominant view of that answer (annotated chart, ranked table, exception list, sentence with numbers). Supporting detail hangs beside or below without its own box. Date range and filters where they are used. Skip tiles, donut and recent-activity table unless a question requires each.

**Settings.** "Where do I change X, and did it save?" Grouped by user intent, searchable if long; either instant-apply or an explicit save bar, never a mix within a section; destructive actions separated and described.

**Landing.** "What is this, is it for me, why believe it, what next?" First screen: the claim in concrete words, the product doing the thing, one action. Then the objections in the order this buyer raises them, each answered with evidence (demo, number with source, named quote with permission, price). Stop when they are answered; there is no required section list, and no invented logos or testimonials.

**Sign in / sign up.** "Get me in." The fastest method first (passkey, provider, email link), then the rest; allow paste and password managers (WCAG 3.3.8); one field step only if it removes work; keep the destination they were heading to. Ask for nothing not needed yet. Plain column on the page is enough; add a card or split panel only if it carries something the person needs.

**Pricing.** "What will I pay, and which plan is mine?" Prices for the visitor's real quantity (a seat or usage control), billing period and renewal price stated, differences first, shared features once. Recommend a plan only with a stated reason. Tax and currency visible.
