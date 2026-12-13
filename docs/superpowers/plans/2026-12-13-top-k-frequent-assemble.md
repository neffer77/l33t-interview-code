# Top K Frequent Elements Assemble Implementation Plan

**Goal:** Let players count the whole input and keep the k most frequent distinct values in the real Code mission using Python pieces.

**Approach:** Count with `collections.Counter`; push `(count, value)` pairs into a bounded min-heap, evict the smallest when over k, and return the values in any order. Keep the original unlock and reward behavior. First validate that the worker and Code UI accept valid answers in the opposite order. The original registry declares an unused comparator; if confirmed, make this mission use the existing unordered comparator, not a new permissive judge.

- [x] Run red coverage for the actual worker harness and same-ID board. Reproduce the Code UI rejecting an independently correct reversed list before fixing it.
- [x] Correct the canonical comparator if needed and add editable pieces. Preserve original cases and add one unambiguous late-frequency case that a counted-prefix shortcut misses. Check the actual assembled Python against an independent count/rank oracle.
- [x] At 320×390, run an independent session that solves the typed mission with correct reversed output. On a fresh save, the truncated-count shortcut must pass examples and fail one hidden test; phone pieces must grant exactly one ordinary assisted city reward. Replays and reload must preserve saved drafts.
- [ ] Keep full hosted validation, exact ordered candidate and previous runtime public check before merging. Verify the deployed build separately before logging or announcing it.

The actual worker returned [2, 1] against [1, 2] but marked it wrong with the original declaration. The 320×390 Code UI reproduced the false rejection. The canonical mission now opts into the existing unordered comparator, which still rejects duplicates, missing entries, and wrong values. The real assembled code passed 52,084 independent unambiguous rank checks.
