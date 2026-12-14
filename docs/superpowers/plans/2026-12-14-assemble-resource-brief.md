# Assemble City Reward Label Implementation Plan

**Goal:** Tell a player what their current code can earn for the city, without guessing the payout or treating an assembled replay as another first solve.

**Architecture:** Replace the existing generic paragraph in the scored Assemble mode. Use the same ConceptResources resolver and canonical mission as the reward pipeline, and the existing solved-ID check as the replay gate. Update the one paragraph in place; no new banner, animation, state, reward, or judge path. Two Sum, map job origin, Library and other practice-only screens retain their existing rules and wording.

- [x] Add the short-phone browser contract and reproduce the missing label on the compiled baseline.
- [x] Name Trade for Histogram and Materials for Minimum Window before their first passing solve. Say that replay cannot earn another first-solve reward, including after reload.
- [x] Verify actual first and repeat solves, unchanged typed/tile drafts, the open Python preview, and a real neighborhood plot. No reward on opening, running examples or in the Library.
- [x] Verify full local regression, assets, syntax and compiled payload.
- [ ] Verify the exact hosted candidate and the preceding Histogram rollout before merge.

**Observed locally:** A real 320×390 Histogram session failed before the label existed. The fixed Histogram and Minimum Window screens showed Trade and Materials respectively, matched the actual reward ledger, and showed no new first reward on replay or reload. A real earned Recovery Park led to Valid Parentheses, named and paid Trade, returned to the exact plot, and retained that address and reward after reload. The Library stayed non-paying and the live Python preview kept its existing behavior.
