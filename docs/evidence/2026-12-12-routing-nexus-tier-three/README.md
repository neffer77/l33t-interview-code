# Autonomous Routing Nexus: final tier

The Level 3 upgrade keeps the forked copper antenna, octagonal tower, low cyan relay wing and ground paths, and adds a cyan-glass signal crown in a brass frame. Unlocks and prices do not change.

- [Level 2 on the plot](level-two.png)
- [Exact Level 2 → 3 preview at 320 × 390](phone-preview.png)
- [Level 3 on the same plot after reload](level-three.png)
- [Game-ready transparent sprite](../../../assets/src/world/bld-routing-nexus-3.png)

The built-in image generator used the [Level 2 sprite](../../../assets/src/world/bld-routing-nexus-2.png), [Level 1 sprite](../../../assets/src/world/bld-routing-nexus-1.png), and [current map art](../2026-12-12-routing-nexus-tier-two/level-two.png). The brief: keep the existing 2×2 diamond, viewpoint, slate cap, antenna and relay wing. Introduce one compact, bright cyan glass band beneath the same antenna cap, with broad angular facets and warm brass supports. Use real alpha, no external shadow, wording or surrounding objects.

The sprite was normalized with the existing importer's alpha threshold, premultiplied scaling and palette tools. The 130 × 139 RGBA canvas keeps the physical footprint 128 pixels wide and the top-face front anchor eight pixels from its bottom. Only the `bld-routing-nexus-3` frame was added: 220 prior RGBA crops and the original anchor metadata still match pixel-for-pixel; packed PNG size increased by 19,848 bytes. Raw generated imagery is excluded from the deploy.

The emulated phone buyer used a prepared late-game test kit, paid the standard cost exactly once and retained the same four cells, art and anchor after reload. This is not a player-earned unlock or a physical-device test.
