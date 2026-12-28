# Rebalance real browser shards (#586)

Two successful normal runs show shifting bottlenecks. Test-step wall time, seconds, from actual job logs between successive command groups (not total run latency):

| Run | A | B | C | D | E | F | A ordinary Assemble | E Learn named/regular |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 52190129787 | 1261 | 793 | 1031 | 897 | 973 | 764 | 998 | 169 |
| 52193015333 | 873 | 815 | 1025 | 829 | 1280 | 1048 | 688 | 228 |

Move the entire five-command Learn route from E to B verbatim; split ordinary Assemble 3:1 between A and D, choosing every fourth board for D, preserving default manual all-case route and exactly one extra 390x500 min-subarray run. Library route stays B. All individual cases create fresh browser contexts with actual judge and prerequisites. Modelled critical span based on those two samples and quarter of advanced runtime: roughly 9–18% lower, not a measured new hosted result. Actual hosted validation must establish speed/compatibility.

Before/after workflow route inventory: 59 to 60 step names (one split), zero removed; only two original route entries change (one owner, one partition flag). Six shard receipts, artifact namespaces, scripts, aggregate and required protected public gates unchanged. Tests red on missing partition/ownership, green exact disjoint coverage of all board/viewport pairs, default full route, library exclusivity, and strict aggregate checks. No timeout weakening, no feature tally.
