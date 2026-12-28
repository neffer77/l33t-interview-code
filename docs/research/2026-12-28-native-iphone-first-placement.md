# P0 native iPhone first House crash (#621)

## Actual evidence
Native iPhone Safari displayed "A problem repeatedly occurred" after the starter
Two Sum solve and first Housing Block placement (06:35 Pacific, Dec 28).
Refreshing showed the placed house; the transaction and save survived. Exact
iOS version, process crash report and device memory telemetry unavailable.
Prior desktop Chromium phone viewport routes are useful regression evidence,
not proof about physical iPhones or a diagnosis of that content-process exit.

## Independently demonstrated renderer defect
On deployed base ef4ebec56eb7463249338c59a73769466697975e (Phaser 3.90.0),
`city-scene.js` rendered a 4096×3072 TileSprite from a 64×32 atlas frame. The
pinned Phaser TileSprite constructor calls CanvasPool.create(width,height),
getContext('2d'), addCanvas; its own source warns about backing allocations
larger than canvas. A 4096×3072×4 RGBA buffer is 48 MiB before other overhead;
the City uses the Canvas backend at mobile widths. Every full redraw created
another such object. World selection, road mutations and building placement
trigger real redraws. Phaser Structs.List.removeAll(true) skips callbacks and
does not destroy the objects; TileSprite.preDestroy is the removal path for
its backing canvas and texture. A redraw also detached animated base water
sprites without killing their indefinitely repeating tweens.

Thus real per-redraw allocation and retention defects exist on the reported
path. They are credible contributors to resource pressure, not a proven
cause of the native Safari crash without device diagnostics.

## Corrective scope
Generate a 512×512 texture once from the original atlas frame and reuse it
across a 48-image lattice covering the exact same landscape extent, with
the same world alignment, z-order and non-interactive behavior. Nominal
backing RGBA for that shared image is 1 MiB rather than 48 MiB per redraw.
Retire explicitly owned chunks, land/water/road images and scenery, killing
their tweens before destruction; do not globally destroy overlay modules'
retained objects. No changes to placement, payment, storage, rewards, Python
runtime, service worker, or save schema; never clear player progress.

## Verification
Unit RED observes actual 4096×3072 allocation where 512×512 is required;
separate lifecycle RED observes retained mock objects at Phaser's rendering
boundary. GREEN exercises actual scene methods, 10 redraws and one texture,
exact lattice and atlas painting, and retirement of owned objects/water
tween with no global destruction. The existing real browser first-placement
and cold-reopen routes now inspect the built Phaser scene's actual texture
manager and shared backing dimensions/identity, old texture count and
retired chunks, together with existing paid plot/draft/reward assertions.
Hosted Chromium validation still required. Real device crash reproduction
is not available in this environment and must not be claimed.
