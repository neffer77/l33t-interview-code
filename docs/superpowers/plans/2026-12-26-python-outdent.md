# One-tap Python outdent implementation plan

**Goal:** Make correcting indentation on phones easy and persist actual keyboard edits (#526). Existing Code and scratch editor shortcuts remain; no rewards from edits.
**Design:** Share one line-outdent action between Shift+Tab and a full-size toolbar button. For a single caret or selection, remove up to four leading spaces from each touched line, exclude a trailing unselected line, map both selection endpoints through the deletions and preserve direction. No-op leaves source, selection, and event count untouched.
- [x] Actual runtime DOM-boundary fixture demonstrates missing input/shortcut and verifies red→green.
- [x] Use shared outdent function with exactly one input event per real edit. Keep Tab insert, bracket and caret controls unchanged. Apply 44px touch target.
- [x] Extend existing real paired shortcut phone route (390×500, 320×335) to outdent accidental indent then restore, selected block, keyboard Shift+Tab, no-op, draft persistence/cold reload and real judged Two Sum, no extra rewards.
- [ ] Full local suite and exact hosted acceptance before merge.

Local evidence: old single-caret Shift+Tab changes source but input count 0 vs expected 1; production shared outdent passes actual runtime fixture, normal caret/selected backward/no-op cases. All 93/R9/10/12 JS/Python/223 build green. Actual 320×335 and 390×500 hosted editing/judging still pending.

Hosted 52073934151 shard b failed at the strict 44px Code Outdent target, after earlier real Code and scratch judge routes passed. Root cause: the actual Ionic workspace's more-specific important 38px/36px key size overrides the generic two-class Outdent size. Target only the Outdent selector in the actual workspace (including scratch) so ordinary keys retain their current sizing. Retain the strict 44px and hit checks, label geometry on failure, extend the already-real scratch Packing Codes route to remove and restore exact indentation, save both edits and then judge the unchanged solution.

Hosted 52077098627 shard b repeated the exact cold Tool Assignments Passed picker failure at 390×500: the 101px sticky shortcut toolbar was the actual hit owner, ahead of the 49px picker target. Both scratch Outdent routes and real judges had passed. Constrain the inserted sticky toolbar to a dedicated scratch editor containing block (no picker or Check controls inside it); retain the original raw tap assertion, actual touch, and both judge routes. No global z-index escalation or test bypass.
