# Desktop WebGL parent-size cold reload (#634, #633)

Actual #633 normal run 52399686375 shard E 162086309445: initial Age III
desktop WebGL gate passed. After genuine earned Age III cold reload, the
renderer remained configured WebGL (2), context not lost, host and CSS
canvas 1256×713, backing canvas and Phaser logical scale 770×464 for the
entire unchanged 12-second exact gate. No console/context errors; this is a
renderer backing/input-scale mismatch, not evidence of a learning or GPU
context failure.

## Independently reproduced source mechanism

Pinned Phaser 3.90.0 src/scale/ScaleManager.js:
* resize(w,h) explicitly documents that it is for NONE, but production
  configures RESIZE. It sets canvas/base/game size then calls refresh().
* refresh() begins with updateScale(). In the RESIZE branch the cached
  parentSize overwrites game/base/backing dimensions. Only at the end of
  updateScale() does getParentBounds() record the real new DOM parent.
* The normal step() calls getParentBounds() and refreshes only when
  changed. Because the wrong explicit resize consumed the parent's change
  AFTER sizing, normal polling need not repair the stale backing.

Actual bootstrap boundary regression reproduces exactly: host grows
770×464 to 1256×713; old published callback runs, then a simulated ordinary
Phaser bounds poll; canvas and logical size remain 770×464. This is source
proof of a real defect explaining the observed sizes, not a recorded
browser call-stack for the particular failed hosted run.

## Correction and gates

Use Phaser's normal parent-measure-before-refresh sequence, also repair
backing mismatch if the cache has already consumed the change. Do not touch
the canvas directly or call NONE-only resize. Skip healthy dimensions
(within one pixel) and zero-area DOM hosts. At most two coalesced next-frame
follow-ups per actual request if layout changes during refresh; no global
retry loop or camera/placement change. Disconnect the exact host observer
and cancel a queued frame on renderer fallback.

RED then GREEN exercises actual application bootstrap resize/observer:
same measured host transition, stable no reallocation, zero hidden guard,
reflow during refresh, coalesced finite follow-up and fallback teardown.
Existing real earned Age III cold reload WebGL gate and timeout remain
unchanged. Its passive diagnostics now expose parent/base/game/display size,
actual GL drawing buffer and input canvas bounds. No fake renderer, no
assertion relaxation, no extra learning or reward effects.
