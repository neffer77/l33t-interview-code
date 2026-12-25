# Paid placement Cancel on short phones (#463)

## Reproduction
Exact main e030dd2: genuine Two Sum, paid Park, Valid Parentheses, Stock, Binary Search city jobs earn level 3 and 270 ordinary Research. Buy Array Engineering and Grid Engineering for their real Research prices. Buy Wind Farm for 198 coins, 5 Materials, 2 Trade. The Cancel control at (333,404) is only 42 px tall and hit-testing shows the mobile City dock, not the button. A real touch leaves placement running.

## Design
A paid regular placement should use the same isolated map-action layout as Move, except that Cancel retains the purchased inventory rather than restoring an existing plot. Explicit paid placement state (not first starter and not Move), temporarily hide competing dock/action FABs, preserve camera and map touch, 44 px minimum Cancel, desktop reserve toolbar height, keyboard focus restored to Build, short message explains paid inventory kept. No change to acquisition, purchase cost or placement rules; no auto-spend, no fixed building/problem requirements.

## Evidence
- Real earned Wind Farm, ordinary Research gates, exact resource charges; no injected balances or saves.
- Actual touch hit tests at 390×500 and 320×390, Cancel, cold reload, normal Place owned catalog action without another charge, keyboard cancel, valid map placement persists exactly once.
- Desktop reopens a genuine paid save and mouse Cancel works without duplicate charge.
- Keep Move and starter regression coverage; shared earned-Park test handles a welcome that automatically retires during tap without skipping a still-visible welcome.
- Build Log backfills verified #466 only; current feature uncounted until independently live.
