# Think first and Python stack practice implementation plan

> Work from the approved [#275 player flow](https://github.com/neffer77/l33t-interview-code/issues/275). Scope ends at the existing Write Python action; same-job Assemble is tracked in #276.

**Goal:** One Code entrance and one clear way to practice choosing a Python list and using it as a LIFO stack before writing a Valid Parentheses solution.

**Architecture:** Reuse the phone practice panel and judge rather than add a route or a new quiz menu. Keep job choice exposure in its existing save field, the mixed-answer clock in its own store, and the selected preparation pane and in-progress answers in the existing same-job session route.

## Steps and review focus

- [ ] Pin first choice wins, invalid inputs, and actual Python list traces in `tests/phone-practice.mjs`. Implement structured exercises in `src/curriculum/approach-practice.js`; no write to scored game state or timer.
- [ ] Test a single entry and fresh current-job reveal, the mixed-only route, correct/wrong stack answers, and reframe/reload. Keep Write Python available before and after choices; keep other examples below the active prompt and do not label them the current job. Preserve old shelf feedback and judge evidence.
- [ ] Render explicit this-job, mixed and stack pane state in `src/platform/phone-practice-ui.js`, using the existing mobile panel and 44px controls. Validate stored runs against their active parent and current supply-shelf context; a stale pane must never hijack another job or hide the player's Code draft.
- [ ] Run real browser checks at 320×335 and 390×500 and earned house/park runs including original draft, crossed-brackets hidden rejection, one normal judged payout and return. Test the unsupported fallback, exact scratch delay/DST, no mixed-aid side effect and no replacement of the preexisting Assemble draft.
- [ ] Read the exact candidate diff and full CI before merging. Record actual verification in the repo; stop short of claiming improved interview transfer from quiz clicks.
