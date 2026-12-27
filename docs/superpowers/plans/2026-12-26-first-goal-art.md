# Visual first building goal (#511)

With the map-first phone home, the player needs a quick visual sense of what a coding mission buys. Reuse the actual Tier I Housing Block and Recovery Park atlas frames in a compact decorative row beside the first unpaid goal heading/copy. This is an illustrative choice, not a purchase, a second tap target or a fixed problem-to-building tie. The 44px CTA continues to enter the real eligible coding job; resources, map, reward and placement logic are unchanged.

Alternatives: a large second goal card would cover too much of a short map; an automatic camera/ghost building would imply choosing a plot before earning supplies. The compact noninteractive atlas pair stays beside the heading and uses the existing helper. Both frames must be ready before either appears; the text and CTA remain usable throughout lazy load; no redraw each 150 ms and hide on paid/build/placed/desktop flows.

Proof: selection and readiness red→green, offline real atlas/CSS mockup at 320×390 and 390×500 (not full game); actual hosted mobile startup checks exact atlas pixels, complete geometry, CTA ownership and cold draft, plus full real paid House/Park map routes and paid/built absence. Continue all existing startup and mobile tests. No new asset in the deployed payload.
