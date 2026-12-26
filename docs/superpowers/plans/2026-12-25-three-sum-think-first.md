# 3Sum Think first implementation plan

**Goal:** Opening Think first for 3Sum should teach the actual algorithm and Python vocabulary, rather than starting unrelated mixed review. Based on [live playtest 30](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-8082593214).

**Design:** Extend the existing approach model and optional operation-drill navigation. A direct 3Sum prompt asks what to fix and how to search the remaining sorted positions. Keep Mixed review separate, and leave Write Python and Assemble directly reachable. The five short Python predictions use sorted/fixed positions, increasing a low sum, decreasing a high sum, recording a hit before skipping duplicates, and skipping repeated anchors. Reveal choices only on request; each incorrect answer gets a concrete consequence and optional retry, then explicit Next. No answer changes the typed or Assemble draft, coding progress, or city resources. Choosing to reveal is coaching, not independent evidence. Do not label a normal repeat as necessarily spaced practice; delayed scratch remains separately available.

**Constraints:** Existing vanilla JS, no new dependencies, 44px touch targets, 320×390 and 390×500, shared real Python judge. 3Sum complexity is quadratic time; pointer workspace is constant excluding output and sorting, but Python list sorting may use O(n) auxiliary space. Do not change the actual Assemble board or credit model.

- [x] Add failing model tests for current-job prompt, executable fragment choices, guards and retry; add browser route for model/UI and real judge.
- [x] Add `threeSumBrief` and `threeSumOps` to current-job approach practice; add opt-in reveal-first operation behavior and route restore.
- [x] Clarify generic reward label and 3Sum complexity copy without changing reward amounts.
- [x] Test actual short-phone route, two drafts and cold, choices, feedback, mixed review separate, true Python acceptance and coached evidence. Run full unit/regression, syntax, clean deploy package and validate Build Log. Backfill only the verified housing release.
- [ ] Upload exact candidate, verify hosted all required checks and prior release gate before squash.
