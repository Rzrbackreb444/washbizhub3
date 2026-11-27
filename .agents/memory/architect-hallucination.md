---
name: Architect review can hallucinate on large diffs
description: The code_review/architect subagent sometimes reviews a change set that isn't in the actual diff.
---

# Architect (code_review) can hallucinate an unrelated change set

When `architect({includeGitDiff:true})` is run against a LARGE multi-file working
tree (e.g. a ~100-file pricing literal sweep), it has returned a confident,
detailed "Fail — severe regression" verdict about code that is NOT in the diff at
all (invented a `/r/:slug` share-link rewrite, `HeroCleanbiPhone` prop changes, and
`App.tsx` routing edits that did not exist; `App.tsx` was unmodified).

**Why:** large diffs seem to make the architect pattern-match to a plausible-sounding
recent feature rather than the actual hunks. The verdict can be entirely fabricated.

**How to apply:** never act on an architect finding without confirming it against the
real `git diff` of the named file. If the finding references files/symbols that the
diff doesn't touch, treat the review as unreliable and fall back to your own
verification (targeted greps + clean dev boot). Consider scoping the review to a
smaller `relevantFiles` set / narrower diff when the tree is huge.
