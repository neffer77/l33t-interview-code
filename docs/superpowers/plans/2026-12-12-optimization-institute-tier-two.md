# Optimization Institute Level 2 art

**Goal:** Show a new attached computing wing before paying for the upgrade. Preserve the institute's burgundy gables, drafting steps, and existing 2×2 lot. The glass-roofed teal wing is the one change a player should notice on a phone. [Art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213).

1. Require the dedicated frame and use the generalized paid upgrade probe on the old bundled app to reproduce the missing appearance preview.
2. Generate one sprite against the current institute, fit its RGBA bounds to the existing lot width, and repack. Verify all prior frames by decoded pixels, not packing coordinates; bump both bundle asset URLs together.
3. Verify actual touch, the exact sprites and paid price, same-plot occupied-child/reload and unchanged Level 3 fallback. Run earlier landmark paths and full local/hosted checks. Only count the release when the exact public build is verified.

## Image provenance

Built-in image generation reference: the actual Tier I PNG enlarged 5× with nearest-neighbor. One generated variant was accepted. The alpha box was fit to 128 pixels wide with an area resize, 50% alpha threshold and a restrained adaptive palette, centered on a 130 pixel wide RGBA canvas to match the actual renderer anchor. Only the accepted source is in this project. The large generated image isn't in the game bundle.

### Exact image prompt

> Edit this supplied actual Codeopolis Optimization Institute Level I isometric pixel sprite into ONE shippable Level II sprite. Keep it clearly the very same terraced civic research workshop: two familiar deep burgundy/plum gabled tiled roofs at different heights, warm tan cut stone and timber, front brass drafting table under the left arch, and the three long front steps, all in the same 2:1 projection. Keep the exact grassy green 2×2 square diamond footprint, first/front corner and thin brown soil sides, the same angle and proportions; do not add any extra ground, platforms outside it or floor shadow beyond it. Upgrade it by adding ONE attached low computing room on the right side, visibly integrated with the lower workshop: a small charcoal/plum rimmed aqua-green glazed roof panel shaped to the isometric lines, with three chunky brass-framed warm teal window panes and two tiny warm lamps under the eaves. The teal roof makes the new room read at 130 px across; retain enough uninterrupted burgundy roof and the broad original front steps to instantly recognize the original. Keep the towerless skyline and preserve the front grass margin, fit the new room onto the existing slab. No neon bloom, steam, antennas, huge tower, logo, labels, characters, outlines, UI or surrounding objects. Use the supplied sprite's clean, hand-drawn pixel clusters, restrained warm upper-left light, real crisp pixel edges and muted colors; do not render a glossy 3D model, smoothed edges or sketch. Center one complete sprite with margin and genuinely transparent alpha beyond the diamond, no black or white matte or border. The front tip, side tips and roof sit fully inside the image.

### Atlas command

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```

## Evidence

- Old bundled browser placed real Level 1 on (7,5), then failed when the existing inspector did not have an Upgrade appearance group.
- The new 130 × 109 RGBA source has 84 opaque color clusters, including the teal wing. All 217 older decoded atlas frames are byte-identical; the new packed crop exactly matches source. Atlas size increased from 789,585 to 810,735 bytes (+21,150). The PNG and JSON receive the same updated cache revision.
- The bundled 390×500 and 320×390 touch journeys showed the exact now/next sprites, reachable Upgrade and Close, the genuine upgrade price and the same four cells after reload. The unchanged Level 3 fallback rendered its old annex and no invented appearance preview. The test used a prepared kit, not an earned unlock or a physical iPhone.
- [Level 1 workshop](../../evidence/2026-12-12-optimization-institute-tier-two/level-one.png) · [Level 2 wing](../../evidence/2026-12-12-optimization-institute-tier-two/level-two.png) · [320×390 preview before spending](../../evidence/2026-12-12-optimization-institute-tier-two/phone-preview.png).
