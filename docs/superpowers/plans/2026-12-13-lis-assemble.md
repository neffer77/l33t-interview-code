# Longest Increasing Subsequence Assemble Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans and test-driven development. Steps use checkbox syntax.

**Goal:** Play the existing Longest Increasing Subsequence city job on a short phone without typing every line.

**Architecture:** Register one touch board for the existing Phase 4 `lis` / `length_of_lis` challenge. Keep its Learn route, judge, case bank, unlock, rewards, and separate non-paying Practice Library unchanged.

**Tech Stack:** Codeopolis vanilla JS, Python 3, Pyodide, Playwright Chromium.

**Spec:** [Same-mission Assemble on every challenge, #276](https://github.com/neffer77/l33t-interview-code/issues/276).

## Global constraints
- Use the existing Dynamic Programming mission; no duplicate registration.
- Teach `bisect_left`, append when the array of tails grows, otherwise replace the first tail that is at least the new value. Tails are candidate endpoints by length, not necessarily a subsequence.
- Test the original visible cases, the all-equal and empty hidden cases, order sensitivity, one payout and retention of both drafts. No economic or unlock changes.

## Review focus
- Equal values must not grow the answer; `bisect_right` is deliberately wrong for strictly increasing subsequences.
- Replacing a high tail with a lower one can enable a later extension. Do not confuse the length with ordering values or count distinct values.
- An empty array has length zero; negative values are valid.
- The same Code job remains active when switching between typing and Assemble, and replay never pays again.
- Reachability and persistence must hold at 320×390 with real touch and the Python judge.

## Implement and verify

- [x] In `tests/same-mission-assemble.mjs`, pin the canonical registry route, build Python with the real board, run original cases and independent subsequence enumeration. Confirm red without the board.
- [x] In `src/curriculum/phone-practice.js`, add seven pieces: import, setup, loop, find, append, replace, return. Confirm green and exact registry coverage.
- [x] In `scripts/advanced-assemble-acceptance.py`, verify the visible typed pass and existing duplicate hidden failure, then assemble, submit, replay and reload both drafts. Run the preceding Unique Paths probe too.
- [x] Run the 84 regression suites, R9/R10, ten Build Log checks, tracked syntax, 143 asset links and 228-file production audit.
- [ ] Validate the exact ordered PR merge and wait for preceding public deployment before squashing.
