# First-house road guide

Why: The existing road planner works, but a short-phone player has to guess a first neighbor while the dock covers the ground. [Public observation](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7874216325); map-first work remains tracked in #434. Code stays the default.

1. Extend the real road acceptance path first: from a paid Housing Block, verify one adjacent empty tile on the actual canvas, no camera/ledger change before a tap, real connect/unlink/Undo, persisted road, and restored controls after Done. Keep the existing drawn-stroke, boundary, expanded dock and pinch checks. Exercise 320×390 as well as the existing phone and wider layouts.
2. Select a neighbor only for the first paid disconnected house. Exclude footprints, existing roads, and decorations. Only show an outline when the map actually owns the tap at its center. Keep it decorative and use normal road input, never pan the camera or mutate map/economy for a suggestion.
3. On short screens, compact the closed dock during the first-house road session; keep Roads, Undo, More and the separate Done, and allow explicit More. Restore untouched controls on exit. Preserve existing expanded-dock behavior.
4. Run local package checks, exact hosted Validate, then the independent prior Wind Farm release gate before tested merge. This feature’s Build Log entry follows independent verification, not the PR.
