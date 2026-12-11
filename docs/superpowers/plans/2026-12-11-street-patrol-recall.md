# Street patrol: held-out location recall

**Goal:** Extend [#192](https://github.com/neffer77/l33t-interview-code/issues/192) with one unseen Python rep. A patrol starts at the origin and follows compass moves; the player returns the earliest step into a previously visited location. Unlike Permit requests, the values to remember aren't present in the input; the player has to derive them.

**Design:** Use the existing 48-hour gate, problem picker, Python judge, draft/resume and first-check receipt. Give a signature, movement rules and examples, but no data-structure label, code pieces, hints, or complexity target. This is optional practice, without game rewards or mastery.

- [x] Red: validate the real mobile entry after the existing gate and require the independent Street patrol draft; it does not exist on the current main.
- [x] Add two examples and held-out cases for empty moves, an origin return, a non-origin loop, repeated moves and matching one coordinate without an intersection, earliest of several repeats, and a later repeat.
- [x] Real Python rejects raw repeated letters, an origin-only check, and the last repeat; accepts a valid list-based solution; the anticipated structure is not enforced. Before a pass, reload and resume the unfinished Street patrol draft. After a pass, verify first failure, no false resume, other drafts, and no change to the live mission or rewards.
- [x] Verify 390 × 500 and short-editor touch, all regressions, and the production bundle. Report browser evidence separately from learning outcomes; this does not establish interview transfer.

## Evidence

- [Player prompt](../../evidence/2026-12-11-street-patrol/phone-prompt.jpg): actual 390 × 500 Chromium crop before editing, no solution or approach labels.
- Before adding the problem, the practice unit and actual 390 × 500 route after the genuine Think first gate both failed on the missing entry. The final production bundle passed actual Python checks at 390 × 500 and 320 × 335. The shorter-screen Check button was hit-tested and tapped while the editor was focused, not auto-scrolled into place by the test.
- Only the new problem definition changes runtime behavior. The other three drafts, the original unlock timestamp, the main editor and game progress are unchanged. The first failed Street patrol check survived a later accepted solution and reload; the most recent unfinished draft was resumable until it passed.
- Full 81 regression suites, R9, source syntax and deploy payload audit passed. No native-phone or participant learning result.
