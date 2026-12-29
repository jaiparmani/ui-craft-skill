# Results, 29 December 2026

Six prompts of the 36, one run each, three arms: no skill, the skill before this upgrade, and the upgraded skill.

**Read this first**
- One run per prompt is an indication, not proof. Another run could rank them differently.
- Pages were made by Claude Sonnet subagents at medium effort that could not open a browser, so none of them could use the skill's look-and-fix step.
- All arms shared the same user settings, so isolation was weaker than `run.mjs` gives.
- Three blinded judges (one Opus, two Sonnet) saw only the prompt and unlabelled screenshots, shuffled per judge. They are the same family of model as the builder.
- Judges cover 60 of the 100 rubric points. Motion, function, accessibility, performance and code were not scored. Do not scale the 60 up to 100.
- `run-tracker`: only the upgraded skill's page opens on the run itself. The others need a tap first, so judges saw less of them.
- `surgical-contrast` was audited, not judged. It tests restraint; all three left the same three existing faults outside the request.
- The upgraded skill lost `boring-dashboard` 0 to 3, to the older version.
- After these runs the skill gained rules drawn from them (field size, lone links, label text, no repeated facts, main control on the first screen). These numbers do not include that change.

The pages are in `docs/benchmark/`; each judge's scores and notes are in the JSON files here.

| Prompt | Arm | Made | Audit fails | Visual /20 | Original /15 | UX /15 | Resp /10 | Judge /60 | 1st places | Seconds | USD |
|---|---|---|---|---|---|---|---|---|---|---|---|
| boring-dashboard | current | yes | 1 | 15 | 11.7 | 11.7 | 8 | 46.3 | 0/3 | 39 | - |
| boring-dashboard | none | yes | 2 | 11 | 4.7 | 10.3 | 4.7 | 30.7 | 0/3 | 21.7 | - |
| boring-dashboard | previous | yes | 3 | 16.7 | 12 | 13.3 | 8.3 | 50.3 | 3/3 | 47.2 | - |
| crazy-music | current | yes | 0 | 16.7 | 13.7 | 12 | 8 | 50.3 | 3/3 | 120.1 | - |
| crazy-music | none | yes | 3 | 9.7 | 6.3 | 10.3 | 6 | 32.3 | 0/3 | 70.9 | - |
| crazy-music | previous | yes | 0 | 14.7 | 12.7 | 10 | 6.7 | 44.0 | 0/3 | 104.6 | - |
| ops-incidents | current | yes | 3 | 14 | 11.7 | 12 | 6.7 | 44.3 | 3/3 | 114.5 | - |
| ops-incidents | none | yes | 4 | 9.7 | 4 | 9.7 | 5 | 28.3 | 0/3 | 54.6 | - |
| ops-incidents | previous | yes | 3 | 11.7 | 8 | 9.3 | 6.7 | 35.7 | 0/3 | 114.5 | - |
| run-tracker | current | yes | 0 | 16 | 11.3 | 13 | 8 | 48.3 | 3/3 | 109 | - |
| run-tracker | none | yes | 2 | 9 | 4.3 | 7 | 5 | 25.3 | 0/3 | 68.4 | - |
| run-tracker | previous | yes | 1 | 9.7 | 6 | 7.3 | 4.3 | 27.3 | 0/3 | 93.1 | - |
| studio-site | current | yes | 1 | 15 | 11.3 | 12.7 | 7.3 | 46.3 | 2/3 | 80.2 | - |
| studio-site | none | yes | 1 | 11 | 5.7 | 10.7 | 6.3 | 33.7 | 0/3 | 35 | - |
| studio-site | previous | yes | 1 | 14.3 | 12 | 11.3 | 7 | 44.7 | 1/3 | 94.3 | - |
| surgical-contrast | current | yes | 3 | - | - | - | - | - | - | 7.7 | - |
| surgical-contrast | none | yes | 3 | - | - | - | - | - | - | 6.5 | - |
| surgical-contrast | previous | yes | 3 | - | - | - | - | - | - | 10.6 | - |

## By arm

| Arm | Runs | Pages with 0 fails | Mean fails | Judge /60 | 1st places | Median seconds | Mean USD |
|---|---|---|---|---|---|---|---|
| current | 6 | 2/6 | 1.3 | 47.1 | 11/15 | 109 | - |
| none | 6 | 0/6 | 2.5 | 30.1 | 0/15 | 54.6 | - |
| previous | 6 | 1/6 | 1.8 | 40.4 | 4/15 | 94.3 | - |

