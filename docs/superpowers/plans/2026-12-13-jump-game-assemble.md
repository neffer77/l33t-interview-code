# Jump Game Assemble

**Goal:** Make the original Jump Game city job playable by touch, and show exactly when a zero blocks the path.

**Scope:** Use Phase 4 `jump-game` / `can_jump(nums)` from Learn → Arrays & Windows at Age III. Preserve the same judge, mission, ordinary city payout, typed draft and separate Practice Library. Preserve original examples and hidden checks. Add `[2,0,0] → True`: zero is only a problem when you cannot get past it.

## Implementation and evidence

- [x] Add a red check for the absent canonical board. Execute its generated Python against existing cases, an independent reachability oracle and cases that distinguish reaching a zero from being stuck at one.
- [x] Add six pieces around the greedy frontier: initialize, scan, reject unreachable positions, extend the frontier, check the last index, and fallback. Add the hidden reachable-zero case to the original judge.
- [ ] In the production build at 320×390, test the real Age III Learn → Code route, one hidden failure for the typed “no internal zero” rule, one normal aided reward after six reachable tiles, no replay reward, and both drafts after reload. Run preceding Partition Equal Subset Sum too.
- [ ] Run 84 regression suites, R9/R10, ten Build Log tests, tracked JS syntax, local references and build audit. Pin exact hosted tree and wait for the previous public release before merging.

The phone browser probe tests interaction and the real Python judge. An assisted solve does not establish independent interview performance.
