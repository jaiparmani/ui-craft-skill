# Brief: inferring what to build

For Screen and Showpiece jobs. Two minutes of deciding saves a rebuild. Keep it in your reasoning or a few lines to the user; do not produce a document nobody asked for.

## 1. Infer before asking

| Decide | Where the answer hides |
|---|---|
| Category and platform | Nouns in the request, file types, framework, `package.json`, simulator targets |
| Audience | Who would type this product into a search box; vocabulary in existing copy; locale, currency, script |
| Core job and primary action | The verb in the request. If there are several, the one done most often or that earns the money |
| Frequency | Hourly tools need speed, density and muscle memory. Yearly tools need guidance. One-time pages need impact |
| Stakes | Money, health, legal, deletion: clarity and reversibility beat style on that surface |
| Tone | Adjectives given, then the audience's taste, then the subject's physical world |
| Existing system | Tokens, components, two or three real screens. Their values win; their structure is open unless told otherwise |
| Input | Touch, mouse, keyboard, remote, pen. More than one is normal |
| Constraints | Budget phone or workstation, offline, slow network, single file, no build step |

Ask only when two readings lead to different products and nothing in the project settles it. Otherwise state the assumption and continue.

## 2. Frequency decides where expression goes

| Used | Working surface | Where intensity belongs |
|---|---|---|
| Many times a day (editor, inbox, admin, trading) | Quiet, dense, instant, keyboard-first; motion under 150ms or none | One superb control, empty states, first run, the moment something finishes |
| Daily, short (habits, music, weather, workout) | One thing dominant, glanceable, tactile | The main object itself; transitions between screens |
| Occasionally (booking, tax, settings) | Guided, forgiving, plain | Confirmation, summary, reassurance |
| Once (launch, portfolio, campaign) | The story is the product | Everywhere, with one peak |

## 3. The intensity dial

Independent of category and platform. Take it from the user's words; without a signal use *restrained* for tools, *premium* for consumer products and marketing, *expressive* for portfolios and launches.

| Level | Triggers | Means |
|---|---|---|
| Restrained | "clean", "simple", "professional", "enterprise" | Precision is the signature: alignment, type, speed, states. No ornament. Still needs an idea |
| Premium | "beautiful", "expensive", "polished", "like Apple" | One material done very well, generous scale contrast, one crafted moment |
| Expressive | "bold", "fun", "memorable", "not a template" | Structure breaks convention once, type leads, the main object is manipulable |
| Cinematic | "cinematic", "story", "launch film" | Scenes, camera, light, pacing; sticky chapters; usually 3D, canvas or strong imagery |
| Experimental | "crazy", "insane", "never seen" | A new interaction model or rendering idea carries the page; usability floors stay |
| Maximum freedom | "go wild", "surprise me", "no limits" | Choose the idea you would be proudest of and commit; explain it in one line |

"Make it feel expensive" on an existing app is mostly subtraction: fewer colours, borders, sizes and words, better type and spacing, exact alignment, quicker response, one real material. Not dark mode and gold.

## 4. Three directions (Showpiece, or when the first idea is obvious)

Write each as one line per axis. Any two must differ on at least two axes other than colour.

- **Metaphor/material**: what real thing is this?
- **Composition**: what is on screen, how big, in what order?
- **Type**: what does it do besides label?
- **Interaction**: what does the hand do?
- **Space/motion**: flat, layered, 3D; what moves and why?

*Worked example: "Make me a crazy music player."* Template refused: dark screen, blurred album art, centred square cover, pink gradient progress bar.

| | A. Tape deck | B. Liner notes | C. Terrain |
|---|---|---|---|
| Material | Reel-to-reel machine | A printed gatefold sleeve | The waveform as landscape |
| Composition | Two reels fill the width; controls beneath | Type-led spread; the current lyric line is the largest thing | Horizon across the screen, playhead is where you stand |
| Type | Engraved labels, one condensed face | Big serif columns that reflow as the song moves | Almost none |
| Interaction | Grab a reel to scrub; it has weight and pitch | Pull a line of text to jump to it | Walk or fly along the track |
| Risk | Skeuomorphic pastiche | Weak without lyrics | Weak for finding a song |

Choose by brief: a listener who scrubs and queues gets A, with C's idea kept for the seek preview. Say why in one sentence, then build only that.

Score honestly: fits the job, only-this-product, achievable at high quality here, survives a phone, survives the hundredth use. A brilliant idea you can only half execute loses to a good one done completely.

## 5. The brief, filled in

```
For        : who, doing what, how often, on what
Primary    : the one action
Intensity  : level, and where it is spent
Refusing   : the template in one sentence
Material   : the real thing it borrows from
Departures : structure … / type … / interaction …
Signature  : verb + object, on the main path; pointer, touch, key, button
States     : the two or three that will decide quality
Budget     : libraries, KB, 3D or not, and why
```

## 6. Vague requests

- "Make this beautiful": find what the screen is for, make that dominant, remove a third, then style. Compare before and after at the same size.
- "Like Linear/Apple/Stripe": take the discipline (precision, pacing, explanation by demonstration), not the surface. Never logos, icons, copy or signature layouts.
- "Modern", "clean", "sleek": these describe the template. Translate them into spacing, type and speed, and take the look from the subject.
- "Add animations": list the situations that change something (add, remove, reorder, navigate, wait, succeed) and give each its own motion.
- "Mobile version": start from the thumb and the one task, then decide what the desktop had that a phone does not need on the first screen.
- A named style with a mismatched product (brutalist bank): deliver the style, protect the money surface, mention the tension once.
