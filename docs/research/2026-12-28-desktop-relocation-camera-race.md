# Protected release: desktop relocation destination diagnostic

Protected Pages validation 52327077509 shard D (job 161836454708) passed the
real 390×500 and 320×390 touch moves. At 1280×800, the planned mouse tap at
(649,252) represented plot (2,2); after reload the same Level 3 specialized
Park appeared at (4,4) with identity and rewards preserved. The existing
diagnostics sampled only after reload and discarded the actual pointer trace.

A source-level test reproduces a separate deterministic hazard in
`Phase44MobileCamera.scheduleResponsiveFit`: a queued resize fit can execute
after the player starts moving a paid building, recentering and zooming the
desktop scene under the pointer. Before the guard the test observes
[zoom,scrollX,scrollY] change from [1.2,-140,-70] to [2.15,-468,-284.5].
This is demonstrable and undesirable regardless of whether it caused the
specific hosted failure. The original failure's exact race remains unproven.

Evaluate the placement tool when the delayed fit fires; keep normal bounds
clamping without automatic reframing during building placement/relocation.
Explicit user camera controls are unchanged; post-placement desktop fit
still runs. The existing real desktop route now records trusted DOM and Phaser
input and accepted placement receipt both before and after the click,
before reload erases evidence, and asserts exact aimed destination both
immediately and after cold reload. No retries, synthetic placement, or weakened
save assertions.
