# Calm City feedback implementation plan

**Goal:** Keep City motion tied to visible player actions, honor Comfort settings, and retain actual solve receipts, resources, explicit plot-focus, and immediate controls.
**Spec:** #522, follow-up #271. Existing CityPayoff owns meaningful queued solve/plot feedback; legacy CityGameFeel must not animate a hidden map or battle that feedback. Prefer using its existing visibility gate and reduced-motion helper over a second map detection system.
**Scope:** src/integration/city-game-feel.js and city-payoff.js; tests/city-game-feel.mjs and city-payoff.mjs; real phone acceptance on existing earned route. No new rewards, no changes to mission/placement or input. No claim of engagement or native iPhone testing.
- [x] Extend legacy event tests: visible normal still has local pan/feedback, no whole-city scaling; hidden and reduced motion events produce no legacy camera/particle/tween work. Test exact projected coordinate.
- [x] Extend CityPayoff helper tests: OS and live saved app preferences independently suppress motion, no preference does not.
- [x] Observe tests fail before minimal implementation; reuse CityPayoff visibility, export reducedMotion and read saved quality state, preserve original behavior when normal and visible except whole-city pulse.
- [x] Add actual earned browser smoke to existing acceptance route, testing OS and Comfort preference with a real solve and placement; inspect UI/receipt and immediate next action, no injected reward. Keep existing acceptance gates.
- [ ] Run full validation, compare exact tree and artifacts before merge.

Local evidence: both targeted tests failed before the production change (unrelated building pulse, saved preference still animated), then passed. All 93 suites, R9, 10 Build Log checks, 12 shard checks, tracked JS/Python syntax, 223-file deploy build passed. Actual full browser route awaits hosted validation.
