# Expressive Mobile: "Crazy" UI That Is Native to the Phone

Read this when a phone app or mobile site should be unforgettable: "make it crazy", "insane animations", "feel alive", "award-level app", "like a game", "wow factor", a campaign or launch app, a portfolio app, or any Expressive-mode work that targets a phone. Read `references/platforms/mobile.md` first (platform stance, ergonomics, springs, haptics, the mobile template) and `references/art-direction/expressive.md` for concept-first thinking. This file is what to do once the basics are right.

## Contents
1. What "crazy" means on a phone (and what it does not)
2. The concept-first mobile brief: signature gesture, physics personality
3. The phone's own inputs: finger, velocity, tilt, time, data, sound
4. Signature moment catalog (14 native-only moments)
5. Physics: springs, decay, rubber-banding, collisions
6. Shaders and GPU drawing
7. Kinetic type on a phone
8. Haptic and sound choreography
9. Recipes: SwiftUI, Compose, React Native/Expo, Flutter, mobile web
10. Performance: 120Hz or it's not crazy, it's broken
11. Accessibility and graceful degradation
12. The "crazy" mobile template (AI tells)
13. Expressive mobile critique and how to review it

---

## 1. What "crazy" means on a phone

On the web, expressive work comes from scroll storytelling, cursor effects and pinned sections. **Almost none of that is native to a phone.** A phone has no cursor and no hover; scroll-jacking fights the thumb; pinned scenes feel like a website pretending to be an app.

What a phone has that a desktop doesn't:

- **A finger directly on the content.** Things can be grabbed, stretched, torn, flicked, squeezed, peeled and thrown, with real velocity.
- **A body in space.** Gyroscope and accelerometer: the screen can be a window into a 3D scene, a sheet of foil that catches light, a glass of liquid that sloshes.
- **Touch you can feel.** Haptics (Core Haptics, Android vibration primitives) make a virtual object have weight, texture and a click.
- **A GPU at 120Hz** a few millimetres from the eye. Shaders, particles and fluid can run under the finger without a frame dropped.
- **Personal, live data.** Time of day, location, weather, battery, steps, the user's own photos and history. A signature built from *their* data can't be generic.

So the rule: **crazy on mobile is input-driven, physical and felt.** Every wild thing on screen is caused by the finger, the tilt, time or the user's data — not played at them like a video. If the user could watch it with their hands in their pockets, it is web-style decoration, not native expression.

Three tests for any "crazy" idea:
1. **Hands test** — does it respond continuously to a gesture or sensor (not just trigger on a tap)?
2. **Weight test** — does it have mass: momentum, overshoot, settle, a haptic when it lands?
3. **Interrupt test** — can the finger catch it mid-flight and take over?

Fail two and it is decoration. Cut or rethink it.

## 2. The concept-first mobile brief

Do the normal brief (SKILL.md Step 1) and anti-template pass (`references/foundations/ai-tells.md` §4), then add:

1. **Concept** — one sentence the app's feeling serves. "Every ticket is a physical souvenir." "The sea is under the glass." "Your budget is a jar of coins with real weight."
2. **Material and physics** — what is this made of, and how does that material behave? Paper tears and curls; foil catches light; liquid sloshes and settles; rubber stretches and snaps back; metal clinks and is heavy; glass refracts. The material decides the springs, the haptics, the sounds and the shader.
3. **Signature gesture** — the one gesture that *is* the app, the thing people show a friend: tear the stub, tilt the card, pinch the city, pour the coins, pull the curtain. One. Place it on the screen people see most.
4. **Physics personality** — pick one row, then use it everywhere so the app feels like one world:

| Personality | iOS spring | response / dampingFraction | stiffness / damping (mass 1) | Haptic texture |
|---|---|---|---|---|
| Precise, quiet | `.smooth` | 0.35 / 1.0 | 322 / 36 | light, sharp transients |
| Snappy, confident | `.snappy` | 0.3 / 0.85 | 439 / 36 | crisp ticks, one medium impact |
| Playful, bouncy | `.bouncy` | 0.45 / 0.6 | 195 / 17 | soft, round, rising patterns |
| Heavy, premium | custom | 0.6 / 0.9, mass 2 | 219 / 38 (mass 2) | low-sharpness thuds |
| Liquid, elastic | custom | 0.55 / 0.5 | 130 / 11 | continuous rumble that follows the stretch |

Conversion (so Compose, Reanimated and Flutter match iOS): `stiffness = mass × (2π / response)²`, `damping = 4π × dampingFraction × mass / response`.

5. **Expression budget** — where the craziness lives. Usually: **one hero surface** (the signature), **one transition** (how screens become each other), and **one outcome celebration** (when the user achieves the core job). Everything else is calm and native: lists, settings, forms, navigation. Contrast is what makes the crazy part land; an app that is loud everywhere reads as noise.

## 3. The phone's own inputs

Map every expressive effect to an input. If an effect has no input, it is decoration.

| Input | Drives | Native API |
|---|---|---|
| Finger position | Ripples, distortion, light source, scrubbing, peel corners | `DragGesture`, `Modifier.pointerInput`, Gesture Handler `Pan`, `GestureDetector` |
| Finger velocity | Throw distance, rotation on fling, blur/stretch proportional to speed | `predictedEndTranslation`, `VelocityTracker`, `e.velocityX`, `DragEndDetails.velocity` |
| Pressure / long-press duration | Charge-up, squeeze, peek depth | Long-press with progress, `UILongPressGestureRecognizer` + timer |
| Pinch / rotation | Zoom into a world, twist a dial, split an object | `MagnifyGesture`, `RotateGesture`, `detectTransformGestures`, `Gesture.Pinch` |
| Scroll offset | 3D carousels, condensing headers, coverflow, stacking cards | `scrollTransition`, `onScrollGeometryChange`, `LazyListState`, `useAnimatedScrollHandler` |
| Device tilt | Foil sheen, parallax depth, liquid level, gravity on particles | CoreMotion `CMMotionManager`, `SensorManager` `TYPE_ROTATION_VECTOR`, Reanimated `useAnimatedSensor`, `sensors_plus` |
| Time | Living backgrounds, breathing idle states, day/night material | `TimelineView(.animation)`, `withFrameNanos`, Skia `useClock`, `Ticker` |
| User data | Shape, color, density, weather of the scene | Whatever the app knows: steps, spend, temperature, streak |
| Microphone / camera (opt-in) | Visualizers, reactive color | `AVAudioEngine`, CameraX; ask in context only |

Tilt and pinch are the most under-used. A card that catches light as the phone moves is instantly "native" in a way no web page is.

## 4. Signature moment catalog

Pick one as the signature, maybe one more as the transition. Each lists the input, the physics and the haptic, because a moment missing any of the three feels fake.

| Moment | What happens | Input → physics → haptic |
|---|---|---|
| **Holographic foil** | A card, ticket or badge with a sheen and rainbow diffraction that slides across it as the phone tilts; the card itself rotates a few degrees in 3D | Tilt → low-pass filtered, ±8° rotation, spring back on release → none (or a faint tick when light crosses the logo) |
| **Tear / peel** | Drag a perforated stub or sticker corner; it resists, stretches, then rips free past a threshold and falls with gravity | Drag → rubber-band resistance then release → rising continuous rumble, sharp transient at the rip |
| **Liquid level** | A balance, progress or goal shown as liquid that sloshes when the phone tilts or the value changes | Tilt + value → damped wave (spring per surface point) → soft rumble when it sloshes hard |
| **Flick deck** | A stack of physical cards (tickets, photos, days) you throw off the top; angle follows the drag, velocity decides keep/toss | Drag → rotation = x × 0.06°, toss when velocity > ~800pt/s → light impact on lift, medium on toss |
| **Touch ripple / distortion** | The surface ripples, refracts or melts where the finger touches; a pressed button dents the material around it | Touch point + time → GPU shader → none (visual only) or a tick at touch-down |
| **Container morph** | A small control grows into a sheet, the sheet into a full screen, all one continuous object; shape and corner radius morph | Tap/drag → shared element + spring on frame and radius → light impact when it docks |
| **Elastic overscroll** | Pulling past the end stretches the content like rubber (scale along the pull axis), snapping back with overshoot | Scroll overflow → scaleY = 1 + overscroll/1000 → tick at the max stretch |
| **Gravity particles** | Coins, confetti, petals or stars that fall *toward the real ground* as the phone tilts, collide and pile up | Tilt → physics world (SpriteKit, Box2D, Matter) → micro-ticks on collisions (rate-limited) |
| **3D object in hand** | A product, globe, sneaker or trophy you rotate with a drag that keeps spinning with momentum and responds to tilt | Drag + tilt → angular velocity with decay → detent ticks at each face |
| **Scroll-as-3D-space** | A list that is a coverflow, a Wallet-like stack, a cylinder or a tunnel; items scale, rotate and blur by distance from centre | Scroll offset → per-item transform → selection tick at each snap |
| **Charge-and-release** | Hold to fill (a ring, a pressure gauge, a squeezed ball); release fires the action with the stored energy | Long-press duration → scale squeeze + glow → crescendo rumble, heavy impact on release |
| **Kinetic headline** | The big number or title reacts physically: glyphs scatter and regroup on change, weight axis follows the drag, letters drop in with gravity | Data change or drag → per-glyph springs → tick per digit change |
| **Living data atmosphere** | Background is a mesh gradient, sky or fluid driven by the user's data (weather, mood, spend, time) | Time + data → animated mesh points or shader → none |
| **System-level signature** | The app's state lives in the Dynamic Island / Live Activity / widget with its own motion | ActivityKit, WidgetKit, Glance → system animations → system haptics |

Studios and apps that do this well (study principles, never assets): **Apple Wallet** (stacked physical cards, foil-like Apple Card), **Apple Weather** (data atmosphere), **Flighty** (Live Activities), **Arc Search** (pinch-to-summarize, playful gestures), **Duolingo** (Rive characters, earned celebrations), **Not Boring apps** (Weather, Calculator, Habits — material, sound and haptics as the product), **Partiful** (expressive invites), **Airbnb** (sheet and shared-element choreography), **Retro** and **Locket** (personal, physical photo feel), **Cash App card designer**, **Teenage Engineering**-style hardware UIs, **Apple Design Award** winners in Delight and Fun, and **Rive's community gallery** for interactive state machines.

## 5. Physics

- **Springs everywhere** (personality table, §2). Animate position, scale, rotation, corner radius and blur with the *same* family of springs.
- **Hand velocity to the spring on release.** `withSpring(target, { velocity })`, `Animatable.animateTo(target, initialVelocity = v)`, SwiftUI `.interpolatingSpring(... initialVelocity:)` or a gesture-driven `withAnimation(.interactiveSpring)`. A thrown card must leave at the speed it was thrown.
- **Decay for momentum.** Flings that continue and slow down: `withDecay` (Reanimated), `animateDecay(rememberSplineBasedDecay())` (Compose), `FrictionSimulation` (Flutter), `UIScrollView.DecelerationRate`. Snap to the nearest detent from the *predicted* end position, not the current one.
- **Rubber-banding.** Past a limit, motion continues at reduced rate: `offset = limit + (overflow × c × d) / (d + c × overflow)` with `c ≈ 0.55`, `d` = the dimension (UIScrollView's formula). Never a hard stop.
- **Rotation follows translation.** A dragged card tilts toward the drag (`rotation = translationX × 0.05–0.08°`), pivoting near where the finger holds it.
- **Squash and stretch, subtly.** Scale along the velocity axis by up to ~4–8% while moving fast, back to 1 at rest. More looks like a cartoon unless the concept is a cartoon.
- **Real physics engines** when objects collide: SpriteKit `SKPhysicsBody` (iOS), Box2D via `libgdx`/`jbox2d` or simple custom Verlet (Android), `matter-js` for web and RN Skia, Flutter `forge2d`. Cap bodies (~100) and stop the world when everything sleeps.
- **Low-pass filter sensors.** Raw gyro data jitters. `smoothed += (raw − smoothed) × 0.1` per frame, clamp to ±10–15°, and spring back to neutral when the app regains focus.

## 6. Shaders and GPU drawing

Shaders are how mobile UIs get effects no component library has: ripples, refraction, foil, grain, liquid, heat haze, dissolve.

- **iOS 17+:** SwiftUI `.colorEffect`, `.distortionEffect` and `.layerEffect` with `[[ stitchable ]]` Metal functions in a `.metal` file, called through `ShaderLibrary`. Drive uniforms from `TimelineView(.animation)` and gesture state. iOS 18 `MeshGradient` for living backgrounds (animate the points). `Canvas` + `TimelineView` for particles.
- **Android 13+ (API 33):** AGSL `RuntimeShader` applied with `RenderEffect.createRuntimeShaderEffect(shader, "content")` in `graphicsLayer { renderEffect = … }`, or as a `ShaderBrush` in `drawBehind`. Fall back to a static image or a plain gradient below API 33.
- **React Native:** `@shopify/react-native-skia` — SkSL `RuntimeEffect`, `Canvas`, `Atlas` for thousands of sprites, uniforms fed straight from Reanimated shared values (no bridge). `useClock()` for time.
- **Flutter:** `FragmentProgram.fromAsset` GLSL shaders declared under `flutter: shaders:` in `pubspec.yaml`, drawn with `CustomPainter` and `Paint()..shader`. Impeller makes these smooth on both platforms.
- **Mobile web:** WebGL (three.js, OGL, or a single full-screen fragment shader); CSS for cheap fakes (conic/linear gradients + `mix-blend-mode` for foil).

Rules: keep shaders to one or two surfaces; shader *inputs* must be the finger, tilt, time or data; never put a full-screen shader behind a scrolling list without profiling; precompile/warm shaders so the first frame doesn't hitch.

## 7. Kinetic type on a phone

- **One huge typographic moment per screen** (a number, a name, a word), set big enough to be an object — 72–140pt on a phone. Everything else follows system text styles.
- **Make the type physical:** digits that roll like an odometer with springs (`.contentTransition(.numericText())`, iOS 17), glyphs that fall into place with per-glyph delay (`TextRenderer`, iOS 18), weight or width axis of a variable font driven by a drag or by velocity, letters that the finger can push aside.
- **Tie it to meaning:** the balance number gets heavier as it grows; the countdown condenses as time runs out; the headline stretches with the overscroll.
- **Keep it accessible:** the semantic text is one `Text`/label; per-glyph effects are drawing on top. Dynamic Type still scales the base size.

## 8. Haptic and sound choreography

Haptics are half of "native crazy". A heavy object that lands silently feels like a picture of an object.

- **Design haptics like a soundtrack** for the signature moment: a rising continuous rumble while stretching, a sharp transient at the snap, a soft thud as it settles. Map intensity to the physical quantity (stretch, speed, fill level).
- **iOS:** `.sensoryFeedback` for simple events; **Core Haptics** (`CHHapticEngine`, `CHHapticPattern`, continuous events with parameter curves, `CHHapticAdvancedPatternPlayer` for real-time intensity updates) for choreography. AHAP files for designed patterns.
- **Android:** `VibrationEffect.startComposition()` with primitives (`PRIMITIVE_CLICK`, `PRIMITIVE_TICK`, `PRIMITIVE_LOW_TICK`, `PRIMITIVE_THUD`, `PRIMITIVE_SPIN`, `PRIMITIVE_QUICK_RISE`, `PRIMITIVE_SLOW_RISE`) on API 30+, checking `vibrator.areAllPrimitivesSupported(...)`; `performHapticFeedback` constants as fallback.
- **React Native / Expo:** `expo-haptics` for impacts, selection and notifications; sequence them from gesture callbacks. For continuous or patterned haptics, a small native module (Core Haptics / VibrationEffect).
- **Flutter:** `HapticFeedback.*`; packages over Core Haptics for patterns.
- **Web:** `navigator.vibrate` works on Android Chrome only; never rely on it.
- **Sound** (optional, short, quiet): a click, a paper tear, a coin clink. iOS `AVAudioSession` category `.ambient` so it respects the silent switch and mixes with music. Always a setting to turn sounds off.
- **Rate-limit:** at most one haptic per ~60ms; no haptics on plain scroll; none on load.

## 9. Recipes

### SwiftUI — holographic, tilt-reactive card
```swift
import CoreMotion

@Observable final class Tilt {
  var pitch = 0.0, roll = 0.0
  private let mm = CMMotionManager()
  func start() {
    guard mm.isDeviceMotionAvailable, !UIAccessibility.isReduceMotionEnabled else { return }
    mm.deviceMotionUpdateInterval = 1/60
    mm.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
      guard let self, let a = m?.attitude else { return }
      pitch += (a.pitch - pitch) * 0.12          // low-pass
      roll  += (a.roll  - roll)  * 0.12
    }
  }
  func stop() { mm.stopDeviceMotionUpdates() }
}

struct FoilCard: View {
  @State private var tilt = Tilt()
  @State private var drag: CGSize = .zero
  var body: some View {
    let x = max(-1, min(1, tilt.roll / 0.4 + drag.width / 150))
    let y = max(-1, min(1, tilt.pitch / 0.4 + drag.height / 150))
    TicketFace()
      .overlay {
        LinearGradient(colors: [.clear, .white.opacity(0.55), .cyan.opacity(0.35), .pink.opacity(0.3), .clear],
                       startPoint: UnitPoint(x: 0.0 - x * 0.6, y: 0.0 - y * 0.6),
                       endPoint:   UnitPoint(x: 1.0 - x * 0.6, y: 1.0 - y * 0.6))
          .blendMode(.colorDodge).allowsHitTesting(false)
      }
      .clipShape(.rect(cornerRadius: 18))
      .rotation3DEffect(.degrees(x * 8), axis: (0, 1, 0), perspective: 0.6)
      .rotation3DEffect(.degrees(-y * 8), axis: (1, 0, 0), perspective: 0.6)
      .gesture(DragGesture().onChanged { drag = $0.translation }
                            .onEnded { _ in withAnimation(.bouncy) { drag = .zero } })
      .onAppear { tilt.start() }.onDisappear { tilt.stop() }
  }
}
```

### SwiftUI — touch ripple shader (iOS 17+)
```metal
// Ripple.metal
#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;
[[ stitchable ]] half4 ripple(float2 p, SwiftUI::Layer layer, float2 origin, float t, float amp) {
  float d = distance(p, origin);
  float wave = sin(d * 0.06 - t * 14.0) * exp(-t * 3.0) * exp(-d * 0.008);
  float2 n = normalize(p - origin + 0.0001);
  return layer.sample(p + n * wave * amp);
}
```
```swift
TimelineView(.animation) { ctx in
  let t = ctx.date.timeIntervalSince(tapDate)
  content.layerEffect(ShaderLibrary.ripple(.float2(tapPoint), .float(t), .float(12)),
                      maxSampleOffset: CGSize(width: 12, height: 12), isEnabled: t < 1.5)
}
.onTapGesture { p in tapPoint = p; tapDate = .now }
```

### SwiftUI — scroll as 3D space, living mesh, kinetic digits
```swift
ScrollView(.horizontal) {
  LazyHStack(spacing: 12) {
    ForEach(tickets) { t in
      TicketCard(t).containerRelativeFrame(.horizontal, count: 1, spacing: 12)
        .scrollTransition { c, phase in
          c.rotation3DEffect(.degrees(phase.value * -35), axis: (0, 1, 0), perspective: 0.5)
           .scaleEffect(1 - abs(phase.value) * 0.12)
           .blur(radius: abs(phase.value) * 3)
        }
    }
  }.scrollTargetLayout()
}
.scrollTargetBehavior(.viewAligned)
.sensoryFeedback(.selection, trigger: selectedID)

// Living background (iOS 18): animate the middle point with time or data
TimelineView(.animation) { ctx in
  let s = Float(sin(ctx.date.timeIntervalSinceReferenceDate * 0.6)) * 0.15
  MeshGradient(width: 3, height: 3, points: [
    [0, 0], [0.5, 0], [1, 0],
    [0, 0.5], [0.5 + s, 0.5 - s], [1, 0.5],
    [0, 1], [0.5, 1], [1, 1]], colors: palette)
}.ignoresSafeArea()

Text(balance, format: .currency(code: "EUR"))
  .font(.system(size: 88, weight: .semibold, design: .rounded)).monospacedDigit()
  .contentTransition(.numericText(value: balance))
  .animation(.snappy, value: balance)
```
Also: `KeyframeAnimator` for multi-track choreography (scale + rotation + offset on separate timelines), `PhaseAnimator` for looping idle states, `TextRenderer` (iOS 18) for per-glyph animation, `.symbolEffect(.bounce/.wiggle/.breathe)` for icons, SpriteKit (`SpriteView`) for physics particles, RealityKit `RealityView` for 3D objects.

### SwiftUI — Core Haptics tear choreography
```swift
import CoreHaptics
let engine = try CHHapticEngine(); try engine.start()
// continuous rumble whose intensity follows the stretch (0…1)
let rumble = CHHapticEvent(eventType: .hapticContinuous, parameters: [
  .init(parameterID: .hapticIntensity, value: 0.3), .init(parameterID: .hapticSharpness, value: 0.2)],
  relativeTime: 0, duration: 30)
let player = try engine.makeAdvancedPlayer(with: CHHapticPattern(events: [rumble], parameters: []))
try player.start(atTime: CHHapticTimeImmediate)
// during drag:
try player.sendParameters([CHHapticDynamicParameter(parameterID: .hapticIntensityControl,
                                                    value: Float(stretch), relativeTime: 0)], atTime: 0)
// at the rip: stop rumble, play a sharp transient
try player.stop(atTime: CHHapticTimeImmediate)
let snap = CHHapticEvent(eventType: .hapticTransient, parameters: [
  .init(parameterID: .hapticIntensity, value: 1), .init(parameterID: .hapticSharpness, value: 0.9)], relativeTime: 0)
try engine.makePlayer(with: CHHapticPattern(events: [snap], parameters: [])).start(atTime: 0)
```
Check `CHHapticEngine.capabilitiesForHardware().supportsHaptics` first.

### Jetpack Compose — flick deck with velocity, rotation and haptics
```kotlin
val x = remember { Animatable(0f) }
val scope = rememberCoroutineScope()
val view = LocalView.current
Box(Modifier
  .graphicsLayer { translationX = x.value; rotationZ = x.value * 0.06f
                   transformOrigin = TransformOrigin(0.5f, 1.2f) }
  .pointerInput(Unit) {
    val tracker = VelocityTracker()
    detectDragGestures(
      onDragStart = { view.performHapticFeedback(HapticFeedbackConstants.GESTURE_START) },
      onDrag = { change, drag -> tracker.addPosition(change.uptimeMillis, change.position)
                 scope.launch { x.snapTo(x.value + drag.x) } },
      onDragEnd = {
        val v = tracker.calculateVelocity().x
        scope.launch {
          if (abs(v) > 2000f || abs(x.value) > size.width * 0.45f) {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
            x.animateTo(sign(v.takeIf { it != 0f } ?: x.value) * size.width * 1.6f, spring(stiffness = 200f), initialVelocity = v)
            onToss()
          } else x.animateTo(0f, spring(dampingRatio = 0.55f, stiffness = 300f), initialVelocity = v)
        }
      })
  }) { TicketCard(ticket) }
```

### Jetpack Compose — AGSL foil shader (API 33+)
```kotlin
val FOIL = """
  uniform shader content; uniform float2 size; uniform float2 tilt;
  half4 main(float2 p) {
    half4 c = content.eval(p);
    float band = sin((p.x / size.x + p.y / size.y + tilt.x * 0.8 + tilt.y * 0.5) * 9.0);
    half3 rainbow = half3(0.5 + 0.5 * sin(band + half3(0, 2.1, 4.2)));
    return half4(mix(c.rgb, c.rgb + rainbow * 0.35, smoothstep(0.6, 1.0, band)), c.a);
  }"""
val shader = remember { RuntimeShader(FOIL) }
Modifier.graphicsLayer {
  shader.setFloatUniform("size", size.width, size.height)
  shader.setFloatUniform("tilt", tilt.x, tilt.y)
  renderEffect = RenderEffect.createRuntimeShaderEffect(shader, "content").asComposeRenderEffect()
  rotationY = tilt.x * 8f; rotationX = -tilt.y * 8f; cameraDistance = 12f * density
}
```
Tilt from `SensorManager` `Sensor.TYPE_ROTATION_VECTOR` → `getOrientation`, low-pass filtered, registered in a `DisposableEffect`. Vibration choreography:
```kotlin
val vib = context.getSystemService(Vibrator::class.java)
if (vib.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_SLOW_RISE, VibrationEffect.Composition.PRIMITIVE_THUD))
  vib.vibrate(VibrationEffect.startComposition()
    .addPrimitive(VibrationEffect.Composition.PRIMITIVE_SLOW_RISE, 0.6f)
    .addPrimitive(VibrationEffect.Composition.PRIMITIVE_THUD, 1f, 40).compose())
```
Material 3 Expressive shape morphing: `androidx.graphics.shapes` `RoundedPolygon` + `Morph(start, end)` drawn with `morph.toPath(progress)`.

### React Native / Expo — tilt + Skia shader + gesture, all on the UI thread
```bash
npx expo install react-native-reanimated react-native-gesture-handler @shopify/react-native-skia expo-haptics
```
```tsx
const rotation = useAnimatedSensor(SensorType.ROTATION, { interval: 16 });
const reduce = useReducedMotion();
const tx = useSharedValue(0), ty = useSharedValue(0);
const tilt = useDerivedValue(() => {
  if (reduce) return [0, 0];
  const { roll, pitch } = rotation.sensor.value;
  return [clamp(roll * 1.5 + tx.value / 150, -1, 1), clamp(pitch * 1.5 + ty.value / 150, -1, 1)];
});
const pan = Gesture.Pan()
  .onChange(e => { tx.value = e.translationX; ty.value = e.translationY; })
  .onEnd(e => { tx.value = withSpring(0, { velocity: e.velocityX, damping: 12, stiffness: 180 });
                ty.value = withSpring(0, { velocity: e.velocityY, damping: 12, stiffness: 180 }); });
const card = useAnimatedStyle(() => ({ transform: [
  { perspective: 800 }, { rotateY: `${tilt.value[0] * 8}deg` }, { rotateX: `${-tilt.value[1] * 8}deg` }] }));

const foil = Skia.RuntimeEffect.Make(`
  uniform float2 size; uniform float2 tilt;
  half4 main(float2 p) {
    float band = sin((p.x/size.x + p.y/size.y + tilt.x*0.8 + tilt.y*0.5) * 9.0);
    half3 c = half3(0.5 + 0.5*sin(band + half3(0, 2.1, 4.2)));
    return half4(c * 0.35, 0.35 * smoothstep(0.6, 1.0, band));
  }`)!;
const uniforms = useDerivedValue(() => ({ size: [W, H], tilt: tilt.value }));

<GestureDetector gesture={pan}>
  <Animated.View style={card}>
    <TicketFace />
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Fill><Shader source={foil} uniforms={uniforms} /></Fill>
    </Canvas>
  </Animated.View>
</GestureDetector>
```
- Haptics from worklets: `runOnJS(Haptics.impactAsync)(...)` and only on threshold crossings (track the last fired value in a shared value).
- `useAnimatedScrollHandler` + `interpolate(..., Extrapolation.CLAMP)` per item for coverflow/stack lists; `Animated.FlatList` so it stays virtualized.
- Layout animations: `entering={ZoomIn.springify()}`, `layout={LinearTransition.springify()}` for list changes the user caused.
- `@shopify/react-native-skia` `Atlas` for particles, `rive-react-native` for characters, `@react-three/fiber/native` + `expo-gl` when 3D is the concept.

### Flutter — shader + spring fling
```yaml
flutter:
  shaders: [shaders/foil.frag]
```
```glsl
// shaders/foil.frag
#include <flutter/runtime_effect.glsl>
uniform vec2 uSize; uniform vec2 uTilt;
out vec4 fragColor;
void main() {
  vec2 p = FlutterFragCoord().xy;
  float band = sin((p.x/uSize.x + p.y/uSize.y + uTilt.x*0.8 + uTilt.y*0.5) * 9.0);
  vec3 c = 0.5 + 0.5*sin(band + vec3(0, 2.1, 4.2));
  fragColor = vec4(c * 0.35, 0.35) * smoothstep(0.6, 1.0, band);
}
```
```dart
final program = await FragmentProgram.fromAsset('shaders/foil.frag');
// in CustomPainter.paint:
final s = program.fragmentShader()..setFloat(0, size.width)..setFloat(1, size.height)
                                   ..setFloat(2, tilt.dx)..setFloat(3, tilt.dy);
canvas.drawRect(Offset.zero & size, Paint()..shader = s);

// spring fling
controller.animateWith(SpringSimulation(
  const SpringDescription(mass: 1, stiffness: 195, damping: 17), x, 0, velocity / width));
// 3D tilt
Transform(alignment: Alignment.center,
  transform: Matrix4.identity()..setEntry(3, 2, 0.0012)..rotateX(-tilt.dy * .14)..rotateY(tilt.dx * .14),
  child: card);
```
Tilt from `sensors_plus` (`gyroscopeEventStream()` integrated, or `accelerometerEventStream()` for gravity), low-pass filtered. `flutter_animate` for sequenced effects, `rive` for state machines, `forge2d` for physics.

### Mobile web — native-feeling, not web-on-a-phone
- Gestures with Pointer Events (`pointerdown/move/up`, `setPointerCapture`), velocity from the last ~80ms of samples, springs integrated per frame (or Motion's `animate(el, …, { type: "spring", velocity })`).
- `touch-action: none` only on the element being dragged; everything else scrolls natively.
- Tilt: `DeviceOrientationEvent`; on iOS Safari call `DeviceOrientationEvent.requestPermission()` from a tap ("Tilt to look around"), and always offer drag as the fallback. Never ask on load.
- Foil and sheen with layered `linear-gradient`/`conic-gradient` + `mix-blend-mode: color-dodge | overlay` moved by CSS custom properties; WebGL only when the effect needs it.
- `navigator.vibrate(10)` where supported (Android); iOS Safari has no web haptics, so the visual must carry the moment alone.
- See `examples/mobile-expressive.html` for a complete prototype: tilt/drag foil ticket, tear-off stub with resistance and a rip threshold, a flick deck with velocity and rotation, and the full reduced-motion fallback.

## 10. Performance: 120Hz or it's not crazy, it's broken

A dropped frame under the finger destroys the illusion faster than any design flaw.

- **Budget:** 8.3ms per frame on ProMotion (120Hz), 16.7ms at 60Hz. Low Power Mode caps iOS at 60Hz; design springs that still feel right there.
- **Keep it on the render/UI thread:** SwiftUI animations and `TimelineView`, Compose `graphicsLayer` lambdas (read state in the lambda, not in composition), Reanimated worklets + Skia, Flutter Impeller. Never drive per-frame values through React state, `setState` in Flutter's build tree, or Compose recomposition.
- **Cheap properties:** transform, opacity, shader uniforms. Avoid animating blur radius on large layers, shadows with large radii, and masks on long lists; pre-render them or fake them.
- **One heavy thing at a time:** one shader, one particle system, one 3D scene per screen. Pause them when off-screen, when the app is backgrounded, and when the user isn't interacting (idle states at low frame rate).
- **Sensors cost battery:** start motion updates on appear, stop on disappear, 30–60Hz is plenty.
- **Thermal and power:** check `ProcessInfo.processInfo.thermalState` / `isLowPowerModeEnabled` (iOS), `PowerManager.isPowerSaveMode` (Android); drop to the static version when hot or saving power.
- **Measure:** Xcode Instruments (Animation Hitches, SwiftUI templates), Android `adb shell dumpsys gfxinfo <pkg> framestats` and Profile HWUI rendering bars, React Native perf monitor (both JS and UI fps), Flutter DevTools performance overlay. Test on a mid-range Android phone, not only the newest iPhone.

## 11. Accessibility and graceful degradation

Expressive must never mean exclusive. Every crazy layer has a calm fallback that keeps the function.

- **Reduce Motion:** stop tilt and parallax (show the card flat with a static sheen), swap flings and morphs for cross-fades, keep haptics and keep the result. iOS `accessibilityReduceMotion`, Android `Settings.Global.ANIMATOR_DURATION_SCALE == 0`, RN `useReducedMotion()`, Flutter `MediaQuery.disableAnimations`, web `prefers-reduced-motion`.
- **Reduce Transparency / Increase Contrast:** solid surfaces instead of glass; foil and shaders never under body text.
- **Every gesture has a button.** Tear, flick, pinch and tilt are delights, not the only path: VoiceOver/TalkBack custom actions (`accessibilityAction(named:)`, `semantics { customActions }`, `accessibilityActions`), plus a visible control for the core job.
- **Haptics and sound off switches** in settings; respect the system haptics setting and the silent switch.
- **No flashing** more than 3 times per second; no full-screen strobing particles.
- **Sensors are optional:** no gyro (simulator, iPad on a stand, permission denied) → drag drives the same effect.
- **Low-end devices:** detect API level / performance class (`Build.VERSION.SDK_INT >= 33` for AGSL, `ActivityManager.isLowRamDevice`) and ship the simpler variant.

## 12. The "crazy" mobile template (AI tells)

When asked for "crazy" or "insane" mobile UI, generators produce their own predictable recipe. Count these; more than two means the result is decoration, not expression.

- Neon gradient blobs drifting behind every screen, unrelated to any data or input.
- Glassmorphism cards floating over the blobs, with a glow border.
- Every card tilts on press with the same 3D effect; every list item bounces in on appear.
- Confetti or particles on every tap, not on achievements.
- A haptic on every touch, including scroll and tabs.
- A web-style pinned, scroll-jacked onboarding with parallax layers on a phone.
- Stock 3D icon packs (glossy clay shapes) as illustrations.
- A Lottie "loading" mascot on screens that load instantly.
- Animated gradient text on headings.
- Shaders as wallpaper behind body text, hurting legibility and battery.
- Expression everywhere, so nothing stands out; the navigation itself is custom and breaks the back gesture.

Instead: one signature gesture from the subject's material, physics with weight, haptics with meaning, calm native structure around it.

## 13. Expressive mobile critique and how to review it

Answer honestly, on screenshots and recordings (not source):

- [ ] **Signature gesture:** can you name it in five words, and is it on the screen people see most?
- [ ] **Hands test / weight test / interrupt test** (§1) pass for every expressive effect.
- [ ] **Material:** do the springs, haptics and shader all express the same material (paper, foil, liquid, metal)?
- [ ] **Contrast:** the rest of the app is calm and native; back gesture, tab bar, sheets and lists behave as the platform expects.
- [ ] **Earned celebration:** big effects only happen when the user achieves something.
- [ ] **120Hz:** no hitches under the finger (profile, don't guess); idle screens aren't burning GPU.
- [ ] **Fallbacks:** Reduce Motion, no gyro, old API level, Low Power Mode — each still looks designed.
- [ ] **Accessibility:** every gesture-only action has a button and a screen-reader action.
- [ ] **"Crazy" template count** (§12) ≤ 2.

How to see motion you can't screenshot in one frame:
- **Record video:** `xcrun simctl io booted recordVideo --codec=h264 take.mp4` (Ctrl-C to stop); Android `adb shell screenrecord /sdcard/take.mp4` then `adb pull`. Extract frames to look at: `ffmpeg -i take.mp4 -vf fps=15 frame_%03d.png`, then view the key ones (grab, mid-stretch, threshold, settle).
- **Slow it down:** iOS Simulator Debug → Slow Animations; Android Developer options → Animator duration scale 5×.
- **Sensors in the simulator:** the iOS Simulator has no gyroscope and plays no haptics. Build a debug path where drag drives tilt, log haptic events, and verify the real feel on a device (or tell the user it needs a device check).
- **HTML prototypes:** in the browser pane at the mobile preset, simulate gestures with pointer events from `javascript_tool` (dispatch `pointerdown`/`pointermove`/`pointerup` in steps) and screenshot mid-gesture; emulate reduced motion and screenshot again.
