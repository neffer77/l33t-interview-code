# Longest Repeating Character Replacement Assemble Implementation Plan

> Follow the project’s test-first workflow and verify the real phone route before merging.

**Goal:** Make the existing Age III sliding-window job playable by touch without changing rewards or unlocks.

**Architecture:** Keep the Phase 4 mission and the shared Assemble runner. Register one board under the existing mission ID. The assembled Python keeps dictionary counts for the window and the highest count observed so far as a bound for maximizing length, not the exact current maximum.

**Files:** phase4.js (prompt, hint and a new hidden case); src/curriculum/phone-practice.js (board); tests/same-mission-assemble.mjs (assembled Python and independent oracle); scripts/advanced-assemble-acceptance.py (real touch route).

- [x] Write a failing dedicated board test before changing behavior.
- [x] Keep the original test cases; add ("AABBB", 1) → 4, where dropping the first A permits ABBB but a prefix-only implementation stops at 3.
- [x] Add eight Python pieces: set up, scan, count, remember the highest count, check the budget, drop the left character, record the best, return.
- [x] Check all 13,120 short strings and budgets against an independent brute-force substring oracle.
- [x] Verify the actual 320×390 Learn route, including an unchanged Age II gate, minimum 44px controls, rejection without payout, one Materials reward, free replay and two separate drafts. Recheck Container With Most Water and run full regression gates.
