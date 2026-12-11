# Autonomous Routing Nexus Tier I implementation plan

**Goal:** Make the routing landmark recognizable in the phone city view without changing how a player earns, places, or upgrades it. See [art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213).

**Approach:** A dedicated tier sprite fits the existing atlas and building frame resolver. Recoloring the district fallback would make the Nexus and existing transit buildings harder to tell apart. A taller dispatch tower with branching paving reads differently from the green-roofed Knowledge Exchange and the low Transit Hub.

- [x] Pin the Nexus frame and existing tier fallback in the atlas contract; establish the before view on the exact original bundled browser.
- [x] Use the shipped art for projection and style reference. Keep both packed atlas URLs on the same new cache revision. All existing decoded frame pixels must survive the repack.
- [x] Validate the same actual 390 × 500 City route on both sides: real tap, construction receipt, renderer frame, anchor across four footprint cells, far-cell inspector and real Tier II upgrade. A test-owned kit isolates rendering; it does not prove that a player earned the unlock.
- [x] Capture identical before and after map crops, exercise the existing Exchange path, and run regression, syntax and deploy size checks.

## Source

The built-in OpenAI image generation tool used the existing Graph Transit Hub as the edit target for ground projection, plus the Observatory and Knowledge Exchange for stone trim and lighting only. The accepted [130 × 114 RGBA source](../../../assets/src/world/bld-routing-nexus-1.png) has 56 opaque colors and the existing two-cell anchor. The importer normalizes placement and hardens alpha, then the packer includes the single accepted frame. No source sheets ship to clients.

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```

All 212 previous decoded RGBA frame crops are pixel-identical, including the Knowledge Exchange. The packed PNG increased from 703,827 to 714,198 bytes (+10,371 bytes, 1.47%). The same new revision is passed to both atlas requests so a cached prior PNG cannot be combined with the new frame coordinates.

### Exact image prompt

Edit the first supplied Codeopolis isometric 2×2 Graph Transit Hub sprite as a NEW game asset: Autonomous Routing Nexus Tier I. Keep the first reference's isometric projection and exact shape/angle and centered position of its grass/soil diamond, with the thin earth edge and its four corners. Do not keep its rails or hut. Second input's squat observatory is a reference only for medieval pixel-art stone texture; third input's Exchange is a reference only for lighting, palette temperature and scale, and is explicitly not the target design.

On the same ground make a small civic dispatch tower for routing people around a city. Strong high-contrast silhouette at game-size 130px: a single narrow stone-and-timber central tower with two staggered brass signal arms that split like a fork at the top, a dark indigo/cobalt truncated pointed roof, and two pale tan inlaid paths diverging visibly from a little amber lantern at the front entrance. Large clear forms, foreground grass, at most two route bollards. Make it taller and narrower than the Exchange hall; its upper silhouette and branching lines should distinguish it from the Graph Transit Hub and Observatory at a glance. Pixel-art texture like this specific game, warm light, sharp restrained contours, chunky readable colors and no busy miniature pipes, text, letters, arrows, printed labels, or UI. One single complete building sprite; no panels, scenery outside the ground, separate particles, shadows outside the base, border, backdrop or pad beneath the diamond. Truly transparent alpha outside the silhouette. Include the entire top and the entire ground without clipping, center it with some empty margin, keep the viewing angle and 2:1 diamond exactly from input one. No photorealism, watercolor or gradients.

## Map evidence

[Before: generic graph building and annex](../../evidence/2026-12-11-routing-nexus/before.png) · [After: forked routing tower](../../evidence/2026-12-11-routing-nexus/after.png). These are the same 390 × 500 browser viewport, plot (7,5), camera center, zoom and crop; the energy badge is the existing game state, not baked into the art.

The new browser path waits on the actual 32,150 ms construction job and the independent renderer update. The real touch placed Tier I at the existing 2 × 2 anchor; all four cells mapped back to (7,5), the far-cell tap opened the correct inspector, and a real Upgrade tap retained the graph fallback, annex and pip for Tier II. Atlas image and metadata used the same revision. The dedicated-frame regression failed before the art was packed and passed with it. Browser emulation only; no claim about a physical phone or how the landmark is earned.

After the repack, the existing Knowledge Exchange flow passed the same complete placement/upgrade probe. The local bundled candidate passed 81 regression suites, the R9 deep-economy check, JS syntax, Python probe compilation, and the deploy payload audit. Full hosted validation and exact public deployment are separate gates.
