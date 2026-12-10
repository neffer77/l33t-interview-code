# Keep Run and Check in reach

**Goal:** At a short phone viewport, a player can run/check without scrolling past a tall editor or every code tile.

**Change:** Keep a single primary row containing the existing buttons: Run tests/Submit mission above typed code, and Run examples/Check solution above the assembly workspace. Keep the row inside the existing scroll owner, with a sticky top position only on narrow screens. Keep result announcements and every judge, reward, disabled and draft path intact. Do not claim native keyboard behavior from viewport emulation.

**Check:** Reproduce a focused typed editor and Assemble at 390×500 without scrolling; verify that each real control is addressable and hit-tests inside the view. Check the rows after moving the workspace underneath, and at 390×844. Actually run Python and check an assembled solution with the touch UI. Verify no duplicate controls, and disabled actions stay disabled before pieces are ready.
