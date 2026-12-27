# City jobs first implementation plan

**Goal:** Make the map itself the obvious way to earn and plan the next City job, without mandatory routing or building/problem coupling. #524, follow-up #434/#271.
**Architecture:** Existing InterviewCityCampaign model supplies needs and exact identities. Change only its UI: visible City jobs/Resume job action, receipts and job list before optional Interview campaign progress details; active matching job first. Preserve the current controls on unchanged displayed content, not duplicate state. All actions keep original model start and return guards.
- [x] Add render fixture to existing R13 unit suite (no app state mutation): City jobs and active Resume job label, active exact need first, no rewrite of identical job list, changed jobs update. Watch fail.
- [x] Implement UI and 44px buttons; each real job still invokes the same key and the model rechecks it. Readiness details remain expandable and honest with exact progress.
- [x] Update actual campaign acceptance text selector intentionally; assert first job on short phone, details secondary, unchanged render leaves its real button attached, actual touch launches valid problem, original draft and service receipt/road route retained. No seed or changed model.
- [ ] Run full local validation, then exact hosted browser gates. No claim of learning transfer or native phone testing.

Local red: old label Campaign 22%. Green: actual UI render fixture verifies City jobs/Resume job, exact active first, unchanged row identity via no write; full 93/R9/10/12 JS/Python and 223-file build passed. Actual 390×500 and 320×390 fixture uses real earned city and trusted touch; hosted pending. Offline Chromium executable was missing on this computer before fixture launch; no local visual claim.

Hosted diagnostic: 390×500 passed every criterion. At 320×390 the stable 44px job button was intercepted by the body-level paid Housing receipt's actions, and the panel started 9.6px above the clipped map host. Hide that receipt while the player explicitly opens City jobs and restore it on Done. Constrain City jobs to the actual host height. Preserve every original hit assertion and verify the short-phone Done button, restored receipt, reopened job, real touch and reward flow.
