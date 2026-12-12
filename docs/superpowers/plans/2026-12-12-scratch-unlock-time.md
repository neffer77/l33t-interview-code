# Show when Try it from scratch opens

Related: #192. On the regular Code tab, show the local day and time after the player's first Think first answer while the existing two-day wait is active. Keep it quiet and optional: no button until eligible, no new prompt, technique cue, score, or timer in saved state.

1. Exercise the real Code switcher at 320 × 335, including a wrong first response, a re-answer, reload, and the exact boundary. Choose a non-UTC browser time zone across a daylight saving transition. Confirm the old page is missing the time after answering.
2. Derive the deadline from the same saved first answer used to decide eligibility. Add one ordinary line with a semantic time element. Update it on the existing render path, when returning to the tab, and with a single wake at the boundary. Keep normal editor and city progress untouched.
3. Verify the real delayed Python/first-attempt flow, app syntax and full regressions. Check the exact hosted build before merging and the public deployment before logging it as shipped.

## Verification notes

- The first real short-phone run on the untouched bundle reached a genuine wrong response, then failed because the Code switcher didn't display an opening time. A first placement below the modes also failed: the keyboard shortcut bar painted over the time. The pending line belongs before the mode buttons and their group remains above the sticky keys when the date is present.
- The live browser fixture checks the exact instant over the Los Angeles spring clock change. It tests reveal/skip separately from a real answer, keeps the saved first answer across reload and a re-answer, and checks both the text fragments and the 44 px mode controls for actual hit ownership.
- This is phone-size browser evidence. It does not establish native device behavior or learning transfer.

[Actual 320 × 335 screenshot](../../evidence/2026-12-12-scratch-unlock-time/phone.png).
