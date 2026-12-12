# Knowledge Exchange: final tier

Level 3 adds an amber lantern room and a ground-floor archive gallery. The original teal market gable, ivory awning, amber archive, and 2×2 plot remain recognizable. Everything on the same plot is still governed by the existing upgrade rules.

- [Level 2 on the plot](level-two.png)
- [Exact Level 2 → 3 preview at 320 × 390](phone-preview.png)
- [Level 3 on the same plot after reload](level-three.png)
- [Game-ready transparent sprite](../../../assets/src/world/bld-knowledge-exchange-3.png)

## Art and integration

The built-in image generator used the existing [Level 2 sprite](../../../assets/src/world/bld-knowledge-exchange-2.png), [Level 1 sprite](../../../assets/src/world/bld-knowledge-exchange-1.png), and earlier [on-map screenshot](../2026-12-11-knowledge-exchange-tier-two/after.png) as references. The brief: keep the exact facing, ground diamond, warm stone and timber, muted teal roofs and amber archive; add one compact lit roof room above the archive and one lintelled gallery arch within the original footprint; render one transparent cutout with no text, extra buildings or external shadows.

The output was fitted with the existing importer’s binary alpha, premultiplied scaling and palette functions. The visible plot is scaled to 128 pixels; the full RGBA frame is 130 × 137. The grass-to-wall transition is eight pixels above the bottom, matching the existing front-corner anchor. The atlas adds only `bld-knowledge-exchange-3`. All 219 prior RGBA frame crops, sizes and trim/anchor metadata still match the previous atlas despite new packed coordinates. The packed PNG grew by 19,965 bytes; the large generated cutout is not a deploy asset.

The phone-sized browser check buys the Level 3 upgrade with the usual real payment path from a prepared late-game resource kit, checks its exact preview pixels and the charge, then reloads and verifies the same four cells and art. The resource kit is not evidence of a player-earned unlock or physical-device testing.
