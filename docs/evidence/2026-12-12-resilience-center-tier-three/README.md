# Resilience Command Center: final tier

Level 3 adds a raised lantern gallery and tiered jade roof behind the open fountain courtyard. The round ground floor, front sandstone stairs and right-hand copper supply bay stay recognizable. No price, unlock, economy or save changes.

- [Level 2 on the plot](level-two.png)
- [Exact Level 2 → 3 preview at 320 × 390](phone-preview.png)
- [Level 3 on the same plot after reload](level-three.png)
- [Game-ready transparent sprite](../../../assets/src/world/bld-resilience-center-3.png)

The built-in image generator used the [Level 2 sprite](../../../assets/src/world/bld-resilience-center-2.png), [Level 1 sprite](../../../assets/src/world/bld-resilience-center-1.png), and [current map art](../2026-12-12-resilience-center-tier-two/level-two.png). The prompt kept the original grass diamond, entry, fountain and side bay, and specified one new curved rear gallery with a lit row of arches. It called for real alpha, no text or outside objects.

The existing importer normalized the result to 132 × 122 RGBA with the same 130-pixel occupied width, hard alpha and uniform scaling. The atlas adds only `bld-resilience-center-3`; all 222 existing RGBA frame crops and anchor data are identical. The atlas grew by 36,525 bytes. Raw generation output does not ship.

The short-phone bundled browser check compares the true two sprites at 390 × 500 and 320 × 390, pays the regular upgrade exactly once using a prepared late-game kit, and checks the original four saved cells and dedicated Level 3 sprite after reload. This is browser emulation, not a physical-device or player-earned unlock test.
