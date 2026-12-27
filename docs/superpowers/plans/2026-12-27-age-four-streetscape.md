# Age IV Streetscape Implementation Plan

**Goal:** Give Systems Metropolis streets an immediately distinct industrial utility fixture and preview before advancement (#529).

**Architecture:** Use the existing renderer and curb anchor, and the same pixel rectangle recipe for static Phaser graphics and the Town Center SVG. No added hit target, economics, age gate or asset dependency.

- [x] Red: Age IV fixture has distinct named static geometry, preview SVG contains exact same ordered map pixels, fits curb envelope, same cadence; previous and later eras unchanged.
- [x] Green: replace only Age IV generic post with low steel cabinet, two insulated crossbar points, dark utility pole and amber cap. At Age III → IV Town Center, show the same art even while locked. Keep other age previews.
- [x] Extend existing actual Town Center route with actual prepared readiness gate, real advance and before/after map crop, actual road edits and cold reload at 320×390, 390×500. No claim setup is earned learning.
- [ ] Full local and exact hosted/protected validation before release; coordinate after #527.

Renderer boundary red: old generic post fails the named utility pixel assertion; new recipe passes exact preview geometry, cadence, refresh destruction, bounds and unchanged older/later era fixtures. Browser acceptance extended; hosted execution pending.

Hosted 52089084135 shard e: Age IV 320×390 exact preview, real gate, pixels and reload passed; 390×500 after actual gate had only three exact amber pixels (strict minimum four), so the tiny 2×2 lamps are insufficiently robust at actual map scale. Enlarge each to 4×3 with dark copper bezel inside the same curb envelope. Explicit light cluster size red→green, original exact pixel threshold and actual road/reload assertions unchanged.
