# Number of Islands alternate BFS practice

Goal: help players translate an already-familiar DFS into a FIFO queue implementation on a phone without claiming independent mastery.

Architecture: keep the existing DFS guard drill as-is. Use another optional current-job operation drill sharing the existing reveal, trace, retry and cold-session route. No quiz rewards or draft writes. Prior choice exposure remains coached for this problem; explain that on the real submission instead of silently implying new coaching this attempt.

- [ ] Red model: BFS operations missing; executable correct snippets must initialize and mark the seed, dequeue from the front, check bounds and water/seen, mark before enqueue and explain why work is linear in cells. Exercise a 2x2 convergence trace and verify each cell enters the queue once.
- [ ] Red browser on 320x390, 390x500 and desktop: find optional BFS directly after current-job recall; no choices before reveal; incorrect enqueue timing trace and retry after cold reload; preserve both drafts and zero quiz rewards; real Python 7/7 receives one coached reward.
- [ ] Green: extend the approach model and existing operations renderer; teach explicit complexity reasoning for this challenge only (constant number of visits per cell and four edges, seen/queue or recursion worst-case grid-size space; no inference that arbitrary submitted code meets it).
- [ ] Preserve existing DFS and other operations tests; full regression, R9, Build Log fixtures, clean package, syntax/assets. Backfill only independently verified #486. Hosted validation and exact preceding public gate before merge.
