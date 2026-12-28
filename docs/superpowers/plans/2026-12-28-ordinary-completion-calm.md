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

## Compact-phone correction after actual browser evidence

Initial normal #631 run 52386220507 shard B job 162043667548 reached real
ordinary Wind Farm completion at 320×390 with reduced motion, exact completed
instance and unchanged Park inspector/camera [104,74,1]. However, the status
fell to status-hidden: the original 3-column, cue-height-spaced canvas search
did not find a rectangle with nine unobstructed canvas hit points. Compact map
height is constrained by City header/footer, the open Park inspector (up to
60dvh), resource chrome, dock and starter portal. A readable canvas-only
rectangle is not guaranteed. Do not misclassify this as failed construction or
a navigation failure.

When map placement cannot fit, measure the existing City header title lane
between actual Home and More button rectangles, require full readable text
inside the gap and all nine sampled points in noninteractive header, and
render a short absolute status there. The existing title's visual opacity
temporarily yields; its DOM, accessible text, header/map layout, both native
controls, and actual selected inspector remain unchanged. Retire the cue and
restore the title on expiry or leaving City. Only an impossible map AND title
gap retains the accessible-only fallback. Unit RED confirmed stock code hid
status with fully occupied 320×390 map; GREEN checks visible title lane,
unmodified title, expiry, leaving City and an impossibly narrow lane.
The actual browser route keeps nine canvas hits for map placements and adds
strict measured header ownership, no truncation, both navigation hits,
unchanged geometry, and title restoration. No extra game state or reward.
