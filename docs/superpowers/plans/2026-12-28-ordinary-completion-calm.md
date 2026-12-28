# Ordinary City construction feedback (#630; #271)

The ordinary completion path previously closed panels, panned and zoomed the
camera, then delayed a sprite-scale and particle effect. The base scene also
bounced/tinted the building independently. Completion should celebrate the
player's purchase without taking away the map.

Capture the completed id/placedAt at the actual construction event and require
that same completed tile at playback and while the cue exists. One short,
noninteractive status capsule uses the real rendered plot and sprite bounds,
adjacent to that plot if visible and unobstructed; otherwise a quiet status
uses available map space. Nine ownership samples ensure no control is obscured.
If no free space, expose only an accessible status. Keep placement and payment
unchanged. Reduced motion is static; normal motion only fades in the capsule,
no sprite or camera motion. No duplicate toast, no auto-job or coding credit.
Single bounded cue/timer, dedup exact instance, immediate stale invalidation,
no persistent playback history or replay after a completed save reload.

RED observed actual manager close, pan and zoom calls. GREEN exercises exact
tile, visible/offscreen status, static mode, duplicate, expiration and stale
replacement/removal. Existing real paid Wind Farm route extended to both
320×390 reduced and 390×500 normal motion with actual trusted map touches,
existing Park inspector deliberately opened, no camera/selection change at
completion, exact same completed saved instance, trusted next-tab touch while
status present, no added coding credit. Existing paid inventory and desktop
cancel tests remain. Hosted actual route validation required.
