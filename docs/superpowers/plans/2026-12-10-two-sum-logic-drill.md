# One missing step after Two Sum

**Goal:** Keep the rewarding city route short while offering a one-tap retrieval drill on why a lookup must come before inserting the current index.

**Design:** After a genuine Assemble pass, leave Choose your first building as the primary action. Offer Try one missing step as optional practice. The drill shows a largely completed variant and asks where to place the one missing line. Two positions are whitelisted; running the wrong position can match the same crate with itself. The normal Python judge shows that counterexample; the full check also verifies a distinct equal pair, a negative input, and a no-pair case.

**Constraints:** No new city rewards, independent solves, mastery, or new top-level menu. Keep the typed draft and full Assembly board, preserve the optional route and its draft on reload, and keep the earned building reachable without passing the drill. One scaffolded attempt is not evidence of interview transfer. [Learning rationale](../../research/mobile-city-loop-2026-12-09.md). [Player feedback](https://github.com/neffer77/l33t-interview-code/issues/186).

**Verify:** Red then green model test for position allow-list, executable good and bad variants and restore. Real browser checks cover gate after Assemble pass, wrong-then-right drill with no game-state delta, reload and return to ordinary Two Sum, with the building action still available.
