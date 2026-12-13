# Keep City placement tied to the painted map

## Why this is a game fix

The public #285 push and the #286 candidate both failed the first-placement
gate between choosing a visible canvas point and pressing it. The trusted
input, Phaser's resolved tile, the paid Housing Block, and its receipt agreed;
the earlier target snapshot did not. Neither of those runs deployed.

The City scene centered empty land in its render loop. The old mobile
controller's resize and pointer callbacks independently enabled Phaser bounds,
recentered, and clamped scroll to a different origin between frames. Phaser
then [combined that new scroll with the existing render matrix](https://github.com/phaserjs/phaser/blob/v3.90.0/src/cameras/2d/BaseCamera.js#L838-L882).
On a 390×844
local Chromium browser, a stationary callback moved scroll Y from −137 to −48:
the same painted center was interpreted as lot (9,6), not (6,3), until the next
render corrected it. A player should not have to time a tap to a frame.

## Change and release checks

- Keep the scene's existing framing policy as the only authority. Update bounds
  metadata when the world grows without changing scroll to Phaser's clamp.
  Use the same pixel rounding as the rendered camera.
- Route resize and expansion through that same method. Leave pointer/touch
  handling, actual placement, costing, motion and judge behavior unchanged.
- Require an unchanged world hit across the stationary callback and next paint
  before the existing physical mouse click, independently of the receipt.
  Keep the exact original targeted-lot, trusted-input and single-house checks
  across all five canonical viewports.
- The separate paid house/park and four Stock Prices/Binary Search paths must
  still pass the real browser and Python judge before shipping. 3Sum and Daily
  Temperatures remain separate; neither prior candidate may be merged as-is.
  Record fresh Pages and live launch proof before calling any feature live.

## Follow-up: check the depot return in player order

The first hosted run passed all five exact placement checks and the layout
reframe checks. On the earned House route, the older probe then tried to
verify the depot crate while the map still projected it outside the phone.
The probe set an invalid selection immediately after both markers existed.
That is not what the visible Close button does. “Back to your block” selects
immediately and schedules a camera focus for the selected plot after layout.
Clearing selection before that callback can correctly cancel the focus.

Verify that both earned props and the original plot are painted above the
open inspector, then use the real Close button, which preserves the plot
selection. Still require canvas-owned separated props and a real tap on an
opaque crate pixel reopening the exact receipt. Keep the real judge, replay,
reward, reduced-motion and short-phone checks. This follow-up does not change
game behavior or relax the release gate.
