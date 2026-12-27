# Later Town Center progress
**Goal:** Make Age III–VI progress visible, even after a requirement is met (#542).
**Architecture:** Derive all rows from the existing readiness snapshot; render a compact card in the existing Town Center dialog. Keep Age II's special card and practice slots, current previews, gate and terminal message. No new score, reward, job, or progression rules.
- [x] Red: test actual later-age snapshot rows, complete/surplus and named district thresholds; rows must correspond exactly to the existing missing set and never mutate snapshot.
- [x] Green: expose read-only laterProgress(status), map actual mastery counts and district maturity to compact rows with stable ids. Render actual count and clamped progress value. Maintain requirement-complete indication and existing advance control.
- [x] Extend existing real Town Center routes for Age III/IV locked/ready/cold, exact row counts, displayed labels and progress bars, unchanged rewards; preserve preview and real gated transition.
- [ ] Full regression/syntax/deployment, exact hosted and protected gate before release.
