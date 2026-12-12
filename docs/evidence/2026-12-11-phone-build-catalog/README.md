# Keep Build closeable on a short phone

[Issue #232](https://github.com/neffer77/l33t-interview-code/issues/232) affects the ordinary City Build catalog, not the two-choice comparison earned after the first solve.

In a 390 × 420 touch browser, pass the real Two Sum judge, choose Recovery Park, place it, let construction finish, reload, and tap **Build** in City. The old Close target is only 42 × 42 and its center is owned by the resource bar. The City action stack also draws over the catalog.

The regular catalog now sits in front of the map HUDs and keeps a 44 × 44 Close above its scrollable list. Cards grow with their details, so the next card no longer covers actions like **Train to unlock**. The phone’s header and tabs remain outside the sheet. Dismissing Build restores the resource bar, Build button, and the park’s optional job. The restored job card sits below the measured resource strip on phones. Before this adjustment its fixed top hid the balance and the real empty-resources toggle after the card returned. The construction payoff still plays when the optional card straddles the midpoint of a short visible map. Full-screen overlays are not treated as the map. The earned two-choice art, City rewards, and placement rules stay the same.

| Before | After |
| --- | --- |
| ![Build catalog covered by the resource bar and City actions](before.jpg) | ![Build catalog in front with Close visible](after.jpg) |

Regression command against the bundled site:

```sh
python scripts/code-to-city-probe.py --url http://127.0.0.1:4173/ --entry code --building park --viewport 390 420 --reduced-motion --catalog-only
```

The normal 390 × 500 park flow also checks the entire follow-on job and return. Local screenshot evidence is from touch-browser emulation, not a physical iPhone.
