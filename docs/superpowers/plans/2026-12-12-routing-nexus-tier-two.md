# Autonomous Routing Nexus Level 2 art

**Goal:** Buying Level 2 visibly adds an attached relay to the same familiar
forked signal tower. Players see the real next-level artwork before they spend.
Tracking: [art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213).

**Design:** Keep the gold fork, charcoal roof, green 2×2 base and two path
endpoints from the existing Tier I. One rear relay with three cyan lamps
makes the upgrade read without a new tooltip. Do not change placement,
price, unlocking, animation or save formats. Level 3 keeps its original
fallback and won't advertise a missing drawing.

## Exact image prompt

Generated with the built-in image tool using the actual
`bld-routing-nexus-1.png` enlarged 4× by nearest-neighbor as the only reference.

> Create a single upgrade-tier game sprite for the Autonomous Routing Nexus in the supplied reference, a transparent isometric pixel-art asset for Codeopolis. Treat the supplied nearest-neighbor Tier I sprite as the reference for this same building, projection, and footprint. Tier II should retain the very recognizable high gold two-pronged directional signal, tall stone tower with charcoal tapered roof, green grassy 2×2 diamond slab with brown earth edge, and two forked gold paths leading to the same front-side endpoints. Do not move, extend, or flatten that square ground base. Make a distinctly upgraded version by adding ONE attached compact stone-and-timber signal relay bay on the back-right quadrant, with a neatly rimmed charcoal roof and a short horizontal row of small glowing muted cyan windows. Add a couple of restrained cyan pixels to the tip lights only; keep the tall fork gold, path warm and clearly readable, and leave the front lawn open. This is a civic transit-signal building, not a weapon, shop, or futuristic spaceport. Shape reads instantly as the same original building plus an expanded relay at native 130 px scale. Crisp hand-drawn sprite pixels and few color clusters at matched 2:1 isometric angle; same warm top-left lighting and muted palette; no vector antialias look, no black outline, no bloom or cast shadow beyond the base, no clouds, labels, text, people, items, borders or extra ground. Entire diamond and mast inside frame with equal generous transparent padding. One sprite centered, real alpha outside.

Accepted from one generated variant. Cropped the alpha bounding box, resized
with a box filter to 128px of artwork, hardened the alpha at 50%, and centered
on a 130×116 RGBA canvas. No added layer outside the existing plot. Only the
accepted bitmap is in the atlas source; the full generated image isn't shipped.

## Checklist and evidence

- [x] Red: the atlas contract identified the missing dedicated Tier II
  frame; the old real City browser test after placing it found no Upgrade
  appearance panel.
- [x] Packed a single new frame with the shared PNG/JSON cache revision.
  Cropped decoded raster comparison confirms all 216 existing frames are
  RGBA byte-identical, the new packed pixels exactly match their source and
  the atlas grew by 19,240 bytes.
- [x] Use actual 390×500 and 320×390 phone-sized touch paths to verify the
  exact preview, paid upgrade, original cost and all four cells on reload.
  Verify Level 3 still uses the fallback and no false Level 3 preview. Use
  a QA-provisioned kit; no claim about earning an unlock or a native phone.
- [ ] Run the full local and hosted suites, then verify the exact public
  rollout before recording a shipped entry.

Local bundled Chromium accepted the preview's exact RGBA pixels at both
widths, a raw touch that paid the genuine price at 320×390, and the same 2×2
placement and art from an occupied child after reload. Level 3 has no preview
and the previous district fallback still draws its annex and two pips.
The same run against Knowledge Exchange stayed green. All 82 regression
suites, R9, syntax and deploy bloat audit passed locally. [Level 1 before
upgrading](../../evidence/2026-12-12-routing-nexus-tier-two/level-one.png)
and [Level 2 after upgrading](../../evidence/2026-12-12-routing-nexus-tier-two/level-two.png)
were captured at the same plot and zoom; [see the purchase preview at
320×390](../../evidence/2026-12-12-routing-nexus-tier-two/phone-preview.png).
