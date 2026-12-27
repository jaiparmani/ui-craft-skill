# Contract for reference files

Reader: Claude, mid-task, having opened this file because SKILL.md routed here. It already knows generic web development. Write only what changes its output: decisions, values, working code, failure modes, and the reason when it is not obvious.

- Imperative, concrete, dense. No introductions, no hype, no restating other files; link to them (`references/<folder>/<file>.md`).
- Give defaults with their reason and say when to break them. Avoid absolute bans except for accessibility, honesty and safety.
- Code must run as pasted. Test non-trivial browser code with Playwright before including it (`FDE_PLAYWRIGHT=/private/tmp/claude-501/s/633149742957/scratchpad/qa`). Mark code for platforms you could not run as `Not run here`.
- Version-sensitive claims need a source URL and a date checked. Verify on the web (official docs, MDN, caniuse); do not rely on memory. If you could not verify it, say so in the text or leave it out.
- A contents list if the file is over 150 lines. Hard limit 380 lines. Tables for lookups, prose for judgement.
- Never recommend copying a brand's look. No emoji.
- Only write the files you were assigned. Do not commit.

Report under 150 words: files, what was tested, what you could not verify.
