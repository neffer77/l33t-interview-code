# Find my last neighborhood job implementation plan

> For implementers: reproduce with the model and browser tests before changing the game. Preserve the full release gates.

**Goal:** Let a player reopen the earned original House or Park receipt from City after reload. [Playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7790405795).

**Architecture:** Resolve the existing saved receipt, not the most recent city reward or whichever building matches its type. Add a quiet action to the City dock and reuse the explicit selection, frame and title-focus path. No save schema, reward or progression changes.

- [ ] Add red checks in `tests/r4-manual-construction-loop.mjs` and `scripts/code-to-city-probe.py --find-last-job`. Verify no button before completion and that the predecessor lacks the action after a genuine solve and reload.
- [ ] Reuse exact plot validation in `src/civilization/manual-construction-loop.js`; confirm the tool is Inspect and revalidate before selecting and before deferred framing. Route the control with `src/platform/city-hud-layout.js`.
- [ ] Run the fresh House/Park routes at 320×390 and 390×500 with reduced motion, checking 44 px center ownership, title focus, unchanged rewards and the primary next job. Cover missing, moved, wrong type and same-coordinate replacement identities. Preserve existing browser gates in `.github/workflows/validate.yml`.
