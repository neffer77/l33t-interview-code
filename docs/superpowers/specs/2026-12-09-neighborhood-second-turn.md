# Neighborhood second turn

**Goal:** Show what the starter decision did, then give the player a reason to take one more turn without forcing it. After a real first solve and a paid starter placement, the same map surfaces one optional job tied to that actual plot.

- A Housing Block is presented as new room for neighbors. A Recovery Park is presented as a green place to gather. Give each a different accent and outline the exact placed plot. Keep the existing structure sprites, housing and happiness rules; do not silently rebalance the economy.
- Both routes offer the next legitimate scored mission, Valid Parentheses. A small neighborhood-specific framing makes the map context clear without implying a different algorithm or giving away the solution. Do not bypass curriculum unlocks or start anything automatically. A save/refresh must keep the offer; solving it removes the offer without granting any extra reward.
- No new permanent map mode, score, save schema, notifications, layout system, or atlas. Missing or demolished plots must not leave a stale offer. Do not show starter prompts in established cities or the seeded UI smoke path. Keep the tap-target accessible and do not cover the build flow while placing.
- Prove the path follows a real wrong/correct first submission, paid placement, a visible job, and a real second attempt. The automated check does not show that real players *choose* another turn, or that they can write unaided code days later.

**Approaches considered:** reuse the existing first-build city prompt and draw one isometric plot highlight (chosen); launch an intrusive second-job modal (works against voluntary continuation); build a general-purpose quest/map system now (too broad for proving the second turn). Reserve art and deeper simulation changes for a succeeding slice if uncoached play makes the need clear.
