# Readable City jobs sheet

**Goal:** Give the map's actual job list a clear, compact hierarchy and accessible dismissal (#540), with no changes to job assignment or economy.

**Approach:** Keep the existing panel and campaign model. A compact fixed header with native Done, scrollable inner body and normal/reduced-motion entrance is preferable to a second overlay or redesign of the campaign. Explicit opens focus Done; explicit dismissal restores the existing City jobs trigger. Model refresh and other panels must not steal focus. Keep the first action in view on both short-phone layouts.

- [x] Red: existing production UI at DOM boundary must explicitly focus Done, reset list scroll only when opened, and return trigger focus after explicit dismissal; no focus changes on model refresh.
- [x] Green: add `openPanel`/`closePanel` around the current render method and local keydown Escape; reuse current action and panel exclusivity.
- [x] Make compact header stationary, body readable with 14px title, 12px descriptions, 11px badges, min 44px actions; geometry-stable 140ms opacity fade, reduced motion instant. Keep existing first mission geometry and visible footer.
- [x] Extend existing earned Campaign route to assert actual touch ownership of Done after scrolling; keyboard Escape/focus return; actual first action remains reachable and judge/draft/rewards unchanged; Supplies→Find City jobs remains covered.
- [ ] Run full local 93/R9/10/12 JS/Python and 223-file build; exact hosted checks and protected public verification before release.
