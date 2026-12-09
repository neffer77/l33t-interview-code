# Codeopolis phone coding editor

**Decision:** Phone editor first. **Status:** Design for review; no implementation or deployment. [Research](../../research/mobile-city-loop-2026-12-09.md) · [Build log](../../../BUILD_LOG.md).

## Why and approaches

Phone players should be able to work through a real Python problem without fighting the keyboard. The current Challenge uses a text area plus a symbol toolbar. Code assembled on a phone should run through the same Python test path as typed code, but assisted practice should not be counted as an unaided interview solve.

- **Editor first (selected):** Prove that a phone player can assemble, edit, run and resume Python. Keeps changes in Challenge and exposes the main input risk early.
- **One city block first (deferred):** Stronger proof of the complete game loop, but mixes the input, economy, visuals and navigation before we know which is causing friction. Existing map and asset work remain intact.
- **Symbol-toolbar polish alone:** Smallest change but still asks beginners to author whole solutions on glass. Keep and improve the toolbar as a companion, not the only solution.

## First playable version

1. **One familiar entry point.** On three eligible challenges, offer **Assemble** and **Write Python** in the existing Challenge view. At phone widths the tile option is prominent, but never replaces the typed editor. Desktop stays typed by default. Existing Mock, Challenge navigation, and other curriculum entries keep working as before.
2. **Tap-first assembly.** Show a short prompt and examples, then a shuffled tray of three to six small Python chunks. Tap a chunk and a destination, or use explicit move up/down, indent/unindent where applicable, remove, and Undo. Drag can wait. Each used chunk appears once, keyboard is not needed for the first round, and the code preview is real Python. Use text labels and an accessible status announcement; don't signal line correctness before a run.
3. **Fade the useful part.** After an accepted arrangement, offer a fresh variant with one short expression or update to type. An inequality or an index update is a worthwhile blank; a missing colon alone is not. Keep the current editor's formatting helpers for typing, without supplying the answer. Proposed content: Contains Duplicate, Search Insert Position, and Valid Anagram or a similarly short vetted counting example. One faded exercise is enough to test the transition; keep held-out interview tasks out of this mode.
4. **Run real code, with a clear next move.** Preview runs the existing visible cases; Check runs the same existing Python judgment for visible and non-visible cases. Use exact returned case counts; a missing/partial result, timeout or runtime failure is not a pass. Show useful expected/actual differences only for visible examples; for non-visible failures show the result summary and a general troubleshooting cue. Use the current judge and its existing availability/fallback behavior rather than a new evaluator.
5. **Keep practice separate from mastery.** Label these attempts **Assisted practice**. Reuse the low-level judge, not the normal submission path that updates streaks, mastery and rewards. For V1 no new currency or city unlocks are issued by these practice runs; existing authored Challenge rewards continue unchanged. If someone copies assembled code into the editor, identify this as guided work in the new surface; this is not a certification or separate readiness score. A later integration can let assisted practice fund ordinary builds while reserving mastery for delayed, unassisted work.
6. **Save separately and resume.** Drafts keyed by exercise and content version, including order, indentation and typed gaps, survive reload without overwriting the existing typed draft or changing save schema. Moving between exercises keeps the right draft. Use a small bounded local store and an explicit per-exercise reset. An expired draft version should be ignored rather than applied to different code.

## Builder decisions and boundaries

- Prefer plain DOM/CSS inside the existing browser/PWA and Scriptable-compatible shell. Module-level tile serialization should be independently testable. Reuse the existing registered challenge definitions and fixtures, with a small separate definition for the scaffold. Keep edits to the core app/bootstrap as a narrow entry hook; no new engine or dependency.
- The current editor re-renders when the Python worker becomes ready or restarts. Capture the active exercise and run/snapshot identity so stale results cannot repaint a new exercise. Preserve the draft before any rerender and prevent concurrent checks for the same session.
- Keep controls reachable above the phone safe area/keyboard, use generous tap areas, and keep code/touch controls readable at 320 CSS pixels without making the page scroll horizontally. Explicit Controls remain usable by keyboard and screen reader. Do not require a physical keyboard.
- No map, asset atlas, save migration, pricing, or schedule changes. Dot and Claude Duet keep overlap notes in the build log and linked PRs; no person needs to relay them.

## Acceptance

- A new player can open an eligible challenge in portrait, reorder and undo without typing, run literal Python against the actual judge, fix a wrong arrangement, and finish. At least one exercise then asks them to type a meaningful missing expression.
- At narrow widths and with the keyboard open, primary controls remain reachable. Validate a real run on iPhone Safari and Scriptable if available; otherwise report the native check as outstanding. Cover a desktop keyboard path, zoom, and reduced motion. Emulation alone does not count as native iPhone verification.
- Reload/resume restores the exact assembly and the previous text draft is untouched. Changing challenges mid-run cannot display stale feedback or mutate either draft. Exercise unavailable, hidden failure, timeout and runtime-not-ready states recover cleanly.
- A judge-accepted assembly records assisted feedback only. Regression tests show no change to existing reward, mastery, streak, or mock behavior. Run the current Node suite and a real browser journey that does not inject a synthetic success.
- Report pilot measures separately: time to first run, completion, accidental taps, ability to explain the critical edit, and later unaided performance. Three starter puzzles are not evidence of broad interview readiness.
