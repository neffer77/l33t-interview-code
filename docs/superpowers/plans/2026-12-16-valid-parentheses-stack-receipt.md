# Valid Parentheses stack receipt

**Goal:** After a first judged Valid Parentheses Assemble solve, show a short, optional explanation of the empty-stack guard without putting a lesson between the player and the city.

**Why here:** The [phone playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7767387863) found that the assisted receipt asked for an explanation but didn't help the player answer it. Showing the answer during Assemble would give away a decision the board is meant to teach. Forcing a follow-up would slow the city loop.

- [x] Add assertions to the real House and Park Assemble probes: no disclosure on example-only or failed checks; following a full pass, the disclosure defaults closed and never steals focus from Back to your block.
- [x] Carry direct Assemble provenance into the transient reward event, separately from the existing assisted label shared by copied-to-editor code. Render one native disclosure for this mission only. Use `]` for an unmatched closer and `[` for an unmatched opener; keep the primary action ahead of the disclosure.
- [x] Prove keyboard and touch activation on real mission receipts, unchanged ledger while reading, correct return to the original plot, no typed or replay disclosure, and unchanged ordinary rewards. Run the full regression suite.
