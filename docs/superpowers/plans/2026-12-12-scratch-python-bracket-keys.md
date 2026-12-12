# Bracket shortcuts for delayed Python practice

**Goal:** Make the focused scratch Python editor as easy to type in as the main
phone editor, without revealing an approach or changing what earns credit.
Tracking: [Codeopolis #186](https://github.com/neffer77/l33t-interview-code/issues/186).

**Design:** Use the existing keyboard toolbar and insert/wrap behavior. Treat
the scratch textarea as a Python field even when its saved draft is blank;
do not infer its language from what the player has typed. Retain the ordinary
Code toolbar, the 48-hour unlock, first-check outcomes, drafts and economy.
The two keys are generic punctuation, not hints for a selected exercise.

- [x] Extend the shipped delayed-practice browser journey first. Reach Packing
  codes by answering Think first and advancing the clock, clear and reload its
  draft, then enter list/dictionary punctuation on 320×335 and 390×500 touch
  viewports. Confirm the pre-change browser fails on the missing shortcuts.
- [x] Extend the existing editor registration and generic pair controls only
  to the actual scratch textarea. Leave the shared focus, edit-event and
  selection behavior in one place.
- [ ] Check forward/backward selection, caret insertion, reload and real
  Python passes using the inserted syntax; maintain Check Python's reachable
  44 px target, earlier negative judge cases and other progress. Run the
  full regression and hosted acceptance suites; verify public rollout
  separately. Browser emulation does not establish native keyboard behavior
  or learning transfer.

Local browser red failed on **Insert square brackets** after cold-loading a
blank scratch draft. The same bundled test passed once both the scratch field
and its two keys were recognized, including real recursive and iterative
Packing codes passes authored with the keys. No new lesson content or assets.
