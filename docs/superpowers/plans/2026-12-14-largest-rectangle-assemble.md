# Largest Rectangle in Histogram Assemble Implementation Plan

**Goal:** Make the existing Age III Hard mission playable with phone-sized Python pieces that teach a list as a LIFO stack.

**Architecture:** Extend the registered Phase 4 mission and the existing Assemble registry, with no new judge, reward, storage, or prerequisite. Track the earliest possible left edge for each pending height and calculate its area when a shorter bar forces it off the stack. Process an extra zero without changing the input to finish bars that otherwise stay pending.

**Files:** `phase4.js` (two additional hidden cases); `src/curriculum/phone-practice.js` (one scored eight-piece board); `tests/same-mission-assemble.mjs` (canonical identity, actual compiled Python, shortcut rejection and a brute-force oracle); `scripts/advanced-assemble-acceptance.py` (real 320×390 Learn route and both hidden regressions).

- [x] Write the board and hidden-case contract test first and reproduce the missing-board failure.
- [x] Preserve the original visible/hidden cases and canonical Google-style Practice route; add `[2,1,2] → 3` for the inherited left edge and `[2,4,4] → 8` for the end flush.
- [x] Add the list, scan, start, compare, pop, area, push and return pieces. Show actual Python, not pseudocode.
- [x] Compile the board to Python; check all examples and both shortcuts, and compare against all 21,845 independent intervals-oracle inputs of length 0–7 over heights 0–3 without mutating the input.
- [x] Verify both near misses through the real judge on the short-phone route, with no payout from failures or examples; verify the usual first payout, unchanged Hard XP, free replay and both drafts after reload.
- [x] Run local full regression, R9/R10, ten Build Log tests, syntax, asset and deploy-payload checks.
- [ ] Verify the exact hosted candidate and preceding preview rollout before merging.

**Observed:** The original board contract failed because the live registry had no touch board. Both near misses passed their original cases: without carrying the start the middle `1` cannot span three bars; without a final flush the increasing tail is never finalized. The real short-phone judge then accepted the eight pieces and paid the existing **Trade** reward once (Structures), plus the usual 100 XP for a Hard solve. Neither hidden failure nor running examples pays. Publish only after the exact Pages version is independently verified.
