# Maximum Depth of Binary Tree Assemble Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Let a player solve the original Maximum Depth of Binary Tree mission on a short phone, earn the normal City reward once, and practice what a recursive call returns. In contrast to Invert Binary Tree, this solution measures the tree without changing it.

**Scope:** [Same-mission backlog #276](https://github.com/neffer77/l33t-interview-code/issues/276). Do not change the existing Age III and Invert Binary Tree prerequisite, Practice Library, Python adapters, or economy.

- [x] Add the real-judge regression in `tests/same-mission-assemble.mjs`; verify the missing same-mission board causes the first failure.
- [x] In `phase4.js`, expose the original mission in Learn → Graphs & Traversal. In `phase5.js`, retain the original examples, empty tree, starter and payout; add the otherwise untested deeper-left shape `[1,2,3,4,None,None,None,5] → 4`.
- [x] Add four pieces to `src/curriculum/phone-practice.js`: missing node returns zero, measure each child, then add one to the larger depth. Both child-order permutations are valid.
- [x] Verify both child orders through the real TreeNode adapter. Check all 2,056 ordered shapes through eight nodes against an iterative level-order oracle and preserve every child link/value. Reject the original-passing shortcut that follows the right child whenever present.
- [x] Verify source and compiled production builds on a 320×390 touch viewport with the real Python judge: Learn route and unchanged unlock requirements, visible pass and hidden rejection, one ordinary Easy Research payout, no replay payout, and independent typed/Assemble drafts after reload. Keep the separate Library routes and catalog motion intact.
- [ ] Verify the exact hosted tree and independent public rollout. Browser evidence is not native iPhone testing or learning transfer.
