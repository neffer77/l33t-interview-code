# Clue-first Two Pointers retry

[Live playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7781261468): an incorrect first endpoint choice reveals the Python before the player gets a chance to reason again.

1. Extend the real Recall browser route in `scripts/phone-practice-acceptance.py`. Require a clue with no answer, one intentional retry, right-first or retry result, an immediately skippable optional exercise, large controls and unchanged score/City/learning state. Reproduce red on the exact existing build.
2. In `phase4.js` keep the attempt state on the rendered disclosure only. A first miss locks both options and offers one explicit retry so a double tap cannot reveal the answer. Correct or second miss reveals the reason and Python. Keep Next recall ahead of the exercise; a retry is never credited.
3. Verify a real keyboard and touch path on narrow layouts and desktop, reload and ledger invariants, all regressions, and packaged runtime. Update the Build Log only for prior verified releases.
