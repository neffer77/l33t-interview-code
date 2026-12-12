# Phone Python bracket shortcuts

**Goal:** Make common Python punctuation easier to enter on a phone without changing the source, judge or city payout rules. [Mobile City loop #186](https://github.com/neffer77/l33t-interview-code/issues/186) · [Approach backlog #192](https://github.com/neffer77/l33t-interview-code/issues/192).

**Design:** Extend the existing typed editor shortcuts. Add labeled square and curly pairs. Insert both at an empty caret; when code is selected, wrap it and keep that inner selection. Existing nearest keys, Code mode, and persisted draft remain. The toolbar may wrap on short screens; Run and Submit must still be reachable.

- [x] Reproduce missing bracket buttons in the existing real Two Sum editor.
- [ ] Add both pairs using the existing text-area input/save path and retain other keyboard tools.
- [ ] Exercise real taps, forward/backward selection, draft rerender/reload, and the real Python judge at 320×335 and 390×500. This is touch-browser evidence, not native iPhone keyboard validation.
- [ ] Run the other Code/City routes and verify the exact public rollout before counting.
