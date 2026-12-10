# Pre-code approach practice implementation plan

**Goal:** Train picking a useful first move on a phone, before touching code. See [backlog #192](https://github.com/neffer77/l33t-interview-code/issues/192).

**Design:** Add optional **Pick an approach** beside Assemble. Begin with the current supported mission. From there offer the other two examples without moving the player or unlocking a mission. Three scenario choices, one tap to commit, useful feedback for each choice, no timer. Hide Python, puzzle pieces, and topic tags while the quiz is open. Anyone can bypass it. Use Two Sum (value → index), Contains Duplicate (membership), and Number of Islands (recursive DFS stop conditions; iterative traversal remains valid).

## Implementation / review
1. Add a touch browser probe for the three questions, short viewports, one committed response with feedback, safe skip, persisted response, and intact typed draft. Confirm it fails on the missing entry point.
2. Define the three scenarios in `src/curriculum/approach-practice.js` and add a read-only-to-economy panel to `src/platform/phone-practice-ui.js`. Use standard buttons, focus management, and a live feedback region. Restore supported current mission on close; do not change navigation or autosave semantics.
3. Preserve draft and city progress. Opening a specific prompt records exposure to answer cues for that problem; answering only records the choice. Mark all later scored submits for exposed problems as approach-assisted in the judged history and feed that through the existing hint/evidence signal. Exposing alternate examples never flags unrelated jobs. Continue granting normal city progression only after a real coding pass. Keep the stage, one-time starter offer, and independent Assemble draft in the existing flows.
4. Use the probe to submit real Two Sum through both the bypass and the assisted path, verify only the real pass gets a starter grant, and compare evidence. Run existing regressions, mobile/desktop checks and the genuine city walkthroughs. Emulated touch viewports are not native iPhone.
5. Verify the public Pages revision after merge before marking the feature shipped in the build log. Schedule the next approved slice rather than waiting for deployment. Next: mixed prompts with hidden choices and an unseen coding check; evaluate unguided performance separately.

No new economy, save migration, judge, city surface, or external telemetry.
