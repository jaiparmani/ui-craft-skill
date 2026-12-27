# Form Factors: Tablets, Foldables, Landscape, Large Screens, TV

Read this when the UI must work beyond an upright phone and a laptop window. Web navigation and container queries: `references/platforms/web.md`. Phone native: `references/platforms/mobile.md`. Checked 2026-12-27.

## Contents
1. Rules that cover most of it
2. Tablets and iPad windowing
3. Foldables: web, Android, iPhone Duo
4. Resizable iPhone apps
5. Landscape phones
6. Ultrawide and large desktop
7. Kiosks and shared displays
8. TV and remote
9. Density and orientation
10. Test matrix

## 1. Rules that cover most of it

- Lay out from the **current window**, both dimensions: size classes (Apple), window size classes (Android), container and media queries (web). Never from device name, idiom or orientation.
- Resizing, folding and rotating keep scroll position, selection, typed text, playback and navigation depth. Android recreates activities by default: hold state in `rememberSaveable`/`ViewModel`.
- Extra space shows another level of the hierarchy (list + detail + inspector), not bigger margins or stretched cards.
- Keep the same functions at every size.

## 2. Tablets and iPad windowing

**Composition.** Two panes from about 700pt/dp of width; three from about 1000. Sidebar or rail, not a stretched tab bar. Forms and reading columns cap near 600 to 700pt and centre. Sheets appear as popovers or centred forms; anchor menus to their trigger.

**iPadOS windowing.** Apps run full screen or in freely resizable windows ([HIG: Windows](https://developer.apple.com/design/human-interface-guidelines/windows)). Window controls appear at the leading edge of the toolbar: use system toolbars so your items move aside, and keep critical controls off the window's bottom edge (users park it off screen). `UIRequiresFullScreen` is deprecated; from the iOS/iPadOS 27 SDK it no longer opts out, the scene just resizes when the drag ends ([TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key)). Support multiple scenes where comparing documents makes sense.

**Android.** Width classes: compact <600dp, medium <840, expanded <1200, large <1600, extra large above; height compact <480, medium <900 ([docs](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)). Before custom code use `NavigationSuiteScaffold` (bar or rail), `ListDetailPaneScaffold` and `SupportingPaneScaffold`. Targeting API 36+, orientation, resizability and aspect-ratio restrictions are ignored on displays with smallest width 600dp or more; the opt-out is gone for API 37 ([Android 16](https://developer.android.com/about/versions/16/behavior-changes-16), [17](https://developer.android.com/about/versions/17/behavior-changes-17)).

**Input.** Touch, pencil, trackpad and hardware keyboard may all be attached: hover states that are optional, keyboard shortcuts, context menus, drag and drop between apps.

**Failure modes.** Phone layout scaled up; single 1000pt-wide text column; primary button stretched edge to edge; split view that drops to unusable at one-third width; modal that cannot be dismissed with a keyboard.

## 3. Foldables

States: closed (narrow, sometimes short), open flat (near square: two panes, and a full-width video letterboxes), half open as a book (vertical fold) or tabletop (horizontal fold: content above, controls below). Never put a control, a line of text or a face across the fold. Prefer an even column count in grids. Move as little as possible when the angle changes.

**Web.** Chromium 138+ (media queries), 132+ (`navigator.devicePosture`); Safari only behind a flag; no Firefox. Enhancement only, on top of a layout that already works. Tested with Chromium's emulated fold:
```css
@media (horizontal-viewport-segments: 2) {        /* two segments side by side */
  .app { display: grid;
    grid-template-columns: env(viewport-segment-width 0 0) env(viewport-segment-width 1 0);
    column-gap: calc(env(viewport-segment-left 1 0) - env(viewport-segment-right 0 0)); }
}
@media (vertical-viewport-segments: 2) { /* stacked: content top, controls bottom */ }
```
```js
navigator.devicePosture?.addEventListener('change', (e) => document.body.dataset.posture = e.target.type); // 'continuous' | 'folded'
```

**Android** ([fold-aware guide](https://developer.android.com/develop/ui/compose/layouts/adaptive/foldables/make-your-app-fold-aware)), not run here. `FoldingFeature` gives `state` (`FLAT`, `HALF_OPENED`), `orientation`, `isSeparating` and `bounds`, not the hinge angle. Use `bounds` to keep clear when `isSeparating` is true.
```kotlin
val folds by collectFoldingFeaturesAsState()
val fold = folds.firstOrNull()
val tabletop = fold?.state == FoldingFeature.State.HALF_OPENED &&
    fold.orientation == FoldingFeature.Orientation.HORIZONTAL
```

**iPhone Duo** ([HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo), [Prepare your app](https://developer.apple.com/videos/play/tech-talks/111461/), [adaptive layouts](https://developer.apple.com/videos/play/tech-talks/111463/)):
- Outer display: compact width in portrait; shorter and wider than other iPhones; system moves tab and toolbar items to the **side**. Inner display: regular width and height, sidebar-capable, ignores your supported-orientation list, asymmetric safe areas, a camera under the display.
- Build with the iOS 27.1 SDK to use the whole screen. Do not use `UIScreen.main`; use the environment, traits or scene bounds.
- Standard `NavigationSplitView`, `TabView`, sheets and alerts adapt to the fold. For custom layouts use `ArrangementView` (split or overlay) / `UIArrangementViewController`, or query **reserved regions**: `.division` is the fold (inactive, zero width when flat), `.occlusion` is a camera.
- Hinge angle is for effects, not layout.

API use type-checked with Xcode 27.2 (not run); `NowPlaying` and `UpNext` are yours:
```swift
@available(iOS 27.1, *)
struct Player: View {
  @State private var fold: CGRect?
  var body: some View {
    ArrangementView { NowPlaying() } secondary: { UpNext() }
      .arrangementViewStyle(.split)
      .onGeometryChange(for: CGRect?.self) { $0.reservedRegions(kind: .division).first?.frame }
        action: { fold = $0 }          // only needed by custom drawing
      .onHingeChange { _, context in _ = context.hinge?.angle }   // effects
  }
}
// UIKit: view.reservedRegions(kind: .division, options: .includeInactive).map(\.frame); UIHingeInteraction
```

**Failure modes.** Dialog split by the hinge; state lost on open/close; letterboxed app on the inner display; assuming "regular width" means iPad.

## 4. Resizable iPhone apps

iPhone apps built with the iOS 27 SDK resize: iPhone Mirroring on the Mac, running on iPad, Duo ([WWDC26 278](https://developer.apple.com/videos/play/wwdc2026/278/)). Adopt the scene lifecycle, provide a launch screen (required for submission), support all orientations unless the content truly cannot, replace idiom and orientation checks with size classes, and remove cached screen sizes. Preview in Xcode's Device Hub by dragging through sizes, not just presets.

## 5. Landscape phones

Height is about 375 to 440pt and compact. Put navigation at the side, shrink large titles, make headers scroll away, use two columns (media left, controls right), respect left/right safe areas, and never let a sticky header plus footer plus keyboard leave no content. Fullscreen keyboards: keep the field and submit visible.
```css
@media (orientation: landscape) and (max-height: 500px) { .hero { min-height: 0; } .header { position: static; } }
```

## 6. Ultrawide and large desktop

Sizes: 2560x1080, 3440x1440, 3840x2160 at 100 to 150%, 5120x1440. Cap the working area or add columns; keep dialogs, toasts and primary actions near the focus of attention; let canvases and timelines use the full width with docked panels on both sides. Full-bleed imagery needs a focal point that survives a 32:9 crop. Failure modes: 300-character lines, nav at far left with actions at far right, hero art upscaled and soft.

## 7. Kiosks and shared displays

Standing users, unknown height, no keyboard, dirty screen. Targets 60px or more with wide spacing; primary controls in the middle-to-lower band reachable from a wheelchair; no hover; one task per screen; large type and high contrast for glare. Idle timeout with a visible countdown that clears personal data and returns to the start. Always show how to get help and start over. Offline and payment-failure states must be self-explanatory. Lock the shell (`fullscreen` PWA or OS kiosk mode) but do not rely on CSS for security. Wall dashboards: readable from several metres, no interaction required, shift static elements on OLED, show last-updated time.

## 8. TV and remote

Input is up, down, left, right, select, back. Design **focus**, not pointers.
- One obvious focused element at all times (scale about 1.05 to 1.1 plus ring or elevation, with padding so nothing is covered). Rows scroll to keep it in view; each row remembers its position. Back goes up one level and finally exits.
- 10-foot type. tvOS: 29pt default, 23pt minimum ([HIG](https://developer.apple.com/design/human-interface-guidelines/typography)). On a 960x540 dp Android TV canvas keep body text around 16sp or more. Short lines, few items per screen, avoid thin weights and large pure-white areas.
- Safe margins: tvOS 60pt top and bottom, 80pt sides ([HIG](https://developer.apple.com/design/human-interface-guidelines/layout)); Android TV about 5%: 48dp sides, 27dp top and bottom ([guide](https://developer.android.com/design/ui/tv/guides/styles/layouts)). Backgrounds bleed; content does not.
- Text entry is painful: offer phone pairing, voice or a QR code.
- Native: SwiftUI focus system with `.buttonStyle(.card)`, Compose for TV (`androidx.tv.material3`). Do not build your own focus engine there.

Web TV spatial focus (tested in Chromium; remote Select arrives as Enter on most platforms, Back key codes vary by vendor):
```js
const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', (e) => {
  const d = DIRS[e.key]; if (!d || e.target.matches('input, textarea, select')) return;
  const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const all = [...document.querySelectorAll('[data-focusable]:not([disabled])')];
  const from = document.activeElement;
  if (!all.includes(from)) { all[0]?.focus(); return e.preventDefault(); }
  const [x, y] = mid(from);
  let best, score = Infinity;
  for (const el of all) {
    if (el === from) continue;
    const [ex, ey] = mid(el);
    const along = (ex - x) * d[0] + (ey - y) * d[1];
    const across = Math.abs((ex - x) * d[1]) + Math.abs((ey - y) * d[0]);
    if (along > 1 && along + across * 2 < score) { score = along + across * 2; best = el; }
  }
  if (!best) return;                        // at an edge: let the page or platform handle it
  e.preventDefault(); best.focus();
  best.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
});
```

## 9. Density and orientation

- Design in points, dp and CSS px. Ship vectors or 1x/2x/3x rasters (`srcset`, `image-set()`); size canvas backing stores by `devicePixelRatio`, and re-check it when a window moves between displays. 1px hairlines can vanish or double at fractional scales.
- A TV reports a small logical width with large pixels: detect TV by platform, not width.
- Lock orientation only when the content demands it (game, camera, instrument) and expect the OS to ignore the lock on large screens. Rotation is a reflow, not a reset.

## 10. Test matrix

| Form | Sizes to test (logical) | Also |
|---|---|---|
| Phone | 375x667, 402x874, 440x956; landscape 844x390 | Keyboard open |
| Tablet | 768x1024, 1024x768, 1366x1024; windowed about 375 and 640 wide | Continuous resize |
| Android foldable | about 360 wide closed, 600 to 840 open | Book and tabletop in the emulator |
| iPhone Duo | Xcode Device Hub: closed, open, partly folded, rotated, Split View | Fold crossing dialogs |
| Desktop / ultrawide | 1280x720, 1920x1080, 3440x1440 | 125% and 200% scaling |
| TV | 960x540 dp, 1920x1080 | Remote only, 3m viewing |
| Kiosk | The actual panel, both orientations if it can rotate | Idle reset |

Screenshot each you claim to support. Emulators do not prove hinge feel, viewing distance or overscan: say what needs real hardware.
