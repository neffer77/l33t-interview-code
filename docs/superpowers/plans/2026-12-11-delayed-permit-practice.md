# Delayed permit practice

- Add an unseen city permit exercise to [Try it from scratch](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7630397737), not a separate feature menu. Learners can choose either problem after the existing two-day gate. The new exercise returns previously filed requests in request order, including repeated requested IDs; do not reveal the technique.
- Keep the existing Depot save key and first-answer timestamp. Use a separate namespaced draft and first judged outcome for the new exercise. Associate each in-flight result with the problem actually checked, not the selected tab.
- Extend the real small-phone acceptance test first: no early entry, preserve Depot state, reject last-batch-only and frequency-based answers, accept a correct Python solution, then reload and check both drafts and first outcomes. Verify typed mission and earned progress remain untouched.
