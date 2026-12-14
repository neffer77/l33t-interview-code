# Valid Palindrome Assemble

**Goal:** In the existing Learn → Foundations Mix Code mission, tap seven Python pieces on a short phone rather than type every branch. The usual first assisted Materials reward stays tied to the real judge.

1. Add failing tests for the missing board, preserved canonical mission, and the shortcut that skips digits. Keep both visible cases and the whitespace-only hidden case. Add `"0P" → False` so using `.isalpha()` instead of `.isalnum()` has a real consequence.
2. Build a two-pointer board, skipping non-alphanumeric characters with `.isalnum()` and comparing the remaining characters using `.lower()`. Only advance inward after a match. Use the same function signature, unlock, resource mapping and saved draft system.
3. Compare the rendered Python with an independent normalized-sequence oracle (66,430 strings). On the real 320×390 touch route, show the Materials brief, reject the example-passing typed shortcut, accept the assembled code with only one assisted payout, and keep both drafts after reload.
4. Preserve the Find Minimum board and Research label, existing City origin checks and Library/Code separation. Keep changes and evidence in [same-mission coverage #276](https://github.com/neffer77/l33t-interview-code/issues/276).

## Hosted focus regression

Attempt 1 stopped at the existing Think first return-focus check. A Python-readiness render can replace the whole Code card just after Back focused its Think first entry. A deterministic phone test returns from the mixed round, invokes the same card redraw, checks the old element was removed, and requires the replacement entry to own focus. It also changes the active mission to confirm focus is not transferred to its entry. Restore only the previously focused entry on a visible redraw of the same mission, without scrolling. Do not disable the original focus check.
