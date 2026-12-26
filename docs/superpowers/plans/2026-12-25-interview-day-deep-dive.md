# Interview Day deep dive implementation plan

> **For agentic workers:** use executing-plans and test-driven-development; preserve verified release gating.

**Goal:** Complete the genuine multi-round practice interview; no separate coding requirement or ordinary practice can complete a reasoning-only round.

**Architecture:** Store the scoped attempt on the active Interview Day round in its existing local save. Phase9 engineering view renders the dedicated round only when explicitly launched, using the existing reasoning, design and behavioral scorers. Ordinary engineering practice remains separate; a completed round supplies real score/feedback and returns to the Interview Day, including on cold reopen. No career event is fabricated.

**Tech Stack:** Existing browser JS, Node VM regression, Playwright real user controls. **Spec:** issue #485 and source diagnosis comment 8082180141.

- [ ] Red: real evaluator, actual 1st/2nd response, unrelated ordinary score, cold round, exact token and duplicate rejection, design and behavioral scorecard.
- [ ] Green: `InterviewDay.practiceAttempt()` / `submitPractice(scope, text)` / `updatePractice(scope, patch)`; scope binds exact day ID, round index/type and challenge/scenario. Terminal reasoning after score >=88 or two turns; aggregate actual turns, no assumed pass. Store feedback and draft, empty submission rejected. Use actual scorer APIs without changing ordinary workflow.
- [ ] Phase9 renders focused practice round, next-round/scorecard return, preserves input and selection across cold launch, escape to normal engineering practice. Phase29 no longer accepts generic events for these 3 scoped practice types. Keep real coding, incident and debugging events unchanged.
- [ ] Actual phone route: first judged Two Sum and real Nova or Vector reasoning, partial reload/low score and terminal score; selected design and behavioral scores are real, final saved calibration; unrelated ordinary practice cannot advance. Preserve prior optional starter and desktop routing checks.
- [ ] Backfill verified #481 once, run new regression, all suites, syntax, clean package, actual browsers. Verify exact tree uploaded; draft PR and all hosted jobs. Wait #484 independently live before merge and schedule successor.
