# Locked Learn Playlists Implementation Plan

**Goal:** Show the earliest genuine unlock for the first unavailable Graphs or Dynamic Programming missions and connect the player to the current Town Center requirements.

**Design:** Reuse the same age and predecessor check as ordinary challenge unlocks. Number of Islands can open at Age II after 3Sum. Dynamic Programming starts at Age III. Never present a locked mission as launchable. Open the existing Town Center dialog rather than inventing a second readiness display; navigation must not advance an age or change a mission, draft or rewards.

- [x] Reproduce the old generic message without an action on a short phone; model test fails because Learn cannot describe the real first unlock.
- [ ] Verify actual age/prerequisite rules including live choices when unlocked and the assisted starter exception.
- [ ] Verify 44px navigation, different current readiness gates, protected job and draft preservation on 320×390 and 390×500.
- [ ] Run the full repository suite and exact hosted acceptance before integration.

### Inherited release check: cold City layout

Both a Pages run and the first hosted run of this change lost an early Find tap after a real Park solve. On the old packaged app at 320×390, the cold Ionic stage occupied a full 390px starting below its inline header, and the unhydrated tab bar began past the viewport. The same page snapped to a 287px map above the footer once the web components finished loading. The original Park receipt persisted; the tap had not selected it.

Reserve the mobile City header/content/footer geometry before the web components load. Keep the actual receipt and reward checks unchanged. In a controlled rerun, hold only the Ionic module across cold reload, assert the first action is above the tabs, tap the existing 44px shortcut before releasing the module, then verify the same receipt after hydration. Keep the ordinary City and Learn routes in validation.
