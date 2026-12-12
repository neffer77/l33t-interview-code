# Knowledge Exchange Tier II art

The real 2×2 market upgrade should add a recognizable upper archive wing instead of swapping to the generic Hash building. Preserve the original arch, ochre counter awning, muted teal roof and grassy two-cell perspective. Use one dedicated atlas frame, native Tier II purchase, and the renderer’s existing centered two-cell anchor. Tier I and other landmarks stay pixel-identical. Tier III remains the existing fallback with its two map pips; exact full-map drawings do not need a second annex or duplicate map pip, and the inspector still indicates the actual level.

Prove the old generic tier through the actual City upgrade in a seeded test copy. Assert exact new atlas key, rendered shape and anchor, correct level and cost, occupied child-cell tap, saved Tier II appearance and original Tier III fallback. The seeded inventory/art acceptance does not test earning the kit. Repack with the existing tool, compare all existing decoded atlas frame pixels, update the paired cache revision, and review same-zoom phone-browser evidence. Then run the full validation and public Pages gates. This is browser evidence only.

## Implementation and compatibility

The existing exact-frame renderer needs no new sprite logic. The new [130 × 121 RGBA source](../../../assets/src/world/bld-knowledge-exchange-2.png) uses the existing width, transparent edges and eight-pixel native base anchor; that single source adds about 18.3 KiB to the atlas. Repacking changed atlas coordinates but retained all 215 existing decoded frames pixel-for-pixel. The paired PNG/JSON cache revision was updated together.

A real reload exposed a separate blocker to this same plot interaction: the base world constructor discarded child occupancy from the saved tiles before the placement extension loaded. The paid tier and anchor survived, but the other three cells briefly behaved like empty land. The extension now reapplies its existing footprint reconstruction once to the world that was already loaded. It uses the same placement data and does not touch costs, inventory, existing roads or other occupied anchors. A unit test models the actual lazy installation order and rejects road placement over the restored cells.

[Before: generic upgrade](../../evidence/2026-12-11-knowledge-exchange-tier-two/before.png) · [After: upper archive and lit windows](../../evidence/2026-12-11-knowledge-exchange-tier-two/after.png). Both are same-zoom 390 × 500 browser crops of the same pre-change save, created by a real paid upgrade on the original bundle using only a QA-supplied kit and resources. No iPhone or human playtesting is claimed.

## Generation prompt

Built-in OpenAI image generation, using a pixel-expanded copy of the original Tier I sprite as reference:

> Create the Tier II upgrade variant of the supplied Codeopolis isometric market sprite. The reference is the actual Tier I Knowledge Exchange on a grass and thin soil 2-by-2 base. This is a new separate Tier II asset: preserve the same footprint proportions, orientation, base thickness, flat front tip position, direction of light, earthy stone-and-timber style, muted teal roof and golden awning. Keep the main open front arch and awning/counter recognizable on the same side. Upgrade the silhouette, not just the color: add a substantial compact upstairs archive bay set back on the rear-right wall, with its own muted teal roof and two large amber window bays. Add a small roofed trade counter or a broad upper row of windows only if it fits entirely inside that same footprint. The archive bay should be visibly taller and read as one addition at a game sprite width of 130 pixels. Simple broad, crisp, hand-pixeled clusters and dark warm stepped outlines matching the reference, warm upper-left light, no modern details. No other structures, trees, characters, streets, stand-alone ground scatter, text, logos, numbers, letters, borders, guide marks, cast shadow outside the diamond, background or scene. True transparent alpha outside the diamond. Single centered complete sprite with generous transparent padding around all edges, all four edges and the bottom center of the ground diamond fully visible. Isometric ground horizontal-to-vertical ratio 2:1 with thin soil sides, as in source. This asset will be normalized to an existing 2×2 city tile anchor, so never stretch or distort the ground footprint.

The accepted art was cropped to its alpha bounds, box-filtered to 128px of artwork on a 130px-wide transparent canvas, reduced to a restrained palette, and packed with the standard tool:

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```
