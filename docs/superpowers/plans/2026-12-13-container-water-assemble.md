# Container With Most Water Assemble

**Goal:** Make the original Age III job playable by touch. Show why moving the shorter wall can improve the best area even as the width gets smaller.

**Scope:** Use Phase 4 `container-water` / `max_area(height)` in Learn → Arrays & Windows. Keep the original tests, Age gate, ordinary Materials reward, typed path and separate Practice Library. Add the hidden case `[5,4,3,2,1]` → `6`: moving only the left pointer keeps the height-1 wall and gets stuck at 4 even though it passes the original cases.

1. Start with a missing-board regression; assemble actual Python and check it against all wall pairs for 19,525 short inputs, including ties and zero-height walls.
2. Make seven pieces for bounds, the loop, the shorter wall, area, the best result, the direction of movement, and return. Compare both wall heights before moving; either pointer is safe when equal.
3. On a real 320×390 touch route, the typed shortcut passes public examples but fails the added hidden case with no payout. The working assembly pays Materials once, and replay gives no extra reward. Restore both drafts after reload and recheck rotated search.
4. Verify the exact hosted regression and browser checks, then independently confirm the previous live rollout before merging.

The normal city reward recognizes an assisted solve, not independent interview mastery.
