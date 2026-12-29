# Visual and functional QA

BUILD → RENDER → EXPERIENCE → CRITIQUE → FIX → VERIFY. Scripts measure; you judge. A page can pass everything here and be dull.

## Setup

Scripts live in `scripts/` in the skill folder. `check-links.mjs` needs only Node. The others need Playwright, kept outside the project:

```bash
mkdir -p ~/.cache/fde-qa && cd ~/.cache/fde-qa && npm init -y && npm i playwright axe-core && npx playwright install chromium firefox webkit
```
```bash
export FDE_PLAYWRIGHT=~/.cache/fde-qa
```

Look for an existing install first (the project's own Playwright is found automatically, browsers are cached in `~/Library/Caches/ms-playwright` or `~/.cache/ms-playwright`). If installing is not allowed, use the session's browser tools and do the same checks by hand. If a project has its own test setup, add to that instead.

| Script | Answers |
|---|---|
| `shots.mjs <target>` | What does it look like? Sizes, scroll positions, `--reduced`, `--dark`, `--no-webgl`, `--no-js`, `--browser firefox`. Writes `sheet.png`, a contact sheet |
| `audit.mjs <target>` | Overflow, broken assets, console errors, axe WCAG 2.2 AA, target sizes, focus, no-JS, reduced motion, WebGL off |
| `flow.mjs <target> flows.json` | Do the controls do something? Click, drag, keys, reload, offline |
| `perf.mjs <target>` | Lab LCP, CLS, blocking time, weight, scroll frame times. `--cpu 4 --net fast4g` for a mid-range phone. Run it alone: parallel work ruins timings |
| `diff.mjs <before> <after>` | What changed visually? For touch-ups and refactors |
| `check-links.mjs <dir>` | Dead relative links and anchors |
| `selftest.mjs` | Are the detectors themselves working? |

`<target>` is a URL, an HTML file or a folder; `--root` serves a parent folder when a page loads `../shared/`.

## How much

| Job | Sizes | Also |
|---|---|---|
| Touch-up | The affected one, before and after, plus a phone if it is responsive | `diff.mjs` when the change should be local |
| Screen | `--sizes quick` (390, 1024, 1440), then `full` once at the end | dark mode if it exists, empty/error/loading, keyboard pass, reduced motion |
| Showpiece | `full` (320 to 3440 wide) and `edge` (landscape phones, foldable, short windows) | scroll 0,10,25,40,50,60,75,90,100; mid-gesture and mid-animation frames; all three engines; no-WebGL; no-JS; perf |

In-between widths are where things break. If a layout switches at 768, look at 740 and 800.

## Look at the pictures

Read the sheet first at a glance, then individual frames. In order:
1. Blur your eyes: what is first, second, third? Is that the right order?
2. Is any frame half-revealed, empty, cropped oddly or crowded?
3. Do edges line up? Are gaps inside groups smaller than gaps between them?
4. Type: rag, widows, line length, sizes that are nearly but not quite equal.
5. The phone: composed or compressed? Is the primary action under the thumb?
6. The widest screen: used, or a narrow column in a desert?
7. The originality review, `foundations/ai-tells.md` §6.

Crop into details at full resolution (edges of glass, thin 3D parts, small text). Contact sheets hide them.

## Use it

Write flows for every primary control: at least one drag, one keyboard-only path and one reload.

**Run the main loop to its end.** Finish the workout, empty the cart, play the last track. A control can work on every step but the last: one demo disabled its Next button after the final set, and only a full run found it.

**Wait for the result, not for a time.** A fixed wait that passes on your machine fails on a slower one. Poll for the outcome with a generous limit, and if a check still fails there, try it by hand before calling it a slow machine.

```json
{
  "add an expense": [
    { "click": "text=Add" }, { "fill": ["#amount", "420"] }, { "press": "Enter" },
    { "text": ["#total", "420"] }, { "press": "ControlOrMeta+z" }, { "gone": "text=420" }
  ],
  "dial by hand and by key": [
    { "changes": ["#dial", { "drag": ["#dial", { "dx": 80 }] }] },
    { "focus": "#dial" }, { "changes": ["#dial", { "press": "ArrowUp" }] }
  ]
}
```
`{"changes": [selector, step]}` is the most useful check: it fails when a control is decorative.

By hand, or with browser tools: grab something mid-flight; drag past a limit and off the window; double-click fast; paste very long text; rotate mid-task; press Back; reload halfway through; go offline while saving.

## Native

- iOS: build, `xcrun simctl io booted screenshot s.png`; repeat with `xcrun simctl ui booted appearance dark` and `content_size accessibility-extra-extra-extra-large`; smallest and largest phone.
- Android: `adb exec-out screencap -p > s.png`; `adb shell settings put system font_scale 1.6`; gesture and three-button navigation.
- Electron: Playwright's `_electron.launch()`. Tauri: `tauri-driver` on Windows and Linux, screenshots on macOS.

## Report honestly

Say which engines, sizes and states were actually checked. Emulated mobile viewports are not real devices: they miss real toolbars, keyboards, thermal limits, haptics and touch feel. Headless or software-rendered WebGL timings say nothing about a user's GPU. Lab numbers are not field Core Web Vitals, and INP needs real users. List what was not tested.

## What automation cannot see

axe finds under half of accessibility problems. It cannot tell whether an alt text is true, whether focus order makes sense, whether contrast holds over a moving canvas (it skips those; check by eye), or whether the design is any good.
