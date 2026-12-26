# City migration clarity

Goal: explain why residents are headed toward a much lower or higher target even when Housing and Workforce cards are green. Based on real run32 (46→26→22→1 during a crisis, capacity52).

Model facts: migration moves by one resident per 3 accumulated simulation seconds (possibly batched), toward floor(min(building housing, non-housing jobs or 25% of building housing when no jobs) × desirability); desirability combines modeled happiness, road coverage and power coverage. Service housing includes 20 base places not used by this target. Workforce capacity has a 12-worker floor even if actual resident count is lower. Crisis/operations modify profile values, not a separate migration penalty. No economy rebalance or unsupported offline-rate claim.

- [ ] Red model tests: exact factors recreate existing target, zero-job housing fallback, no direct crisis attribution, actual direction/gap vs delta, floor contribution; reading model doesn't change population or economy.
- [ ] Red actual earned City Services route: no migration section; then verify UI on 390×500, 320×390 and desktop, current resident/target/capacity/jobs/coverage, stable action during live tick, cold reopen. Preserve road locator and housing review.
- [ ] Green: expose only real inputs from canonical population summary, add a compact noninteractive migration card refreshed in place; handle unavailable model without guessing, show floor contribution and distinguish service capacity from migration housing. No new timers or saved data.
- [ ] Full regression/R9/Build Log fixtures, syntax/assets, exact clean package. Backfill independent #487 Dec26 S/1; no unverified #488 tally. Protected and independent prior release gate before merge.
