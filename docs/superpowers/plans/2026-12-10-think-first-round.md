# Think-first rounds in Codeopolis

**Goal:** Give phone players a moment to come up with an approach for a new problem before the app supplies possible answers. See [#192](https://github.com/neffer77/l33t-interview-code/issues/192).

**Design:** Add **Think first** beside the current coding choices. Show one unlabeled city scenario, a visible **Show choices** action, and **Skip** / **Back to [current mission]**. Try three fresh scenarios: detect duplicate deliveries, return a station’s stored bay, and inspect nested rooms. Give feedback per answer, then let the player move on at their own pace. No coding, keyboard, timer, new currency, unlock, or readiness credit.

- Write the touch acceptance first in `scripts/approach-practice-acceptance.py`. On previous main the new entry point must not exist. Check choices are not in the DOM before reveal, skip works, and quiz results do not touch the coding draft, resources, recorded attempts or assisted flags.
- Keep variant content alongside the initial phone prompts in `src/curriculum/approach-practice.js`. They are not scored challenges and must not share live challenge IDs. Add an ephemeral round to `src/platform/phone-practice-ui.js` using the existing panel, buttons and result styles. Preserve it when the app redraws Code for the same mission; reload returns to the usual editor without ever losing its draft.
- Verify direct coding plus the existing per-job practice still work, including a real first earned city grant. Run full regression and the production acceptance. The next evaluation is unaided code on a different problem, not multiple-choice score.
