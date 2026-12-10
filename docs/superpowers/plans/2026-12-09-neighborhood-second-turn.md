# Neighborhood second turn implementation plan

> Use test-driven development and verify the real touch route before merging.

**Goal:** One map-local, optional scored contract after either paid starter build.

**Architecture:** The existing manual construction controller derives the offer from the real earned starter marker, the actual placed structure and solved challenge IDs. Reuse the current city prompt, Phaser isometric projection and the normal challenge selector.

**Tech Stack:** Existing vanilla JavaScript, Phaser, Node regression suites, Playwright/Pyodide acceptance.

**Spec:** [Neighborhood second turn](../specs/2026-12-09-neighborhood-second-turn.md).

## Review focus

- Empty plot, synthetic reward, progressed/second-solved save: no offer or highlight.
- House versus park: distinct copy and accent, real tile coordinates, same legitimate next challenge.
- Refresh and return: offer restored and draft/normal challenge routing preserved.
- Build mode and narrow portrait: don't cover the placement controls.
- A wrong second submission does not complete the offer and a real pass closes it; no new reward or prerequisite bypass.

## Tasks

1. Add failing real-flow assertions to the existing first-build browser probe and add state tests to `tests/r4-manual-construction-loop.mjs`. Check both choices, demolishing the plot, and not sending legacy saves into the starter flow.
2. Add the offer to `src/civilization/manual-construction-loop.js` without changing rewards or save state. Reuse the existing panel and map projection, select Valid Parentheses using the normal challenge UI, and clear the offer after a real pass.
3. Run the 81 Node suites and the real Chromium/Pyodide flow for both buildings. Publish the outcome and collaboration boundary in BUILD_LOG and merge/deploy only from verified CI. Voluntary replay and delayed transfer still require player evidence.
