# City Services clarity and disconnected-building guidance

> **For agentic workers:** Use test-driven development and verify the real player flow before integration.

**Goal:** Turn a service warning into a readable city decision and a voluntary road-building action on a short phone.

**Architecture:** Preserve the existing City Services demand/supply model and road calculations; expose each road-required disconnected anchor with its real identity and coordinates, plus the road-required total. The Services panel uses actual numbers and deficits, a scrollable foreground sheet, and explicit per-building Locate & plan road controls. Reuse the existing road planner's exact lot validation, footprint-neighbor guidance and camera targeting, retaining first-house behavior.

**Spec:** #471, actual live playtest #363 comment 8048200167. No auto-road, purchases or fixed problem-to-building requirements. Housing pressure identifies actual resident/capacity gap; optional view Housing Block opens the real quote without paying.

- [x] Red: model exposes exact disconnected IDs/coordinates and required total; connecting roads removes the correct record, not exempt structures. Verify no economy/world edit from read.
- [x] Red browser: actual earned city, Services from More, labeled demand/supply and shortage/available, locate actual disconnected plot. Existing panel lacks data and action.
- [x] Implement canonical list, compact semantic service cards, safe exact road planner target and read-only housing catalog entry. Preserve the existing Road planner first-house wording and selection rules.
- [x] Green: actual 390×500 and 320×390 touch keyboard, real connect/erase/Undo/reload, desktop. No automatic edit/spend; one chosen plot. Check stale selection, occupied footprint and no buildable neighbor.
- [ ] All unit/regression, Build Log and packaging. Backfill #468 S/1 verified Dec 25 Pacific. Do not score #471 or #476 until their respective live gates. Exact hosted validation and previously merged feature live verification before merge.

**Review focus:** camp is exempt from road requirement, multiple same-kind buildings are distinguished by coordinates and identity, no buildable neighbor is not an auto-road, short phone dock/panel not clipping actions, wrong/moved stale lot cannot be operated on, no hidden resource spend.

**Observed verification:** initial real 390px service cards reproduced unlabeled 6/25, 3/36, 36/33. Model and browser red confirmed. Final5 actual 390×500 and 320×390 connected each originally disconnected named lot, erased and undid, then cold retained. Actual housing quote opened without a purchase; stable action across natural population tick checked; desktop actual summary passed. 86 unit suites, R9 and 10 Build Log checks passed, 16 days / 238 weighted including verified #468. First-house existing short-phone guide test initially fails identically on exact base and candidate when the natural plot is 9,2 and its outline is obscured; it offers the existing Show my house locator. A local diagnostic allowing the existing physical locator could not complete because an earlier first-house inspector Close was covered by the starter receipt. Original first-road test is preserved unchanged, not weakened. Candidate and exact base show identical line 2413 local failure; existing unit checks and the new actual service-driven road routes pass. Full hosted default-renderer acceptance is required before integration; investigate any repeat there.
