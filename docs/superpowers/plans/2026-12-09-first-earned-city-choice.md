# First Earned City Choice Implementation Plan

> Execute on a separate branch from PR #181. This is the next limited change after the first-solve audit; Do not change readiness, later economy or full art.

**Goal:** One real coding win on fresh land earns a useful home-or-park choice and never silently places either building.

**Architecture:** Reuse the first-run manual construction stage and catalog prices. Propagate the reward origin from the real Python judge. On the first actual credit, grant only missing non-money supplies needed to make either of the two current starter options affordable. Leave legacy/seeded resource smoke paths intact. Suspend automated city growth until the first placement on a manual map, leaving growth for established cities unchanged.

**Tech Stack:** Existing plain JS event pipeline, Node tests and Chromium / Pyodide.

**Spec:** docs/quality/2026-12-09-fun-learning-goalposts.md.

## Review Focus

- Wrong, synthetic or zero-value result: no starter grant.
- More than one event or refresh: no duplicated start supplies.
- No inventory, balance or map seeding in the real end-to-end test.
- Existing cities still auto-grow; a zero-building manual start waits until first placement.
- A starter can be chosen with normal UI pricing, and the other has a different purpose; neither is auto-placed.

## Tasks

1. Extend R4 and growth unit tests with the first source-tagged positive reward, re-entry guard and initial growth defer; see failing cases before coding.
2. Add source metadata to the resource event and one-time grant to the existing R4 handler. Constrain to first funded manual start. Defer auto-growth while the map is still empty and manual-start is active.
3. Run all Node suites. Run the existing real no-injection probe in Chromium and require the two starter buttons, one paid actual placement, and no building before choice. Existing seeded R14 stays separate for UI diagnostics and regression coverage.
4. Publish a reviewable PR with evidence. Wait for CI and the prior deployment, then merge/deploy only the intended tested head.
