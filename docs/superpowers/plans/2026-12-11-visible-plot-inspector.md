# Keep the selected plot visible on short phones

**Goal:** Inspect a starting Housing Block or Recovery Park without covering the building or its earned job props. The normal map and City navigation remain usable.

**Scope:** [Starter loop #186](https://github.com/neffer77/l33t-interview-code/issues/186), following #217. Use the real build, not a new mockup. No extra payout, automatic Code navigation, new asset, or physical iPhone claim.

- [x] Reproduce after a genuine neighborhood pass and after the depot pass. Measure the actual sheet, canvas, building and marker hit targets at 390 × 500; capture the occluded map before closing the inspector.
- [x] Leave the map visible with the smallest resilient scoped layout or framing correction. Keep optional jobs, the inspector close control and deliberate camera gestures. No repeated camera snap on every render or persisted camera displacement for a UI-only adjustment.
- [x] Verify the real close and retap, exact-plot return, reduced-motion Park path, persistent job props and no new rewards. The browser suite still includes tall house and Assemble routes, and now runs the real Park path at 390 × 500.

## Design choice

Use a compact peek rather than changing Phaser camera bounds. Under 900px wide and at most 620px high, the plot's name, Close, and the next job (when available) stay on a short sheet. Details expands the existing stats, upgrade, move, and demolition controls. No camera zoom, drag, selection, or save logic is added. The sheet honors the actual visible viewport and tab bar, not a guessed iPhone inset.

Two existing overlay collisions surfaced in the real route: the queued depot celebration closed the just-opened inspector, and the fixed starter hint intercepted Close on a short catalog. Keep a deliberate short-phone peek open for queued celebrations and hide the starter hint while the catalog owns the controls. Neither change switches tabs or affects rewards.

**Red evidence:** On a real 390 × 500 house run, the old sheet started at y = −7 px and intercepted the building, tile, and plaque around y = 228–245 px. In the compact 390 × 500 park replay with the iOS-style browser shell loaded, the sheet starts at y = 297 px and all three corresponding hit targets remain on the map (about y = 243–248 px). A different 320 × 420 run also had an earlier placement problem before it reached the inspector; no claim that this patch fixes first placement there.

## Phone-sized browser evidence

- [Before: full Housing Block inspector](../../evidence/2026-12-11-short-phone-plot/before-house.jpg). Real code return at 390 × 500 with the shell fallback; the inspector covers the plot.
- [After: Housing Block, plaque and depot crate](../../evidence/2026-12-11-short-phone-plot/after-house.jpg). Same viewport class with the browser shell loaded, after the reward animation. The short inspector stays open under the plot.
- Local touch runs passed real judging, Details/Less, close and retap on both paths, delayed reward preservation, reload and replacement-plot protection. Camera code was not modified. All 81 regression suites, R9, syntax and deploy payload audit passed. No native iPhone test.
