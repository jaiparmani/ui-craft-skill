# Mobile: Native Apps and Mobile Web

Read this for any phone or tablet interface: iOS (SwiftUI/UIKit), Android (Jetpack Compose), React Native/Expo, Flutter, PWAs, and the mobile layout of any website. Everything in `ai-tells.md` applies here too; mobile has its own template (§8).

The target is not "looks fine on a phone". It is the feeling of the best apps: Apple Weather, Flighty, Things, Arc Search, Duolingo, Revolut. They feel **physical**: things follow your finger, settle with weight, answer with a haptic tick, and move from one screen to the next as the same object. That feeling is mostly craft in motion, touch and layout, not decoration.

## Contents
1. Pick the platform stance
2. Ergonomics: thumbs, targets, safe areas
3. Navigation and structure
4. Type
5. Color, materials and platform look (Liquid Glass, Material 3 Expressive)
6. Motion, gestures and haptics — where "crazy good" comes from
7. Signature moments for mobile, and apps to study
8. The mobile template (AI tells on phones)
9. States mobile apps forget
10. Framework recipes: SwiftUI, Compose, React Native/Expo, Flutter
11. Mobile web and PWAs
12. How to review mobile work

For expressive, "crazy" phone UI (tilt, tear, fling, shaders, haptic choreography), continue with `mobile-expressive.md` once this file's basics are right.

---

## 1. Pick the platform stance

| Building | Stance |
|---|---|
| Native iOS / Android | **Native skeleton, branded skin.** Use the platform's navigation, sheets, lists, controls and gestures; express the brand through type, color, imagery, motion and one signature moment. People forgive a bold look; they don't forgive a back gesture that fails. |
| Cross-platform (React Native, Flutter) | Same, per platform: iOS gets swipe-back, large titles and sheets with detents; Android gets the system back, Material ripples and its own nav bar. Don't ship iOS chrome on Android or the reverse. |
| Mobile web / PWA | The web's own conventions, built thumb-first. Don't fake native chrome (fake status bars, fake iOS tab bars on a website). |
| Expressive / campaign mobile site | Expressive mode rules, scaled to one thumb: the signature moment must work with a swipe or tilt, not hover. |

Read the platform guides when unsure: Apple Human Interface Guidelines (developer.apple.com/design), Material 3 (m3.material.io).

## 2. Ergonomics: thumbs, targets, safe areas

- **Thumb zone.** Most phone use is one-handed. Primary actions live in the bottom third (tab bar, bottom toolbar, sticky bottom button, sheet actions). The top corners are hardest to reach: put only rare actions there (settings, close).
- **Targets.** iOS minimum 44×44pt, Android 48×48dp, web 44×44px. The visible element can be smaller if the hit area isn't. Space adjacent targets at least 8pt apart. This includes *text* buttons — "Edit", "See all", a tappable habit or contact name — which are the ones that usually end up 20–30pt tall: pad them, use `hitSlop` (RN) / `.contentShape` (SwiftUI) / `minimumInteractiveComponentSize` (Compose), or make the whole row the target.
- **Grid.** 8pt spacing (4pt for fine adjustment). Screen side margins 16pt (iPhone default), 20–24pt for airy layouts.
- **Safe areas.** Respect the status bar, Dynamic Island, home indicator and Android gesture bar. Backgrounds and images bleed edge-to-edge; content and controls stay inside the safe area.
- **Keyboard.** Fields scroll into view above the keyboard; the primary button rides on top of the keyboard (`.toolbar(.keyboard)`, `KeyboardAvoidingView`/`react-native-keyboard-controller`, `imePadding()`); return key types match the field (next, search, done).
- **Sizes to check.** Small: iPhone SE / 375×667pt. Standard: 390–402×844–874pt. Large: 430–440×932–956pt. Android: 360×800dp and 412×915dp. Tablets get their own layout, not a stretched phone.

## 3. Navigation and structure

- **Tab bar / navigation bar** for 3–5 top-level destinations people switch between. Labels always (icons alone are ambiguous). The middle "+" tab is a tell unless creating is truly the core action.
- **Stack navigation** for drilling in. iOS large title that collapses on scroll; Android top app bar. Swipe-from-edge back must always work; never hide the back affordance.
- **Sheets** for focused, interruptible tasks with detents (medium/large on iOS; bottom sheets on Android). Not for everything: a full flow belongs in a pushed screen.
- **Modals (full-screen covers)** only for self-contained tasks with a clear Done/Cancel.
- **No hamburger menus** on phone apps; they hide navigation. On mobile web they're acceptable for secondary links only if the primary action stays visible.
- **One primary action per screen**, at the bottom or in the nav bar's trailing position. Destructive actions confirm via action sheet/dialog, or better, allow undo.
- **Content first.** The first screen after launch shows the user's stuff, not a dashboard of shortcuts to it.

## 4. Type

- **iOS:** SF Pro (system) with Dynamic Type text styles (`.largeTitle` 34, `.title` 28, `.title2` 22, `.title3` 20, `.headline` 17 semibold, `.body` 17, `.callout` 16, `.subheadline` 15, `.footnote` 13, `.caption` 12). Body is 17pt, not 14. SF Pro Rounded and New York (serif) are available for character.
- **Android:** Roboto / Roboto Flex or Google Sans-like brand fonts on the Material type scale (display, headline, title, body 16sp, label). Use `sp` so text scales with user settings.
- **Custom brand fonts** must still scale with Dynamic Type / font scale (`UIFontMetrics`, `.relativeTo:`, `sp`, `allowFontScaling`). Test at the largest accessibility size: layouts should reflow (stack horizontally arranged items), not truncate.
- **Expressive type on a phone** means one huge display moment per screen (a number, a word, a title), not tiny tracking-tight text everywhere. Use tabular figures for anything that updates live (timers, prices, flight times).

## 5. Color, materials and platform look

- **iOS 26 Liquid Glass.** System bars, tab bars, toolbars, sheets and controls float on a translucent, refracting glass layer that reacts to content beneath it. Get it by using system components (`TabView`, `NavigationStack`, `.toolbar`, `.sheet`, `.glassEffect()` for custom controls) rather than faking frosted rectangles. Keep glass for the navigation/control layer; content stays solid and legible. Don't stack glass on glass.
- **Material 3 Expressive.** Springier motion, shape morphing (buttons and indicators change shape on press/selection), bolder type and color emphasis, dynamic color from the wallpaper. Use the expressive components (button groups, floating toolbars, loading indicators) instead of rebuilding them.
- **Dark mode** is required on mobile. Elevated surfaces get lighter, not shadowed. Pure black (#000) only for OLED-focused media apps; otherwise use near-black system backgrounds.
- **Brand color** on interactive elements and one signature surface; system grays elsewhere. Respect the platform tint for controls unless the brand is strong enough to replace it everywhere consistently.
- **Images and material.** The best apps use the subject's real material: flight paths and airport codes (Flighty), sky and weather data rendered as atmosphere (Apple Weather), paper and checkboxes (Things). Run the anti-template pass from `ai-tells.md` §4 for mobile too.

## 6. Motion, gestures and haptics — where "crazy good" comes from

Mobile motion has rules web motion doesn't:

1. **Springs, not durations.** Use critically damped or slightly bouncy springs (iOS: `.spring(response: 0.35–0.5, dampingFraction: 0.8–0.9)`; `.snappy`, `.smooth`, `.bouncy` presets; Compose: `spring(dampingRatio = 0.8f, stiffness = Spring.StiffnessMediumLow)`; Reanimated: `withSpring(v, { damping: 18, stiffness: 180 })`). Springs feel physical and can be interrupted mid-flight.
2. **Follow the finger.** Anything draggable tracks the touch 1:1, then hands its release velocity to a spring. Sheets, cards, carousels, sliders, swipe actions. Rubber-band at edges instead of hard stops.
3. **Interruptible.** A tap during a transition must reverse or redirect it, never queue behind it.
4. **Continuity (shared elements).** A tapped thumbnail becomes the detail header; a list row expands into its screen; a tab's icon morphs into the next. iOS `matchedGeometryEffect` / zoom navigation transition (`.navigationTransition(.zoom(sourceID:in:))`), Compose `SharedTransitionLayout`, Expo Router / Reanimated shared element transitions, Flutter `Hero`.
5. **Haptics with meaning.** Selection tick when a picker or slider crosses a value; light impact when something snaps into place; success/warning/error notifications for outcomes. Never on every tap, never on scroll. (iOS `.sensoryFeedback`, `UIImpactFeedbackGenerator`; Android `performHapticFeedback(HapticFeedbackConstants.CONFIRM)`; Expo `expo-haptics`; Flutter `HapticFeedback`.)
6. **Reduce Motion.** Replace movement with cross-fades and instant state changes (`@Environment(\.accessibilityReduceMotion)`, `AccessibilityInfo.isReduceMotionEnabled`, `MediaQuery.disableAnimations`). Keep haptics.
7. **Budget.** Same as web: every animation has a user cause (`ai-tells.md` §2 motion). Launch gets at most one moment, and it must not delay content (no long splash animations; show cached content immediately).

## 7. Signature moments for mobile, and apps to study

Pick **one** per app; make it impeccable. For the full catalog of expressive moments (foil, tear, liquid, flick deck, shader ripples, gravity particles, charge-and-release) with input → physics → haptic for each, and recipes, see `mobile-expressive.md` §4 and §9.

| Moment | What it is | Build with |
|---|---|---|
| Scrub with haptic ticks | Drag across a chart; value, date and haptic tick track the finger (Robinhood, Apple Stocks) | Gesture + selection haptic + tabular numbers |
| Card → detail expansion | Tapped card grows into the full screen and shrinks back on dismiss (App Store Today) | Shared-element/zoom transition, interactive dismiss |
| Living background from data | Weather, time or progress rendered as atmosphere behind content (Apple Weather) | Metal/Canvas/Skia shader or layered gradients driven by data |
| Physical object | A ticket, boarding pass, card or receipt you can flip, tear, stack or toss (Wallet, Flighty) | 3D transforms + springs + haptics |
| Morphing control | A button that becomes a progress ring, then a checkmark; a tab indicator that stretches between tabs | Shape morph, matched geometry, Rive |
| Character or mascot reacting | A character that responds to input and state (Duolingo) | Rive state machines, Lottie |
| Custom pull-to-refresh | The refresh gesture drives an on-brand animation tied to the pull distance | Scroll offset → animation progress |
| Live Activity / widget | The app's most useful state at a glance on the Lock Screen / Home Screen | WidgetKit, ActivityKit, Glance (Android) |

**Apps to study** (principles, never their assets):
- **Apple Weather** — data as atmosphere, scroll-driven condensing header, modules that feel like one surface.
- **Flighty** — information density done beautifully, airport-board material, Live Activities.
- **Things 3** — calm, paper-like, perfect list interactions and drag-and-drop.
- **Arc Search / The Browser Company** — playful gestures (pinch to summarize), bold color, delight in transitions.
- **Duolingo** — character animation (Rive), celebratory but earned feedback, sound + haptics.
- **Revolut / Cash App** — bold type for money, confident color, fast flows.
- **Airbnb** — shared-element transitions, sheet choreography, consistent iconography.
- **Linear (iOS)** — keyboard-grade speed on touch, precise dark UI, swipe actions.
- **Apple Design Award winners** (developer.apple.com/design/awards) — yearly list of the best native craft.
- Galleries: **Mobbin** (real app flows), **Rive community** (interactive animation files), **Dribbble** for motion ideas only (many shots are not buildable).

## 8. The mobile template (AI tells on phones)

The generated mobile app has its own recipe. Count these on the first screen; more than three means start again structurally.

- Greeting header "Good morning, Alex 👋" with an avatar circle top-right.
- A big gradient card with a balance/stat and a sparkline, then a 2×2 grid of rounded shortcut tiles with pastel icon circles.
- "Recent activity" list of identical rows with letter avatars or emoji, gray subtitle, right-aligned amount.
- A floating pill tab bar with five outlined icons and a center "+" FAB (on iOS, where FABs aren't native).
- Glassmorphism on every surface, not just the navigation layer.
- Three-slide onboarding carousel of flat illustrations with "Get started" on the last slide.
- Everything in 20–28pt-radius cards on a light gray background; no edge-to-edge content.
- Centered titles in custom nav bars that break swipe-back.
- Spinners instead of skeletons or cached content; no haptics anywhere; no Dynamic Type support.
- Motion: everything fades/slides up on screen appear, the same way, every time.

Instead: content-first screens, platform navigation, one dominant element per screen, edge-to-edge imagery or data, real material from the subject, and motion that follows the finger.

## 9. States mobile apps forget

- **Offline and flaky network:** cached content shown immediately, a quiet offline banner, queued actions with optimistic UI, retry that doesn't lose input.
- **First run / empty:** each tab's empty state teaches the one action that fills it. Ask for permissions in context with a pre-prompt explaining the benefit, never on launch.
- **Loading:** skeletons shaped like the content; progressive images (blurhash/thumbhash placeholders); never a blank screen with a spinner for cached data.
- **Errors:** inline and specific, with the fix ("Card declined — try another card or contact your bank"), not alerts with "Error".
- **Pull to refresh, swipe actions, long-press context menus** where platform users expect them.
- **Extremes:** largest Dynamic Type, smallest phone (375×667), long names, 0 and 1,000,000 values, RTL if localized, landscape on tablets.
- **Interruptions:** incoming call banner, app backgrounded mid-form (restore state), returning from a deep link.

## 10. Framework recipes

### SwiftUI (iOS 17–26)
```swift
// Spring + haptic on a meaningful change
@State private var saved = false
Button { withAnimation(.snappy) { saved.toggle() } } label: {
  Image(systemName: saved ? "bookmark.fill" : "bookmark")
    .contentTransition(.symbolEffect(.replace))
}
.sensoryFeedback(.success, trigger: saved)

// Card → detail zoom transition (iOS 18+)
@Namespace private var ns
NavigationLink(value: trip) { TripCard(trip).matchedTransitionSource(id: trip.id, in: ns) }
// destination:
TripDetail(trip).navigationTransition(.zoom(sourceID: trip.id, in: ns))

// Scroll-driven header that condenses
ScrollView { content }.onScrollGeometryChange(for: CGFloat.self) { $0.contentOffset.y } action: { _, y in offset = y }
```
Use SF Symbols with `symbolEffect` for animated icons; `.glassEffect()` for custom glass controls on iOS 26; `@Environment(\.accessibilityReduceMotion)`.

### Jetpack Compose (Material 3 / Expressive)
```kotlin
val scale by animateFloatAsState(if (pressed) 0.96f else 1f, spring(dampingRatio = 0.6f, stiffness = Spring.StiffnessMedium))
SharedTransitionLayout { AnimatedContent(targetState = selected) { item ->
  if (item == null) List(onClick = { selected = it }, sharedScope = this@SharedTransitionLayout, animatedScope = this)
  else Detail(item, sharedScope = this@SharedTransitionLayout, animatedScope = this)
} }
view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
```
Use `MaterialExpressiveTheme`/dynamic color where available, `Modifier.imePadding()`, edge-to-edge with `enableEdgeToEdge()`.

### React Native / Expo
```bash
npx expo install react-native-reanimated react-native-gesture-handler expo-haptics expo-blur expo-image
```
```tsx
const y = useSharedValue(0);
const pan = Gesture.Pan()
  .onChange(e => { y.value += e.changeY; })
  .onEnd(e => { y.value = withSpring(e.velocityY > 800 ? CLOSED : OPEN, { velocity: e.velocityY, damping: 20, stiffness: 200 });
                runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light); });
const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
```
- Animations on the UI thread (Reanimated), gestures via Gesture Handler. Never animate with `setState`.
- Any list that can grow (transactions, messages, feeds, history) uses `FlatList`/`SectionList`/`FlashList`, even if the mockup shows seven rows; `ScrollView` + `.map()` is only for short, fixed content. Grouped-by-day lists are a `SectionList` with sticky headers. (SwiftUI `List`/`LazyVStack`, Compose `LazyColumn`, Flutter `ListView.builder`.)
- Expo Router for native stack + tabs (real native navigation, swipe-back, large titles). `@gorhom/bottom-sheet` or native `formSheet` presentation for sheets.
- `expo-image` with blurhash placeholders; `@shopify/react-native-skia` for custom drawing/shaders; `rive-react-native` for interactive characters; `FlashList` for long lists.
- `useReducedMotion()` from Reanimated; `allowFontScaling` stays on.

### Flutter
```dart
AnimatedScale(scale: pressed ? .96 : 1, duration: const Duration(milliseconds: 120), curve: Curves.easeOutBack);
Hero(tag: item.id, child: Image(...));          // shared element
HapticFeedback.selectionClick();
```
Use `Cupertino*` widgets on iOS and Material 3 on Android (or `.adaptive` constructors), `flutter_animate` for sequenced effects, `rive` for interactive animation, `MediaQuery.of(context).disableAnimations` for reduce motion.

## 11. Mobile web and PWAs

Most visitors see a website on a phone first. Design the 390px layout as a first-class composition, not a squashed desktop.

- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`; pad fixed UI with `env(safe-area-inset-*)`. Never disable zoom.
- Use `100dvh`/`100svh` instead of `100vh` (mobile browser bars change height). Put sticky CTAs and bottom nav above `env(safe-area-inset-bottom)`.
- Inputs at least 16px font-size (smaller triggers iOS zoom); correct `type`, `inputmode`, `autocomplete`, `enterkeyhint`.
- Hover effects only inside `@media (hover: hover) and (pointer: fine)`; touch gets `:active` feedback instead. Remove the gray tap flash with `-webkit-tap-highlight-color: transparent` and provide your own pressed state.
- `touch-action: manipulation` on controls; `overscroll-behavior: contain` on inner scrollers and sheets.
- Thumb-first layout: primary CTA sticky at the bottom on long pages; bottom nav for web apps with 3–5 sections.
- Expressive motion on phones: swap hover/cursor effects for scroll, tap and swipe; simplify or unpin GSAP pins under ~860px; check `prefers-reduced-motion`.
- Performance is design on mobile: LCP image `fetchpriority="high"`, responsive `srcset`/AVIF, fonts subset and `font-display: swap`, no 2MB hero video on cellular (`preload="none"`, poster image).
- PWA: `manifest.json` with icons and `theme-color`; standalone display must still offer back navigation; View Transitions for page changes.

## 12. How to review mobile work

Screenshots are still the truth. Get them from the real platform when you can:

- **iOS Simulator:** build and run, then `xcrun simctl io booted screenshot shot.png`. Toggle appearance `xcrun simctl ui booted appearance dark`; set the largest text size `xcrun simctl ui booted content_size accessibility-extra-extra-extra-large`. If a simulator tool is available in this session, use it to tap, swipe and screenshot.
- **Android Emulator:** `adb exec-out screencap -p > shot.png`; dark mode `adb shell cmd uimode night yes`; font scale `adb shell settings put system font_scale 1.6`.
- **Expo / React Native:** run on a simulator as above; `expo start --web` only as a rough layout check (it is not the native look).
- **Flutter:** simulator screenshots, plus golden tests for regression.
- **Mobile web / HTML prototypes:** browser pane with the mobile preset (375×812), headless Chrome via a 390px iframe wrapper (see `review-checklist.md`), or Playwright with an iPhone device profile.

Check, in screenshots:
- [ ] Thumb test: the primary action is reachable one-handed (bottom half of the screen).
- [ ] Every target ≥ 44pt/48dp; nothing hides behind the Dynamic Island, notch or home indicator.
- [ ] Platform conventions intact: back gesture, tab bar labels, native sheets; no iOS chrome on Android.
- [ ] Largest Dynamic Type / font scale: layout reflows, nothing truncates mid-word.
- [ ] Smallest phone (375×667) and largest (440×956) both composed, not just "not broken".
- [ ] Dark mode designed (elevated surfaces lighter), not inverted.
- [ ] Mobile template count (§8) ≤ 3 on the first screen; the material/signature from the brief is visible.
- [ ] For motion: screenshot mid-transition frames (slow animations in the simulator: Debug → Slow Animations) — the shared element is continuous, nothing jumps.
- [ ] Reduce Motion on: everything still works with cross-fades.
- [ ] Offline, empty, loading and error states each screenshotted at least once.
