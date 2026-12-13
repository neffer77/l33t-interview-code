# Number of Islands Assemble implementation plan

> **For agentic workers:** Execute the steps in order and verify each against the real Code mission.

**Goal:** Let a phone player solve Number of Islands in Code and practice using a set and stack to visit each land cell once.

**Architecture:** Add an iterative four-neighbor traversal to the existing same-mission tile catalog; use the existing base mission, judge, normal unlock, independent drafts and single assisted reward. Leave the separate Practice Library unchanged.

**Tech stack:** JavaScript challenge registry, real Python through Pyodide, CPython contract tests, and Chromium touch acceptance.

- [x] In `tests/same-mission-assemble.mjs`, add a red assertion for the loaded `num-islands` board and canonical route. Add a Python comparison: the down/right shortcut passes the current examples, fails an island that bends back up, and leaves diagonal neighbors separate. Compare the assembled result with a separate disjoint-set oracle for 5,050 small grids, plus a 1,500-cell strip; require no input mutation. Keep the long strip an implementation check, not a new restriction on typed solutions.
- [x] In `app.js`, keep the original tests and add two short hidden grids: the upward detour and diagonal-only contact. In `src/curriculum/phone-practice.js`, use nine pieces: track state, define and bound a helper, enqueue each cell only once, scan the grid, start an island, pop one cell, add its four neighbors, and return the count. Clarify that only edge neighbors connect.
- [x] Extend `scripts/advanced-assemble-acceptance.py` and the hosted job label. Verify real 320×390 Learn → Code → Assemble, exact one hidden rejection for the shortcut, reachable 44px tiles, real Python pass with one ordinary assisted reward, no replay payout, and independently saved typed and assembled drafts.
- [ ] Run regression, syntax, deploy payload, and local phone browser checks; require exact hosted validation before merging. Verify Pages separately. Do not claim testing on a native iPhone or measured learning transfer.
