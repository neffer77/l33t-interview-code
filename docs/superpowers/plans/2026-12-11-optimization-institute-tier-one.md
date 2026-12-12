# Optimization Institute Tier I implementation plan

**Goal:** Give the Optimization Institute a distinct terraced silhouette at phone scale, as part of [the Codeopolis art backlog](https://github.com/neffer77/l33t-interview-code/issues/213).

**Approach:** Add a low plum-roofed research workshop to the existing Tier I atlas path. Its stepped work terraces distinguish it from the Lab's smokestack, Exchange's gables and Nexus's tall signal tower. Reusing or recoloring the generic DP building would miss that distinction.

- [x] Require a dedicated atlas frame and confirm the exact old bundled map still renders the DP fallback.
- [x] Use reference-based generated art on the existing 2 × 2 anchor. Keep the original economy, unlock and later-tier behavior.
- [x] Repack without changing any previously decoded frame and version PNG and JSON together.
- [x] Verify real construction and the visible frame, four-cell anchor, occupied-cell inspector and normal Tier II upgrade. Keep the prior two landmark probes. Capture matched before/after phones and check the deployment bundle.

## Source and pack

The built-in OpenAI image generation tool edited against the existing DP Research Lab for the ground geometry, using the Knowledge Exchange and Academy for lighting and trim only. The accepted [source PNG](../../../assets/src/world/bld-optimization-institute-1.png) is 130 × 106 true RGBA, reduced to 63 opaque colors and aligned by the existing two-cell importer. Source artwork is not in the production bundle.

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```

All 213 earlier frame crops retain identical decoded pixels. Packed image: 714,198 → 732,592 bytes (+18,394, 2.58%). Both atlas requests use a new identical revision so returning players don't mix an old cached image with new frame coordinates.

### Exact image prompt

Derive a NEW 2×2 isometric game sprite for Codeopolis: Optimization Institute Tier I. Use the first image, existing DP Research Lab sprite, as the edit target only for its identical grass/soil diamond base, exact perspective and size relative to 64×32 world tiles. Keep that ground's four corners, thin exposed soil front, and centered 2:1 isometric geometry. Completely replace the Lab building. Second image (the Exchange) is a lighting and timber-trim reference only; third image (Academy) only for stone edges and roof texture. Do not copy their buildings; no copies elsewhere in the image.

Make a low stepped civic workshop where researchers plan more efficient ways to build a city. Two connected tan-cut-stone study rooms at clearly different heights, offset from each other in a tiered low silhouette. Broad deep plum and oxidized-mauve tiled roofs, modest brass and timber trim, no smokestack, no tower and no glass dome. In the nearer half of the ground, three clearly readable shallow stepped stone work terraces with one simple large brown-and-brass drafting table under a little warm light. Use a short lit entry between rooms. Readability at 130 pixels wide matters more than details. Warm restrained lighting, pixel clusters and crisp layered edge treatment matching shipped assets, not neon or smooth 3D. Large legible shapes, limited muted colors; foreground grass so the stepped geometry remains readable. No signage, numbers, text, charts, UI marks or outside objects. Render a single centered complete sprite with some clean breathing room and genuinely transparent alpha beyond its silhouette, no drop shadows beyond the exact ground, background, panel, frame or white matte. Neither top nor front tip is clipped.

## Map evidence

[Before: generic DP building and annex](../../evidence/2026-12-11-optimization-institute/before.png) · [After: plum-roofed study rooms and work terrace](../../evidence/2026-12-11-optimization-institute/after.png). Both captures use the same 390 × 500 viewport, (7,5) plot, zoom and crop. The badge above the plot is drawn by the game separately from the art.

The dedicated-frame assertion failed on the old atlas and passed after packing the new one. A real touch placed the test-owned kit and waited for the 32,850 ms construction receipt. All four cells resolved to the same 2 × 2 anchor. Tapping the occupied far cell opened the correct inspector, and a real upgrade kept the generic DP building, annex and pip in Tier II. The project uses browser emulation for this evidence, not a physical iPhone or proof of earning the unlock.

The older probe could sample a tile while the camera or viewport was still reframing after tool selection. A local trace aimed at (6,5) but the real pointer reported (7,4) and received an explicit road rejection. The shared test now waits for settled framing, cross-checks the real camera coordinate transform, and only retries after a reported rejection. A confirmation must still match the aimed tile exactly. No game input or timing logic was changed.

The corrected 390 × 500 Playwright/Chromium probe passed sequentially for the Institute, Knowledge Exchange and Routing Nexus. All 81 local regression suites, the R9 deep-economy check, JS syntax, Python probe compilation and the deploy payload audit passed. Exact hosted validation and public checks are separate gates.
