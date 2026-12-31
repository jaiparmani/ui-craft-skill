# Tactile micro-interactions and living interfaces

Use for animated controls, playful auth/forms, drag-to-configure widgets, icon feedback, assistant states, data motion, payment confirmations, living scenes, and native-feeling product polish. Pair with `motion.md` for timing and budget, `../interaction/interaction.md` for direct manipulation and `tech-stack.md` for implementation choice.

## Contents

1. Interaction contract
2. Inspiration index (24 historical grid previews; [54-reel catalog](reel-catalog.md))
3. Reusable pattern recipes
4. Platform choices
5. Acceptance tests and maintenance

## 1. Interaction contract

First design the resting UI, then specify exactly what the motion means. Pick one signature mechanic for the primary path and two or three supporting micro-interactions; high-frequency actions stay fast and quiet. Make a functional, visually original design in the product's own visual language; do not trace a reference's artwork, exact UI, sequence, brand, palette, illustrations or animation files. License third-party assets separately and record provenance. A clip is a concept, not permission to ship the clip.

For every nominated control, write the following before implementation:

`semantic control + label | source of truth | trigger/input | resting, pressed, pending, committed, failed, disabled states | visual mapping | interrupt/cancel/retry | keyboard/touch | reduced-motion substitute | cleanup`

- Give an immediate press response (typically 80–140 ms); animate the result only when the actual state changes. A longer flourish is optional, never a gate to input.
- Keep interaction state separate from authoritative state: pointer position is transient, selected value is committed, network result is independently confirmed. An animation completion must never grant access, mark a payment successful, or change a persisted setting.
- For continuous controls, follow the finger directly; spring on release only. Keep the label/number readable and update it from the same value as the geometry.
- Repeated and reversed actions retarget from the current rendered pose; latest intent wins or the operation is explicitly locked pending. Cancel stale requests and animation completions. Preserve focus, logical order, and hit areas throughout the motion.
- Use small deformation, draw/erase, shape changes, layered follow-through and material physics when the metaphor clarifies the action. Do not mix all of them into one control.
- Provide a native input/button alternative for every gesture; do not depend on hover, motion, color, haptics or sound alone. Respect reduced motion, including when changed live. Keep the static state usable before a player loads.
- Never let an animated icon imply a real reading, bot response, device action or transaction that did not occur.

## 2. Inspiration index — Lottie Wizard

The original 24 public grid previews remain below as a compact historical index. The follow-up signed-in review covers all 54 accessible reel links and captions, plus selected video playback observations: **[reel-by-reel catalog](reel-catalog.md)**. Use the expanded catalog for individual concepts, provenance, evidence levels and remaining gaps. The older grid rows are thumbnail-level evidence only. All recipes are original; no media was copied or downloaded.

| Source preview | Observed idea | Transferable design mechanic / where to apply it |
|---|---|---|
| [Dec 30 · train-window card](https://www.instagram.com/lottiewizard/reel/DhmLtlDTCH0/) | Scenic window, raindrops, postcard framing | Small ambient scene with an optional tap-to-follow object; reading, travel or downtime; freeze it outside view. |
| [Dec 29 · bridge switch](https://www.instagram.com/lottiewizard/reel/DhjsIElTmto/) | Toggle interpreted as a mechanical bridge | Use a hinge, latch or valve metaphor to explain an actual binary state; never make the physical sequence block switching. |
| [Dec 29 · login](https://www.instagram.com/lottiewizard/reel/Dhhpm2BIu36/) | Conventional login framed as a design challenge | Put personality in focused labels, password visibility, and confirmed entry; keep ordinary accessible fields and autofill intact. |
| [Dec 28 · paired passwords](https://www.instagram.com/lottiewizard/reel/DhfKIyLxLH_/) | Matching represented by a closing zipper | Original alignment/seam metaphor for agreement, with neutral, mismatch and match states; don't expose characters. |
| [Dec 27 · flat loops](https://www.instagram.com/lottiewizard/reel/DhekmkVok_H/) | Seamless illustration loop collection | Create periodic motion from a phase variable; no discontinuity at loop closure; use a still frame when paused. |
| [Dec 26 · pull widgets](https://www.instagram.com/lottiewizard/reel/Dhb_Nu5o2pn/) | Timer value controlled using a pull-out measuring strip | Drag distance maps to a quantized duration; visible scale, preview, commit/cancel, equivalent slider or stepper. |
| [Dec 26 · elastic switch](https://www.instagram.com/lottiewizard/reel/DhZ4gdVoqG1/) | Track deforms around a toggle thumb | Elastic deformation as local feedback; binary semantics and a constant hit target; reversible from any pose. |
| [Dec 25 · verification code](https://www.instagram.com/lottiewizard/reel/DhZakHJIk12/) | Segmented code fields and a completion check | One semantic input with visual slots; verified-only confirmation, retry and expiry, autofill and whole-code paste. |
| [Dec 24 · seasonal story](https://www.instagram.com/lottiewizard/reel/DhWx-mcIKmk/) | Illustrated snow scene with a character | Contextual seasonal or onboarding storytelling; optional and dismissible, never obstruct the task. |
| [Dec 24 · budget streams](https://www.instagram.com/lottiewizard/reel/DhVxuuDIESz/) | Category flows with amounts beside bands | Animate changes in a proportional flow diagram; stable category identities, real units, direct labels and accessible values. |
| [Dec 23 · folded loader](https://www.instagram.com/lottiewizard/reel/DhUr-02ojU5/) | Paper-like folding geometry | A small bounded folding/loading indicator; distinguish unknown wait from measured progress. |
| [Dec 23 · reactive icons](https://www.instagram.com/lottiewizard/reel/DhSj9K4oxMR/) | Tap-responsive drawing icon | Give each action a semantic motion verb (draw for edit, gather for save); short repeatable feedback, no page jiggle. |
| [Dec 21 · flight-mode switch](https://www.instagram.com/lottiewizard/reel/DhPPiPEoRpf/) | A context-specific toggle using a flight motif | Use meaningful symbols inside switch states; always provide plain on/off state and do not simulate OS permissions. |
| [Dec 21 · duration switch](https://www.instagram.com/lottiewizard/reel/DhN1gz0zvDc/) | Enable and choose a focus duration in one drag | Combine discrete activation and continuous configuration in a single affordance, with a normal toggle and duration input as alternatives. |
| [Dec 21 · expressive assistant](https://www.instagram.com/lottiewizard/reel/DhNSQ6Mz1NK/) | Animated bot with a speaking state | Drive a small character or indicator from actual listening, processing, speaking, interrupted, error and idle state. |
| [Dec 20 · payment states](https://www.instagram.com/lottiewizard/reel/DhMnkocIkE0/) | Confirmed payment with a check and celebration | Give an authenticated success response one short flourish; also design pending, decline, retry and unknown states. |
| [Dec 19 · motion-driven game](https://www.instagram.com/lottiewizard/reel/DhKMOCotZlK/) | Animated game with controls and score display | Layer reusable sprite/shape motion over a separate original simulation; keep input, collision and score logic independent of animation. |
| [Dec 19 · control panel](https://www.instagram.com/lottiewizard/reel/DhI--QFz_2M/) | Compact cluster of independent quick switches | Group frequently used controls in a product-specific grid; each carries state, pending feedback and accessible label, not a copied OS layout. |
| [Dec 18 · animated plan card](https://www.instagram.com/lottiewizard/reel/DhHb9MhNlVu/) | Pricing card with fluid accents | A restrained moving material can signal plan personality; price, billing terms and CTA remain still and readable. |
| [Dec 17 · thermal dial](https://www.instagram.com/lottiewizard/reel/DhE5D59oTId/) | Circular temperature control on a translucent surface | Radial manipulation for continuous values with units, angular bounds, detents, visible target and measured value; preserve sharp contrast. |
| [Dec 16 · animated icon set](https://www.instagram.com/lottiewizard/reel/DhCYPejNZ2J/) | Compact action icon family | Build a consistent family of stateful icons (favorites, notifications, download, share, sync, visibility, navigation) with common timing and stroke weights. |
| [Dec 16 · 3D workspace](https://www.instagram.com/lottiewizard/reel/DhBTgA6TMWT/) | A modeled desktop setup | Study object proportion, material, light and assembly; create original 3D models only when spatial representation helps the task. |
| [Dec 16 · pulse widget](https://www.instagram.com/lottiewizard/reel/DhAIWBlIIRD/) | Vital-sign display with a waveform | Live sensor/telemetry motion tied to time and data; mark simulated and disconnected signals; no fabricated readings. |
| [Dec 15 · contactless payment](https://www.instagram.com/lottiewizard/reel/Dg9z79hzE7Q/) | Card and reader as authorization metaphor | Show the real payment stage through a compact transaction illustration; no fake tap-to-pay support or false success. |

Related first-party references (separate from the Instagram preview coverage):

- [Lottie Wizard's UI motion icon collection](https://lottiewizard.com/lottie-animation/32-essential-ui-motion-icons-micro-interaction-lottie-pack-for-apps-web) — navigation, action and feedback inventory.
- [Reactive icon use cases on Dribbble](https://dribbble.com/shots/27987471-Micro-Interaction-Icon-Animation-Lottie-Wizard) — toggles, like/save/share, alerts, AI search, transfer, messaging, visibility, refresh.
- [AI bot interactions](https://lottiewizard.com/lottie-animation/smart-ai-bot-micro-interaction-lottie-pack) — varied assistant stages.
- [Minimal loader collection](https://lottiewizard.com/lottie-animation/micromotion-loaders-16-sleek-lottie-ui-animations-for-modern-apps) — geometric, bounded waiting states.
- [Gesture interaction designs](https://dribbble.com/shots/27854420-App-Interface-Gesture-Animations) — gesture-responsive interface concepts.
- [Lottie vs Rive](https://lottiewizard.com/blog/lottie-vs-rive-which-should-you-use-for-ui-animation) — timeline art vs state-driven motion. See `tech-stack.md` for our selection rule and player cost.

## 3. Reusable pattern recipes

These are implementation briefs, not copied designs. Adapt geometry, composition, easing and metaphor to the new product. See the existing motion lab for working springs, morphs, FLIP and timeline recipes.

| Pattern | Trigger and action | Motion and resting state | Edge cases / fallback |
|---|---|---|---|
| Elastic toggle | Native checkbox/switch, click, Space; reflect committed bool | Brief thumb travel, local compression along travel axis, spring settle (no overshoot past boundary); preserve label and state pill | Rapid toggles, failed setting change rollback, disabled/pending, no travel under reduced motion |
| Mechanical toggle | Change a product-specific latch or coupling | Pivot around a consistent hinge; linked part follows after 40–80 ms; end pose visually distinct | Reverse from current angle; textual state, never block tap while settling |
| Match indicator | Two password fields, edit/paste/clear | Neutral while empty, visual connection when local equality changes, separate validation text | Never retain or animate plaintext; allow password managers; no auth success until server confirms |
| Code verification | One input, paste/OS autofill/manual entry | Visual slots derive from input; after real verification, group settles into a small confirmation mark | Wrong/expired code stays editable; resend countdown; retry; don't expose code in live-region announcements |
| Pull-to-set widget | Drag a handle/slider, arrows or +/- | Map clamped distance to integer duration; scale tick marks travel with input, value always visible; release snaps | Cancel restores prior value; pointer capture, vertical scroll kept usable; a clear Start action; don't start timers on accidental gestures |
| Dual activation/duration | Toggle or bounded drag to choose duration | Progressively reveal a scale from a stable track; show preview separate from persisted enabled state | Separate controls for accessibility; persisted changes on commit; cancellation never activates |
| Radial dial | Native range or rotary pointer, arrows/Home/End | Map angle to clamped value with units and detents; avoid wrap at limits; distinguish setpoint from actual | NaN/empty state, bounds, touch slop; use range alternative; no mandatory circular gesture |
| Reactive icon family | Real action/selection events | A material-appropriate gesture: bell tilt once, check draws, favorite fills, share branches, download drops, eye changes aperture, menu folds, search focuses | Press responds before async results; failures have text; selected state persistent, cancel animation on repeat |
| Async loader / refresh | Actual request enters pending | Inline bounded loop for indeterminate; progress bar for determinate; gentle crossfade to content; no artificial delay | Fast request skips loop, timeout/retry/cancel visible; pause when offscreen/hidden; stop upon error or success |
| Assistant presence | State events drive a small badge or original character | Idle still, listening indicator, thinking rhythm, output pulse based on actual output; interruption settles immediately | Permission denied, no microphone, cancelled, network error; text status; no fake microphone activity, speech or sentience |
| Transaction feedback | Server state machine, not local button or timer | Press ack, processing indicator, then explicit success or failure; optional 300–600 ms celebration after confirmed success only | Duplicate submit, pending after timeout, declined, reversed, stale response; idempotency; on retry recheck, never animate an unknown outcome as paid |
| Data flow | Load, filter or change of real dataset | Use stable keys; interpolate previous to next proportions; labels and totals reflect actual data; highlight changed band | Zero/missing/negative values, large data, rescale, accessible table/labels; no decorative flow interpreted as data |
| Ambient loop / story | User chooses to open a scene or it becomes visible | Use one normalized periodic phase, matching boundary poses; low amplitude, independent foreground interaction | Pause control for persistent motion, visibility and reduced-motion stop; no autoplay sound; skip to static readable view |
| Living material card | State, hover on pointer devices, explicit interaction | Local reflected highlight/deformation behind static content; stop on leave | Touch and keyboard work without hover; high contrast, no movement behind reading surfaces |
| Live signal widget | Timestamped sensor samples or declared demo data | Shift/append points using time axis; motion stops when stream stops; render last valid sample age | Disconnect, out-of-order/missing samples, background suspension; label simulated data; health/finance interpretations require actual evidence |
| Original animated game/3D object | User-controlled input or camera, not scroll dependency alone | Separate simulation state and rendering; animation derives from state; scene is meaningful without excess effects | Stop when hidden, pause, keyboard/touch controls, fixed step simulation and elapsed-time rendering, accessible non-3D alternative |

**State orchestration example (pseudocode, not a complete component):**

```text
intentRevision += 1
revision = intentRevision
renderPressFeedback()                      // immediate; does not change durable state
renderPending()
result = await requestChange(intent)       // cancel obsolete requests where supported
if revision != intentRevision: return      // stale result cannot animate the new intent
if result.confirmed:
    committed = result.value
    retargetVisualFromCurrentPose(committed)
else:
    renderCommittedValueAndError(committed)
finally, for current revision only:
    clearPending()
```

For destructive or financial operations, don't use latest-wins cancellation to infer whether a server side effect happened; use operation identity, a controlled pending state and reconcile unknown results. For local controls, update synchronous state immediately and retarget animation from its current value. For keyboard navigation keep focus on the semantic element; decorative layers should ignore pointer events.


### Expanded mechanics from the signed-in reel review

Use the [54-reel catalog](reel-catalog.md) as the discovery index; the following are original implementation contracts inspired by those categories. Each row is a distinct option rather than a requirement to use them all.

| Mechanic | Trigger, state and animation | Production checks |
|---|---|---|
| Duration switch | A switch changes enabled; a separate bounded drag/slider previews expiry. Commit both together on release or explicit Apply if it changes persisted settings. A small expanding track visualizes duration. | Keep visible enabled state and expiry time; allow simple toggle, keyboard and numeric alternatives. Reject invalid duration; cancel restores prior state. |
| Aggregate mixed state | Derive selected/total from child choices. Render an aggregate fill fraction and native mixed checkbox; the master action updates permitted children, not a cosmetic boolean. | All/none/partial/disabled children, keyboard Space, label count, failed writes, rapid clicks and partial server response. |
| Hold-to-confirm | Press down previews a reversible consequence; a progress arc fills from elapsed hold time; releasing early cancels. A regular Confirm button is available. | Use only where added friction is appropriate; guard duplicate invocation, pointercancel, Escape and lost capture; provide undo where possible. |
| Swipe option field | Stable choices with adjacent previews; drag offset maps to a tentative index, then snap to a valid item. Offer previous/next and a regular select/list. | Wrap only if domain allows, avoid trapping vertical scroll; keep focus, unavailable options visible, and committed value distinct from preview. |
| Press-and-slide menu | Press opens options; pointer movement highlights candidate; release inside commits; release elsewhere cancels. Geometry is responsive and text stays upright. | Always support tap-to-open, arrows/Enter/Escape, touch reach, focus transfer and no accidental selection when scrolling. |
| Scrub picker | Bounded vertical drag moves through labeled, ordered entries; display live tentative value and availability; release snaps to a valid entry. | Alternative combobox/list, increment/decrement, explicit unavailable state, no fake availability, preserved selection after cancel. |
| Peel, fold and slider widget | A calendar peel, extendable timer or fold may reveal the next page/value from a stable anchor. Gesture displacement controls progress; release commits or returns. | Preserve date/time zone correctness, support direct input, free scroll, no hidden data, reduced-motion instant change. |
| Lens/tuner | Map angle or slider to normalized scalar, render bounded focus/clarity response; display precise value and meaningful domain result. | Avoid expensive live blur on mobile; don't use sharpness or audio alone to encode selection. Support range input, arrows, min/max and mute. |
| Proximity response | Derive nearest-point distance on pointer movement, ease toward a bounded deformation, clear on leave/blur. | Separate visual layer from hit areas; no global tracking outside component; pause out of view; use tap/focus fallback. |
| Gesture tutorial | An original hand or directional cue demonstrates a single optional gesture once, only where needed. | Never block task; clear dismiss/skip, readable instructions and equivalent button action. |
| QR / magic-link / account chooser | State machine: editing → requesting → message sent/QR ready → verified or expired; user identity appears only after verified callback. | Real scan target, visible expiry, retry, abort, alternative login, secure server verification; no credential leakage or visual-only auth. |
| Auth feedback metaphors | Map neutral deformation to field validity, Caps Lock, failed request, retry and rate-limit. Use one quick feedback animation, not a performance. | Do not reveal secret characters unintentionally, disclose account existence, invent remaining tries, or grant access on length/gesture. |
| Task semantic loader family | Use original metaphors based on domain (travel, files, music, clinical admin, commerce) instead of interchangeable spinners. | Actual phase/percent or indeterminate label; no fake vitals, cashback, completion or route; timeout, retry, cancel and reduced motion. |
| Payment state system | Render the provider lifecycle into named states: pending, processing, success, failure, action needed, refund pending/refunded, cancelled, scheduled, partial where supported. | Idempotency; distinguish partial/refund balance from final settlement; show timestamp/reference and next action; never trust animation completion. |
| Data morph | Keep a datum's key, color and numeric value stable across mark/layout changes; tween geometry from current state. Donut→band, treemap, regrouped dot array, flow bands and focus bars are alternative encodings. | Preserve totals, zero/baselines, count/area/width meaning, labels and accessibility table or textual summary. Do not animate a misleading insight. |
| Focused bar/dial chart | Map pointer/keyboard index to data key and highlight; enlarge focus area or rotate visual focus without changing the value encoding. | Fixed value scale; identify actual date/category and units; no focus distortion interpreted as magnitude; avoid continuous motion. |
| Date ribbon | Render date selection as a connected region across calendar cells; move endpoints with preview and commit. | Keyboard date grid, local calendar rules, unavailable days, overnight duration, exact start/end strings, no color-only selection. |
| Commerce journey | Use event-driven glyphs for add-to-cart, saved item, confirmed order, dispatch, delivery, coupon, refund and return; use undo and retry where appropriate. | No fake discounts, false urgency or delivery precision; prevent duplicate checkout; accessible status and price text. |
| Optional playful recovery | Render primary error explanation and recovery action immediately; optional original lightweight puzzle/interaction below it. | Correct 404/error semantics, no gameplay required for navigation, no replica of a specific game, keyboard and touch, no disabling Back. |
| Pendulum-like page change | Map gesture or arrow to direction-aware scene transform around a stable pivot. Render outgoing/incoming panels with shared layout anchor; release commits or snaps back. | Scroll and Back remain native; no forced intro; keep all pages reachable by buttons/tabs; reduced-motion crossfade or instant switch. |
| Spatial workflow | Link original geometric object/scene to a real list item, history and state. Selecting one highlights the same stable record everywhere. | Non-3D list fallback, meaningful accessible selection, lazy assets, no false location or shipment state. |
| Liquid material accent | Use a separate visual surface with small bounded refraction, ripple or elastic movement on press, focus or drag. | Preserve text contrast, actual control geometry and hit targets; disable expensive effects based on device and preference; solid fallback. |
| Illustrated empty world | Show a purpose-specific original scene for no search matches, pristine inbox, empty cart, completed task, missing files, etc. | Distinguish initial empty from error/loading/filter/permission; primary action restores useful state; omit ambient decoration if distracting. |

**Implementation seed for every gesture:** keep `committedValue`, `previewValue`, `gesturePhase` and `requestState` separate. On press/drag update only preview and visual response. On release or accessible alternative, validate and commit exactly once; on Escape, pointer cancellation, loss of focus or rejection, restore the committed value. For asynchronous actions use a per-intent ID/abort signal and ignore stale completions. A CSS transition, WAAPI animation, SVG state machine, SwiftUI animation, Compose or Flutter animation is just a rendering of these values, never the authority. Test these transitions independently of the animation.

## 4. Platform choices

| Context | First choice | When to escalate |
|---|---|---|
| Web/PWA/desktop | Semantic HTML + CSS transitions or WAAPI; existing spring helper for gestures | Existing Motion/GSAP for coordinated/interruptible motion; Rive only for genuine state machine artwork; licensed Lottie/dotLottie for crafted timeline illustrations |
| iOS / SwiftUI | Native Toggle, Button, Slider and text fields; state-driven spring, symbol effects, native haptic feedback when useful | Native gesture and animation APIs for continuous controls; use a licensed scene runtime only if a real asset earns it |
| Android / Compose | Native semantics, animate*AsState, transition, Animatable, draggable | Existing Compose gesture/haptic APIs; a licensed vector scene runtime for complex artwork |
| React Native / Flutter | Native-accessible controls; Reanimated + Gesture Handler when already used, or Flutter implicit/explicit animations | Rive or Lottie where the scene justifies the dependency; preserve native text field behavior and OS reduced-motion settings |
| Watch, TV, keyboard-first desktop | Short feedback; discrete controls, Crown/remote/keyboard alternatives; glanceable values | Avoid precision gestures and long loops; move only on meaningful input |

Always consult the actual project's installed framework versions and official APIs before implementation. Do not bring a heavyweight runtime into a small button just because its inspiration came from Lottie. Do not copy platform control-center visuals or imply access to system settings that the app lacks.

## 5. Acceptance tests and maintenance

Add these to the flow and motion audit for any chosen pattern, not just the signature:

- Resting, focus, active, disabled, pending, committed and failed states are screenshot-reviewed at desktop + phone widths and 200% zoom. Labels fit in longer languages.
- Operate with keyboard alone, touch/pointer, no hover and reduced motion; preserve focus, text and meaningful state. A motion-disabled path must still finish the task.
- Toggle/reverse or re-trigger 5 times rapidly; no stale completion, duplicated request or stranded visual. Release outside the control and dispatch pointercancel. Restore the committed value on cancel.
- Simulate slow, failed, stale and retry responses. Auth/payment only reports confirmed outcomes. OTP supports whole-code paste and password-manager/OS autofill without trapping focus.
- Drag beyond limits, use the equivalent input at both boundaries, resize mid-drag; visible numeric state agrees with geometry. Never disable page scrolling globally.
- Replace data with zeros, sparse or missing values, and steep changes; verify chart totals, units and colors/labels against the actual data, not animation.
- Check loops at their seam, with foreground/background and offscreen toggling; stop unused animation frames, observers, event handlers, timers and players on unmount. Verify the scene still works if a runtime/asset fails to load.
- Test at 60 Hz and high-refresh where available, with slowed CPU and a real touch device when possible. Report emulated vs device results honestly. Never claim a thumbnail concept or a recipe was runtime-tested unless it was.

For a new design reference, append its URL, observation date and evidence level (thumbnail, full playback, authored documentation); summarize only the transferable interaction idea. Add original behavior specifications and acceptance tests if it contributes a genuinely distinct mechanic. Deduplicate by interaction, not by reel. Do not archive the creator's assets or imply comprehensive coverage if the feed is gated.
