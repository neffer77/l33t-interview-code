# Age III: stone wayfinders

[The art backlog](https://github.com/neffer77/l33t-interview-code/issues/213) asks for one legible era cue before commissioning a new city-wide set. The old Age III marker was a narrow post with a pale lamp, and Town Center text didn't preview a visual change. Keep Age II's warm lanterns and greenery. Give Age III a wider teal sign and muted stone base, with an inset arrow that reads as direction signage rather than another lamp.

- Draw the same ordered pixel rectangles in Phaser and the Town Center SVG, at the existing curb anchor and cadence. Use one decorative prop, no new tile, hit target, network request, animation, or economy rule.
- Preview it on the Age II → III card, even while requirements are incomplete; preserve the gate and existing Age II preview. No advance occurs from viewing.
- Browser: with prepared mastery but real Town Center advances, verify the short-phone and desktop preview, exact rendered colors and reload. Compare roads, masks, buildings and fixture cadence; remove and restore the actual road through the wayfinder.

Desktop WebGL validation also surfaced a pre-existing startup/reload error. The untouched prior build reproduced the same error; the Phaser resize stack traced it to a temporary 0×0 drawing surface while switching between Code and City. Set the documented Scale Manager minimum to 1×1. The visible City must still use WebGL at the measured host dimensions, and the browser must report zero page errors. Don't replace the desktop backend or waive the error assertion.
