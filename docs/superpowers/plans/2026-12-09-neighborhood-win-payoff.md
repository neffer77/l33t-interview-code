# Return the second win to the neighborhood

**Goal:** When a player takes and passes the job from the map, give that player a one-tap path back to the exact affected starter plot and show a visible acknowledgement of the work.

**Approaches:** Use the existing real reward card and existing map selection/camera (chosen). Automatic redirection would rush past the learning feedback. A reward currency or new progression bar would obscure whether the player can see the story consequence.

**Scope:** Existing first earned house/park and the optional normally scored Valid Parentheses job only. Respect normal scoring, draft and save behavior. Remember only which existing plot started the job. No new reward, atlas, forced navigation, regrading or claim of transfer. Stale sites or ordinary solves keep the normal reward behavior.

## Implementation and test

1. Extend the genuine touch probe: an actual local job is launched from the placed building; a wrong submission does not complete it; a first correct submission shows one Back to your block action. After tapping it, require the original tile selected on the City view and the house/park-specific acknowledgement visible. Start by observing the test fail for the missing action.
2. Complete the origin gate in the existing manual construction controller and reuse the standard reward card in game-ui. Revalidate the originally placed building on return. Let the existing map and camera show the site; use the existing game acknowledgement, not another menu.
3. Add state regressions for wrong IDs, replays, ordinary solves, and missing sites. Run the staged Chromium/Pyodide journey for both branches and the Node suites before merge. Results demonstrate behavior, not interview transfer or voluntary replay.
