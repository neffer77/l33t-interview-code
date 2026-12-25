# Catalog foreground ownership after a coding reward

> **For agentic workers:** Use the exact verified base and the test-first steps here. No payout, gate, construction or selection state changes.

**Goal:** When the player explicitly reviews a building project after a real accepted job, the selected catalog sheet is usable immediately; an automatically upgraded bonus building never intercepts the requested project's controls.

**Scope:** #479, exact base e6398a73928bd606049cbce447d7c58edad9836a. Existing growth, upgrades, bonus rewards, project identity, Research gate, focus, and ordinary map inspection remain intact. The player may explicitly inspect the real bonus later.

**Investigation:** SimCityGrowthLoop.grow selects the awarded plot synchronously, including upgrades. BuildingManagementUI.onSelection opens its inspector and closes the catalog. LearningCityLoop.returnCatalog later opens the explicit project in BuildingCatalogUI.open, which lacked the reciprocal foreground handoff. The Park's full preview layer then sits at the same level as the catalog, with destructive controls occupying the Wind Farm Research target. CityPayoff's delayed visual playback does not select buildings. The public report and two earlier exact-base probes establish a real interception, not simply a missing label.

**Approaches:** Raising catalog z-index would leave two active competing controls and stale focus; suppressing all growth selection would change ordinary solve feedback and Campaign bonus behavior. Prefer reciprocal sheet ownership: successful catalog opening dismisses only the inspector UI, never its underlying selected coordinates, building or growth. Direct map selection still opens the inspector and closes the catalog as before. Avoid changing global layering or deleting payoff effects.

## Implementation and verification

- [ ] On exact base, strengthen authentic Wind Farm acceptance with the actual bonus snapshot, visible inspector and real research target hit ownership after explicit return; preserve all existing wrong-answer, eligibility, payout and reload assertions. Confirm red from overlapping manager, not startup.
- [ ] In BuildingCatalogUI.open close the inspector before making the catalog visible; do not alter the world, consume reward twice or change the selected project tile. Keep focus behavior and ordinary inspector selection unchanged.
- [ ] Prove the original bonus plot's id, coordinates, placement identity and level remain. Verify actual Research touch/keyboard and Back to Wind Farm without purchase, cold reload, and optional bonus inspection through the existing map controls. Test 390×550, 390×500, 320×390, desktop responsive and reduced/normal motion, plus prior ready/locked farm and Campaign original/bonus routes.
- [ ] Run the entire project regression suite, Build Log validator and exact bundled runtime; hosted Validate all four checks, protected Pages and independent public route. Backfill only #477's already verified public release; #479 stays uncounted until independent deployed verification.
