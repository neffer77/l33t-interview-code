# One-tap Python outdent implementation plan

**Goal:** Make correcting indentation on phones easy and persist actual keyboard edits (#526). Existing Code and scratch editor shortcuts remain; no rewards from edits.
**Design:** Share one line-outdent action between Shift+Tab and a full-size toolbar button. For a single caret or selection, remove up to four leading spaces from each touched line, exclude a trailing unselected line, map both selection endpoints through the deletions and preserve direction. No-op leaves source, selection, and event count untouched.
- [x] Actual runtime DOM-boundary fixture demonstrates missing input/shortcut and verifies red→green.
- [x] Use shared outdent function with exactly one input event per real edit. Keep Tab insert, bracket and caret controls unchanged. Apply 44px touch target.
- [x] Extend existing real paired shortcut phone route (390×500, 320×335) to outdent accidental indent then restore, selected block, keyboard Shift+Tab, no-op, draft persistence/cold reload and real judged Two Sum, no extra rewards.
- [ ] Full local suite and exact hosted acceptance before merge.

Local evidence: old single-caret Shift+Tab changes source but input count 0 vs expected 1; production shared outdent passes actual runtime fixture, normal caret/selected backward/no-op cases. All 93/R9/10/12 JS/Python/223 build green. Actual 320×335 and 390×500 hosted editing/judging still pending.
