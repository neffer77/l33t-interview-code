# Map-first mobile header shortcut

**Goal:** Make the City map unmistakably home while preserving direct Code navigation (#534).

**Design:** City header shows code icon + Code (same current challenge). Other Ionic views show home icon + City, using the existing shell route/lifecycle. Dedicated workspace Code shortcuts remain unchanged. Header updates on actual data-view mutations, including resumed saves; no change to default routing, drafts, reward or map state. No separate header row or overlay.

- [x] Red: actual home-nav script boundary returns the correct destination, updates existing header without replacing the control, routes City and Code on each actual current view.
- [x] Green: contextual header with minimum 44px tap target; existing shell navigation and compatibility export retained.
- [x] Extend both phone widths real startup path: partial draft, City / Code header round-trip, Learn → City, same first goal and no judged reward; footer and explicit Code link remain.
- [ ] Local full and exact hosted/protected gates, no independent earned learning claim.

DOM-boundary fixture exercised actual label/icon and header destination handlers; red absent contextual navigation, green City/Code and other tabs through existing route. Browser actual route extended; hosted evidence pending.
