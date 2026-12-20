# Opt-in City-first start

Part of #434. A mobile link with `?start=city` opens the real City tab without changing normal startup or the save. Existing remembered tabs take priority; the preview URL is retired when the player intentionally leaves the initial City view. No desktop startup change, new rewards, or forced coding. Existing startup and renderer recovery stay in charge.

1. Add a first-shell startup probe for the preview and confirm the exact prior build lands on Code instead. Verify welcome, actual first action and normal exit to Code; preserve a draft on reload and keep normal and desktop startup tests.
2. Route only the explicit mobile opt-in through the existing tab model before the Ionic shell builds. Keep saved tabs and ordinary navigation authoritative.
3. Exercise the same supply, judged Two Sum, funded House/Park, City resume and next-job routes from the preview URL. Use normal Pages and prove both first-play route and safe return before considering a later default change.
