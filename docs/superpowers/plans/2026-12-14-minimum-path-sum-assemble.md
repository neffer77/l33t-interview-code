# Minimum Path Sum Assemble

**Goal:** Let a short-phone player assemble and run the existing Minimum Path Sum mission, then earn normal Compute on the first real assisted pass.

- Add a failing test for the missing board. Preserve the original mission, both public cases, and the singleton hidden case. A new case should distinguish cumulative cost (6) from choosing the cheaper neighboring number (12).
- Build seven pieces for a rolling Python list. The old value at this column is the total from above; the updated value one column left is the total from the left. Use infinity at missing boundaries. Do not introduce a new unlock, reward, judge, or save format.
- Compare compiled Python against explicit right/down paths on all 21,297 nonnegative grids up to 3×3, including single rows, single columns, and zeros. Check input preservation.
- Verify Learn → Dynamic Programming → Minimum Path Sum → Assemble on a real 320×390 Chromium touch route, with exactly one Compute payout, no reward for examples or replay, a hidden failure for the greedy answer, and independent drafts after reload. Keep preceding City, preview, focus, and Library checks intact. Record results in [#276](https://github.com/neffer77/l33t-interview-code/issues/276).

**Local evidence:** The test failed first because the existing mission had no board. Compiled tiles matched the exhaustive path oracle, and the short-phone browser rejected the original-passing shortcut, accepted the seven assembled pieces, and persisted both drafts with one Compute payout. All 84 regression suites, R9/R10, Build Log validation, syntax, and local assets passed. Exact hosted checks remain a separate merge gate.
