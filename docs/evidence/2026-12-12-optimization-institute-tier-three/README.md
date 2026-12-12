# Optimization Institute: final tier

Level 3 crowns the stepped plum-roof research hall with a brass-framed teal-glass research cupola. The stone drafting terrace, broad stairs and original slanted glass computing bay remain recognizable. Unlocks, prices and economy do not change.

- [Level 2 on the plot](level-two.png)
- [Exact Level 2 → 3 preview at 320 × 390](phone-preview.png)
- [Level 3 on the same plot after reload](level-three.png)
- [Game-ready transparent sprite](../../../assets/src/world/bld-optimization-institute-3.png)

The built-in image generator used the [Level 2 sprite](../../../assets/src/world/bld-optimization-institute-2.png), [Level 1 sprite](../../../assets/src/world/bld-optimization-institute-1.png), and [current map art](../2026-12-12-optimization-institute-tier-two/level-two.png). The brief: keep the same two-tile diamond, rear roof shoulders, front steps and right computing bay; add an octagonal teal research cupola with large clean panes and narrow brass supports. Use real alpha, no text or surrounding objects.

The existing importer normalized the sprite to 130 × 122 RGBA with a 128-pixel-wide footprint, a crisp alpha mask and a reduced palette. Only the upper building was slightly scaled taller; the lower diamond kept uniform scaling and the front anchor. The packed atlas adds only `bld-optimization-institute-3`; all 221 previous RGBA frame crops and anchor data remain identical. The atlas grew by 28,088 bytes. The raw generated image is not deployed.

Local bundled touch checks compared the exact current and next preview art at 390 × 500 and 320 × 390. A buyer with a prepared late-game kit paid the standard upgrade cost exactly once. The dedicated sprite and same four saved City cells remained after reload. This is an emulated-browser check, not a physical-phone check or evidence of earning the unlock.
