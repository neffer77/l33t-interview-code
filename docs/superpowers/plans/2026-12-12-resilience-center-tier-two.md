# Resilience Command Center Level 2 art

[Art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213). Make the same civic response hall visibly gain a copper-roofed supply bay with blue water drums. Preserve the green ring, central beacon, curved front steps and existing 2×2 lot. Prices, placement, progression, and Level 3 fallback are unchanged.

1. Require a dedicated frame and use the real phone upgrade probe against the old bundle to show the missing visual.
2. Generate using the actual Level 1 sprite. Fit the new RGBA pixels to the old anchor and width; repack without changing any other decoded sprite.
3. Use the existing short-phone inspector and real paid upgrade on the same lot. Test reload and Level 3, then validate the exact hosted and public builds.

## Source and atlas

Built-in image generation reference: the actual Resilience Command Center Tier I, enlarged 5× with nearest-neighbor. The accepted asset was fit to 130 pixels of art, preserving the original 132-pixel sprite width, with a hard alpha edge and a restrained adaptive palette. The large source output is not a production dependency.

### Exact image prompt

> Edit this actual Codeopolis Resilience Command Center Level I sprite into one Level II isometric pixel-art sprite. Preserve the same friendly low octagonal sandstone response hall with continuous muted slate-jade roof segments, open round planted courtyard, little amber lantern at its center, broad front sandstone arch and curved entry steps. Use the same 2:1 isometric projection, exact grassy 2×2 diamond width, four corners, thin exposed brown earth and generous front grass. Do not move or extend the grass footprint. Add ONE visibly attached, low, copper-orange roofed neighborhood supply bay along the right side, fully inside the existing grass. A simple open sandstone arch below that canopy can shelter two compact blue water drums, only if readable at 132 pixels. The new backup bay should read when reduced, with one clean ochre/copper shape alongside the existing dark green ring. Keep the courtyard and front door visible, and keep the overall hall low: no tower, giant second story or added base. Civic flood and outage response only. Match the reference's muted warm pixel clusters and size relationships, with crisp edges and restrained amber light, no bloom or realistic rendering. No characters, signage, text, symbols, vehicles, objects beyond the lot, border or shadows outside the footprint. Render one centered intact sprite with genuine transparent alpha beyond the exact ground, not a black/white matte. Include a few pixels of breathing room around the whole sprite and don't clip any roof or corner.

### Atlas command

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```

## Evidence

- Old bundled phone route: a real Level 1 placement at (7,5) completed, then failed because Level 2 didn't have an appearance preview.
- Final art is 132 × 104 RGBA with 85 opaque colors. All 218 older decoded atlas frames are byte-identical, the added frame matches its source, and the atlas grew from 810,735 to 825,698 bytes (+14,963). PNG and JSON share the new cache revision.
- Actual 390 × 500 and 320 × 390 touch views showed both exact preview images with reachable Upgrade/Close. The paid upgrade kept all four occupied map cells and the same art after reload. Level 3 still shows its existing fallback and not an invented next preview.
- [Level 1 courtyard](../../evidence/2026-12-12-resilience-center-tier-two/level-one.png) · [Level 2 supply bay](../../evidence/2026-12-12-resilience-center-tier-two/level-two.png) · [Phone upgrade preview](../../evidence/2026-12-12-resilience-center-tier-two/phone-preview.png). This uses phone-size browser controls and a prepared kit, not a physical iPhone or evidence of earning the upgrade.
