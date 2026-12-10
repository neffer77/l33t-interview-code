# Delayed unaided Python check

**Goal:** Give players a real uncued code-writing rep after the strategy quiz, without treating one success as interview readiness. See [#192](https://github.com/neffer77/l33t-interview-code/issues/192).

**Design:** Two days after a player's first answered **Think first** scenario, offer **Try it from scratch** in Code. All-skip and reload do not start or move the clock. One isolated problem tracks cumulative signed deliveries per depot and stops at the first depot to hit a threshold. Show the prompt, signature, and examples without strategy, choices, tiles or hints. Grade through the existing Python judge, not the game submission; save only a local independent draft and the first completed check result.

- First add a failing short-touch test using clock fixtures and the real Python judge. Check no unlock for skips, exact 48-hour boundary, return to regular Code, draft after reload, hidden-case rejection even when examples pass, and a passing implementation. No injected score or city state.
- Keep prompt, eligibility and draft isolation in `src/curriculum/approach-practice.js`. Reuse the existing Code practice card and scoped phone CSS. Real judge calls must not trigger the city reward path. No browser reminder, telemetry, solve unlock or global mastery.
- Run the touch check on local source and bundled runtime, existing city regressions, and hosted validation. Only the player's later real result is evidence; a fixture that passes is proof the feature works, not proof of learning. Next: uncoached phone play and delayed unseen Python, with no extra feature unless it addresses what we observe.
