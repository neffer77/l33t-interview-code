# Coin Change: same-mission phone Assemble

**Goal:** Let a player solve the real Coin Change Code mission by tapping Python pieces and learn why greedy choice can miss the fewest coins.

**Approach:** Use the original `app.js` mission and ordinary Code-only tile path. A bottom-up array starts at zero; each possible last coin reads a smaller amount. Use one more than the amount as the unreachable sentinel (positive denominations mean a reachable amount uses at most that many coins). This makes both the base case and impossible result explicit without a new editor.

- [x] Fail the loaded-registry contract first. Preserve the original judge examples, ordinary unlock, rewards, typed draft and separate Practice Library.
- [x] Add nine readable touch pieces and retain the original cases. Test `[1,3,4], 6 → 2` (largest-first takes three coins), mixed denominations with no exact sum, amount zero and repeated coins. Check actual generated Python against a shortest-path oracle.
- [x] Exercise the real Learn → Code → Assemble route at 320×390 with 44px tile taps, examples-pass greedy hidden rejection, one ordinary assisted reward (distinct from any independently completed learning objective), no replay reward and both drafts after reload.
- [ ] Run complete local and hosted checks before merging the exact candidate. Verify the public build separately and record release evidence. A phone-sized Chromium test is not native-device or learning-transfer evidence.

Local browser evidence: the DP objective bonus is separate from the one Code payout; the acceptance test reconciles the real objective completion and refund before checking the exact balance, and replay cannot pay again. No economy code changed.
