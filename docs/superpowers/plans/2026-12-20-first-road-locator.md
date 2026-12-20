# Recover the first Housing Block road cue

On a short phone, a saved camera may leave all legal adjacent tiles outside the visible map. The planner currently falls back to paint help even though the player still has a specific next move. See [the real browser reproduction](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7883337903).

1. Extend the real paid Housing Block browser route. Put only the camera in a repeatable distant view, then require the explicit locator, no changes on opening Roads, a canvas-owned adjacent outline after tapping the locator, and no edits until actually tapping the tile. Expect failure on the packaged predecessor; retain existing road/Undo/Done coverage.
2. Keep render projection as the source of truth for tappable tiles. Offer an explicit reframe only while an eligible tile exists but none can be drawn and tapped. Recenter manually on the starter lot and its adjacent target without changing selection or city state. Retain generic help when no starter road applies; prefer one brief connected state in the existing planner text, not another overlay.
3. Recheck phone sizes, preserved saved plots, normal touch and no unintended changes, ordinary Park, and the full packaged validation.
