# Hash Market research journey

> **For agentic workers:** Use evidence-first tests and the existing city purchase paths.

**Goal:** Make a locked Hash Market actionable from a short phone, without changing its two separate unlock rules.

**Architecture:** Keep the shared tech ID save list and existing purchase functions. Derive display rows from the canonical concept-tree status; count only nodes in that tree. Put the actual tech tree in a native modal with a stable header and return focus. A catalog action opens Indexed Data and its existing prerequisite, alongside ordinary city Research. The standalone Tech action belongs in the City dock rather than a clipped information rail. A catalog-origin modal returns to the original Market card; merely opening, scrolling or closing spends nothing.

**Spec:** issue #469 and actual public playtest. Alternatives: widening the info rail still leaves short phones competing with the dock; a second tech purchase model risks drift. Use the existing tech/economy functions with a single modal.

## Test steps
- [x] Extend technology-tree unit suite with a mixed ordinary/concept save, exact fulfilled/unfulfilled requirement rows, duplicate research and no-cost opening/read. Verify red.
- [x] Add an actual browser acceptance test based on the earned Park fixture: inspect Market's two gates, then tap the actual route; verify red before implementing.
- [x] Build requirement rows, separate count, native modal, direct Market return; ordinary city Research uses existing buyTech and concept purchases use TechnologyTree.research, explicit only. Show honest unmet age, branch practice and resource counts. No auto-spend or change to thresholds.
- [x] Verify 390x500 / 320x390 touch, keyboard, then 1280x800 genuine earned save; explicit ordinary Array and Hash Infrastructure spending, no extra costs on reload, correct remaining concept requirements and actual purchase if eligible. A unit fixture covers full eligible purchase, cancellation/no duplicates, and migration. Never inject profile state in browser proof.
- [ ] Run all regression suites, R9, Build Log validator, production package and hosted standard renderer acceptance. Backfill #467 only. Merge exact tested tree only after #468 independently verified live; schedule next build and release check.


## Supporting CI upkeep (#470; not a scored feature)

The protected #467 Pages public attempt failed because the preview expected the Phaser route immediately after welcome. A deterministic test holds the actual sequential `planning-overlay-ui.js` dependency until the real welcome touch completes, then releases it while the actual Phaser interception remains pending. The old immediate assertion failed; the bounded condition wait observes the actual request and leaves it held through the original loading/no-canvas assertions. The normal touch/keyboard preview, failure and Reload City, cold draft and desktop default cases remain in the suite; an additional delayed preview now exercises the race explicitly.

Final visual check: a stricter no-scroll CTA assertion exposed 5.8% clipping at 320×390 even after a local sheet-height change (the shared R14 layout owns that height). Moved Review Indexed Data directly under the Market title, keeping requirements together directly beneath it; full actual touch route now passes at both phone sizes without hidden button edges, and desktop passes. All 86 regression suites, R9, ten Build Log checks, 15/237 tally, production package 223 files, and full startup plus deterministic delayed case passed. Hosted default renderer and preceding release gate still required before merge.
