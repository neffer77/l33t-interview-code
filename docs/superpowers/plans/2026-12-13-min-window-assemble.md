# Minimum Window Substring Assemble Implementation Plan

**Goal:** Make the existing Hard Age III mission playable by touch and teach why presence is not enough when the target repeats a letter.

**Architecture:** Use the original mission and shared Assemble judge. Maintain separate target and window dictionaries. A distinct requirement becomes met exactly at its target count; removing a copy at that threshold makes it unmet. Track the best indices before shrinking, and slice once at the end.

**Files:** phase4.js (a multiplicity-sensitive hidden case and clearer wording); src/curriculum/phone-practice.js (eleven touch pieces); tests/same-mission-assemble.mjs (compiled tile Python and independent multiset oracle); scripts/advanced-assemble-acceptance.py (real phone path).

- [x] Add a failing test for the missing same-mission board before implementation.
- [x] Preserve the problem ID, Age III gate, original cases, normal Materials reward, and separate draft. Add ("ABBCBA", "AABC") → "ABBCBA"; both As are necessary.
- [x] Add an empty-target guard, need/have dictionaries, met-count transitions, valid-window shrink, best indices, and final slice.
- [x] Check 43,720 independent multiset cases, including empty targets, repeated letters, no solution, and earliest ties.
- [x] Verify the 320×390 Learn route with 44px tap targets, exact hidden rejection without payout, one real Materials reward, replay and distinct drafts after reload. Recheck Character Replacement and the full local gates.

**Reward check:** The first run caught a test-fixture assumption. The shared judge gives 100 XP for Hard and the extra 50 only for Medium. The real play test pins the existing 100 XP and ordinary Materials payout; no reward code changed.
