# Age II: street lamps and planters

The first Town Center advancement should be visible in the streets, not only in a banner. Keep the established Age II fixture spacing and curb anchor. Replace the generic post with a warm copper-and-iron lantern; alternate sites also get a low moss-green planter. Use the existing pixel graphics renderer for tiny crisp geometry, rather than adding atlas or network weight. The props are not interactive and do not alter road connectivity, tools, prices, terrain or saved tiles. Age I still has none; Age III onward keeps the old silhouettes.

The old Town Center panel was suppressed by the clean City layout. Use the existing City **More** tray for one explicit **Town Center** action (desktop: City toolbar), with a short dismissible dialog; the old always-on dashboard is not restored. The action still uses all normal readiness checks.

Verification:
1. In the renderer contract, pass an explicit Age II with the global game in another age. Assert the old cadence, anchor, two variants, no Age I props, unchanged Age III+ props and cleanup on re-render.
2. Through the phone-width City map, advance with the Town Center button using prepared mastery and district records. Take matched crops with no labels, and check persistent layout, no duplicates and normal road/build touches after reload.
3. Keep the original deployment/acceptance routes; add a dedicated run to the existing browser job.

## Same road tile, before and after

The arrows, labels and menu chrome are outside these matched crops. The round uses a prepared Age I town and the real Town Center button, not an age override.

| Phone-sized viewport | Age I | Age II |
| --- | --- | --- |
| 390×500 | [Same curb before](390x500-age-one.png) | [Lit lamp and planter](390x500-age-two.png) |
| 320×390 | [Same curb before](320x390-age-one.png) | [Lit lamp and planter](320x390-age-two.png) |

[See the full 390×500 City map](town-map.webp). This is a Chromium touch viewport, not a native iPhone recording. The prepared test record does not show that a player earned the Age II requirements from scratch.
