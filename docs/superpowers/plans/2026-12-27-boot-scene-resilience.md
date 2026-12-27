# Bounded, recoverable City scene startup (#548)

**Goal:** A legitimately slow map must not be discarded after five seconds, and a genuinely failed renderer must not leave a hidden duplicate game on the page.
**Evidence:** Exact protected job 161185799097 confirms core boot ready, Phaser available, then runtime scene initialization timed out after 5000ms and orphan host remained. Existing scene readiness tests preserve actual inputs and error recovery.
**Design:** Distinguish runtime fetch (30s existing) from scene preload/create (20s). Poll the real scene readiness (not a fake or delay success), cancel the poll/timer on settle, and record stage events. Track pending game and host before scene readiness, fail through existing fallback and destroy/remove both on failure; guard concurrent start. Existing ready C.phaserCity behavior and mobile reload UI stay unchanged.
- [x] Red: test real waitForCityScene with controlled time, scene becomes ready at 6500ms instead of old 5000ms; never-ready fails bounded; pending start cleanup and single host on duplicate invocation.
- [x] Green: implement start guard, explicit pending renderer ownership + cleanup, bounded real scene wait; no changes to gameplay, renderer backend or input.
- [x] Browser assertions prepared: hold actual city.png sprite atlas request past old deadline on default City phone after real welcome, verify pending one host/no failure/legacy flash, release and confirm actual first City action and no duplicate host; existing abort/reload and ordinary startup routes remain unchanged.
- [ ] Full local regression/R9/10/12/syntax/223-site and normal/protected checks. Do not claim native iPhone or independent learning evidence.
