# Keep the assembly tap mode on this board

**Goal:** After the player deliberately turns **Tap to append** on or off, keep that input mode when they come back to the same board during the current page visit. Don't change how a new board or reload starts.

**Why:** A [real short-phone playthrough](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7761414768) found that returning from the optional Two Sum drill kept the pieces but reset how touches worked. The choice belongs to an individual board, not to the device or the player save.

- [x] Extend the real starter browser route: after a judged wrong/right drill and Write Python, the mode and draft are still known; Space can switch off and the next visit stays off. Re-enable, then prove reload restores the default off without changing drafted pieces, Undo rules, or payout.
- [x] Use the ordinary mission and same-ID Practice Library routes to prove the preference cannot leak across jobs or scoring scopes. Keep exact Undo and both drafts stable.
- [x] Track only enabled boards in a document-lifetime set, keyed by the same exercise/scoring scope as their drafts. No storage writes, UI redesign, new default, or judge changes.
