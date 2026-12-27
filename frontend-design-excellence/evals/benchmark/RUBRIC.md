# 100-point rubric

| Dimension | Points | Scored by |
|---|---|---|
| Visual quality and art direction | 20 | Blinded judges, screenshots |
| Originality and product identity | 15 | Blinded judges, screenshots |
| UX and information architecture | 15 | Blinded judges, screenshots |
| Responsive and platform quality | 10 | Blinded judges, screenshots, plus overflow facts |
| Motion and interaction | 10 | A person using the page. Judge appropriateness: a still, instant tool can earn 10 |
| Functional completeness | 10 | Flows per output (`flow.mjs`) or a person: do the visible controls work? |
| Accessibility | 8 | `audit.mjs` facts, then a keyboard and screen-reader pass |
| Performance | 7 | `perf.mjs`, one page at a time, same machine |
| Code quality | 5 | Reading the source |

Rules
- `score.mjs` automates only the first four (60 points) and the audit facts. Report them as that; never scale 60 up to 100.
- Facts and opinions stay in separate columns. Judges are models with their own taste, probably shared with the generator. A person's blind ranking outweighs them.
- Same prompt, model, tools and budget for every arm. Report failures, time and cost next to scores.
- Fewer than about ten prompts or three runs per cell is an indication, not a result. Say how many.
- Surgical prompts are scored on the fix and on `changedLines` staying under the limit, not on beauty.
- Native prompts (`native: true`) must be compiled and photographed in a simulator by hand.
