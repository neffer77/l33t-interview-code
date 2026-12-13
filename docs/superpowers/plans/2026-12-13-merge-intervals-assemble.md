# Merge Intervals Assemble Implementation Plan

> **For agentic workers:** Use a test-first sequence and keep the release proof with issue #276. This plan covers one existing Code mission, not a new practice mode.

**Player outcome:** On a phone, open Merge Intervals from Learn → Arrays & Windows and solve that same challenge by arranging real Python. The first full pass grants the usual assisted reward; a practice replay does not pay. The typed editor remains independent.

1. Add a red registry/real-Python test in `tests/same-mission-assemble.mjs`. Check the actual index load order: the challenge pack registers first; the Phase 4 playlist still points to the same ID; Code and Assemble resolve the first match. Keep the existing cost/reward, prompt, prerequisites, public tests and all hidden tests. Add a nested hidden case `[[1,10],[2,3],[7,8]] → [[1,10]]` to the first, canonical definition.
2. Add six editable tiles in `src/curriculum/phone-practice.js`: make the list, sort as you scan, start a new group if disjoint, retain the farthest end, write the merged end, and return the list. Store the new end first as a plausible wrong order: it passes the two public examples but shrinks the nested group. Correcting the order passes the normal judge. No runtime submission, library, reward or navigation changes.
3. Extend `scripts/advanced-assemble-acceptance.py` and the named hosted browser step. At 320×390, pick the real unlocked mission by touch. Measure a live 44px tile and tap; run the examples, fail the nested case, reorder one piece, earn one real assisted reward, retry, then reload and compare drafts. Use a separately computed union oracle in the JS-driven Python test; keep existing phone, neighborhood, Library, and public checks.
4. Run the relevant red/green checks, 84-suite/R9/R10 regression and clean production build. Publish only this owned branch; require exact hosted and preceding Pages verification before merging. Schedule the next actual build before a separate exact deployment check; update the Build Log after public proof.

Design choice: reuse the existing tile editor and real judge rather than introducing a bespoke choice UI or a separate practice problem. The two tiles that update the right edge are independently movable, so a shortcut can be understood through feedback rather than rejected by tile order.
