# Age V smart-node streetscape implementation plan (#545)

**Goal:** Make the Advanced Engineering Capital visually distinct through an original compact curb smart-node that players can preview before advancing.
**Architecture:** Reuse the static pixel recipe / SVG preview contract in AgeCityTransformation and the Town Center preview component, following Age IV. One 64×32 road tile remains the anchor, with no input proxy, economy changes, new dependencies or motion.
**Scope:** `src/civilization/phaser/age-city-transformation.js`, `src/progression/age-progression-ui.js`, `tests/r10-technology-age-visual-transformation.mjs`, `scripts/town-streetscape-acceptance.py`.
- [x] Red: Age V fixtures must be named age-five-smart-node, preserve cadence/curb dimensions, match every SVG rectangle, have distinctive lit mint display clusters (at least 4×3 pixels), and clear on rerender. Age VI legacy behavior remains.
- [x] Green: introduce shared smart-node pixel recipe and preview, add Town Center preview only for next.level=5 and keep all gates and other art unchanged.
- [x] Extend existing actual Age III–IV phone journey into Age V: locked card-preview, prepared exact six concepts / three proficient / one mastered and four districts at L3, real advance, visible distinct map pixels, no input target, road remove/restore, cold replay and no duplicate payout. Test both 320×390 and 390×500; preserve desktop and earlier age assertions. Prepared mastery is not earned evidence.
- [ ] All 93 regression suites, R9, 10 Build Log and 12 shard fixtures, syntax, 223-site build, then complete hosted normal and protected evidence before release. No independent tally for seeded fixtures.
