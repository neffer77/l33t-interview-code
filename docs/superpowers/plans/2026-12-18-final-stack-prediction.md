# Final-stack prediction implementation plan

**Goal:** Let a phone player predict the last Python line in Valid Parentheses without changing the existing three-step stack drill.

**Design:** After answering the existing same-job Think first prompt, offer a separate optional prediction. The input `'([]'` leaves `['(']`, so `return not stack` returns `False`. Feedback contrasts finishing with the guard before popping. Reuse the retryable operation panel and keep answers scoped to its existing tab-session route. The course progress, economy, typed draft, and board draft do not depend on the new step.

- [x] Add a failing model contract, then add the one-step data and a same-job entry in the existing phone practice UI.
- [x] Run a short touch-browser route through wrong answer, reload, retry, and direct editor/Assemble exits, using separate drafts.
- [x] Run actual Python: visible examples pass with a final `return True` shortcut, but the hidden judge rejects it. The checked implementation using `return not stack` passes and earns the usual single reward.
- [x] Record already verified release #420 in the Build Log. Keep the new drill out of the tally until independently verified live.
