# Wait for the real map placement receipt

**Goal:** Keep the short-phone starter acceptance check from sending an extra map tap when the real first tap is still being handled. Keep testing that the player stays on City, sees their placed building, and can choose the next job.

**Approaches:** Extending the old 700 ms count poll would only move the race. Closing the Build catalog in the test would hide a real UI regression. Wait for the explicit placement confirmation or rejection, then require the map and optional job to be visible without a test recovery click.

- [x] Red: On the exact #219 bundle, the real 390 × 500 reduced-motion Code → Recovery Park test failed twice. The event trace shows tap one placed Recovery Park at (6, 3), then the next test tap selected an empty (7, 4) in Inspect mode and opened the catalog. The placed card's correct CTA was hidden by it. City did not redirect in this reproduction; #203 remains open.
- [x] Record each actual placement receipt in the existing browser trace. Use the most recent outcome from the current touch to determine whether another projected tap is appropriate; choose a fresh point only after explicit rejection. If a touch never delivers a receipt, fail with actual target and trace, not additional touches or a test-side UI reset.
- [x] Verify Code → Recovery Park at 390 × 500 and real house/map, with exact placement, optional CTA visibility, deliberate Build open/close, and normal neighborhood follow-ons. Keep other browser and repo checks unchanged. Test-only stability, not a gameplay release.

The same production assets passed the corrected full Code → Recovery Park at 390 × 500 and Map → Housing Block at 390 × 844. Each received one confirmation, stayed on City, kept the optional action, accepted actual neighborhood and depot Python jobs, and preserved both map props. All 81 regression suites and the deep-economy test passed. This changes only the probe, not the game runtime.
