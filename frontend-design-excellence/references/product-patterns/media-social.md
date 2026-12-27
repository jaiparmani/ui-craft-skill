# Media, social, chat and editors

Contents: music players · streaming · social networks · chat · photo editors · document editors.
States: `references/foundations/states.md`. Media and canvas accessibility: `references/accessibility/accessibility.md`.

## Music players
- **Job:** hours of background use; most touches are pause, skip, volume, "what is this", queue.
- **First:** current track with artwork, play/pause, position. Persistent mini player that never loses playback on navigation.
- **Interaction:** response to play under 100ms even if audio buffers (show buffering on the control); Media Session API for lock screen and hardware keys; queue separates "you added" from "coming automatically"; scrub shows time while dragging and has arrow-key steps.
- **Refuse:** blurred-artwork background with centred circles, fake visualiser bars unrelated to audio.
- **Only here:** a waveform or structure strip from real analysis as the scrubber; colour derived from artwork with contrast clamped; lyrics synced and tappable (licensed only).
- **Costs trust:** autoplay on load, losing position or queue on reload, shuffle that repeats, downloaded music unavailable offline.
- **States that decide:** buffering, interrupted by call, output device changed (pause on headphone removal), unavailable in region, offline, explicit filter on.
- **Experts expect:** elapsed and remaining, gapless albums, disc and track order, composer and featured credits.

## Streaming (video)
- **Job:** choose (often too long), then watch without noticing the interface; resume across devices.
- **First:** continue watching at the right position, then a choosable shortlist with duration, rating and why it is here.
- **Interaction:** controls hide during play and return on any input including focus; captions and audio language one level deep and remembered; skip intro/recap; TV remote is a first-class input with visible focus.
- **Refuse:** endless identical poster rows with autoplaying trailers.
- **Only here:** scrubbing with thumbnails; chapter map; "I have 40 minutes" as a filter.
- **Costs trust:** spoilers in thumbnails and titles, lost position, autoplay next with no stop, quality silently capped, unclear rental expiry.
- **States that decide:** buffering with adaptive drop, DRM or HDCP failure with a plain reason, concurrent-stream limit, download expired, parental PIN, live edge vs behind live.
- **Experts expect:** captions vs subtitles distinguished, age ratings per country, audio description, rental window ("48 hours after first play"), data use per quality.

## Social networks
- **Job:** many short visits: "anything for me", browse, occasionally post.
- **First:** content with author and time; things directed at the user separated from the feed.
- **Interaction:** feed position survives back and app switching; new items wait behind a "12 new posts" control and never push content under the thumb; like is optimistic, post and delete show real outcome; composer autosaves drafts; report, block and mute within two taps of any content.
- **Refuse:** a clone of a familiar feed with gradient story rings and red dots on every tab.
- **Only here:** an honest end ("you are caught up"); thread structure that shows who answers whom; audience stated on the post button ("Post to followers").
- **Costs trust:** wrong audience, undeletable or cached deleted posts, location attached silently (strip EXIF GPS), dark-pattern notification defaults, algorithm change with no chronological option.
- **States that decide:** uploading with progress that survives leaving, failed post kept as draft, removed by moderation (reason and appeal), blocked, private account, no connections yet.
- **Experts expect:** relative time with absolute on demand, "edited" marker, alt-text field at upload, age and consent rules for minors, account deletion and data export.

## Chat and messaging
- **Job:** constant glances; read latest, reply, find something said earlier.
- **First:** unread conversations; in a thread, the newest messages and the composer.
- **Interaction:** send is instant with per-message status (sending, sent, delivered, read) and tap-to-retry in place; do not autoscroll if the user has scrolled up, show "jump to latest"; open at first unread; drafts per conversation; composer keeps focus; Enter sends on desktop, newline on touch, and do not send during IME composition (`e.isComposing`).
- **Refuse:** oversized gradient bubbles and letter avatars on every single line.
- **Only here:** quoted reply that jumps to source; search scoped to person, date and attachments; message grouping by time and author to save height.
- **Costs trust:** sent to the wrong thread, silent failure, read receipts that cannot be turned off, notification previews of private content, "deleted" that others still see without saying so.
- **States that decide:** offline queue, partial upload, edited, unsent, blocked, removed from group, history gap still loading, typing.
- **Experts expect:** date separators in local time, exact time on demand, encryption claims only if true, retention period, live region announces new messages politely and not the whole log.

## Photo editors
- **Job:** a few adjustments to one image, or batch culling; sessions of seconds to hours.
- **First:** the image as large as possible on a neutral surround (tinted chrome corrupts colour judgement); the current tool's controls only.
- **Interaction:** non-destructive; unlimited undo and redo with a named history; hold to see original; sliders with numeric entry, double-click reset and fine-drag modifier; pinch/wheel zoom to 100% pixels; preview at low resolution while dragging, full after.
- **Refuse:** a filter strip and six decorative sliders over a small image.
- **Only here:** histogram and clipping overlay; direct manipulation on the image (drag the sky darker); split before/after.
- **Costs trust:** overwriting the original, silent downscale on export, colour profile lost, location metadata exported unasked, tab crash on a 48 MP file.
- **States that decide:** decoding large or HEIC/RAW, unsupported format, processing with cancel, out of memory, autosaved, export settings and size estimate.
- **Experts expect:** colour space (sRGB, Display P3), pixel dimensions and DPI, quality and format, EXIF control.

## Document editors
- **Job:** long focused writing and later review by others.
- **First:** the text and the cursor; save state visible but quiet.
- **Interaction:** never lose a keystroke (local persistence before network); native text behaviour (selection, spellcheck, IME, shortcuts) intact; structure via headings with an outline; comments anchored to text that move with it; paste cleans styles with an undo back to raw.
- **Refuse:** a floating gradient toolbar and placeholder "Untitled masterpiece".
- **Only here:** version history as readable diffs; suggestion mode; presence shown at the cursor, not as a banner.
- **Costs trust:** "Saved" shown when only local, merge overwriting, export breaking layout, permissions defaulting to public link.
- **States that decide:** saving, saved, offline with local changes, conflict, read-only or comment-only, someone deleted the doc while open, very long document (virtualise without breaking find and screen readers).
- **Experts expect:** "Saved" vs "Synced" stated precisely, author and time per change, page size per locale (A4/Letter), real headings in export.
