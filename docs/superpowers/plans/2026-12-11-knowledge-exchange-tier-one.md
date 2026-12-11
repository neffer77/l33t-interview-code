# Knowledge Exchange Tier I landmark implementation plan

**Goal:** Give the [Knowledge Exchange](https://github.com/neffer77/l33t-interview-code/issues/213) its own silhouette at ordinary phone-map scale. It currently looks like the generic hash building and an annex.

**Approach:** Reuse the existing Graph Transit Hub ground perspective and Hash Market palette as image references. Give the Exchange a stone arch, ledger counter and subdued teal roof. Store one aligned transparent Tier I source beside the other world sprites. Use the existing atlas frame convention and renderer path, not a new gameplay or art subsystem. Keep the original 2×2 footprint, placement controls, prices, progression, save shape, stages and upper-tier fallbacks.

- [x] Pin the new frame and paired atlas cache revision in `tests/sprite-art-contract.mjs`. Run the actual 390 × 500 seeded-art browser fixture on old main, get a genuine fallback crop, and verify the dedicated-frame assertion fails. The fixture provides a test-owned kit, not interview mastery in the shipped game.
- [x] Inspect the generated source, normalize the transparent silhouette to the existing 2×2 base anchor, and repack using the standard command. Compare every pre-existing frame's decoded pixels to the old atlas. Keep the art source beside existing source sprites and outside the production payload.
- [x] Request atlas JSON and PNG with the same new cache revision. Refuse to ship an atlas if a returning player could use new frame coordinates against an old cached PNG.
- [x] Verify all four occupied tiles, the player's real map tap and selected inspector, visible Tier I pixels at the correct anchor, and a normal upgrade leaving Tier II on its existing visual path. Compare real before/after crops, check asset and browser errors, package size, and full validation. Do not claim native iPhone evidence or a change to the unlock gate.

## Source and assets

The built-in image model used the shipped `bld-transit-1.png` as the edit target to keep the two-cell ground and projection, and `bld-market-1.png` as a style reference only. The final [render-ready source](../../../assets/src/world/bld-knowledge-exchange-1.png) is one 130 × 104 RGBA sprite. It uses the existing two-cell importer alignment (8 px below the front anchor) with disconnected alpha specks removed and a restrained 64-color palette. The original shipped source files were not edited.

Repack after combining accepted sources, not by hand-editing atlas coordinates:

```sh
python3 tools/pack-atlas.py assets/src/icons assets/src/citizens assets/src/world --out assets/city --pad 2
```

Give both atlas URLs the same new `ATLAS_REV` whenever repacking. The service worker otherwise can serve an old cache-first image while fetching new frame metadata. All 211 existing frames retain identical decoded RGBA pixels. The new atlas is 703,827 bytes, up 14,646 bytes (+2.1%); source art does not ship.

## Proof

[Before: generic market and annex](../../evidence/2026-12-11-knowledge-exchange/before.png) · [After: Knowledge Exchange](../../evidence/2026-12-11-knowledge-exchange/after.png). These are crops from the same 390 × 500 bundled browser view with a test-owned kit. The actual touch placed the 2×2 site, all four tiles resolved to the same anchor, and tapping the occupied far cell opened the correct inspector. A real Upgrade tap checked that Tier II still uses the existing hash art, annex and tier pip. The new requests used the same cache revision; no atlas or page errors. The old fixture rendered the generic Tier I frame and the unit check failed before the art existed. The fixed bundle passed the art check, all 81 regressions, R9, syntax and the deploy payload audit. Browser evidence only.

## Generation prompt

Edit the first supplied image, the existing Codeopolis 2-by-2 Graph Transit Hub sprite. Preserve the isometric ground orientation, roughly 2:1 horizontal diamond footprint, grass and thin soil side on the base, transparent outside, warm directional light and restrained dark contour. Replace the rail tracks, tiny station and sign completely with a new Tier I civic market-library called Knowledge Exchange. The second provided Codeopolis Hash Market sprite is a palette and edge treatment reference only; do not copy its single-tile footprint or output it. This will replace a generic market in an existing small city map, not be a hero illustration.

Give it a readable silhouette: a squat stone-and-dark-timber exchange hall, two joined volumes with a clean muted blue-green gabled roof, a small ochre lantern over the open front arch, and a modest sheltered counter with two visually distinct ochre or navy stacks of books/ledgers. One or two complementary sandstone pilasters. Keep the roof simple in big pixel clusters so it reads when scaled to 100 pixels wide, and make the front entrance obviously an entrance. Warm pale light upper left; deep warm brown right shadows. Simple crisp hand-pixeled stepped edges, same lens and 2:1 isometric axes as the first sprite. Make the entire building fit over the same two-by-two ground diamond, with empty transparency around every edge. Centre the front point of the base horizontally at the bottom, no cast shadow outside the diamond, no raised decorative terrain or extra floating panels. Single sprite centered, no backdrop of any kind, no guide marks, no border, text, characters, rails, neon, UI, scenery, or glossy 3D. True RGBA alpha outside the diamond.
