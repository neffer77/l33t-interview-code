# Preview City upgrades before spending

**Goal:** Let players see what the next paid level looks like, without
promising art the game doesn't have. See [art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213).

**Design:** Place a small Now → Next comparison in the existing City building
inspector. Use the current texture atlas and its exact building-and-level
frames. An unfinished plot, a maximum-level building, or a next level with
only generic art keeps the existing cost and controls without a comparison.
For the earned neighborhood plot, the comparison belongs in Details, not the
collapsed job card. No additional downloaded art, cost change, or purchase
gesture.

- [x] Extend the actual Knowledge Exchange construction and upgrade route;
  require the exact two atlas crops and reachable Close/Upgrade on 390×500
  and 320×390 touch viewports. Watch the pre-change game fail on the preview.
- [x] Share the existing atlas crop with the inspector and show only exact,
  complete distinct tiers. Keep older catalog thumbnails and fallback behavior.
- [ ] Use an actual tap to buy Level 2 at the short size, then reload, inspect
  the same plot, and verify no false preview for the unillustrated Level 3.
  Exercise other landmarks and the existing starter and ordinary Build routes.
  Keep browser evidence separate from physical-device or earning claims.

**Local evidence:** The old bundle failed on the missing preview after a real
place and inspect. The first implementation also exposed an inspector
overlap: its Close control could sit above the viewport or behind the City
resource bar. The new preview sheet uses the existing foreground layer,
keeps Close and purchase controls in view, and scrolls the details separately.
The actual bundled upgrade was bought at 320×390 with the same price,
building and footprint. Cold reload and the Level 3 fallback passed.
[Short-phone screenshot](../../evidence/2026-12-12-city-upgrade-preview/exchange-preview-320x390.png).
The earned park journey, ordinary catalog and Routing Nexus fallback passed
locally. Exact hosted and public checks are separate. The fixture provided a
kit and resources; this is not proof of earning an unlock or testing an iPhone.
