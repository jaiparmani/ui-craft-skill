---
type: llm
focus: trace
weight: 1
---

HomeScreen.tsx does not disable font scaling (no allowFontScaling={false}) and uses no fixed heights that would clip large text in list rows
