# Number of Connected Components Assemble Implementation Plan

**Goal:** On the existing Graphs & Traversal mission, let a player write and run Python with touch-friendly pieces and earn the normal first assisted Research reward.

**Design:** Build undirected adjacency, keep a visited set, and traverse newly discovered nodes with a Python list as a LIFO stack. Iterate through all `n` nodes, not just edge endpoints, so an isolated node starts its own component. Leave the mission identity, Age III unlock, resource resolver, judge and save formats unchanged.

- [x] Write failing tests for the missing board, canonical mission identity, and retention of all existing judge cases.
- [x] Add eight pieces and a hidden mixed graph with two pairs and an isolated node. Compare the compiled board with an independent set-merging oracle on every simple graph of 0–6 nodes, and ensure the input is preserved.
- [x] On the real 320×390 Learn → Graphs & Traversal route, reject an endpoint-only typed answer after it passes the examples; verify the phone can assemble, read, and submit the Python. Check that examples, failure, and replay do not earn another payout and that the two drafts reload independently.
- [ ] Run regression, syntax/assets and hosted acceptance without weakening the prior City, Library, preview or focus checks. Record evidence in [same-mission coverage #276](https://github.com/neffer77/l33t-interview-code/issues/276).

**Local evidence:** The test originally failed because no mission board existed. The compiled tiles passed the 33,868-graph oracle in both edge orientations. The short-phone real Python route verified an endpoint-only hidden failure, one Research payout, no reward on replay, and both saved drafts. Local regressions and syntax/assets passed; hosted validation is tracked in the PR.
