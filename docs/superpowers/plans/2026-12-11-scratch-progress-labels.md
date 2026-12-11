# Scratch progress labels implementation plan

**Goal:** Let phone players see which [optional scratch problems](https://github.com/neffer77/l33t-interview-code/issues/192) are new, in progress, or passed without opening each one.

**Architecture:** Derive the picker labels and Resume eligibility from the same current-draft state. Keep the saved first receipt separate. Update the text badge in place, with an accessible description, from the session's draft and actual Python result.

**Approaches:** A dedicated progress screen adds a navigation step. A count doesn't tell you which problem to resume. Two-column labels next to each name preserve the short existing route without introducing strategy cues or another saved record.

- [x] Fail first on absent visible, accessible New/Draft/Passed labels through the real delayed-phone menu. Check that signatures aren't drafts; that a failing check remains Draft; that a genuine pass labels the exact source Passed; and that changing/reverting that source toggles the current label without rewriting the first check.
- [x] In `src/curriculum/approach-practice.js`, share one draft classifier across status and Resume. In `src/platform/phone-practice-ui.js` and `phone-practice.css`, label the existing picker buttons without replacing editors or changing focus, with two columns at phone widths.
- [x] Ensure legacy First check: passed without accepted-source evidence is not Passed. Keep blocked-storage session drafts visible and express save failures honestly. Verify a reload, real checks at 390 × 500 and 320 × 335, all existing suites, and the production bundle. No impact on rewards, hints, timing, first checks, or an active city job.

[Actual 390px picker](../../evidence/2026-12-11-scratch-progress/picker.png): Depot passed, Permit is a draft after a real failed check, and untouched problems are New. Unit and exact bundled phone route failed before the labels existed. Real Python checks and 320 × 335 focus/hit testing passed, with exact-state reversion, reload, editor and first-check preservation, all 81 regressions, R9, syntax and the deploy payload audit. Browser evidence only, not native iPhone or measured interview transfer.
