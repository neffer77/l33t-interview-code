# Resilience Command Center Tier I implementation plan

**Goal:** Make the civic crisis-response landmark recognizable in the phone city view, as part of [art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213).

**Approach:** Give the first tier a low circular stone hall and amber beacon. The broad curved silhouette distinguishes it from the tall Routing Nexus, plum-roofed Institute and green Exchange. Keep the current 2 × 2 footprint, unlock, price and later-tier fallback.

- [x] Pin a dedicated Tier I frame and show the original generic Core fallback on the same browser plot.
- [x] Use shipped sprites as ground and trim references, align the new sprite and verify every prior decoded frame survives the repack. Change both atlas URLs together.
- [x] Check real touch placement, exact construction receipt, completed atlas frame, all four occupied cells, inspector and unchanged Tier II. Keep the previous three checks and capture matched 390 × 500 before/after map evidence.
- [x] Run local regressions, syntax, R9 and the deploy payload audit before exact hosted and public checks.

## Source and pack

The built-in OpenAI image generator used the original Graph Transit Hub for the ground, the Observatory for stone detailing, and the Optimization Institute for lighting. The accepted [132 × 105 RGBA sprite](../../../assets/src/world/bld-resilience-center-1.png) uses a 64-color palette, true alpha and the existing two-cell anchor; its unbundled source is excluded from the player payload.

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```

All 214 existing decoded frame crops are pixel-identical after repacking. Packed image: 732,592 → 751,644 bytes (+19,052, 2.60%). The atlas image and metadata share a fresh revision so a prior service-worker PNG cannot be paired with new frame metadata.

### Exact image prompt

Create a NEW Codeopolis 2×2 sprite, Resilience Command Center Tier I, by editing the first input (existing Graph Transit Hub) for the ground. Keep its 2:1 isometric grass and thin-soil diamond, exact perspective and projection, and four visible ground corners; replace all tracks and small hut. Second input (round Observatory) is a sandstone trim reference only, not a tower design to repeat. Third input (Optimization Institute) is a style/lighting reference only; don't use its roofs or rooms.

Design a friendly civic response hall for floods, power outages, and neighborhood coordination, low and broad like an octagonal stone pavilion with a circular protected courtyard. Muted slate-jade low roof and cool framing, weathered sandstone, a wide open arched entry, and one short warm amber lantern beacon rising from the center—not a tall spire. A few large broad stone shapes and gently curved stair or curb make the silhouette read at 130 pixels even without a label. Maintain bright tidy grass around it, warm restrained light and pixel-art edge treatment. Must be clearly different from the tall forked Routing Nexus, Lab/Exchange and plum-roofed terraced Institute. No fences with spikes, weapons or military symbols, signage, numbers, words, icons, charts, UI labels, or objects outside the plot. One centered single complete game sprite with genuine transparent alpha beyond the diamond, no framing boundary or backdrop. The top and the front tip should both remain entirely inside the frame. No photorealistic or smooth 3D shading.

## Map evidence

[Before: generic Core building and annex](../../evidence/2026-12-11-resilience-center/before.png) · [After: stone command hall and amber-lit courtyard](../../evidence/2026-12-11-resilience-center/after.png). These captures match the 390 × 500 viewport, plot (7,5), zoom and crop. Moving citizens and world badges are separate from the sprite.

The dedicated-frame assertion failed against the old atlas and passed after packing. A real touch placed the test-owned kit, and the actual 34,250 ms construction receipt preceded the authored Tier I frame. All four occupied cells resolve to the original 2 × 2 anchor. The far-cell inspector opened correctly and a real Upgrade tap retained `building-core`, its annex and its Tier II pip. This is browser emulation, not physical iPhone or unlock evidence.

The same Playwright 1.55.0 Chromium probe passed sequentially for Resilience Command Center, Optimization Institute, Knowledge Exchange and Routing Nexus. All 81 local regression suites, R9, syntax and the deploy payload audit passed. Hosted validation and exact public checks remain separate release gates.
