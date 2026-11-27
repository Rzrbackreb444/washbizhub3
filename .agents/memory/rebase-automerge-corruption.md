---
name: Task-rebase auto-merge corruption
description: Structural auto-merge during task rebases can scramble large multi-route files beyond the marked conflict hunks.
---

The rule: when a rebase conflict sits in a large multi-route file and the code *outside* the conflict markers also looks wrong (duplicated imports, statements after the module's final export, identifiers from a different route spliced in), don't hand-fix the markers — the auto-merged side is already corrupted. Rebuild the file from the upstream version and reapply your own small, well-understood delta.

**Why:** the structural auto-merge matches by symbol rather than location and can splice one route's body into another, leaving silent corruption far from the visible conflict.

**How to apply:** any time a merged file shows anomalies outside the conflict hunks, prefer "pristine upstream + reapply my delta" over marker surgery, then re-verify the file parses cleanly before continuing.
