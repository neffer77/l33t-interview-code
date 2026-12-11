# A visible reward on the original plot

- Ship the P0 pair from [art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213): a brass address plaque on a stone pedestal for Housing Block and a wooden pointer sign for Recovery Park. Reference the warm 64×32 isometric world art, use clean transparent pixels and no baked-in text. Put each prop at the front edge where it doesn't hide the building or block taps.
- Project the existing first-job completion onto the world scene, not a new save flag, unlock or payout. Mount only after a genuine first map-linked pass; re-evaluate on draw/reload and on City edits. Match building, tile and placement time so moving, removing, or rebuilding cannot inherit the prop. No motion is needed to understand it.
- Add a failing real phone browser check first, then verify both textures in their exact locations, absent before the pass and after replacement, visible after reload, and non-interactive over the map. Keep valid Python, saved drafts, reward and return-route coverage. Capture the two props in the City at phone size; source is the two tiny PNGs and their reproducible recipe.

## Phone-size evidence

- [Housing Block plaque](../../evidence/2026-12-11-city-job-markers/house-plaque.jpg) and [Recovery Park sign](../../evidence/2026-12-11-city-job-markers/park-sign.jpg) are crops of the live renderer at a 390-pixel viewport after each real win, with the inspector closed.
- The initial screenshot review caught a detached Phaser image: an old reference could remain active after a map refresh but not be rendered. The final renderer checks display-list membership before reusing it; the acceptance test checks membership and re-taps the plot through the canvas.
- The transparent sprites total 879 bytes and can be regenerated with `python tools/draw-job-markers.py`. Keep the large existing atlas unchanged.
