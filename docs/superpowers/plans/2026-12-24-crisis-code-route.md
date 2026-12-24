# Crisis coding route and mitigation implementation plan

**Goal:** Resolve the actual city crisis through an eligible, correctly named Python challenge without displacing other active city work. Show the actual consequence of spending Coins and prevent minimum-severity waste.

**Scope:** #460; no changes to ordinary solve payouts, anti-grind, pressure thresholds or escalation timing.

- In `city-crisis-system.js`, use canonical editor-eligible challenges and reject progression-blocked previews. Prefer a concept match, allow a clearly named eligible alternative, and revalidate saved suggestions at entry. Select with the real `selectChallenge` API before recording a response; no localStorage reload shortcut. Persist exact identity after success and guard conflicting City jobs.
- In `world-origin-missions.js`, tag crisis response with its crisis ID and title, hide mismatched or stale context, disallow generic training completion from consuming it. Independent accepted Python for the exact selected crisis is the sole resolution event; unrelated, assisted, blocked, missing-ID, or duplicate events cannot resolve it.
- In `city-crisis-ui.js`, preview named problem and fallback, show level and projected loss after mitigation, disable L1 payment and explain that coding resolves it. Persist valid mitigation immediately. Reopening a response from Campaign uses the same guard.
- Red/green tests: locked ranking and old saved mismatched banner, exact editor and draft, failed editor selection, conflicting job, assisted and wrong solve, minimum debit, cold JSON roundtrip, once-only resolution. Actual 390×500 browser path must earn city buildings and crisis through normal game actions, use real Python tests, reload the matching draft, navigate back to another challenge without stale banner, resume and resolve. Full existing regression and protected CI gate remain unchanged.
