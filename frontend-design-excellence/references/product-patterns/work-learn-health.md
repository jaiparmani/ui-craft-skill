# Work, learning, health and system-like products

Contents: SaaS apps · productivity · calendars · developer tools · AI applications · education · interview preparation · fitness and health · operating-system-like interfaces. Checked 2026-12-27; WCAG numbers: https://www.w3.org/TR/WCAG22/
States: `references/foundations/states.md`. Keyboard models: `references/accessibility/accessibility.md`.

## SaaS apps
- **Job:** recurring work for a team; setup once, use weekly or daily.
- **First:** the object the product is about (projects, tickets, sites), with what needs attention; on day one, the one step that produces value.
- **Interaction:** settings, billing and invites are boring and predictable; workspace switching is unambiguous; every object has a shareable URL that respects permissions.
- **Refuse:** onboarding checklist plus stat tiles over an empty product.
- **Only here:** sample data clearly labelled and removable in one action; usage against plan limits before they bite.
- **Costs money:** surprise seat charges, downgrade that deletes data without warning, hidden cancel, invite sent to the wrong domain.
- **States that decide:** trial ending, payment failed (grace period), over limit (read vs write still allowed), role lacks permission, invite expired.
- **Experts expect:** proration and next invoice date and amount, tax on invoices, SSO, audit log, export.

## Productivity (tasks, notes)
- **Job:** capture in seconds many times a day; review once a day.
- **First:** today's list and a capture field already focused (desktop) or one tap away.
- **Interaction:** capture never blocks on categorisation; natural-language dates echoed back as a chip the user can remove; keyboard for everything; completion is reversible and the item does not vanish before it can be undone.
- **Refuse:** motivational greeting, progress rings, emoji project icons.
- **Only here:** a plan that respects the day's actual free hours; a weekly review that surfaces what has been postponed three times.
- **Costs trust:** lost capture, duplicate after sync, recurring task completion deleting the series.
- **States that decide:** offline capture, conflict, overdue pile (offer bulk reschedule), all done, search with no hits (offer to create).
- **Experts expect:** week start per locale, recurrence exceptions, reminders in the device time zone.

## Calendars
- **Job:** "what is next", "am I free", create and move events.
- **First:** now, the next event, the visible week with a current-time line.
- **Interaction:** drag to create and resize, with a form and keyboard alternative (WCAG 2.5.7); conflicts shown, not prevented; moving a meeting with guests asks before notifying; scope question for recurring events (this, following, all).
- **Refuse:** month grid of unreadable dots as the only view.
- **Only here:** overlaid availability across zones; travel and buffer time drawn; the free slot as a selectable object.
- **Costs trust:** DST shifts, all-day events moving a day (store as dates, not UTC midnight), invite sent twice, wrong time zone silently.
- **States that decide:** tentative, declined, cancelled, overlapping stack, private, read-only subscribed, pending sync.
- **Experts expect:** IANA zone names, both zones when travelling, ISO week numbers where used.

## Developer tools
- **Job:** used under time pressure, often during failure; keyboard first.
- **First:** status of the thing and the error that explains it; identifiers copyable.
- **Interaction:** command palette; every UI action shows its CLI or API equivalent; logs stream with pause-on-scroll, search, wrap toggle and permalink to a line; secrets shown once, then masked.
- **Refuse:** neon-on-black with decorative terminal text.
- **Only here:** diff before apply; dependency or trace waterfall; reproducible command for any request.
- **Costs money:** production and test visually identical, destructive command without typed resource name, truncated logs without saying, timestamps without zone or milliseconds.
- **States that decide:** queued, running (elapsed), cancelled, partial success, rate limited (reset time), stale cache.
- **Experts expect:** UTC with local toggle, request IDs, exit codes, bytes as KiB/MiB consistently, versions pinned.

## AI applications
- **Job:** ask, watch, judge, correct, reuse. Judging the answer is the real work.
- **First:** the input with what the system can access; during a run, what it is doing now; after, the answer with its sources.
- **Streaming:** render incrementally without re-laying out finished blocks; hold incomplete code fences and tables gracefully; autoscroll only while pinned to bottom; announce "generating" and then completion to screen readers, not each token.
- **Stop, retry, edit:** Stop is always reachable and keeps partial output, marked incomplete. Retry keeps the previous version (1/2 switcher). Editing a prompt branches rather than destroys. The composer stays typeable while running.
- **Tool activity:** one line per step (verb and object, running/done/failed), expandable to inputs and outputs. Actions that send, spend or delete require approval showing the exact payload.
- **Citations:** attach to the sentence they support; open to the quoted passage; never render a link the system did not retrieve; mark unsupported claims as such.
- **Uncertainty:** state what was not checked, what was assumed, knowledge cutoff or data age. No invented confidence percentages.
- **Cost and limits:** show estimate before expensive runs, usage against quota, what happens at the limit, and context-full behaviour.
- **Refuse:** centred greeting, sparkle icon, four suggestion cards, "thinking" shimmer with no information.
- **Only here:** output as an editable artefact beside the chat; diff acceptance per hunk; a run timeline that can be resumed from a step.
- **Costs trust:** fabricated citations, silent truncation, lost conversation on refresh, hidden model or data-use changes.
- **States that decide:** queued, streaming, waiting for approval, tool failed, refused (with what can be done), rate limited, stopped, connection dropped mid-stream (resume or keep partial).
- **Experts expect:** AI disclosure and labelling of synthetic content where law requires (EU AI Act Art. 50 applies from 2 Aug 2026; only machine marking by older systems had until 2 Dec 2026: https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act), data retention and training-use statement. Render model output as untrusted: sanitise HTML, do not auto-load remote images.

## Education
- **Job:** regular short study, resumed after days away.
- **First:** where to continue and how long it takes; then progress that means something (skills, not points).
- **Interaction:** attempt before reveal; feedback says why, per answer; retry without penalty in practice mode; video has transcript, captions, speed and resume.
- **Refuse:** mascot, streak flame and confetti as the product.
- **Only here:** a map of prerequisites; spaced review queue built from the learner's errors.
- **Costs trust:** lost quiz answers, timer with no accommodation (WCAG 2.2.1), wrong answer key with no report path, certificate claims that are not recognised.
- **States that decide:** not started, in progress, submitted awaiting grading, failed with next step, locked (what unlocks it), offline lesson.
- **Experts expect:** attempts allowed and pass mark before starting, due date with zone, children's data and consent rules.

## Interview preparation
- **Job:** intense bursts for weeks before a date.
- **First:** today's set chosen from weak areas, and days left.
- **Interaction:** real editor with run and tests, or a recorder with question and timer; hints in steps, each revealed on request; compare own answer to a rubric; notes attached to the question and resurfaced.
- **Refuse:** a 500-row question table with difficulty badges as home.
- **Only here:** mock mode with no hints and a timed debrief; weakness heat by topic from attempts; spoken-answer transcript with filler and length feedback.
- **Costs trust:** code lost on refresh, recording uploaded without clear consent, "asked at Company" claims that cannot be sourced, AI scores presented as hiring verdicts.
- **States that decide:** compile vs runtime error vs wrong answer vs time limit, mic denied, paused mock, abandoned attempt.
- **Experts expect:** language and runtime versions, time and memory limits, source and date of questions.

## Fitness and health
- **Job:** log during effort (sweaty, one hand, glancing); review trend weekly; health data is sensitive.
- **First:** today's plan or the current set with target and last time's result.
- **Interaction:** large targets, prefilled from last session, one tap to confirm a set; rest timer survives screen lock; every auto-detected value editable.
- **Refuse:** three activity rings and a motivational quote.
- **Only here:** progression against own history; load and recovery on one timeline; audio and haptic cues so the screen is not needed.
- **Costs trust:** guilt on missed days, calorie or diagnosis claims presented as fact, health data shared with third parties, lost workout.
- **States that decide:** sensor disconnected, permission denied (manual entry still works), rest day, injury/paused plan, implausible value (confirm).
- **Experts expect:** kg/lb and km/mi with explicit unit, source of each reading, not-a-medical-device wording and clinical ranges cited, separate consent for health data (special category under GDPR Art. 9: https://www.edpb.europa.eu/sme/learn-the-basics/data-protection-basics_en).

## Operating-system-like interfaces (desktops, launchers, workspaces)
- **Job:** switching among many tools all day; spatial memory matters more than looks.
- **First:** what is open, how to launch, system status.
- **Interaction:** one window model (move, resize, focus, z-order) with keyboard commands for each; search launches everything; layout persists; never trap browser shortcuts such as Cmd+W without need.
- **Refuse:** fake macOS with traffic lights and a magnifying dock.
- **Only here:** user-arranged spatial layouts, saved workspaces, drag between apps with a menu alternative.
- **Costs trust:** windows lost off-screen, focus stolen, unsaved work closed, unusable below 768px (switch to a single-pane stack).
- **States that decide:** app loading, crashed app isolated from the shell, offline, restoring session, too many windows.
- **Experts expect:** platform-correct modifier keys, locale clock, a way to reset layout.
