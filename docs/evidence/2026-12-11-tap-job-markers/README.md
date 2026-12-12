# Tap an earned neighborhood marker

A map prop can project over a different isometric tile. On the previous build
(`1e58a1b`), a real tap on the park sign selected (6, 2), opening the generic
Build catalog instead of inspecting the Recovery Park at (6, 3). The same painted
point now selects (6, 3) and shows what was completed and the optional depot job.
After the depot job, tapping the crate shows both completed jobs at that same
plot. Tapping the building itself also shows the history.

| Evidence at 390 × 500 | What to look for |
| --- | --- |
| [Before: tapping the sign](park-sign-before.jpg) | The Build catalog covers the neighborhood. |
| [After: tapping the sign](park-sign-receipt.jpg) | The correct park is selected; the first job and optional next action are together. |
| [After: tapping the checked crate](park-crate-receipt.jpg) | Both job outcomes appear and no further job opens automatically. |
| [After: tapping the house plaque](house-plaque-receipt.jpg) | The house, not the tile behind the plaque, shows the checked addresses. |

The live marker is validated against the original placement ID, coordinates and
placement timestamp already used by the saved completion. Inspect-mode taps
resolve the painted pixel before the ground beneath it, without independent
sprite input. The camera's ground double-tap does not run for marker taps.
History is read-only: no new rewards, saved keys, city effects or navigation
are added. A replacement building does not inherit either entry.

The first hosted 390 × 844 test found the open full inspector covered the
plaque after the camera settled. The same compact inspector now applies across
phone heights for this plot, with building controls still behind **Details**.
The probe still taps the painted marker twice after the inspector settles; it
does not close the sheet or tap the lot on behalf of the player.

Use `scripts/code-to-city-probe.py` with the built site to repeat the real
Two Sum → building → local Valid Parentheses → depot Python route. Test points
hit visible sprite pixels that project to a different raw tile. The existing
browser suite also covers the real Assemble route, incorrect checks and reload.
These images are touch-enabled Chromium evidence, not physical iPhone or
interview-transfer evidence. The focused local run inserted Python text via the
textarea input event after a local Chromium text-iterator crash; it kept the
same real touch actions and Pyodide judge. Hosted tests use their normal editor
input path.
