# Why It Still Looks AI-Made

Fixing the obvious tells (purple gradient, emoji icons, everything centered) is not enough anymore. Models now converge on a *second-generation* AI look: tasteful, dark, tidy, and instantly recognisable as generated. It is what you get when every decision is the safest "premium" default. Clean is not the goal; **specific** is.

Read this before designing (Step 1) and again during critique (Step 5).

## Contents
1. The second-generation AI look
2. The tell catalog (layout, type, color, components, copy, motion)
3. Why it happens
4. The anti-template pass (do this before any code)
5. Case study: a finance dashboard that passed every checklist and still looked generated
6. The AI-look audit (run on screenshots)

---

## 1. The second-generation AI look

If a screenshot can be described as "dark, clean, modern, minimal, sleek", it is the default. Its recipe:

- Near-black background, one electric blue or violet accent, hairline borders.
- Geist or Inter, tight negative tracking on every heading, a huge bold number.
- A grid of rounded cards (radius 16–24px), each with a small title top-left and a chart inside.
- Small uppercase letter-spaced "eyebrow" labels above every heading.
- Pill buttons, pill nav highlight, pill filter chips, colored dots before every category name.
- Copy that sounds like a product launch: short declaratives, an em dash, a twist at the end.
- Motion: every heading's words rise out of a mask, numbers count up, things stagger in.

Every item is individually defensible. Together they are the template. Users and designers now read it as "generated" in under a second.

## 2. The tell catalog

Count how many you are about to use. More than three in one screen = you are shipping the template.

### Layout
| Tell | Instead |
|---|---|
| Bento grid of equal-weight rounded cards | One dominant element taking 50–70% of the screen; secondary content in plain columns, lists or margins with no boxes |
| KPI hero card → chart card → breakdown card → recent list (the dashboard template) | Lead with the user's question, not the data types. A ledger, a single annotated chart, a sentence with numbers in it, a timeline, a table |
| Sidebar rail + pill-highlighted nav + big pill CTA at the top | Top bar, tabs, a command field, or nav that is part of the content (e.g. the month names *are* the navigation) |
| Every section the same width with the same padding | Vary measure and density: a full-bleed band, a narrow column, a dense table, a breathing pause |
| Symmetric two-column splits | Asymmetric grids (8/4, 7/5), content hanging off a strong left edge, margin notes |

### Typography
| Tell | Instead |
|---|---|
| Geist / Inter / Space Grotesk as the "premium" choice | Pick type that belongs to the subject. Money: a grotesk with real tabular figures and character (e.g. IBM Plex Sans, Public Sans, Schibsted Grotesk, Hanken Grotesk), a ledger-like mono for amounts, or a serif for the narrative voice. Avoid the current favourites unless the brand already uses them |
| Instrument Serif / Playfair italic for one word in a headline | Only if the serif carries the whole voice; never as decoration on a single word |
| -0.03 to -0.05em tracking on every heading | Tight tracking only at true display sizes (48px+); normal tracking elsewhere |
| Uppercase letter-spaced eyebrow over every heading | One label style used where a label is genuinely needed. Most headings need no eyebrow |
| One giant bold number as the hero | Put the number in a sentence, a column, a stamp, a ledger total line — give it a context that tells the user what to do with it |
| Mono uppercase "metadata" sprinkled for flavour | Mono only where it means something (IDs, amounts in columns, timestamps) |

### Color & material
| Tell | Instead |
|---|---|
| #0a0a0a-ish background + one #0A84FF/#7C5CFF accent | Derive the palette from the subject's physical world (paper, ink, stamps, fabric, signage, a specific photograph). A warm or mid-value background is fine; dark mode is not automatically premium |
| Subtle radial "spotlight" glow following the cursor; gradient borders | Texture with meaning (paper grain, print registration, ruled lines) or nothing |
| Category colors as small dots before every label | Color the thing itself (the bar, the row, the stamp), or use position and text instead of color |
| Translucent glass panels with blur | Opaque surfaces; layering through position, rules and weight |

### Components
| Tell | Instead |
|---|---|
| Letter avatar in a tinted rounded square for every list item | Real icons for categories, merchant initials only when a person/merchant is the subject, or no badge at all |
| Horizontal progress bars with "39% · 10 items" under each | A single stacked bar, a ranked table with inline bars in the number column, or a sentence |
| Calendar heatmap of blue squares | Only if the calendar is the interaction; otherwise a strip, a timeline, or annotations on the main chart |
| Floating action button + bottom tab bar + pill sheet on mobile | Fine for real native-feeling apps, but question each one; a single inline input can beat a FAB + sheet |
| Empty states with an illustration-free centered headline and button | Show what the screen will look like with one entry; let the user act in place |

### Copy (the strongest tell of all)
| Tell | Instead |
|---|---|
| "Where August went", "Your month, told as a story", "Three moments", "Chapter one" | The user's own words: "August: ₹40,308 spent", "Biggest day: 25 Aug", "You spent more on bills than anything else" |
| Short declarative + em dash + twist ("₹5,020 more than July — so far.") | Plain statements; at most one em dash per screen |
| Section titles that are poetic instead of informative | Titles that say what's there ("By category", "Every expense") |
| "Unlock", "Effortlessly", "Seamless", "Your X, reimagined" | Concrete nouns and verbs from the domain |
| Wrapped-style narration ("left your account", "the quietest stretch") | Narrate only when the user asked for a story; then write it like a person who knows them, with specifics that could not apply to anyone else |

### Motion
| Tell | Instead |
|---|---|
| Word-by-word mask reveal on every heading | Kinetic type once, on the single most important line, if at all |
| Every number counts or rolls up on load | Animate a number only when it *changes* because of something the user did |
| Every list staggers in | Lists appear instantly; animate the one item that was just added |
| Parallax ghost/outlined giant text behind a hero | A real image, a real object, or nothing |
| Scroll-cue mouse icon | Let the first screen show the start of the next section |
| Pinned "race" of bars filling on scroll for data that isn't sequential | Pin only when the order of reveal carries meaning (time, steps, cause → effect) |

## 3. Why it happens

1. **The model optimises for "no mistakes".** Each default is the least risky choice, so the sum is the average of the web's best-known products (Linear, Vercel, Stripe, Apple, Raycast). Averages of distinctive things are generic.
2. **Matching an existing design system is read as matching its template.** Tokens constrain *values* (colors, spacing, timing). They do not dictate layout, structure, voice or the idea. A redesign that keeps the tokens can and should change the structure.
3. **Motion is used to add "life" instead of meaning.** "Add all types of motion" becomes "apply every pattern to every element". Breadth of motion should come from *different situations* (adding, filtering, navigating, comparing), not from decorating every block.
4. **Checklists catch errors, not sameness.** A page can pass contrast, spacing, states and responsiveness and still be the template. That is why section 6 exists.

## 4. The anti-template pass (do this before any code)

Write these down in the brief. Each takes one or two lines.

1. **Name the template.** Describe, in one sentence, what a generic generator would make for this request ("dark dashboard: big total card, line chart card, category bars, recent list, sidebar"). That is the thing you are *not* shipping.
2. **Find the material.** List three references from the subject's real world, not from software. For a personal money app in India: a bank passbook, a kirana shop's khata ledger, a UPI payment receipt, a cheque, a printed bill. For a running app: a race bib, a split-time sheet, a trail map. Pick one as the governing metaphor — it decides texture, type, layout and voice.
3. **Make three departures.** Choose three axes and say how you differ from the template on each: structure (what is on screen and in what order), type, color/material, information voice, interaction model, density. At least one must be **structure**.
4. **Find the one idea only this product can show.** What does this user's data or content make possible that a template cannot? ("Running balance written like a passbook, with each day's stamp", "the expense you can't remember entering", "the categories you never spend in".) Make that the signature, not a generic chart.
5. **Write the copy first**, in the user's voice, before any layout. If a heading would fit any other product, rewrite it.
6. **Motion budget.** List each animation, the user action or state change that causes it, and what it communicates. Delete any line where the cause is "page loaded" unless it is the one signature moment.

If the project has an existing design system: keep its values, question its structure. If the system itself *is* the template (dark, Geist, one blue, cards), say so to the user and propose the direction from step 2 before building.

## 5. Case study: passed every checklist, still looked generated

A redesign of a personal finance app's dashboard, built with this skill's earlier version. It was verified at three widths, both themes and reduced motion; no overflow, no console errors, real data, every state designed. The user's verdict: "still AI-oid". Why:

- **Structure was the template:** sidebar rail with pill nav → big total card → chart card + category-bars card → calendar heatmap card + recent list card. Nothing about it was specific to money in India, or to this person.
- **Material was the default:** near-black, one iOS blue, Geist, 22px radius cards, hairlines, a cursor spotlight.
- **Copy was launch-voice:** "Where August went", "How the month built up", "Read August, told as a story", "Chapter one / Three moments", "₹5,020 more than July."
- **Motion decorated instead of explained:** every heading did a mask reveal, the total rolled up on every load, every list staggered, a giant outlined month name drifted behind the hero.
- **Every category had a colored dot and a letter avatar.**

What the anti-template pass would have produced instead (one possible direction): a **passbook**. Warm paper background, ink-blue and stamp-red, a typewriter-ish mono for amounts in ruled columns, entries grouped by day like ledger lines with a running balance in the right margin, the month total written as the closing line of the page, categories as rubber-stamp marks, and one signature interaction: adding an expense "stamps" a new line onto today's page. Same data, same tokens for spacing and timing, and impossible to mistake for a template.

## 6. The AI-look audit (run on screenshots, during Step 5)

Score honestly. Fail = redesign the failing part, not polish it.

- [ ] **Five-word test.** Describe the screenshot in five words. If they are from {dark, clean, modern, minimal, sleek, premium, elegant}, it fails.
- [ ] **Logo-swap test.** Replace the product name with a competitor's. If nothing else would need to change, it fails.
- [ ] **One-prompt test.** Could a single generic prompt ("modern dashboard for X") produce this? If yes, it fails.
- [ ] **Tell count.** Count tells from section 2 visible on the first screen. More than three fails.
- [ ] **Material test.** Can you name the real-world material or object the design borrows from? If the answer is "other apps", it fails.
- [ ] **Copy test.** Read only the headings and labels aloud. Do they sound like a launch video? Fail.
- [ ] **Motion test.** For each animation on load, name the user action that caused it. "None" more than once fails.
- [ ] **Departures visible.** Are the three departures from the brief visible in the first screenshot without explanation?
