# Search in Rotated Sorted Array Assemble

**Goal:** Make the original Age III search mission playable on a phone. The key decision is which half is still sorted, not which side has a smaller endpoint.

**Scope:** Existing Phase 4 `search-rotated` / `search_rotated(nums, target)` from Learn → Meta-style Practice. Keep original rewards, progression, examples, starter, and typed and Library paths. Make the distinct-values assumption explicit. Add `[6,7,0,1,2,3,4,5]`, target `7` → `1` to reject a search that blindly falls back to the right; neither current example catches it.

1. Run the missing-board test before editing production. Build the real source from tile operations and compare with a linear search on 24,464 rotations/targets.
2. Add six pieces for bounds, midpoint in a loop, equality, each sorted-half decision, and the not-found result. Keep the structure visible and blocks short; no keyboard or extra practice screen.
3. At 320×390, tap the exact Learn job, prove the shortcut passes the examples and fails exactly one hidden test without reward, and tap the six real pieces. Verify one normal assisted Research payout, free replay, and separate drafts after reload. Recheck the prior Group Anagrams route and its reordered typed answer.
4. Run the full production regression and hosted checks. Merge only after the previous runtime has independent public release proof.

A passing assisted solve is a normal City action, not evidence of independent mastery.
