# Codeopolis Build Log

What changed for players, by the day it went live. Newest first. Each shipped entry records what the player saw before and after, the PR, and a screenshot or short demo when it exists. Structure adapted from the [Eigenrealm Build Log](https://claude.ai/artifact/9in8Cwo1P7m9LqniPCSECz); Codeopolis notes and evidence live here so collaborators can work from the same record.

## Feature tally

Dates are Pacific, based on **verified deployment**, not commit or merge date. S = 1 (player-facing polish), M = 2 (working mechanic), L = 3 (new mode or screen). Research, tests, CI, and cleanup are **upkeep** and do not count. Drafts and unverified deployments stay out of the totals. Tallies describe what shipped; player experience and learning outcomes are measured separately.

| Day (Pacific) | Verified shipped features | Weighted | Notes |
| --- | ---: | ---: | --- |
| December 26, 2026 | 9 | 9 | City Services guides actual powered-road connections without blocking construction; Balanced Recall answer positions; Recall Drill explanations stay visible until Next; City Services shows measured crisis recovery and remaining road needs; Interview Day practice targets the measured skill with scored retries; Earn Age I advancement through genuinely judged new coding challenges; City Services explains population migration and workforce floor; Number of Islands also teaches queue-based traversal; 3Sum Think first teaches its actual pointer operations. |
| December 25, 2026 | 8 | 8 | Interview Day completes reasoning, design and behavioral rounds; Housing capacity quotes actual service impact without phantom residents; Discovery and rewards show one readable celebration at a time; Wind Farm returns to its exact research or build card with the short-phone inspector accessible; Catalog practice opens the exact eligible coding job and keeps crisis drafts separate; City Services explains demand and locates disconnected buildings; Hash Market explains ordinary Research and Concept Tech requirements; paid nonstarter buildings can be cancelled and placed later without a second charge on short phones. |
| December 24, 2026 | 5 | 5 | Interview Day continues directly after a coding win; Skill Graph records independent accepted coding evidence; crisis responses open the correct job and stop charging at minimum severity; upgraded buildings keep their identity, jobs and progress when moved, cancelled or reloaded; timed mock explains assisted scoring and keeps the original typed draft. |
| December 22, 2026 | 1 | 1 | Campaign coding rewards no longer imply a road has been built; original plot stays selected and the player connects it. |
| December 21, 2026 | 6 | 6 | Adaptive Coach lets you choose regular practice or the matching city job; timed mocks show the actual eligible question count; Open Recovery Park upgrade details from the quote; desktop placement Cancel stays clear of camera controls; First accepted code says Mission Solved and replay says Review Complete; find the next-day stack and queue review directly in Think first. |
| December 20, 2026 | 8 | 8 | One retry for a missed Python stack operation; City-first preview shows loading and recovery; paid starter Build keeps keyboard focus; try the City-first preview without changing the default; Start the first road from the Housing Block receipt; Roads can find the first Housing Block again; Resume a paid first building straight from City; Start building stays reachable on short phones while City loads. |
| December 19, 2026 | 8 | 8 | First-road guidance for the Housing Block; Wind Farm links eligible Materials jobs; start earning first-building supplies directly from City; short-phone Housing receipt no longer covers Build; next-day stack and queue practice; Recovery Park quotes the upgrade’s Happiness before spending; Wind Farm separates the Materials goal from Research and placement readiness; phones open the real Code tab without flashing the old dashboard. |
| December 18, 2026 | 13 | 13 | Mixed review teaches stack versus queue output; Park shows its upgrade price on the first tap; City reopens after first confirmed placement; Wind Farm shows actual Materials progress; Housing Block and Recovery Park offer distinct next moves; paid Houses and Parks can be placed from Code without losing either draft; Wind Farm names the Materials job; Valid Parentheses predicts an unmatched opener; paid starter buildings can be placed later; newly powered Campaign plots show a one-time confirmation; Wind Farm points to the exact research prerequisite; Campaign plots explain how to connect power; a slow map no longer skips the home-or-park choice after Two Sum. |
| December 17, 2026 | 12 | 12 | New road connections show on the exact building; Campaign rewards return to the exact original plot; starter buildings preview their neighborhood jobs; Campaign separates Python credit from roads and power; Learn separates depot jobs from regular Stock and keeps typing steady as Python loads; Number of Islands gains hands-on Python guard practice; Learn explains locked playlists and keeps starter City tappable; regular practice stays separate from city jobs; Town Center points to the next requirement; the City job banner stays steady; Campaign opens the matching challenge. |
| December 16, 2026 | 13 | 13 | Find my last job, clearer Two Sum dictionary retry, Town Center progress receipts, clue-first Two Pointers retry, reopenable City stack lesson, Age III wayfinders, optional Two Pointers prediction, same-board Assemble tap preference, empty-stack explanation, clearer new-pattern bonus, live Recall accuracy and pair-search examples, and first-building unlock after desktop Assemble. |
| December 15, 2026 | 21 | 21 | Starter and neighborhood improvements, clearer solve receipts, reachable Road planner controls, dictionary, set, queue, and recursion practice, persistent Python feedback, steadier road painting with clearer city limits, optional one-tap code pieces, a persistent starter supplies receipt, and Undo across coding modes. |
| December 14, 2026 | 21 | 30 | Same-mission Assemble coverage, clearer rewards, carrying Assemble drafts into Python, and Build catalog focus and motion. |
| December 13, 2026 | 22 | 44 | Same-mission Assemble for 3Sum, Daily Temperatures, three former library boards, Merge Intervals, Product of Array Except Self, Meeting Rooms, Number of Islands, Coin Change, Longest Substring, Kth Largest Element, Top K Frequent Elements, Course Schedule, Rotting Oranges, Word Search, House Robber, Decode Ways, Unique Paths, Longest Increasing Subsequence, Partition Equal Subset Sum, Jump Game with a phone approach-menu fix, Group Anagrams, Search in Rotated Sorted Array, and Container With Most Water. |
| December 12, 2026 | 26 | 29 | Short-phone Python and recall, first-building feedback, neighborhood upgrades and return, four Level 3 landmarks, Town Center jobs and progress, and the Age II streetscape. |
| December 11, 2026 | 26 | 28 | Phone bracket shortcuts and stack recall, City controls and map markers, starter and Build art previews, scratch practice and draft resume, four Tier I landmarks, and a Home Screen icon. |
| December 10, 2026 | 6 | 11 | Same-mission Assemble, reachable phone controls, a Two Sum logic drill, approach questions, think-first scenarios, and delayed unaided Python. |
| December 9, 2026 | 4 | 8 | Tap-first Python editor, first earned building choice, an optional second job on the map, and its return-to-block payoff. Prior deployment history has not been backfilled. |

## December 26, 2026 · 9 shipped · 9 weighted

### S · City Services guides actual powered-road connections without blocking construction · PR #506

**Release:** [PR #504](https://github.com/neffer77/l33t-interview-code/pull/504) and its corrective [PR #506](https://github.com/neffer77/l33t-interview-code/pull/506) count as one feature, independently verified live at 1:35 p.m. Pacific on [Pages bf9ba2c](https://github.com/neffer77/l33t-interview-code/actions/runs/52008318819).

**Before:** Nominal power supply looked sufficient even when buildings had no generator connection, and an earned mentor note could cover Road controls.

**After:** City Services shows actual distributed power and names unpowered plots, links to the exact Wind Farm review or offers a voluntary manual road plan. Ambient mentor notes no longer interrupt construction; open them explicitly from Team notes. No automatic road placement or purchase.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/506#issuecomment-8103825747) used two genuinely earned Level 3 cities, reviewed a Wind Farm without spending, purchased one, manually connected it on 390×500 and 320×390, undid and reconnected, and verified cold persistence. A real delayed Maya note was saved exactly once and reopened without changing power. All protected checks and ten artifact IDs/digests passed. Browser interaction evidence, not native iPhone or human learning transfer.


### S · Recall Drill balances answer positions · PR #503

**Release:** [PR #503](https://github.com/neffer77/l33t-interview-code/pull/503) independently verified live at 11:12 a.m. Pacific on [Pages a128f7b](https://github.com/neffer77/l33t-interview-code/actions/runs/51991094423).

**Before:** Picking the first option without reasoning could score 9/10 on the previous Recall sequence.

**After:** Correct answers occupy varied positions, the same question retains its order through reload, and explanations and canonical scoring still apply. Quiz completion remains separate from independently judged Python mastery.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/503#issuecomment-8101080445) passed all nine fresh named-choice 320×390, 390×500 and 1280×800 cases after actual startup readiness; ten first-position guesses scored 2/10. Cold order was stable, no Python solve credit was issued, and all protected checks and artifact digests matched. This checks answer-position bias, not interview learning transfer.


### S · Recall Drill explanations stay visible until Next · PR #500

**Release:** [PR #500](https://github.com/neffer77/l33t-interview-code/pull/500) independently verified live at 10:37 a.m. Pacific on [Pages 055b327](https://github.com/neffer77/l33t-interview-code/actions/runs/51987699657).

**Before:** An explanation could disappear or advance when changing practice playlists or during a background Learn redraw, leaving the player without a chance to study the answer.

**After:** The exact pending explanation and Next control survive playlist selection, background refresh, navigation and cold reload. Only an explicit Next advances the question. Detached answer/Next controls cannot grade twice. The optional Python pointer prediction stays separate from actual judged Python mastery.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/500#issuecomment-8100397761) passed nine fresh named-choice 320×390, 390×500 and 1280×800 contexts, and a real natural 30-second Learn redraw replaced the playlist while retaining the same connected focused Next, explanation and one score. All protected jobs and ten artifact IDs/digests matched exact SHA/tree. This is browser interaction evidence, not human recall transfer. The separate intermittent desktop approach acceptance issue remains tracked.


### S · City Services shows measured crisis recovery and remaining road needs · PR #499

**Release:** [PR #499](https://github.com/neffer77/l33t-interview-code/pull/499) independently verified live at 9:17 a.m. Pacific on [Pages bf9ae8f](https://github.com/neffer77/l33t-interview-code/actions/runs/51977115882).

**Before:** Resolving a supply-chain crisis did not clearly show what the coding job fixed or distinguish its recovery from remaining city needs.

**After:** City Services names the accepted crisis problem, the actual removed severity penalty and affected buildings, and the remaining disconnected buildings. The receipt survives a cold reload and does not imply that coding automatically builds roads or resolves the underlying causes.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/499#issuecomment-8098784172) completed a genuinely earned fresh 390×500 city, natural Level 3 crisis, two paid mitigations to Level 1, cold Group Anagrams draft, an unrelated real judge ignored, and one precise resolution. The visible receipt removed a 28% penalty from three affected buildings while four still lacked road access, persisted at cold 320×390. All protected checks and ten artifact IDs/digests matched exact SHA/tree. Browser compatibility and simulated outcomes, not human learning transfer.


### S · Interview Day practice targets the measured skill with scored retries · PR #498

**Release:** [PR #498](https://github.com/neffer77/l33t-interview-code/pull/498) independently verified live at 8:42 a.m. Pacific on [Pages 1a3f5eb](https://github.com/neffer77/l33t-interview-code/actions/runs/51973376129).

**Before:** The lowest interview score could lead to a different problem, and an already strong score was presented as a repair deficit.

**After:** The practice plan selects the actual measured round, labels an unavailable problem's substitute as transfer, and distinguishes maintenance from repair. Technical explanations use a scoped two-turn rubric with a saved draft, feedback, and explicit retry. Only a newly accepted matching independent Python response completes the coding step; a fresh same-profile retest must meet both the company bar and the measured signal target.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/498#issuecomment-8098071148) completed a genuinely earned fresh 390×500 city, Nova Search Insert coding and separate Binary Search technical 93/100, scoped low attempt, cold draft, retry, real judged Binary Search and fresh Round 1/4; reasoning alone did not grant coding history or city rewards. All protected checks and ten artifact digests matched exact SHA/tree. A local formative rubric is not proof of actual interview transfer.


### S · Age I advancement through genuinely judged new coding challenges · PR #494

**Release:** [PR #494](https://github.com/neffer77/l33t-interview-code/pull/494) independently verified live at 7:41 a.m. Pacific on [Pages a1d4ea8](https://github.com/neffer77/l33t-interview-code/actions/runs/51966257453).

**Before:** The first four coding jobs left a player facing mastery and district requirements without a clear path to new practice. The Next Mission action could point at an irrelevant Era Boss.

**After:** Town Center directs players to genuinely new Group Anagrams and Search Insert Position practice for the existing Hash Map and Binary Search concepts, then Contains Duplicate for the actual remaining district gate. The player can explicitly advance to Age II, and Next Mission points to the true gate without implying assisted or repeated exposure is independent mastery.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/494#issuecomment-8096837334) passed fresh 390×500 and 320×390 Chromium touch routes: seven real independently judged problems, no reward or mastery from a failed attempt, two Practicing concepts and two districts, cold Town Center readiness, explicit advance and enter, then cold Longest Substring. All protected jobs and ten artifact digests matched exact SHA/tree. Browser compatibility evidence, not native iPhone or human retention.


### S · City Services explains population migration and the workforce floor · PR #489

**Release:** [PR #489](https://github.com/neffer77/l33t-interview-code/pull/489) independently verified live at 6:40 a.m. Pacific on [Pages 5874165](https://github.com/neffer77/l33t-interview-code/actions/runs/51958104167).

**Before:** Residents could fall despite available housing, and a green workforce meter did not explain why: the workforce minimum is distinct from people living in the city.

**After:** City Services shows the actual residents, modeled migration target and direction, building housing versus baseline capacity, jobs, road and powered coverage, modeled happiness/desirability, and the minimum workforce contribution. The player can connect named disconnected plots or review housing without automatic purchase or placement. The migration formula and timing are unchanged.

**Verification:** [Independent exact public acceptance](https://github.com/neffer77/l33t-interview-code/pull/489#issuecomment-8095603556) passed 390×500 and 320×390 road actions, Undo and cold reload, desktop 1280×800, and an actual extra paid House: unplaced capacity 33, constructed 46, single Materials and Trade debit preserved after cold restore. Public build-info matched before and after; first independent cold-renderer failure was followed by an unchanged full successful run. Six-shard browser CI maintenance is not another shipped gameplay feature.

### S · Number of Islands teaches alternate BFS operations · PR #488

**Release:** [PR #488](https://github.com/neffer77/l33t-interview-code/pull/488) independently verified live at 3:34 a.m. Pacific on [Pages 7d8b536](https://github.com/neffer77/l33t-interview-code/actions/runs/51929023619) (attempt 2).

**Before:** Think first taught the recursive DFS path but not queue-based traversal.

**After:** The current Islands job offers an optional five-step answer-first BFS practice: deque seed, FIFO removal, eligibility guards, marking before enqueue, and complexity. A missed step can be retried after reload; both code drafts persist. Only a genuine judged Python solution earns a coached reward.

**Verification:** [Independent exact public feature test](https://github.com/neffer77/l33t-interview-code/pull/488#issuecomment-8091960267) passed real Python 7/7 at 390×500, 320×390 and desktop, with no history, reward, unique solve or independent skill credit during quizzes. Real coached first solve earned one reward and no false independent evidence. Protected checks passed. The independent late-game QA used the repository's minimal test fixture after fresh actual player progression hit the separate [Age I gate issue #490](https://github.com/neffer77/l33t-interview-code/issues/490); no earned-city or native iPhone or learning-transfer claim.

### S · 3Sum Think first teaches actual pointer operations · PR #487

**Release:** [PR #487](https://github.com/neffer77/l33t-interview-code/pull/487) independently verified live at 1:34 a.m. Pacific on [Pages 5f17719](https://github.com/neffer77/l33t-interview-code/actions/runs/51918303183).

**Before:** The current 3Sum Think first opened unrelated mixed review; ordinary replays implied delayed spacing.

**After:** Job-specific practice predicts sorting and fixed index, pointer direction, and bounds-aware duplicate guards in Python. Mixed review is optional, and assisted exposure remains coached evidence.

**Verification:** [Independent public acceptance](https://github.com/neffer77/l33t-interview-code/pull/487#issuecomment-8089832154) used two copies of an actual seven-mission city and visible Learn selection at 390×500 and 320×390. Both drafts, cold retry, five predictions, no quiz reward, one real 6/6 coached replay (+4 Materials), unique solve and independent skill counts unchanged. Cold-only passive income was separated from quiz actions. All protected checks passed; browser emulation, not native iPhone or learning transfer.

## December 25, 2026 · 8 shipped · 8 weighted

### S · Interview Day completes real reasoning, design and behavioral rounds · PR #486

**Release:** [PR #486](https://github.com/neffer77/l33t-interview-code/pull/486) independently verified live at 11:46 p.m. Pacific on [Pages 0c084b4](https://github.com/neffer77/l33t-interview-code/actions/runs/51907072085).

**Before:** Technical Deep Dive evaluated responses but did not advance Interview Day; later rounds and the final scorecard could be inaccessible.

**After:** Round-specific real evaluations advance the day, cold resume restores draft and scorecard, and unrelated practice cannot advance an interview round.

**Verification:** [Independent public acceptance](https://github.com/neffer77/l33t-interview-code/pull/486#issuecomment-8087927383) passed 390×500 Vector with deferred starter and real reasoning, 1280×800 desktop resume, and 320×390 Nova with paid Park and real reasoning 57, design 100, behavioral 93, final 85/100 Below Bar due to reasoning floor, persisted scorecard and no duplicate reward. Protected browser 66/66 and deployed 12/12 passed; browser emulation, not native iPhone or learning transfer.


### S · Housing quotes capacity honestly and residents follow city services · PR #484

**Release:** [PR #484](https://github.com/neffer77/l33t-interview-code/pull/484) independently verified live at 9:59 p.m. Pacific on [Pages 97c2213](https://github.com/neffer77/l33t-interview-code/actions/runs/51885016871).

**Before:** Paid unplaced housing could inflate residents from the raw owned-building inventory on reload and worsen a housing shortage.

**After:** City Services quotes actual completed housing capacity and the net shortage; residents migrate through the simulation, and unplaced paid homes do not create residents or charge again.

**Verification:** [Independent public acceptance](https://github.com/neffer77/l33t-interview-code/pull/484#issuecomment-8086070161) passed real 390×500 and 320×390 road edits, Undo and reload, desktop service checks, and an actual additional House purchase/cancel/cold with residents 5 and capacity 33, exact +13 quote and constructed capacity 46, single resource debit. Protected attempt 2 66/66 browser and 12/12 deployed checks; browser emulation, not native iPhone or learning transfer.

### S · Discoveries and rewards show one clear celebration at a time · PR #481

**Release:** [PR #481](https://github.com/neffer77/l33t-interview-code/pull/481) independently verified live at 6:08 p.m. Pacific on [Pages 834c7ea](https://github.com/neffer77/l33t-interview-code/actions/runs/51869864601).

**Before:** New discoveries and reward summaries could overlap, hide actions or be hard to read.

**After:** Each real discovery and reward has readable contrast and a reachable phone action, returns cleanly to City and preserves reward integrity through reload.

**Verification:** [Independent public acceptance](https://github.com/neffer77/l33t-interview-code/pull/481#issuecomment-8082086929) passed actual +115 conventional Research/+5 City Research, two distinct readable overlays at 390×500, 320×390 and desktop, 44px actions, cold persistence and genuine coached Islands +20 City Research without lingering overlays or duplicate grants. Protected checks passed; browser emulation, not native iPhone or measured learning transfer.

### S · Return to the exact Wind Farm project after earning Materials · PR #480

**Release:** [PR #480](https://github.com/neffer77/l33t-interview-code/pull/480) with [corrective PR #482](https://github.com/neffer77/l33t-interview-code/pull/482), verified together at 4:18 p.m. Pacific on [Pages b62db97](https://github.com/neffer77/l33t-interview-code/actions/runs/51854158689). One feature; correction is not an extra tally.

**Before:** An unrelated bonus Park inspector could obscure the intended Wind Farm research action, and short-phone Close could be hidden beneath the dock during City remount.

**After:** Explicit project returns bring the right Wind Farm card forward; Research and Back are reachable, the exact earned Park Level 2 survives, and no materials or research are spent automatically. Ordinary inspector controls fit even before the hidden City renderer's resize callback.

**Verification:** [Independent public gameplay](https://github.com/neffer77/l33t-interview-code/pull/482#issuecomment-8079950268) passed all four real Wind routes at 320×390, 390×550 locked/ready, 390×500 normal motion and ordinary catalog/crisis routes at phone and desktop sizes. Real judge awarded +10 Materials for the job and +22 total-earned, no duplicate payout, cold/replay and separate crisis draft passed. All protected checks passed; browser emulation, not native iPhone or learning transfer.

### S · Catalog practice opens the exact eligible coding job · PR #478

**Release:** [PR #478](https://github.com/neffer77/l33t-interview-code/pull/478) independently verified live at 9:06 a.m. Pacific on [Pages e6398a7](https://github.com/neffer77/l33t-interview-code/actions/runs/51803284663).

**Before:** A construction project could offer a locked problem, open another problem, or compete with a pending crisis response.

**After:** City projects show actual editor-eligible jobs for the requested resource. The judged reward returns to the exact project, preserves ordinary and crisis drafts separately, explains remaining requirements, and never purchases the project automatically.

**Verification:** [Independent public gameplay](https://github.com/neffer77/l33t-interview-code/pull/478#issuecomment-8071864089) passed at 390×500, 320×390 and desktop: actual Valid Parentheses +12 Trade and Stock +5 Materials, matching catalog card, cold persistence and separate same-problem crisis response. Protected Pages and independent browser checks passed; no native iPhone or human learning-transfer claim.

### S · Understand service needs and locate disconnected buildings · PR #477

**Release:** [PR #477](https://github.com/neffer77/l33t-interview-code/pull/477) independently verified live at 5:25 a.m. Pacific on [Pages dbd986f](https://github.com/neffer77/l33t-interview-code/actions/runs/51780042147).

**Before:** Unlabeled service totals and a disconnected-building count left players guessing what capacity meant and where to lay their roads.

**After:** City Services names demand and capacity for power, workforce and housing. It identifies exact disconnected plots, offers a route to locate them and plan a manual road, and lets the player review Housing Block when capacity is short. No road or building is purchased automatically.

**Verification:** [Independent public gameplay](https://github.com/neffer77/l33t-interview-code/pull/477#issuecomment-8067424954) verified genuine judged Park Level 3 and House, actual 6/25 power, 3/36 workforce, 36/33 housing, two disconnected lots, no-spend quote, and real connect/erase/Undo/cold reload at 390×500, 320×390 keyboard and desktop. All protected Pages checks passed. Browser emulation is not native iPhone or human learning transfer.

### S · Hash Market research requirements are actionable · PR #476

**Release:** [PR #476](https://github.com/neffer77/l33t-interview-code/pull/476) independently verified live at 3:45 a.m. Pacific on [Pages 6b5458b](https://github.com/neffer77/l33t-interview-code/actions/runs/51765570234).

**Before:** The Hash Market quote did not show a usable path through both separate research gates.

**After:** The short-phone catalog shows ordinary City Research and Concept Tech separately, actual unmet requirements, and a full-size Review Indexed Data action. Research is explicit, the original card is preserved, and no building is purchased automatically.

**Verification:** [Independent public gameplay](https://github.com/neffer77/l33t-interview-code/pull/476#issuecomment-8065044493) confirmed actual 40/70 ordinary research purchases, honest concept count, both short phone layouts and genuine cold desktop. Protected startup and gameplay passed, with one independent desktop readiness race investigated; no native iPhone or learning-transfer claim.

### S · Cancel and resume paid nonstarter buildings · PR #468

**Release:** [PR #468](https://github.com/neffer77/l33t-interview-code/pull/468) was independently verified live at 1:47 a.m. Pacific on [Pages build 30e6ee7](https://github.com/neffer77/l33t-interview-code/actions/runs/51749151946), the runtime-identical startup acceptance correction from #474. The CI-only correction is uncounted upkeep.

**Before:** On short phones, the City action dock covered a paid Wind Farm's Cancel button; a player could be trapped in placement mode.

**After:** The separate placement strip keeps a 44px Cancel target above the dock. Paid inventory stays yours through cancellation and reload; returning later places the same building exactly once, with no duplicate charge.

**Verification:** [Actual independent public gameplay](https://github.com/neffer77/l33t-interview-code/pull/468#issuecomment-8062665446) on 390×500 and 320×390 touch/keyboard, 1280×800 desktop mouse, actual paid Wind Farm 198 Coins/5 Materials/2 Trade, no extra debit, actual placement and cold reload. All protected public acceptance passed, including real startup delay. Browser emulation is not native iPhone or human learning transfer.

## December 24, 2026 · 5 shipped · 5 weighted

### S · Continue Interview Day directly after a coding win · PR #467

**Release:** [PR #467](https://github.com/neffer77/l33t-interview-code/pull/467) was independently verified live at 8:01 p.m. Pacific on [Pages build e030dd2](https://github.com/neffer77/l33t-interview-code/actions/runs/51694751893), protected attempt 3.

**Before:** Passing the first coding round could destroy the active Interview Day panel, forcing a reload to reach the next round.

**After:** The actual next technical round can be opened immediately. The optional first city building, original draft, interview score and next round survive navigation and cold reload without a duplicate reward or undefined Momentum. Ordinary timed mocks remain separate.

**Verification:** [Actual live evidence](https://github.com/neffer77/l33t-interview-code/pull/467#issuecomment-8055349193) on 390×500 and 320×390 phone-sized Chromium, including a deferred starter and paid Park, plus desktop same earned save. Protected standard-renderer validation and public acceptance passed; independent Canvas compatibility. No native iPhone or human learning transfer claim.

### S · Record honest independent coding evidence in Skill Graph · PR #466

**Release:** [PR #466](https://github.com/neffer77/l33t-interview-code/pull/466) was independently verified live at 4:25 p.m. Pacific on [Pages build e5fada4](https://github.com/neffer77/l33t-interview-code/actions/runs/51680145482).

**Before:** Real accepted coding problems could leave every Skill Graph item Unseen; the phone Progress tab lacked the graph.

**After:** The phone Progress and desktop Skills surfaces show distinct, dated independent accepted problem evidence. Assisted, copied, coached, hinted and recall practice are not independent proof, and older unclassified solutions remain in history. Replays do not duplicate evidence or claim knowledge retention.

**Verification:** [Independent actual public gameplay](https://github.com/neffer77/l33t-interview-code/pull/466#issuecomment-8050753534) earned four unique judged solutions and six tagged skills on phone-sized and desktop browsers, survived reload and a judged repeat; fresh assisted/coached and recall work added no independent evidence. [Existing-save real review](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-8050928632) also verified two tags after a new accepted review and +8 Trade. Protected hosted standard renderer passed; independent local software renderer used Canvas. No native iPhone or human transfer claim.

### S · Resolve city crises with the matching coding job · PR #465

**Release:** [PR #465](https://github.com/neffer77/l33t-interview-code/pull/465) was independently verified live at 2:39 p.m. Pacific on [Pages build 1fe2143](https://github.com/neffer77/l33t-interview-code/actions/runs/51661400878/attempts/2).

**Before:** A crisis could name a locked problem but open another one, and mitigation could keep charging at minimum severity.

**After:** The crisis offers an eligible, correctly named job; its draft survives reload and only an independent accepted submission for that crisis resolves it. Two mitigations reach level one and further payment is disabled.

**Verification:** [Independent public actual city progression and Python grading](https://github.com/neffer77/l33t-interview-code/pull/465#issuecomment-8048442234), 390×500 Chromium touch, exact live revision before/after. Protected browser suite passed with the standard renderer after a diagnosed startup-fixture race; independent local software renderer used Canvas.

### S · Preserve upgraded building progress when moving · PR #464

**Release:** [PR #464](https://github.com/neffer77/l33t-interview-code/pull/464) was independently verified live at 12:22 p.m. Pacific on [Pages build 4be9c5b](https://github.com/neffer77/l33t-interview-code/actions/runs/51645028108/attempts/2).

**Before:** Moving an upgraded building and refreshing could turn it into a new Level 1 building, losing its specialization and neighborhood job receipts.

**After:** Moving, cancelling, invalid placement, Undo and reload preserve the original building's level, specialization, receipts, wallet and ownership. Previously lost progress is not recreated.

**Verification:** [Independent actual judged phone-sized and desktop gameplay](https://github.com/neffer77/l33t-interview-code/pull/464#issuecomment-8045289007) earned a Level 3 Community Campus and tested normal touch and mouse relocation, reload, Cancel and Undo. Protected hosted default renderer passed; independent local software renderer used Canvas.


### S · Explain Assemble scoring inside timed mock interviews · PR #458

**Release:** [PR #458](https://github.com/neffer77/l33t-interview-code/pull/458) was independently verified live at 9:49 a.m. Pacific on [Pages build 737729e](https://github.com/neffer77/l33t-interview-code/actions/runs/51622625087).

**Before:** Assemble could appear to count toward mock progress even though assisted work is practice, and switching to Python could replace the independently written draft.

**After:** The scoring boundary appears before and inside the board. Returning to mock Python keeps the original draft and board intact; copying assembled Python is an explicit assisted choice and does not score even after editing. Ordinary Assemble still transfers pieces to Python.

**Verification:** [Independent public 390×500 Chromium touch checks](https://github.com/neffer77/l33t-interview-code/pull/458#issuecomment-8041604373) on the exact deployed revision: actual independently judged submission 1/1, assisted edited copy 0/1, ordinary transfer, and timer preservation. This does not establish native iPhone or human learning transfer.

## December 22, 2026 · 1 shipped · 1 weighted

### S · Separate Campaign supply credit from building the road · PR #457

**Release:** [PR #457](https://github.com/neffer77/l33t-interview-code/pull/457) was independently verified live at 10:04 a.m. Pacific on [Pages build 1010e75](https://github.com/neffer77/l33t-interview-code/actions/runs/50949682414/attempts/3).

**Before:** A successful Campaign supply practice could imply that the original building had gained a physical road connection.

**After:** Real judged Python earns Campaign credit and its normal reward, including any separate bonus building. The original paid plot stays the destination of the receipt; opening Roads does not automatically build or spend. Players choose the actual road tile themselves.

**Verification:** [Exact protected public deployment](https://github.com/neffer77/l33t-interview-code/actions/runs/50949682414/attempts/3) and independent phone-sized actual Two Sum, paid House, wrong/right Valid Parentheses and correct plot receipt through reload. Returning to Open Roads leaves construction under player control.

## December 21, 2026 · 6 shipped · 6 weighted

### S · Choose regular practice or the matching city job in Adaptive Coach · PR #456

**Release:** [PR #456](https://github.com/neffer77/l33t-interview-code/pull/456) was independently verified live at 5:59 p.m. Pacific on [Pages build 51c73fe](https://github.com/neffer77/l33t-interview-code/actions/runs/50921884109/attempts/3).

**Before:** The Coach’s priority recommendation could send players to ordinary practice without showing that the same problem was available as a job on their original plot or at their depot.

**After:** When the city job is eligible, the Coach offers both ways to play the same problem, without discarding either draft. Ordinary practice does not create a city-job receipt. Recovery Park’s upgrade quote also stays open when a previous close finishes after a rapid reopen.

**Verification:** [Public phone-sized checks with real Python, original Park receipts, and keyboard navigation](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7933746370).

### S · Show the actual question count before starting a timed mock · PR #455

**Release:** [PR #455](https://github.com/neffer77/l33t-interview-code/pull/455) was independently verified live at 1:54 p.m. Pacific on [Pages build 5d8f6c8](https://github.com/neffer77/l33t-interview-code/actions/runs/50878515758/attempts/2).

**Before:** The 30-, 45-, and 60-minute options could advertise more questions than a fresh player was eligible to open.

**After:** Each duration shows its actual question count. A fresh player sees one question for each duration; after enough progress, the same options can show two, three, and three. The timer and scoring rules are unchanged.

**Verification:** [Public phone-sized queue, cold reload, and real judged score](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7927863617).

### S · Open Recovery Park upgrade details from the quote · PR #454

**Release:** [PR #454](https://github.com/neffer77/l33t-interview-code/pull/454) was independently verified live at 11:13 a.m. Pacific on [Pages build 956a5b0](https://github.com/neffer77/l33t-interview-code/actions/runs/50856303814).

**Before:** The Park’s upgrade quote showed the price and expected Happiness but didn’t lead to the actual upgrade controls.

**After:** **Open upgrade details** opens the original park’s Details without spending resources. **Upgrade** remains a separate action.

**Verification:** [Two public phone-sized routes with a real paid starter, judged neighborhood job, and unchanged Materials and Trade when opening Details](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7923552598).

### S · Keep desktop placement Cancel clear of camera controls · PR #452

**Release:** [PR #452](https://github.com/neffer77/l33t-interview-code/pull/452) was independently verified live at 4:20 a.m. Pacific on [Pages build 6f64a65](https://github.com/neffer77/l33t-interview-code/actions/runs/50784896991).

**Before:** The camera controls could cover desktop placement's **Cancel** button after buying a first House or Park.

**After:** Mouse and keyboard can cancel without affecting zoom or losing the paid choice. Reopening and placing that building still charges only once.

**Verification:** [Two independently reproduced paid desktop flows and cold reload](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7911799503).

### S · Celebrate a solved mission without calling it mastery · PR #450

**Release:** [PR #450](https://github.com/neffer77/l33t-interview-code/pull/450) was independently verified live at 2:43 a.m. Pacific on [Pages build 5ac78af](https://github.com/neffer77/l33t-interview-code/actions/runs/50760372078).

**Before:** A passing Python submission could be presented as mastery even when the player had only completed one problem.

**After:** The first judged unassisted pass says **Mission Solved**, with mentor feedback that explains what passed. A straight replay says **Review Complete**. Assisted and coached feedback remain distinct, and the first-building reward is still a one-time choice.

**Verification:** [Public judged Two Sum, paid Housing Block placement, and judged replay without another starter choice](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7909463031).

### S · Find the next-day stack and queue review · PR #449

**Release:** [PR #449](https://github.com/neffer77/l33t-interview-code/pull/449) was independently verified live at 12:08 a.m. Pacific on [Pages build 88c6b1c](https://github.com/neffer77/l33t-interview-code/actions/runs/50739204070).

**Before:** Mixed review gave a relative wait and no clear route back to the stack and queue follow-up.

**After:** Mixed review shows the unlock date and time locally. Once due, **Think first → Review stack and queue** opens the new prompt without replaying the round or changing the Python draft.

**Verification:** [Exact before/due boundary, reload, Python reveal and no rewards](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7905785379).

## December 20, 2026 · 8 shipped · 8 weighted

### S · Retry a missed Python stack operation · PR #448

**Release:** [PR #448](https://github.com/neffer77/l33t-interview-code/pull/448) was independently verified live at 9:49 p.m. Pacific on [Pages build c998a68](https://github.com/neffer77/l33t-interview-code/actions/runs/50713204423/attempts/2).

**Before:** A wrong answer in stack practice explained the difference but offered no chance to try that step again.

**After:** Retry a missed operation once or move on right away. Reloading keeps the retry limit and the Python draft. The exercise does not pay city rewards.

**Verification:** [Real city job, one retry per step, reload, and intact draft in a phone-sized browser](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7902982145).

### S · Show loading and recovery in the City-first preview · PR #447

**Release:** [PR #447](https://github.com/neffer77/l33t-interview-code/pull/447) was independently verified live at 6:09 p.m. Pacific on [Pages build 37ff1b8](https://github.com/neffer77/l33t-interview-code/actions/runs/50699492887/attempts/2).

**Before:** On a fresh opt-in visit, slow map loading could leave the City tab selected over an empty screen.

**After:** The preview shows **Loading your city map…**, clears it when **Earn supplies** is ready, and offers **Reload City** if the map cannot open. Normal Code startup and saved tabs are unchanged.

**Verification:** [Held renderer, actual abort and reload, real Two Sum and paid plot, five public viewport classes](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7899304114).

### S · Keep keyboard focus in paid starter Build · PR #446

**Release:** [PR #446](https://github.com/neffer77/l33t-interview-code/pull/446) was independently verified live at 3:58 p.m. Pacific on [Pages build 8b4b0d3](https://github.com/neffer77/l33t-interview-code/actions/runs/50686321428).

**Before:** Opening the paid starter catalog from the City receipt with a keyboard could leave focus behind the panel.

**After:** Enter on **Open Build** focuses **Close**, Tab reaches the paid choice, and Escape or Close returns focus to the same City button. Dismissing the panel leaves the building paid and ready to place.

**Verification:** [Real public Two Sum, paid Housing Block, keyboard navigation, touch placement and reload](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7897130910).

### S · Try the City-first preview without changing the default · PR #445

**Release:** [PR #445](https://github.com/neffer77/l33t-interview-code/pull/445) was independently verified live at 1:59 p.m. Pacific on [Pages build 2f9e043](https://github.com/neffer77/l33t-interview-code/actions/runs/50674183545).

**Before:** New players always had to navigate from Code to try the first supply loop from the map.

**After:** The [opt-in preview](https://neffer77.github.io/l33t-interview-code/?start=city) opens the real City tab on a fresh phone visit. A valid saved tab takes precedence, and the ordinary URL still starts on Code.

**Verification:** [Public map, real Two Sum, paid House placement, saved tab and unchanged default](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7895366907).

### S · Open Roads from the first house receipt · PR #444

**Release:** [PR #444](https://github.com/neffer77/l33t-interview-code/pull/444) was independently verified live at 12:05 p.m. Pacific on [Pages build 3fdb85a](https://github.com/neffer77/l33t-interview-code/actions/runs/50661693009).

**Before:** After placing the first paid Housing Block, the receipt offered the optional coding job but did not show how to connect the house.

**After:** **Connect your house** opens Roads without building anything. The player taps the outlined tile to connect; Done keeps the optional job and Undo restores the road action.

**Verification:** [Public Two Sum, paid House, real road touch, Undo and cold reload](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7893627964).

### S · Find the first road when the Housing Block is offscreen · PR #443

**Release:** [PR #443](https://github.com/neffer77/l33t-interview-code/pull/443) was independently verified live at 10:12 a.m. Pacific on [Pages build be180b4](https://github.com/neffer77/l33t-interview-code/actions/runs/50649880650).

**Before:** Moving the camera could hide the first road outline and leave only generic painting instructions.

**After:** **Show my house** brings the first road tile into view without building it. The planner confirms when the player connects the house, and Undo restores the guide.

**Verification:** [Live Two Sum, a paid house, a real map pan, road touch, Undo and reload](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7891912006).

### S · Resume a paid starter straight from City · PR #441

**Release:** [PR #441](https://github.com/neffer77/l33t-interview-code/pull/441) was independently verified live at 8:11 a.m. Pacific on [Pages build b16f325](https://github.com/neffer77/l33t-interview-code/actions/runs/50638992893).

**Before:** After paying for a first Housing Block or Recovery Park, cancelling placement sent players back through Build to place the building later.

**After:** **City → Resume first placement** opens tile selection for the exact paid building. **Open Build** remains available to browse; neither route charges twice.

**Verification:** [Both live phone-sized paid routes, exact placement and cold reload](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7890042721).

### S · Keep Start building reachable on short phones · PR #440

**Release:** [PR #440](https://github.com/neffer77/l33t-interview-code/pull/440) was independently verified live at 6:16 a.m. Pacific in [the exact Pages recovery for runtime 49ee219](https://github.com/neffer77/l33t-interview-code/actions/runs/50626630304).

**Before:** On short portrait and landscape screens, the welcome button could sit below the reachable area while the City map was loading.

**After:** The welcome text can scroll separately while Start building remains directly available. Code remains the default tab.

**Verification:** [Public touch and keyboard, saved draft/reload, and five viewport classes](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7888266958).

## December 19, 2026 · 8 shipped · 8 weighted

### S · Outline the Housing Block’s first reachable road tile · PR #439

**Release:** [PR #439](https://github.com/neffer77/l33t-interview-code/pull/439) was independently verified live at 11:57 p.m. Pacific in [Pages build c4af948](https://github.com/neffer77/l33t-interview-code/actions/runs/50592270957).

**Before:** A new player had to guess which adjacent tile could actually be tapped when opening Roads.

**After:** The first disconnected Housing Block gets an outline on an available neighboring tile. The player still taps to build; the layout leaves more map room on short phones, and Undo still works.

**Verification:** [Exact public release and four packaged road sizes](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7882972531).


### S · Find eligible Materials practice from Wind Farm · PR #437

**Release:** [PR #437](https://github.com/neffer77/l33t-interview-code/pull/437) was independently verified live at 9:18 p.m. Pacific in [Pages build ccaca30](https://github.com/neffer77/l33t-interview-code/actions/runs/50577272374/attempts/2).

**Before:** The building card could leave players guessing how to earn Materials or imply a named challenge was required.

**After:** Wind Farm separates spendable Materials from the lifetime goal and Research. It links eligible Materials jobs when useful. After a passing job, players can review the same blueprint without buying or placing anything.

**Verification:** [Exact public release and short-phone tests](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7881066661); [fresh City-to-Code-to-City playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7881902212).


### S · Start the first building from the City map · PR #436

**Release:** [PR #436](https://github.com/neffer77/l33t-interview-code/pull/436) was independently verified live at 7:36 p.m. Pacific on the same game runtime via [the exact Pages recovery](https://github.com/neffer77/l33t-interview-code/actions/runs/50563129930/attempts/2).

**Before:** An empty City did not make it clear how to earn the first supplies or resume a partly finished placement.

**After:** City opens the existing starter coding job and explains the House/Park choice. A paid building's placement can be resumed without paying again. Code is still the default.

**Verification:** [Real touch routes for House and Park, public startup and five viewports](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7879846448).


### S · Restore Build after closing the Housing Block receipt · PR #435

**Release:** [PR #435](https://github.com/neffer77/l33t-interview-code/pull/435) was verified live at 12:43 p.m. Pacific in [Pages build f386b1a](https://github.com/neffer77/l33t-interview-code/actions/runs/50528773984).

**Before:** On short phones the Housing Block receipt could cover the visible Build button after a neighborhood job.

**After:** The covered button is hidden while the receipt is open. Close restores the original 44 px Build button and keeps the exact lot and camera.

**Verification:** [Exact public release and actual short-phone touches](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7874394512).

### S · Predict stack and queue output again the next day · PR #433

**Release:** [PR #433](https://github.com/neffer77/l33t-interview-code/pull/433) was verified live at 9:56 a.m. Pacific in [Pages build be9396c](https://github.com/neffer77/l33t-interview-code/actions/runs/50512200115).

**Before:** Mixed Review let a player trace stack and queue output once, with no later prompt to recall the distinction.

**After:** The first answer schedules an optional, different dispatch prediction for the next day. It asks for a prediction before showing Python; it preserves the Assemble and Write Python drafts and gives no city reward.

**Verification:** [Exact public release and browser evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7871898563).

### S · Preview the Park upgrade’s Happiness · PR #432

**Release:** [PR #432](https://github.com/neffer77/l33t-interview-code/pull/432) was verified live at 7:16 a.m. Pacific in [Pages build 35d36e1](https://github.com/neffer77/l33t-interview-code/actions/runs/50496079727).

**Before:** Players could see the Park upgrade’s price but not how much Happiness it would actually add at that plot.

**After:** The preview compares the current and projected Happiness at that location and explains when service or a missing road matters. An unchanged result is shown before spending. Players must still buy through Details.

**Verification:** [Exact public revision and paid comparison at two phone heights](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7869490070) and [fresh public playtest and reload](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7870568139).

### S · Keep Wind Farm Materials and build readiness separate · PR #431

**Release:** [PR #431](https://github.com/neffer77/l33t-interview-code/pull/431) was verified live at 3:26 a.m. Pacific in [Pages build 03ac763](https://github.com/neffer77/l33t-interview-code/actions/runs/50475697975).

**Before:** Earning enough Materials could say Wind Farm was ready to build while Grid Engineering was still locked.

**After:** The receipt shows when the Materials goal is met and names the remaining prerequisite. The ready action still appears when eligible. Neither route spends anything.

**Verification:** [Exact public release and both real Stock judge routes](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7866132247).

### S · Open the real mobile game without the old dashboard flash · PR #430

**Release:** [PR #430](https://github.com/neffer77/l33t-interview-code/pull/430) was verified live at 12:22 a.m. Pacific in [Pages build 1660841](https://github.com/neffer77/l33t-interview-code/actions/runs/50459385353).

**Before:** Phones could briefly paint the old city dashboard before the tabbed mobile layout arrived.

**After:** A slow phone load shows a short loading screen until the real Code tab is ready. A failed shell offers Reload, and desktop still opens normally.

**Verification:** [Exact public rollout](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7863805030) and [fresh emulated rotation, reload and real solve](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7863836471).

## December 18, 2026 · 13 shipped · 13 weighted

### S · Predict what a stack and a queue remove · PR #429

**Release:** [PR #429](https://github.com/neffer77/l33t-interview-code/pull/429) was verified live at 10:25 p.m. Pacific in [Pages build e9437ed](https://github.com/neffer77/l33t-interview-code/actions/runs/50444940751/attempts/2).

**Before:** Mixed review did not ask players to predict the different outputs of Python's list stack and deque queue.

**After:** Predict the output of `list.pop()` and `deque.popleft()`, then see the actual trace or retry. It preserves the coding drafts and gives no city rewards.

**Verification:** [Exact public rollout](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7862327891) and [fresh phone-sized practice and real Two Sum solve](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7862332004).


### S · See the Park upgrade price on the first tap · PR #428

**Release:** [PR #428](https://github.com/neffer77/l33t-interview-code/pull/428) was verified live at 8:03 p.m. Pacific in [Pages build 53f2a77](https://github.com/neffer77/l33t-interview-code/actions/runs/50432858122).

**Before:** Tapping See park upgrade expanded Details, but the price and tier preview could sit below the fold on a short screen.

**After:** A compact read-only preview shows the exact price, tier art and current happiness/service. Back returns to the same Park without spending anything or hiding its next job.

**Verification:** [Exact public release](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7860517172) and [fresh play on two short phone browser layouts](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7860891134).

### S · Reopen City after placing your first building · PR #427

**Release:** [PR #427](https://github.com/neffer77/l33t-interview-code/pull/427) was verified live at 6:35 p.m. Pacific in [Pages build c17dc9b](https://github.com/neffer77/l33t-interview-code/actions/runs/50423842429).

**Before:** Reloading after confirming the first Housing Block or Recovery Park sent players back to Code even though they were working on the map.

**After:** A confirmed first placement reopens City. Rejected placements and Cancel do not. A later tab choice takes priority, and both coding drafts stay intact.

**Verification:** [Exact public release and both short-screen placement routes](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7859365064).

### S · See the Wind Farm Materials you actually earned · PR #426

**Release:** [PR #426](https://github.com/neffer77/l33t-interview-code/pull/426) was verified live at 5:04 p.m. Pacific in [Pages build 5b8a4b3](https://github.com/neffer77/l33t-interview-code/actions/runs/50412836781).

**Before:** After the named coding job, the Wind Farm card did not distinguish the job's own award from total earned Materials or what was available to spend.

**After:** The card shows Materials credited by that job, earned progress toward the threshold, the wallet and purchase cost, and any remaining Research requirement. It returns to the same card without buying anything or losing the draft.

**Verification:** [Exact public rollout and real Python route](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7857997263).

### S · Take a different next step at your first building · PR #425

**Release:** [PR #425](https://github.com/neffer77/l33t-interview-code/pull/425) was verified live at 3:43 p.m. Pacific in [Pages build 1c6e66e](https://github.com/neffer77/l33t-interview-code/actions/runs/50402077903).

**Before:** Completing the first neighborhood job did not show how a Housing Block and Recovery Park changed the city or what to do next.

**After:** The completed Housing Block shows its capacity and offers a road only when disconnected. The Park shows its happiness contribution and lets you preview its upgrade without buying. The original plot and marker stay visible on a short phone screen.

**Verification:** [Exact public rollout and both real Python routes](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7856551825).

### S · Place a building you already paid for from Code · PR #424

**Release:** [PR #424](https://github.com/neffer77/l33t-interview-code/pull/424) was verified live at 11:21 a.m. Pacific in [Pages build b712a3c](https://github.com/neffer77/l33t-interview-code/actions/runs/50357336063).

**Before:** Canceling your first paid plot saved the building, but if you returned to Two Sum you had to go back through the City menu to place it.

**After:** Write Python and Assemble both offer a named shortcut to place the paid House or Park. It takes you to the map without charging again or losing either draft.

**Verification:** [Exact public rollout and short-phone tests](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7850940389).

### S · Know which coding job earns Wind Farm Materials · PR #423

**Release:** [PR #423](https://github.com/neffer77/l33t-interview-code/pull/423) was live by 9:29 a.m. Pacific in [Pages build b7c2c42](https://github.com/neffer77/l33t-interview-code/actions/runs/50339926889).

**Before:** The Wind Farm's generic Materials prompt did not say which challenge to solve, or explain when that challenge was still locked.

**After:** The card names the eligible job or its real prerequisite. It opens the saved draft, and a passing solution takes you back to the Wind Farm without spending Research or buying the farm automatically.

**Verification:** [Exact public rollout and short-phone practice route](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7848498299).

### S · Predict the last stack check in Valid Parentheses · PR #422

**Release:** [PR #422](https://github.com/neffer77/l33t-interview-code/pull/422) was live by 8:15 a.m. Pacific in [Pages build ae83415](https://github.com/neffer77/l33t-interview-code/actions/runs/50322186901).

**Before:** The current stack drill covered creating a list, pushing and popping, but did not ask what happens if an opening bracket is left at the end.

**After:** An optional prediction asks what `return not stack` produces for a nonempty stack. It explains the difference from guarding `pop()`, keeps the earlier three steps and both coding drafts, and gives no quiz reward.

**Verification:** [Exact rollout and Python judge proof](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7846473116), plus [fresh public city playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7846517307).

### S · Resume placing your paid starter building · PR #421

**Release:** [PR #421](https://github.com/neffer77/l33t-interview-code/pull/421) was live by 6:29 a.m. Pacific in [Pages build 104d91c](https://github.com/neffer77/l33t-interview-code/actions/runs/50307235660).

**Before:** Cancelling placement kept the purchase but Build still suggested that the same starter supplies covered both options.

**After:** Cancel says the paid building is saved for later. Build puts the owned House or Park first, names the placement action, and shows the alternative’s actual current cost or shortfall. Reload preserves the purchase, and placing it does not charge it again.

**Verification:** [Exact rollout and both paid-placement paths](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7843577351).

### S · See when your Campaign building gets power · PR #420

**Release:** [PR #420](https://github.com/neffer77/l33t-interview-code/pull/420) was live by 4:41 a.m. Pacific in [Pages build 5e64037](https://github.com/neffer77/l33t-interview-code/actions/runs/50289060470).

**Before:** After paying for a Wind Farm and joining its road network, it was easy to miss when the original Campaign building became powered.

**After:** The original plot shows **Power connected** once when it really gets power. A road on its own, a bonus building, or reloading an already-powered plot does not trigger it. No reward or camera change.

**Verification:** [Live build and real phone-sized browser checks](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7841127908).

### S · Find the Wind Farm’s next research step · PR #419

**Release:** [PR #419](https://github.com/neffer77/l33t-interview-code/pull/419) was live by 3:05 a.m. Pacific in [Pages build f6814fb](https://github.com/neffer77/l33t-interview-code/actions/runs/50273620881).

**Before:** The locked Wind Farm left players to find its research prerequisites on their own.

**After:** The Wind Farm card opens the current prerequisite and shows any Research shortfall. Back takes you to the same card. Reviewing research costs nothing, and Materials remain a separate requirement.

**Evidence:** [Exact public rollout and phone browser coverage](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7839153298).

### S · See how to power the original Campaign plot · PR #418

**Release:** [PR #418](https://github.com/neffer77/l33t-interview-code/pull/418) was live by 1:38 a.m. Pacific in [Pages build a6a62cc](https://github.com/neffer77/l33t-interview-code/actions/runs/50257045191).

**Before:** A road connection did not tell you why the Campaign building still had no power or what to do next.

**After:** The original plot explains the missing connection and can open Roads or take you straight to the real Wind Farm without spending anything. The Wind Farm supplies buildings on its connected road network.

**Evidence:** [Exact public rollout and browser coverage](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7836918358).

### S · Keep the first building choice when the map loads slowly · PR #417

**Release:** [PR #417](https://github.com/neffer77/l33t-interview-code/pull/417) was live by 12:07 a.m. Pacific in [Pages build 01975f2](https://github.com/neffer77/l33t-interview-code/actions/runs/50244002201).

**Before:** Finishing Two Sum before the map was ready could skip the promised choice or start a Housing Block automatically.

**After:** The game keeps your pass, draft and one grant of supplies. Choose the Housing Block or Recovery Park when the map is ready; if it fails to load, Reload City keeps your pass. Nothing builds until you place it.

**Evidence:** [Exact rollout and browser coverage](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7834665230) and [independent slow-map playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7834920530).

## December 17, 2026 · 12 shipped · 12 weighted

### S · See which building your new road connected · PR #416

**Release:** [PR #416](https://github.com/neffer77/l33t-interview-code/pull/416) was live by 10:35 p.m. Pacific in [Pages build 90e92da](https://github.com/neffer77/l33t-interview-code/actions/runs/50232267934).

**Before:** The road changed, but it was easy to miss which building gained access.

**After:** A short Road connected label appears over the exact building without moving the camera. Reduced motion keeps it stationary. Reload preserves the road without repeating the label. Road access does not itself provide power.

**Evidence:** [Deployment and browser checks](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7832655906).

### S · Return to the plot you helped after a Campaign solve · PR #415

**Release:** [PR #415](https://github.com/neffer77/l33t-interview-code/pull/415) first went live at 9:20 p.m. Pacific in [Pages build e8e7483](https://github.com/neffer77/l33t-interview-code/actions/runs/50222820095).

**Before:** A generic bonus reward could cover the original plot's button and point to a different building.

**After:** Show original plot takes you back to the exact building tied to your job. If you earned a separate bonus Park, it has its own button. Solving still doesn't connect roads or power for you.

**Evidence:** [Verified deployment and browser tests](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7831228832) covered both destinations, genuine grading, and no extra reward.

### S · Preview neighborhood jobs before buying the first building · PR #414

**Release:** [PR #414](https://github.com/neffer77/l33t-interview-code/pull/414) first went live at 7:50 p.m. Pacific in [Pages build 150676a](https://github.com/neffer77/l33t-interview-code/actions/runs/50213971975).

**Before:** You chose between a Housing Block and Recovery Park without knowing what coding job each would open.

**After:** Before paying, the Housing Block previews checking address records; Recovery Park previews checking route signs. Both lead to the same Valid Parentheses challenge with a brief tied to the actual plot.

**Evidence:** [Deployment and phone-browser verification](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7829715417) covers both prices, real Python judging, exact receipt after reload, and ordinary Build remaining unchanged.

### S · Distinguish Campaign Python credit from road and power connections · PR #413

**Release:** [PR #413](https://github.com/neffer77/l33t-interview-code/pull/413) first went live at 6:20 p.m. Pacific in [Pages build a77fa3f](https://github.com/neffer77/l33t-interview-code/actions/runs/50200558353).

**Before:** Passing a road or power job in Python could promise a visible change even though the building was still disconnected.

**After:** Campaign reports the original plot’s actual connection status separately from passing Python. Players can find that plot again and use Roads themselves; the solve does not buy or connect anything.

**Verification:** [Exact public rollout, original plot after reload, and an actual road tap that did not create power](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7828124636).

### S · Start the named depot job directly from Learn · PR #412

**Release:** [PR #412](https://github.com/neffer77/l33t-interview-code/pull/412) first went live at 4:52 p.m. Pacific in [Pages build d4ee17e](https://github.com/neffer77/l33t-interview-code/actions/runs/50189141460).

**Before:** Learn offered regular Stock but didn’t identify the eligible supply depot job for the original paid plot. Python becoming ready could also interrupt typing on a phone.

**After:** Learn offers the depot job separately from regular Stock. Only a judged named solve records the original plot’s depot receipt. Python readiness updates the buttons without replacing the focused editor.

**Verification:** [Exact public rollout, named and ordinary judge paths, and phone draft checks](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7826393885).

### S · Practice Python guards in Number of Islands · PR #411

**Release:** [PR #411](https://github.com/neffer77/l33t-interview-code/pull/411) first went live at 2:22 p.m. Pacific in [Pages build 99070e6](https://github.com/neffer77/l33t-interview-code/actions/runs/50163687014).

**Before:** The same-job prompt asked about stopping conditions without testing how to write the checks in Python.

**After:** The optional drill lets players practice bounds before indexing, skipping water or visited cells, and marking land before recursion. It pays no reward; a judged solve still earns the ordinary city payout.

**Verification:** [Exact release, two touch viewports, real judge edge and cycle tests, and public launcher checks](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7823709659).

### S · Keep starter City tappable from locked Learn playlists · PR #410

**Release:** [PR #410](https://github.com/neffer77/l33t-interview-code/pull/410) first went live at 12:58 p.m. Pacific in [Pages build de03d73](https://github.com/neffer77/l33t-interview-code/actions/runs/50145771840).

**Before:** From a locked Learn playlist, opening Town Center before placing a building could leave the visible City and its tabs untappable.

**After:** Graphs and Dynamic Programming guide a starter player to the existing City controls. Town Center requirements can still open from Learn after a paid first building.

**Verification:** [Exact rollout, genuine touches, paid placement and public browser checks](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7821475198).

### S · Open the matching Campaign challenge · PR #409

**Release:** [PR #409](https://github.com/neffer77/l33t-interview-code/pull/409) first went live at 11:13 a.m. Pacific in [Pages build b6a0d0d](https://github.com/neffer77/l33t-interview-code/actions/runs/50122479603).

**Before:** An early Campaign job could name locked Stock practice but leave the previous Two Sum editor open.

**After:** The job opens an available, matching Python challenge and keeps its draft and original plot. Opening it does not award progress or physically connect the building.

**Verification:** [Exact rollout, real judging and saved receipt](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7817988531); [independent desktop replay](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7819917613).

### S · Keep the active City job banner steady in Code · PR #406

**Release:** [PR #406](https://github.com/neffer77/l33t-interview-code/pull/406) first went live at 9:33 a.m. Pacific in [Pages build `13b0a8f`](https://github.com/neffer77/l33t-interview-code/actions/runs/50103711111).

**Before:** The active job banner watched its own redraws and unrelated City changes, causing repeated updates while the player was trying to code.

**After:** The banner stays in place while idle, restores itself after a Code redraw, and clears on matching completion. Drafts and rewards are unchanged.

**Verification:** [Exact mobile and live rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7815307182).

### S · Learn names each locked playlist’s first unlock · PR #405

**Release:** [PR #405](https://github.com/neffer77/l33t-interview-code/pull/405) first went live at 8:15 a.m. Pacific in [Pages build `5191899`](https://github.com/neffer77/l33t-interview-code/actions/runs/50086976348).

**Before:** Learn showed a generic locked message. On a short phone, the first tap on the last-job shortcut could miss while City was loading.

**After:** Graphs shows Age II plus 3Sum, Dynamic Programming shows Age III, and Learn links to Town Center requirements. The cold City shortcut reaches the original paid plot. A follow-up [#408](https://github.com/neffer77/l33t-interview-code/issues/408) tracks the separate hidden dialog before the first starter solve.

**Verification:** [Exact mobile cases and live rollout](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7812725892).

### S · Learn separates regular practice and neighborhood jobs · PR #404

**Release:** [PR #404](https://github.com/neffer77/l33t-interview-code/pull/404) first went live at 3:02 a.m. Pacific in [Pages build `6e752e4`](https://github.com/neffer77/l33t-interview-code/actions/runs/50025861044/attempts/2).

**Before:** Learn's ordinary practice choice didn't show when the same problem was also an unfinished job for a paid neighborhood plot.

**After:** The matching playlist offers the named neighborhood job separately from regular practice. Both keep the Python draft; only the named job advances the original plot.

**Verification:** [Checked with real Python on short phones, exact saved receipts and public rollout](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7804015991).

### S · Town Center points to the next requirement · PR #403

**Release:** [PR #403](https://github.com/neffer77/l33t-interview-code/pull/403) went live at 1:31 a.m. Pacific in [Pages build `3515371`](https://github.com/neffer77/l33t-interview-code/actions/runs/50013599982).

**Before:** After filling Introduced, players had no clear next action for the remaining age requirements.

**After:** Town Center points to a coding job that can earn qualifying credit, or tells the player which requirement still needs work.

**Verification:** [Live rollout, touch checks and Home Screen launcher](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7801729677).

## December 16, 2026 · 13 shipped · 13 weighted

### S · Find the original neighborhood job again · PR #402

**Release:** [PR #402](https://github.com/neffer77/l33t-interview-code/pull/402) first went live at 11:37 p.m. Pacific in [Pages build `c70e102`](https://github.com/neffer77/l33t-interview-code/actions/runs/49995965123).

**Before:** After a reload, finding the building that earned a job receipt meant searching the map, even if a bonus building had the same name.

**After:** City’s **Find my last job** shortcut reopens the original plot and receipt. It does not grant a second reward.

**Verification:** [Exact live rollout, Home Screen check and independent phone-sized playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7800290574).

### S · Retry the Two Sum dictionary mistake in place · PR #401

**Release:** [PR #401](https://github.com/neffer77/l33t-interview-code/pull/401) went live in [Pages build `51e2920`](https://github.com/neffer77/l33t-interview-code/actions/runs/49964621538), independently checked at 8:00 p.m. Pacific.

**Before:** On a short phone, the result of storing the duplicate too soon was separated from the retry, and Done competed for attention.

**After:** The invalid pair, the reason, and the primary retry stay together. Done remains available; only the subsequent judged Python solve pays the city.

**Verification:** [Exact public rollout and browser evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7794603536).

### S · Show what a Town Center solve added · PR #400

**Release:** [PR #400](https://github.com/neffer77/l33t-interview-code/pull/400) went live in [Pages build `98e0599`](https://github.com/neffer77/l33t-interview-code/actions/runs/49945183251), independently checked at 5:45 p.m. Pacific.

**Before:** A recommended solve could advance Age progress without showing which concept it added.

**After:** Town Center names the newly introduced concept and the updated count. An unsuccessful attempt earns no receipt, and a repeat does not claim a new introduction or add a reward.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7792026443) and [fresh phone-sized playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7792849593).

### S · Clue-first Two Pointers retry · PR #399

**Release:** [PR #399](https://github.com/neffer77/l33t-interview-code/pull/399) went live in [Pages build `f1ed47f`](https://github.com/neffer77/l33t-interview-code/actions/runs/49933448752), independently checked at 4:48 p.m. Pacific.

**Before:** A wrong first prediction on the optional fresh pair immediately revealed the correct Python step.

**After:** A first miss gives a reasoning clue and one deliberate retry before the answer. A correct choice or second miss reveals the Python. Players can still skip, and Recall accuracy, mastery, and City rewards are unchanged.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7790913253).

### S · Reopen the stack lesson from City · PR #398

**Release:** [PR #398](https://github.com/neffer77/l33t-interview-code/pull/398) went live in [Pages build `e93771b`](https://github.com/neffer77/l33t-interview-code/actions/runs/49921752015), independently checked at 3:33 p.m. Pacific.

**Before:** Leaving the first direct Valid Parentheses Assemble win closed the stack explanation, even though the City completion receipt was saved.

**After:** On the original House or Park receipt, **Why it worked** opens the same explanation. The next job remains primary, and rereading does not rerun Python or pay again.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7789318090).

### S · Distinct Age III streetscape · PR #397

**Release:** [PR #397](https://github.com/neffer77/l33t-interview-code/pull/397) went live in [Pages build `a1939c5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49884567582/attempts/2), independently checked at 1:25 p.m. Pacific.

**Before:** Age III lacked a distinct roadside fixture and used the same visual language as the earlier streetscape.

**After:** Age III has teal stone roadside wayfinders and a matching Town Center preview. Age II keeps its amber lamps and planters; unlocks, roads, plots, and economy are unchanged.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7786304475).

### S · Predict the next move in Two Pointers Recall · PR #396

**Release:** [PR #396](https://github.com/neffer77/l33t-interview-code/pull/396) went live in [Pages build `79fda5f`](https://github.com/neffer77/l33t-interview-code/actions/runs/49854650170/job/153653097529), independently checked at 10:04 a.m. Pacific.

**Before:** Recall explained which endpoint to move in one worked example without asking players to apply the rule to a new pair.

**After:** Open an optional fresh example and choose which end moves before the Python step is revealed. Next recall, scoring and city rewards are unchanged.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7780714975).

### S · Remember Tap to append on the same board · PR #395

**Release:** [PR #395](https://github.com/neffer77/l33t-interview-code/pull/395) went live in [Pages build `4e61100`](https://github.com/neffer77/l33t-interview-code/actions/runs/49840100964/job/153603937026), independently checked at 8:55 a.m. Pacific.

**Before:** Returning from Write Python or the optional starter drill reset the board's Tap to append choice.

**After:** The same Assemble board remembers either choice until reload. Other boards and the Practice Library stay separate; reloading still preserves the draft and resets only the tap preference to its default.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7778749541).

### S · Explain the empty-stack guard after Assemble · PR #394

**Release:** [PR #394](https://github.com/neffer77/l33t-interview-code/pull/394) went live in [Pages build `73a1bea`](https://github.com/neffer77/l33t-interview-code/actions/runs/49827364532/job/153559393594), independently checked at 7:53 a.m. Pacific.

**Before:** A passing Valid Parentheses Assemble did not explain why the empty check belongs before popping.

**After:** Open the optional explanation after the first passing direct Assemble to see why a closer cannot match an empty stack and why leftover openers make the result invalid. City rewards and the primary return action are unchanged.

**Verification:** [Public rollout evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7776911646).

### S · Call the reward a new pattern bonus · PR #393

**Release:** [PR #393](https://github.com/neffer77/l33t-interview-code/pull/393) went live in [Pages build `dd2caf0`](https://github.com/neffer77/l33t-interview-code/actions/runs/49812802714/job/153514556477), independently checked at 7:01 a.m. Pacific.

**Before:** “Skill transfer bonus” could show after an assisted or coached solve even though the game had not measured whether the player could use the pattern independently on a new problem.

**After:** “New pattern bonus” describes the existing reward for solving outside the recent patterns. The payout and eligibility are unchanged.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7775175753).

### S · Explain when pair search needs a dictionary or two pointers · PR #392

**Release:** [PR #392](https://github.com/neffer77/l33t-interview-code/pull/392) went live in [Pages build `815b34c`](https://github.com/neffer77/l33t-interview-code/actions/runs/49798461985/job/153452220072), independently checked at 5:35 a.m. Pacific.

**Before:** The pair-search Recall answer named the pattern but did not show how sorted order changes the Python you write.

**After:** After answering, see how an unsorted search looks up a complement before storing its index and how a sorted search moves the endpoint that can rule out candidates. Recall scores and rewards are unchanged.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7772532595).

### S · Unlock the first building after desktop Assemble · PR #390

**Release:** [PR #390](https://github.com/neffer77/l33t-interview-code/pull/390) went live in [Pages build `ad65675`](https://github.com/neffer77/l33t-interview-code/actions/runs/49783755881/job/153413331405), independently checked at 4:35 a.m. Pacific.

**Before:** On desktop, a passing starter board could be treated as non-paying practice if the City was still loading.

**After:** A passing board remains eligible and grants the starter supplies once City is ready. If City cannot open, the board stays intact and the player gets a clear retry instead of a false success.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7770843401).

### S · See your Recall score with each answer · PR #388

**Release:** [PR #388](https://github.com/neffer77/l33t-interview-code/pull/388) went live in [Pages build `402e151`](https://github.com/neffer77/l33t-interview-code/actions/runs/49774543050/job/153367346023), independently checked at 3:15 a.m. Pacific. The test-only deployment repair is not a separate feature.

**Before:** Recall Drill marked the answer but left the accuracy one answer behind until Next.

**After:** The tally updates with feedback. Next, stale taps and reload do not count a single answer twice. Scoring and rewards are unchanged.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7768698770).

## December 15, 2026 · 21 shipped · 21 weighted

### S · Keep Assemble Undo when returning from Write Python · PR #387

**Release:** [PR #387](https://github.com/neffer77/l33t-interview-code/pull/387) went live in [Pages build `399d66e`](https://github.com/neffer77/l33t-interview-code/actions/runs/49736889577/job/153235717536), independently checked at 11:39 p.m. Pacific.

**Before:** Switching to Write Python and back kept the assembled pieces but discarded the board’s Undo history.

**After:** Return to the same board and undo your last edits without overwriting typed Python. Other jobs and the Practice Library stay separate; reload clears the undo history.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7763024307).

### S · Keep the starter supplies receipt visible in Assemble · PR #386

**Release:** [PR #386](https://github.com/neffer77/l33t-interview-code/pull/386) went live in [Pages build `6861b33`](https://github.com/neffer77/l33t-interview-code/actions/runs/49726214598/job/153199523216), independently checked at 10:16 p.m. Pacific.

**Before:** Returning from the optional Two Sum drill kept the board and unlocked building choice, but hid the earned-supplies explanation.

**After:** Assemble shows that starter supplies are already earned, even after edits and reload. This receipt is separate from checking the current Python draft and does not pay again.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7761289068).

### S · Let players place Assemble pieces with one tap · PR #385

**Release:** [PR #385](https://github.com/neffer77/l33t-interview-code/pull/385) went live in [Pages build `52255c6`](https://github.com/neffer77/l33t-interview-code/actions/runs/49716780114/job/153175792734), independently checked at 9:24 p.m. Pacific.

**Before:** Two Sum required six taps to choose the pieces and six more to place them.

**After:** Optional **Tap to append** places each piece in one tap; the default still lets players choose an exact slot, and Undo works in either mode.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7760352965).

### S · Tell players when a road starts outside city limits · PR #384

**Release:** [PR #384](https://github.com/neffer77/l33t-interview-code/pull/384) went live in [Pages build `746c8c4`](https://github.com/neffer77/l33t-interview-code/actions/runs/49706414717/job/153135403979), independently checked at 7:54 p.m. Pacific.

**Before:** Starting a road drag off the usable map and ending inside could silently place a road.

**After:** The Road Planner tells the player to start inside city limits. An invalid start changes no tiles; a valid connected stroke can still cross the edge and be undone in one step.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7758610854).

### S · Practice Python recursion in Maximum Depth · PR #383

**Release:** [PR #383](https://github.com/neffer77/l33t-interview-code/pull/383) went live in [Pages build `793d12a`](https://github.com/neffer77/l33t-interview-code/actions/runs/49696983216/job/153104591880), independently checked at 6:49 p.m. Pacific.

**Before:** Think first did not walk through the Python steps for finding the depth of a binary tree.

**After:** The same-job drill checks that an empty tree has depth zero, recurses on both children, and adds one to the deeper result. Retry keeps both coding drafts, and only the real judge pays.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7757404854).

### S · Practice Python FIFO queues in Level Order Traversal · PR #382

**Release:** [PR #382](https://github.com/neffer77/l33t-interview-code/pull/382) went live in [Pages build `a0ae9df`](https://github.com/neffer77/l33t-interview-code/actions/runs/49687016062/job/153072178412), independently checked at 5:44 p.m. Pacific.

**Before:** There was no same-job Think first drill for the Python queue behind level-order traversal.

**After:** Practice starting a deque with the root, adding a child at the back, and removing the oldest node with `popleft()`. The trace shows why `pop()` visits a later node first. Retry preserves both coding drafts; the drill does not pay.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7756131470).

### S · Keep the City steady while painting roads · PR #381

**Release:** [PR #381](https://github.com/neffer77/l33t-interview-code/pull/381) went live in [Pages build `b55a86f`](https://github.com/neffer77/l33t-interview-code/actions/runs/49673379239/job/153033482392), independently checked at 4:32 p.m. Pacific.

**Before:** A phone drag could move the map underneath the road brush and skip tiles.

**After:** One stroke paints a connected path without panning. Done restores map panning; one Undo removes the stroke without removing the player’s building.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7754675695).

### S · Practice Python sets in Contains Duplicate · PR #380

**Release:** [PR #380](https://github.com/neffer77/l33t-interview-code/pull/380) went live in [Pages build `f2688ed`](https://github.com/neffer77/l33t-interview-code/actions/runs/49653592456/job/152969241946), independently checked at 2:55 p.m. Pacific.

**Before:** Think first named the set, but did not show how Python creates, checks, or updates it.

**After:** The optional drill compares `set()` with `{}`, checks a specific ID with `in`, and shows why checking comes before `.add()`. Missed operations can be retried without changing either coding draft; only the Python judge pays.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7752574892).

### S · Retry a missed Two Sum dictionary step in place · PR #379

**Release:** [PR #379](https://github.com/neffer77/l33t-interview-code/pull/379) went live in [Pages build `bb628fe`](https://github.com/neffer77/l33t-interview-code/actions/runs/49640889722/job/152914465319), independently checked at 1:28 p.m. Pacific.

**Before:** After a wrong choice in a dictionary step, moving on or closing the exercise was easier than trying that step again.

**After:** Tap Try this step again without losing the earlier answers, even after reload. Both coding drafts stay put, and only a judged submission pays.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7750421120).

### S · Distinguish typed Python wins that used coaching · PR #378

**Release:** [PR #378](https://github.com/neffer77/l33t-interview-code/pull/378) went live in [Pages build `0370235`](https://github.com/neffer77/l33t-interview-code/actions/runs/49628708909/job/152870270562), independently checked at 12:30 p.m. Pacific.

**Before:** A typed win could read as unaided after the player used approach coaching on that job.

**After:** The receipt names a coached solve separately from code-piece assistance or an unaided typed win. Opening the menu or using Mixed review alone does not mark the job as coached. Rewards did not change.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7748852973).

### S · Keep failed Python checks visible while fixing code · PR #377

**Release:** [PR #377](https://github.com/neffer77/l33t-interview-code/pull/377) went live in [Pages build `e6d28e5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49615265692/job/152823767157), independently checked at 11:22 a.m. Pacific.

**Before:** Redrawing the editor replaced the reason a typed check failed with Ready.

**After:** Visible failures retain the example, expected value and actual value while the player edits. Hidden details stay private; a retry or new job replaces the result.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7746982540).

### S · Practice Python dictionary operations in Two Sum · PR #376

**Release:** [PR #376](https://github.com/neffer77/l33t-interview-code/pull/376) went live in [Pages build `6307e22`](https://github.com/neffer77/l33t-interview-code/actions/runs/49603156878/job/152783155470), independently checked at 10:23 a.m. Pacific.

**Before:** The approach picker named the right data structure but did not let the player practice its Python operations.

**After:** An optional exercise teaches creating the dictionary, looking up an earlier index and checking before storing. Both coding drafts are preserved, and only the judge pays.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7745337277).

### S · Keep Road planner Done clear on short phones · PR #375

**Release:** [PR #375](https://github.com/neffer77/l33t-interview-code/pull/375) went live in [Pages build `47b5294`](https://github.com/neffer77/l33t-interview-code/actions/runs/49590040000/job/152737460968), independently checked at 9:23 a.m. Pacific.

**Before:** Wrapped City actions could cover Done; tapping its visible position opened More instead.

**After:** The planner sits above the measured City controls and has a reachable Done button. Connected road painting and one-step Undo still work.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7743613169).

### S · Give the depot stock job a short Think first warm-up · PR #374

**Release:** [PR #374](https://github.com/neffer77/l33t-interview-code/pull/374) went live in [Pages build `74b2f7f`](https://github.com/neffer77/l33t-interview-code/actions/runs/49576191794/job/152685226716), verified at 8:11 a.m. Pacific.

**Before:** Think first on the stock depot started an unrelated Mixed review question instead of addressing when a buy can precede a sale.

**After:** Buy-before-sell recall plus an optional Python trace framed by the active depot job; Mixed review remains accessible.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7741699992).

### S · Credit Assisted Solve without claiming independent mastery · PR #373

**Release:** [PR #373](https://github.com/neffer77/l33t-interview-code/pull/373) went live in [Pages build `9215076`](https://github.com/neffer77/l33t-interview-code/actions/runs/49560758848/job/152646570736), verified at 7:23 a.m. Pacific.

**Before:** An assisted pass, including code transferred from Assemble, could display the same toolkit claim as an unassisted solve.

**After:** Mentor and bonus-research copy celebrate Python passing with code-piece help, including transferred Python, without changing rewards or independent progress.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7740055859).

### S · Count only placed buildings in City and Progress · PR #372

**Release:** [PR #372](https://github.com/neffer77/l33t-interview-code/pull/372) went live in [Pages build `2d1212f`](https://github.com/neffer77/l33t-interview-code/actions/runs/49548818928/job/152585848035), verified at 6:02 a.m. Pacific.

**Before:** The City and Progress building counters could show a negative number in a fresh town or include a building not yet placed.

**After:** Fresh and paid-but-unplaced cities show 0; a real map placement raises both counts to 1 and stays counted after reload.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7737635556).

### S · Distinguish bonus construction from the original lot · PR #371

**Release:** [PR #371](https://github.com/neffer77/l33t-interview-code/pull/371) went live in [Pages build `2aaa453`](https://github.com/neffer77/l33t-interview-code/actions/runs/49536677946/job/152538608019), verified at 4:53 a.m. Pacific.

**Before:** The reward made it hard to tell whether it was describing work on the original plot or starting a second building.

**After:** Labels separately started bonus buildings, not upgrades, and preserves the original job receipt and return target.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7735942313).

### S · Show where to place the first building · PR #370

**Release:** [PR #370](https://github.com/neffer77/l33t-interview-code/pull/370) went live in [Pages build `a93e19e`](https://github.com/neffer77/l33t-interview-code/actions/runs/49525169670/job/152499653477), verified at 3:52 a.m. Pacific.

**Before:** After choosing a first building, the map did not tell players where to put it.

**After:** After a funded starter purchase, City names the building and prompts an empty lot. Cancel preserves the paid building, and placement remains on the map.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7734103126).

### S · Keep the same neighborhood job visible in both coding modes · PR #369

**Release:** [PR #369](https://github.com/neffer77/l33t-interview-code/pull/369) went live in [Pages build `6b5cf7e`](https://github.com/neffer77/l33t-interview-code/actions/runs/49513727085/job/152458363400), verified at 2:41 a.m. Pacific.

**Before:** Switching between the Python editor and Assemble could make the reason for the neighborhood job disappear.

**After:** A real map job carries its plot-specific ask into Write Python and Assemble, without changing saved drafts or rewards.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7732476544).

### S · Starter catalog shows the real cost of both first builds · PR #367

**Release:** [PR #367](https://github.com/neffer77/l33t-interview-code/pull/367) went live in [Pages build `f80bf7c`](https://github.com/neffer77/l33t-interview-code/actions/runs/49501465760/job/152415230426), verified at 1:33 a.m. Pacific.

**Before:** The starter catalog used icon-heavy price tags, hiding the full charge and what the starter supplies covered.

**After:** Both starter cards name Coins, Materials and Trade, explain starter coverage, and match the actual one-time charge without changing ordinary prices.

**Verification:** [Public browser and release evidence](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7730647707).

### S · Explain Daily Quest credit · PR #366

**Release:** [PR #366](https://github.com/neffer77/l33t-interview-code/pull/366) went live in [Pages build `108abaf`](https://github.com/neffer77/l33t-interview-code/actions/runs/49490487832/job/152384795634), verified at 12:42 a.m. Pacific.

**Before:** The quest wording made it sound like any accepted solve would count, even when an assisted starter or replay did not.

**After:** The quest names the exception: a first ordinary Assemble solve counts, but the assisted starter still only unlocks construction and assisted replays do not advance the quest. Eligible typed reviews still count. No reward rules changed.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49490487832/artifacts/16859746418) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7728921564).

## December 14, 2026 · 21 shipped · 30 weighted

### S · Assemble Combination Sum · PR #365

**Release:** [PR #365](https://github.com/neffer77/l33t-interview-code/pull/365) went live in [Pages build `1f81e99`](https://github.com/neffer77/l33t-interview-code/actions/runs/49480851952/job/152348384407), verified at 11:33 p.m. Pacific.

**Before:** The existing backtracking job had no touch board, and a premature stop could miss a reusable candidate in unsorted input.

**After:** Eight pieces keep the same index when taking a candidate and advance only when skipping it. The hidden [9, 2] case catches a premature break; first acceptance earns Compute.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49480851952/artifacts/16854711559) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7727339369).

### S · Assemble Subsets · PR #364

**Release:** [PR #364](https://github.com/neffer77/l33t-interview-code/pull/364) went live in [Pages build `5d7536e`](https://github.com/neffer77/l33t-interview-code/actions/runs/49471940212/job/152316620593), verified at 10:27 p.m. Pacific.

**Before:** Typing the whole subset builder on a phone made it easy to miss how new subsets are formed.

**After:** Five pieces copy each subset before including the next value. A zero/negative input checks that the solver uses values, not positions. First acceptance earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49471940212/artifacts/16851570474) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7725938234).

### S · Assemble Lowest Common Ancestor in a BST · PR #362

**Release:** [PR #362](https://github.com/neffer77/l33t-interview-code/pull/362) went live in [Pages build `7fabba5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49462513467/job/152284259398), verified at 9:15 p.m. Pacific.

**Before:** Players had to type the full walk to the ancestor by hand.

**After:** Four pieces use strict comparisons to choose a branch, so a target can itself be the common ancestor. First acceptance earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49462513467/artifacts/16845722126) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7724576337).

### S · Assemble Kth Smallest in a BST · PR #361

**Release:** [PR #361](https://github.com/neffer77/l33t-interview-code/pull/361) went live in [Pages build `c45b08d`](https://github.com/neffer77/l33t-interview-code/actions/runs/49453702883/job/152249606156), verified at 7:58 p.m. Pacific.

**Before:** There was no touch path for seeing how a stack visits BST values in sorted order.

**After:** Seven pieces use a Python list stack to traverse left first and count values in order. A hidden case catches counting a right child too early; first acceptance earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49453702883/artifacts/16841203923) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7723032648).

### S · Assemble Validate Binary Search Tree · PR #360

**Release:** [PR #360](https://github.com/neffer77/l33t-interview-code/pull/360) went live in [Pages build `644b977`](https://github.com/neffer77/l33t-interview-code/actions/runs/49444244468/job/152220277972), verified at 6:53 p.m. Pacific.

**Before:** Local parent comparisons can miss a value that violates a more distant ancestor’s rule.

**After:** Seven pieces pass strict inherited bounds down the tree; the acceptance case catches comparisons to the parent alone. First acceptance earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49444244468/artifacts/16837847142) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7721796527).

### S · Assemble Binary Tree Level Order Traversal · PR #359

**Release:** [PR #359](https://github.com/neffer77/l33t-interview-code/pull/359) went live in [Pages build `f39e8c5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49432126011/job/152184281598), verified at 5:39 p.m. Pacific.

**Before:** The phone editor offered no touch path for writing a FIFO queue and batching each level.

**After:** Eight pieces use deque with append and popleft, processing a fixed batch per level. The judge rejects discarding distinct nodes with equal values; first acceptance earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49432126011/artifacts/16833302375) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7720588230).

### S · Assemble Same Tree · PR #358

**Release:** [PR #358](https://github.com/neffer77/l33t-interview-code/pull/358) went live in [Pages build `e2a95a2`](https://github.com/neffer77/l33t-interview-code/actions/runs/49420842136/job/152146921392), verified at 4:29 p.m. Pacific.

**Before:** The tree comparison required typing from scratch, and visual shape alone was an easy wrong shortcut.

**After:** Five pieces compare node values as well as both branches. A nested mismatch tests the distinction, and an accepted first solve earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49420842136/artifacts/16828725639) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7719087830).

### M · Carry Assemble work into Write Python · PR #357

**Release:** [PR #357](https://github.com/neffer77/l33t-interview-code/pull/357) went live in [Pages build `a51a0f5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49410336002/job/152105969222), verified at 3:17 p.m. Pacific.

**Before:** Switching to the editor could display a blank starter even after assembling code.

**After:** Write Python carries the exact partial or complete work with indentation. Existing typed work stays unless the player explicitly replaces it; passing Python is still required for the assisted reward.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49410336002/artifacts/16819613465) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/355#issuecomment-7717523228).

### S · Assemble Maximum Depth of Binary Tree · PR #354

**Release:** [PR #354](https://github.com/neffer77/l33t-interview-code/pull/354) went live in [Pages build `72b6bb1`](https://github.com/neffer77/l33t-interview-code/actions/runs/49396607788/job/152061777656), verified at 2:09 p.m. Pacific.

**Before:** Players had to write the entire depth calculation or could overlook the deeper branch.

**After:** Four pieces visit both branches and return one plus the larger depth. The deeper-left test rejects following only the right child; first acceptance earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49396607788/artifacts/16814653041) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7715663043).

### S · Assemble Invert Binary Tree · PR #353

**Release:** [PR #353](https://github.com/neffer77/l33t-interview-code/pull/353) went live in [Pages build `ca18484`](https://github.com/neffer77/l33t-interview-code/actions/runs/49386453571/job/152022933341), verified at 1:14 p.m. Pacific.

**Before:** The tree inversion mission required typing the whole recursive solution on a phone.

**After:** Five pieces swap both child links, then recurse even when only one branch exists. An accepted first solve earns Research.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49386453571/artifacts/16809553861) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7714434884).

### S · City Build catalog motion and focus · PR #351

**Release:** [PR #351](https://github.com/neffer77/l33t-interview-code/pull/351) went live in [Pages build `405bfb1`](https://github.com/neffer77/l33t-interview-code/actions/runs/49344058445/job/151871631958), verified at 9:49 a.m. Pacific.

**Before:** Opening the ordinary Build catalog was abrupt, and keyboard Close left focus on the page.

**After:** The panel fades in without moving taps, opens instantly with reduced motion, and returns keyboard focus to Build when closed. Placement does not lose focus.

**Verification:** [Public browser and Chromium Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49344058445/artifacts/16791811483) and [release details and test results](https://github.com/neffer77/l33t-interview-code/issues/271#issuecomment-7708567362).

### M · Assemble Redundant Connection · PR #349

**Release:** [PR #349](https://github.com/neffer77/l33t-interview-code/pull/349) went live in [Pages build `86baae1`](https://github.com/neffer77/l33t-interview-code/actions/runs/49332697700/job/151839880324), verified at 9:05 a.m. Pacific.

**Before:** The existing Graphs & Traversal job required typing the full Union-Find solution on a phone. Seeing both endpoints can look like enough evidence that an edge closes a cycle.

**After:** Nine tappable Python pieces find the two set representatives and join the smaller set when they differ. The case `[[1,2],[3,4],[2,3],[1,4]]` distinguishes seen vertices from a connected path. The first accepted assisted solve pays the normal Research reward once; replay pays no extra and both drafts survive reload.

**Verification:** [320×390 real Python acceptance](https://github.com/neffer77/l33t-interview-code/actions/runs/49332697700/job/151805917718), [11,694 independent edge-order checks](https://github.com/neffer77/l33t-interview-code/actions/runs/49332697700/job/151805917556), [five public browser views and installed Chromium Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49332697700/artifacts/16785472807), and [repo coordination](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7707239364).

### M · Assemble Minimum Path Sum · PR #347

**Release:** [PR #347](https://github.com/neffer77/l33t-interview-code/pull/347) went live in [Pages build `0a4f476`](https://github.com/neffer77/l33t-interview-code/actions/runs/49321100352/job/151790427288), verified at 8:04 a.m. Pacific.

**Before:** The existing Dynamic Programming mission required typing the whole solution on a phone. The original checks did not catch always taking the cheaper adjacent cell when tracing the path backwards.

**After:** Seven touch-friendly Python pieces compare cumulative costs from above and left using one rolling row. The first accepted assisted solve earns Compute once; replay is free, and Assemble and Write Python keep separate drafts.

**Verification:** [320×390 real Python](https://github.com/neffer77/l33t-interview-code/actions/runs/49321100352/job/151764315540) rejected the neighbor shortcut and confirmed reward and reload behavior. [21,297 independent right/down path checks](https://github.com/neffer77/l33t-interview-code/actions/runs/49321100352/job/151764314566), [public browser and Chrome Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49321100352/artifacts/16775098750), and [coordination notes](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7705697425).

### M · Assemble Number of Connected Components · PR #346

**Release:** [PR #346](https://github.com/neffer77/l33t-interview-code/pull/346) went live in [Pages build `596be70`](https://github.com/neffer77/l33t-interview-code/actions/runs/49310871083/job/151753238395), verified at 7:18 a.m. Pacific.

**Before:** The existing Graphs & Traversal mission required typing, even for players practicing on a phone.

**After:** Eight touch-friendly Python pieces use a visited set and a list stack to explore every component. Two connected pairs plus an isolated node count as three. The first passing assisted solve pays Research once and both drafts survive reload.

**Verification:** [320×390 Python and reward acceptance](https://github.com/neffer77/l33t-interview-code/actions/runs/49310871083/job/151727744909), [public browser checks and artifact](https://github.com/neffer77/l33t-interview-code/actions/runs/49310871083/artifacts/16768608964), and [repo evidence](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7703918443).

### M · Assemble Valid Palindrome and keep Think first focus · PR #344

**Release:** [PR #344](https://github.com/neffer77/l33t-interview-code/pull/344) went live in [Pages build `cca34e4`](https://github.com/neffer77/l33t-interview-code/actions/runs/49298747317/job/151707517534), verified at 6:14 a.m. Pacific.

**Before:** Valid Palindrome did not have a same-mission Assemble board. Repainting the Code card could also lose focus when leaving Think first.

**After:** Seven two-pointer Python pieces skip punctuation without skipping digits. The `0P` case shows why keeping digits matters. The first assisted Python pass pays Materials once; returning from Think first keeps focus on the right button when the same Code card redraws.

**Verification:** [320×390 Python and 390×500 focus acceptance](https://github.com/neffer77/l33t-interview-code/actions/runs/49298747317/job/151685067536), [public browser artifact](https://github.com/neffer77/l33t-interview-code/actions/runs/49298747317/artifacts/16760687325), and [repo evidence](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7702351798).

### M · Assemble Find Minimum in Rotated Sorted Array · PR #343

**Release:** [PR #343](https://github.com/neffer77/l33t-interview-code/pull/343) went live in [Pages build `be1923a`](https://github.com/neffer77/l33t-interview-code/actions/runs/49280875076/job/151644678455), verified at 4:40 a.m. Pacific.

**Before:** The existing Age III Search job originally required typing the whole solution.

**After:** Six touch-friendly Python slices show when to keep the midpoint and when to move past it. The added hidden case `[5,6,1,2,3]` catches discarding the first midpoint. The first real assisted pass pays ordinary Research exactly once; both drafts survive reload.

**Verification:** [320×390 Python acceptance](https://github.com/neffer77/l33t-interview-code/actions/runs/49280875076/job/151623071878), [public rollout](https://github.com/neffer77/l33t-interview-code/actions/runs/49280875076/job/151644678455), and [coordination notes](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7700412867). [Public browser artifacts](https://github.com/neffer77/l33t-interview-code/actions/runs/49280875076/artifacts/16751815707).

### S · Show the real City reward in ordinary Assemble · PR #341

**Release:** [PR #341](https://github.com/neffer77/l33t-interview-code/pull/341) went live in [Pages build `d830fca`](https://github.com/neffer77/l33t-interview-code/actions/runs/49271506361/job/151616320420), verified at 3:53 a.m. Pacific.

**Before:** Ordinary Assemble did not identify the City resource before solving.

**After:** The challenge shows its actual resource (for example Trade, Materials or Research), and on an already-cleared job says there is no new first-solve reward. Payout and judging are unchanged.

**Verification:** [Real City lots and short-phone Python](https://github.com/neffer77/l33t-interview-code/actions/runs/49271506361/job/151590668466) and [public acceptance](https://github.com/neffer77/l33t-interview-code/actions/runs/49271506361/job/151616320420). [Public browser artifacts](https://github.com/neffer77/l33t-interview-code/actions/runs/49271506361/artifacts/16747777476).

### M · Assemble Largest Rectangle in Histogram in Code · PR #339

**Release:** [PR #339](https://github.com/neffer77/l33t-interview-code/pull/339) went live in [Pages build `22bb512`](https://github.com/neffer77/l33t-interview-code/actions/runs/49262141819/job/151578360503), verified at 2:47 a.m. Pacific.

**Before:** The ordinary Structures challenge required typing the entire solution. Two Python shortcuts passed the original examples and hidden cases.

**After:** Eight touch-friendly pieces use a Python list as a LIFO stack: push with `append()`, peek with `[-1]`, and remove with `pop()`. When a shorter bar arrives, keep the earliest left edge; append a final zero to the loop input to close outstanding rectangles without changing the player’s input. The first real all-tests pass earns the usual Trade reward; replay doesn’t pay again, and both drafts are saved.

**Verification:** The [320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49262141819/job/151558535221) checked `[2,1,2] → 3` and `[2,4,4] → 8`, first payout, replay and saved drafts. The canonical code matched an independent brute-force interval solver on 21,845 histograms. [Public evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49262141819/artifacts/16740464253) covers five browser layouts and Chromium Home Screen.

### S · Keep the Assemble Python preview open through phone edits · PR #337

**Release:** [PR #337](https://github.com/neffer77/l33t-interview-code/pull/337) went live in [Pages build `a109e75`](https://github.com/neffer77/l33t-interview-code/actions/runs/49252042799/job/151543693319), verified at 1:51 a.m. Pacific.

**Before:** Selecting or editing a placed tile could close the Python preview, hiding what changed and making a player reopen it repeatedly on a phone.

**After:** The preview stays open through selecting, reordering, indenting, removing, adding and Undo on the same board. A deliberate close stays closed; a different mission or Library board starts closed. The summary is a 44px touch target, and focus stays on a reachable edit control. No change to the judge, first reward or saved drafts.

**Verification:** The [320×390 Chromium route](https://github.com/neffer77/l33t-interview-code/actions/runs/49252042799/job/151524298906) checked rendered Python, focus, edits/Undo, explicit closing and mission isolation. [Public evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49252042799/artifacts/16737695399) covers five browser layouts and Chromium Home Screen.

### M · Assemble Minimum Window Substring in Code · PR #335

**Release:** [PR #335](https://github.com/neffer77/l33t-interview-code/pull/335) went live in [Pages build `aed5e06`](https://github.com/neffer77/l33t-interview-code/actions/runs/49241900942/job/151507380564), verified at 12:50 a.m. Pacific.

**Before:** The existing Age III Arrays & Windows job required typing the entire solution.

**After:** Eleven touch-friendly Python pieces teach the player to track required letter counts and shrink only while the target is covered. For target `AABC`, `ABBC` cannot win: it is missing a second A. The first accepted solve pays the usual Materials; replay is free and keeps a separate draft from Write Python.

**Verification:** The [320×390 Chromium route](https://github.com/neffer77/l33t-interview-code/actions/runs/49241900942/job/151490194013) used real Python, rejected the repeated-letter shortcut, and verified one payout and separate drafts after reload. The solution matched 43,720 independent multiset cases. [Public evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49241900942/artifacts/16731038755) covers five browser layouts and Chromium Home Screen.

### M · Assemble Longest Repeating Character Replacement in Code · PR #333

**Release:** [PR #333](https://github.com/neffer77/l33t-interview-code/pull/333) went live in [Pages build `1594de0`](https://github.com/neffer77/l33t-interview-code/actions/runs/49234291754/job/151484503513).

**Before:** The existing Age III Arrays & Windows job required typing the whole answer on a phone.

**After:** Eight touch-friendly Python pieces teach counting letters, checking the replacement budget and moving the left edge. With `AABBB` and one replacement, start at the second A to turn `ABBB` into `BBBB`. The first accepted solve earns the usual Materials reward. Replay is free and keeps a separate draft from Write Python.

**Verification:** The [320×390 Chromium route](https://github.com/neffer77/l33t-interview-code/actions/runs/49234291754/job/151465345070) ran real Python, caught a prefix-only solution and confirmed one payout and separate drafts. The solution matched 13,120 independent oracle cases. [Public evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49234291754/artifacts/16729805287) covers five browser layouts and Chromium Home Screen.

## December 13, 2026 · 22 shipped · 44 weighted

### M · Assemble Container With Most Water in Code · PR #331

**Release:** [PR #331](https://github.com/neffer77/l33t-interview-code/pull/331) went live in [Pages build `eeeaf3e`](https://github.com/neffer77/l33t-interview-code/actions/runs/49227031427/job/151459578429).

**Before:** The existing Age III Arrays & Windows job required typing the whole solution on a phone.

**After:** Seven touch-friendly Python pieces teach width × shorter height and why to move the shorter wall. The first accepted assisted solve earns the usual Materials reward. Replay is free and keeps its own draft separate from Write Python.

**Verification:** The [320×390 Chromium route](https://github.com/neffer77/l33t-interview-code/actions/runs/49227031427/job/151441784022) used the real judge and one Materials payout. A decreasing-heights case rejected moving only the left wall, and 19,525 cases matched an all-pairs oracle. [Public evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49227031427/artifacts/16725347908) covers five browser layouts and Chromium Home Screen; these checks measure compatibility, not learning transfer.

### M · Assemble Search in Rotated Sorted Array in Code · PR #329

**Release:** [PR #329](https://github.com/neffer77/l33t-interview-code/pull/329) went live in [Pages build `5f176c4`](https://github.com/neffer77/l33t-interview-code/actions/runs/49220971660/job/151434779129).

**Before:** The existing Age III mission required typing the whole solution on a phone.

**After:** Six touch-friendly Python pieces teach players to check the midpoint, find the sorted half and keep the half that can contain the target. The first accepted assisted solve earns the usual Research reward. Replay is free, and Assemble and Write Python keep separate drafts.

**Verification:** [The 320×390 Chromium route](https://github.com/neffer77/l33t-interview-code/actions/runs/49220971660/job/151422287072) exercised real Python, one Research payout and reload. A hidden case caught ignoring the sorted right half; 24,464 inputs matched a linear search oracle. The [public browser evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49220971660/artifacts/16722776568) covers five layouts and Chromium Home Screen launch. This is compatibility evidence, not a learning outcome.

### M · Assemble Group Anagrams in Code · PR #327

**Release:** [PR #327](https://github.com/neffer77/l33t-interview-code/pull/327) went live in [Pages build `d0b02f5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49215292938/job/151417061923).

**Before:** The existing Age III mission required typing the whole solution on a phone. Using just the distinct letters could pass the original cases, even though it would lump together words with different letter counts.

**After:** Five editable Python pieces build a dictionary keyed by sorted letters. `abb` and `bab` group together, but `aab` does not. The real judge accepts different ordering within and between groups. The first passing Assemble solve earns the normal Trade reward; replay pays nothing, and the typed and tile drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49215292938/job/151404222635) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49215292938/artifacts/16720268607) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7688801950).

### M · Assemble Jump Game in Code and keep approach examples open · PR #325

**Release:** [PR #325](https://github.com/neffer77/l33t-interview-code/pull/325) went live in [Pages build `86bd80a`](https://github.com/neffer77/l33t-interview-code/actions/runs/49208919011/job/151398989800).

**Before:** The Age III mission required typing the whole solution on a phone. The **More approach examples** menu could also close when the same Code challenge refreshed in place.

**After:** Six editable Python pieces track the farthest tile you can reach. The hidden `[2, 0, 0]` case rewards jumping past a zero rather than treating every zero as a wall. The first passing Assemble solve earns the normal Materials reward; replay pays nothing and both drafts restore separately. An open approach menu survives a refresh of the same challenge, and still closes when you choose another example.

**Evidence:** [Real 320×390 Python route and 390×500 disclosure redraw](https://github.com/neffer77/l33t-interview-code/actions/runs/49208919011/job/151383753598) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49208919011/artifacts/16717233760) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7687896305).

### M · Assemble Partition Equal Subset Sum in Code · PR #323

**Release:** [PR #323](https://github.com/neffer77/l33t-interview-code/pull/323) went live in [Pages build `19cc03a`](https://github.com/neffer77/l33t-interview-code/actions/runs/49199516917/job/151368202392).

**Before:** The original Age III job required typing a whole subset-sum solution on a phone. Both examples passed an incorrect loop that could reuse an item.

**After:** Seven editable Python pieces reject odd totals, work toward half, and build new sums from the old set before merging. The hidden `[2, 2, 3, 5]` case makes accidental reuse visible: there is only one 3, so two 3s cannot make 6. The first passing solve earns the ordinary assisted city reward; replay pays nothing and the typed and Assemble drafts return separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49199516917/job/151353492476) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49199516917/artifacts/16714475821) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7686484736).

### M · Assemble Longest Increasing Subsequence in Code · PR #321

**Release:** [PR #321](https://github.com/neffer77/l33t-interview-code/pull/321) went live in [Pages build `c89a947`](https://github.com/neffer77/l33t-interview-code/actions/runs/49193562017/job/151348686050).

**Before:** The existing Age III Dynamic Programming mission required typing the logic on a phone.

**After:** Seven editable Python pieces use `bisect_left` to find the first tail at least as large as the new number. Append to extend the best length, or replace that tail with the new value. Four equal numbers still give length one, not four. The first passing solve earns the usual assisted city reward. Replay pays nothing, and both drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49193562017/job/151334154676) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49193562017/artifacts/16711102548) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7685640018).

### M · Assemble Unique Paths in Code · PR #319

**Release:** [PR #319](https://github.com/neffer77/l33t-interview-code/pull/319) went live in [Pages build `7d97c6d`](https://github.com/neffer77/l33t-interview-code/actions/runs/49187025086/job/151327199939).

**Before:** The existing Unique Paths mission required typing the grid traversal and count updates on a phone.

**After:** Five editable Python pieces keep one row of counts. The old value at a column is the count from above; the updated neighbor is the count from the left. A five-cell column still has only one route, and a hidden check rejects the shortcut that counts the cells. The first passing solve earns the usual assisted city reward. Replay pays nothing and both drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49187025086/job/151313009220) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49187025086/artifacts/16708701178) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7684607369).

### M · Assemble Decode Ways in Code · PR #317

**Release:** [PR #317](https://github.com/neffer77/l33t-interview-code/pull/317) went live in [Pages build `a069902`](https://github.com/neffer77/l33t-interview-code/actions/runs/49181228864/job/151303617841).

**Before:** The existing Decode Ways mission required typing the counting rules on a phone.

**After:** Nine editable Python pieces count one nonzero digit or a pair from `10` to `26`. The hidden case `230` rejects a shortcut that accepts every pair ending in zero. The first passing solve earns the usual assisted city reward; replay pays nothing, and Python and Assemble drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49181228864/job/151294355947) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49181228864/artifacts/16704863641) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7683724694).

### M · Assemble House Robber in Code · PR #315

**Release:** [PR #315](https://github.com/neffer77/l33t-interview-code/pull/315) went live in [Pages build `598acf0`](https://github.com/neffer77/l33t-interview-code/actions/runs/49175835450/job/151287835386).

**Before:** The existing House Robber mission required typing the state updates and decision on a phone.

**After:** Seven editable Python pieces compare taking the current house plus the best total two houses back with skipping it, then advance both remembered totals together. The existing hidden case `[2,1,1,2]` shows why taking every other house can miss the best route. The first passing solve earns the normal assisted city reward; replay pays nothing and both progress drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49175835450/job/151277058378) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49175835450/artifacts/16703482965) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7682843676).

### M · Assemble Word Search in Code · PR #313

**Release:** [PR #313](https://github.com/neffer77/l33t-interview-code/pull/313) went live in [Pages build `79231c3`](https://github.com/neffer77/l33t-interview-code/actions/runs/49169998541/job/151268266115).

**Before:** The existing Word Search mission required typing the recursive search and backtracking on a phone.

**After:** Nine editable Python pieces show the stopping rule and the recursive call for the next letter. Mark a cell while it is on the current path, then remove the mark before returning so another route can use that cell. A hidden branch rejects the solution that never undoes its marks. The first passing solve earns the normal assisted city reward; replay pays nothing and both drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49169998541/job/151258336793) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49169998541/artifacts/16701076984) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7681916252).

### M · Assemble Rotting Oranges in Code · PR #311

**Release:** [PR #311](https://github.com/neffer77/l33t-interview-code/pull/311) went live in [Pages build `e4c4a54`](https://github.com/neffer77/l33t-interview-code/actions/runs/49165172114/job/151252653594).

**Before:** You had to type the multi-source grid traversal to solve the existing Rotting Oranges mission on a phone.

**After:** Nine editable Python pieces put every rotten orange into a `deque` before the clock starts. Each minute only processes the cells already queued at its start. The hidden two-source corridor rejects a solution that queues just one starting orange. The first passing solve earns the normal assisted city reward, and the two drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49165172114/job/151242905826) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49165172114/artifacts/16698913488) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7681162618).

### M · Assemble Course Schedule in Code · PR #309

**Release:** [PR #309](https://github.com/neffer77/l33t-interview-code/pull/309) went live in [Pages build `06fea8b`](https://github.com/neffer77/l33t-interview-code/actions/runs/49160224716/job/151239626655).

**Before:** Course Schedule required typing the dependency walk on a phone.

**After:** Nine editable Python pieces use a `deque`. Add unblocked courses to the back with `append()`; take the oldest from the front with `popleft()`. The hidden disconnected cycle shows why finishing some courses does not mean all are possible. The first passing board earns the usual assisted city reward, and both drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49160224716/job/151227117280) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49160224716/artifacts/16697855117) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7680534660).

### M · Assemble Top K Frequent Elements in Code · PR #307

**Release:** [PR #307](https://github.com/neffer77/l33t-interview-code/pull/307) went live in [Pages build `0c58868`](https://github.com/neffer77/l33t-interview-code/actions/runs/49155314745/job/151221892198).

**Before:** Top K Frequent required typing the whole solution on a phone, and the judge could reject the right values in a different order.

**After:** Nine editable Python pieces use a `Counter` and a heap to keep the most frequent numbers, not the biggest. Any correct output order passes, but counting only the first few values can miss a number that becomes common later. The first passing board earns the usual city reward; both drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49155314745/job/151211369549) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49155314745/artifacts/16694609612) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7679693951).

### M · Assemble Kth Largest Element in Code · PR #305

**Release:** [PR #305](https://github.com/neffer77/l33t-interview-code/pull/305) went live in [Pages build `894808b`](https://github.com/neffer77/l33t-interview-code/actions/runs/49149447610/job/151204039570).

**Before:** Kth Largest required typing the whole heap solution on a phone.

**After:** Seven editable Python pieces keep the largest `k` values in a small heap. Repeated values count separately, and a negative-number test catches an incorrectly zero-padded heap. The first passing board earns the usual city reward, with separate typed and Assemble drafts and no repeat payout.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49149447610/job/151192716768) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49149447610/artifacts/16692213092) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7679036226).

### M · Assemble Longest Substring in Code · PR #303

**Release:** [PR #303](https://github.com/neffer77/l33t-interview-code/pull/303) went live in [Pages build `6418cf5`](https://github.com/neffer77/l33t-interview-code/actions/runs/49144611311/job/151189469571).

**Before:** Longest Substring required typing the sliding-window solution on a phone.

**After:** Eight editable Python pieces use a dictionary to remember the last index of each character. The `abba` case catches moving the window backward when a repeat is already outside it. First assisted acceptance pays the usual city reward; replay is free, and both drafts restore separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49144611311/job/151177225939) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49144611311/artifacts/16690442748) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7678212147).

### M · Assemble Coin Change in Code · PR #301

**Release:** [PR #301](https://github.com/neffer77/l33t-interview-code/pull/301) went live in [Pages build `d804eb1`](https://github.com/neffer77/l33t-interview-code/actions/runs/49139571103/job/151170366096).

**Before:** Coin Change required typing its dynamic-programming solution on a phone.

**After:** Nine editable Python pieces build the fewest-coin answer from smaller amounts. For a target of 6 and denominations 1, 3, and 4, a hidden case catches grabbing 4 first instead of using two 3s. The first passing board earns the usual assisted city reward; replay is free and both drafts survive reload.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49139571103/job/151161098977) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49139571103/artifacts/16687808319) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7677437091).

### M · Assemble Number of Islands in Code · PR #299

**Release:** [PR #299](https://github.com/neffer77/l33t-interview-code/pull/299) went live in [Pages build `f415b19`](https://github.com/neffer77/l33t-interview-code/actions/runs/49134197985/job/151155820534).

**Before:** Number of Islands required typing the entire grid traversal on a phone.

**After:** Nine editable Python pieces teach how to use a stack and a set to explore all four directions and count each island once. A grid that bends back upward catches a right/down-only solution. The real Code judge grants the ordinary assisted reward once; both drafts survive reload.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49134197985/job/151144073597) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49134197985/artifacts/16685949756) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7676601896).

### M · Assemble Meeting Rooms in Code · PR #297

**Release:** [PR #297](https://github.com/neffer77/l33t-interview-code/pull/297) went live in [Pages build `20ab8e7`](https://github.com/neffer77/l33t-interview-code/actions/runs/49123830582/job/151118638243).

**Before:** Meeting Rooms required typing the entire solution on a phone.

**After:** Six editable Python pieces sort the meetings and check adjacent time slots. A hidden test catches treating back-to-back meetings as overlapping. The first passing board earns the usual assisted city reward. Replays do not pay again, and typed and Assemble drafts reload separately.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49123830582/job/151110965757) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49123830582/artifacts/16680863563) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7675068488).

### M · Assemble Product of Array Except Self in Code · PR #294

**Release:** [PR #294](https://github.com/neffer77/l33t-interview-code/pull/294) went live in [Pages build `2137764`](https://github.com/neffer77/l33t-interview-code/actions/runs/49117545100/job/151099634208).

**Before:** Product of Array Except Self required typing the whole solution, including two passes, on a phone.

**After:** Nine editable Python pieces build prefix and suffix products without division. A two-zero test catches a shortcut that passes both examples. The first passing board earns the usual assisted city reward. Replays do not pay again, and both drafts stay separate after reload.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49117545100/job/151091182829) · [Five public browser views and Chrome Home Screen](https://github.com/neffer77/l33t-interview-code/actions/runs/49117545100/artifacts/16679215517) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7674118877).

### M · Assemble Merge Intervals in Code · PR #292

**Release:** [PR #292](https://github.com/neffer77/l33t-interview-code/pull/292) went live in [Pages build `d1a3d5d`](https://github.com/neffer77/l33t-interview-code/actions/runs/49112125384/job/151084977565), which includes the test-only [rollout repair #295](https://github.com/neffer77/l33t-interview-code/pull/295). The original rollout stopped before deployment.

**Before:** Merge Intervals had to be typed in full on a phone.

**After:** Six editable pieces solve the real Code mission. The Python judge catches a contained interval that incorrectly shortens the merged range. The first passing board earns the usual assisted city reward; drafts stay separate, and repeats do not pay again.

**Evidence:** [Real 320×390 Python route](https://github.com/neffer77/l33t-interview-code/actions/runs/49112125384/job/151074100636) · [Five public browser views and Chrome Home Screen evidence](https://github.com/neffer77/l33t-interview-code/actions/runs/49112125384/artifacts/16677042334) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7673428058).

### M · Assemble three Practice Library problems in real Code missions · PR #290

**Release:** [PR #290](https://github.com/neffer77/l33t-interview-code/pull/290) went live in [Pages build `7aed7d3`](https://github.com/neffer77/l33t-interview-code/actions/runs/49099595509/job/151042980347).

**Before:** The tiles for Contains Duplicate, Search Insert Position, and Valid Anagram were only separate practice.

**After:** Each real Code mission now accepts its own Assemble board with the ordinary Python judge and one assisted first reward. Practice Library is still nonpaying and its draft stays separate from both Code drafts.

**Evidence:** [Actual Python routes](https://github.com/neffer77/l33t-interview-code/actions/runs/49099595509/job/151034429075) · [Public artifacts](https://github.com/neffer77/l33t-interview-code/actions/runs/49099595509/artifacts/16671526431) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7671195522). Real Chromium phone routes covered all three scored boards and nonpaying Library, followed by five public viewport checks and the Chrome Home Screen launch.

### M · Assemble 3Sum and Daily Temperatures in Code · PR #288

**Release:** [PR #288](https://github.com/neffer77/l33t-interview-code/pull/288) first went live in [Pages build `dc21071`](https://github.com/neffer77/l33t-interview-code/actions/runs/49093815934/job/151024462254), which includes the deployment fix [PR #291](https://github.com/neffer77/l33t-interview-code/pull/291). The earlier rollout did not deploy.

**Before:** 3Sum and Daily Temperatures had to be typed in full on a phone.

**After:** Assemble solves the same Code missions with editable pieces and the ordinary Python judge. A first correct board earns one assisted city reward; the typed and assembled drafts stay separate, and replays do not pay again.

**Evidence:** [Actual Python routes](https://github.com/neffer77/l33t-interview-code/actions/runs/49093815934/job/151016109247) · [Public artifacts](https://github.com/neffer77/l33t-interview-code/actions/runs/49093815934/artifacts/16668702636) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7670353055). Real Chromium phone routes covered public examples, hidden rejection and one assisted reward for both boards, followed by five public viewport checks and the Chrome Home Screen launch.

## December 12, 2026 · 26 shipped · 29 weighted

### M · Assemble Stock Prices and Binary Search on your city job · PR #282

**Release:** [PR #282](https://github.com/neffer77/l33t-interview-code/pull/282) first shipped in [Pages build `66d1ac4`](https://github.com/neffer77/l33t-interview-code/actions/runs/49078329633/job/150975705249), which includes [PR #287](https://github.com/neffer77/l33t-interview-code/pull/287). The earlier builds stopped before deployment.

**Before:** Completing either city job on a phone required writing the Python solution in the text editor.

**After:** Assemble solves the same Stock Prices or Binary Search job on either the house or park route. The regular judge runs public and hidden tests. A first pass earns the usual assisted reward on the original plot. The typed and assembled drafts stay separate, and replays don't pay again.

**Evidence:** [Four real judge routes](https://github.com/neffer77/l33t-interview-code/actions/runs/49078329633/job/150967393440) · [local browser artifacts](https://github.com/neffer77/l33t-interview-code/actions/runs/49078329633/artifacts/16661583886) · [verified public release](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7668132743). Five deployed viewports and the public Chrome Home Screen launch passed. No native iPhone or interview-transfer claim.

### S · See what the first building adds right on the map · PR #280

**Release:** [PR #280](https://github.com/neffer77/l33t-interview-code/pull/280) shipped in [Pages build `f8df906`](https://github.com/neffer77/l33t-interview-code/actions/runs/49051233288/job/150887180406). Five public browser viewports and Home Screen passed.

**Before:** The first paid house and park placements didn't show why each type mattered at the spot you chose.

**After:** The first Housing Block shows +25 base capacity over its roof; the first Recovery Park shows +8 base happiness beside its leaf marker. You can start the next job immediately or stay on the map. The cue respects reduced motion and doesn't replay on reload. Build costs did not change.

**Evidence:** [Real earned house and park player checks, before and at placement](https://github.com/neffer77/l33t-interview-code/actions/runs/49051233288/artifacts/16650535873) · [release proof](https://github.com/neffer77/l33t-interview-code/issues/271#issuecomment-7664148004).


### M · Solve the city’s Valid Parentheses job with Assemble · PR #279

**Release:** [PR #279](https://github.com/neffer77/l33t-interview-code/pull/279) shipped in [Pages build `f8f8eb3`](https://github.com/neffer77/l33t-interview-code/actions/runs/49047552986/job/150875194075). Five public browser viewports and Home Screen passed.

**Before:** The practice library couldn't complete the active Valid Parentheses city job.

**After:** Assemble that exact job with seven editable Python pieces or write your own Python. The standard judge runs public and hidden tests. The first passing board earns the usual reward on the original lot, marked assisted. Both drafts are kept, and repeating it doesn't pay again or count as unassisted practice.

**Evidence:** [Real earned House and Park routes](https://github.com/neffer77/l33t-interview-code/actions/runs/49047552986/job/150868518129) rejected an examples-only board, then paid the correct solution once. [Release notes](https://github.com/neffer77/l33t-interview-code/issues/276#issuecomment-7663620875). This covers Valid Parentheses, not the whole catalogue or measured interview transfer.

### S · Use one Think first button and tap Python stack operations · PR #277

**Release:** [PR #277](https://github.com/neffer77/l33t-interview-code/pull/277) passed [Pages attempt 2](https://github.com/neffer77/l33t-interview-code/actions/runs/49040154604/attempts/2) on the unchanged build `21b6e5a`. Five public viewports and Home Screen passed.

**Before:** Pick an approach and Think first competed on the Code screen. Valid Parentheses didn't illustrate how its stack behaves in Python.

**After:** Think first opens the current job when supported, with Mixed review alongside it. Valid Parentheses lets you tap through `[]`, `.append()` and `.pop()` on actual stack values. No draft write or City payout. Only answering a mixed question starts the separate 48-hour scratch wait.

**Evidence:** [Real House and Park operations](https://github.com/neffer77/l33t-interview-code/actions/runs/49040154604/job/150848436247) · [Release notes](https://github.com/neffer77/l33t-interview-code/issues/275#issuecomment-7662531466).

### S · See the payoff when you return to your block · PR #274

**Release:** [PR #274](https://github.com/neffer77/l33t-interview-code/pull/274) shipped in [Pages build `f8cb36d`](https://github.com/neffer77/l33t-interview-code/actions/runs/49036828067/job/150842251947). All five live browser viewports passed, including wide-desktop first placement and the Home Screen launch check.

**Before:** Returning after a local job could stack a map move with a separate reward zoom, making it harder to see what changed or tap the next job.

**After:** **Back to your block** shows the named payoff at the same earned house or park. The next job is tappable immediately. Reduced motion gives the same result with no camera travel.

**Evidence:** [Matched before and after](docs/evidence/2026-12-12-block-return) · [Both real neighborhood routes](https://github.com/neffer77/l33t-interview-code/actions/runs/49036828067/job/150833566769) · [Release notes](https://github.com/neffer77/l33t-interview-code/issues/271#issuecomment-7661983289).

### S · Start a missing-concept coding job from Town Center · PR #272

**Release:** [PR #272](https://github.com/neffer77/l33t-interview-code/pull/272) first passed all public checks in the combined [Pages build `f8cb36d`](https://github.com/neffer77/l33t-interview-code/actions/runs/49036828067/job/150842251947). Its own earlier build `7e5e4ef` reached the public site but did not pass wide-desktop placement.

**Before:** Town Center showed how many new concepts Age II needed, but the player had to leave and find a relevant job on their own.

**After:** Town Center offers one optional, already-unlocked Code job for a missing concept. Just opening it doesn't change progress. A first passing solution advances the concept count. An active plot job is not replaced.

**Evidence:** [Both short-phone Python routes](https://github.com/neffer77/l33t-interview-code/actions/runs/49036828067/job/150833566769) · [Release notes](https://github.com/neffer77/l33t-interview-code/issues/186#issuecomment-7661983447). This verifies progress in the game, not human learning transfer.

### S · Tap Python comparison keys in Assemble · PR #270

**Release:** [PR #270](https://github.com/neffer77/l33t-interview-code/pull/270) shipped in [Pages build `0f08434`](https://github.com/neffer77/l33t-interview-code/actions/runs/49023514436). Five public browser viewports passed.

**Before:** The Repeated Positive gap had single-character keys, but typing a whole comparison still took extra taps on a phone.

**After:** Tap `<=`, `>=`, `==`, or `!=` to insert the whole operator or replace a selected comparison without losing focus. No new hint, mastery, or payout.

**Evidence:** [Short-phone images](docs/evidence/2026-12-12-gap-comparison-keys) · [Wrong and corrected Python, draft reload, and input cap](https://github.com/neffer77/l33t-interview-code/actions/runs/49023514436/job/150790508858) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7659837568).

### S · See what Town Center needs before Age II · PR #269

**Release:** [PR #269](https://github.com/neffer77/l33t-interview-code/pull/269) first went live in the combined [Pages build `0f08434`](https://github.com/neffer77/l33t-interview-code/actions/runs/49023514436). The earlier separate deployment stopped before publishing.

**Before:** Town Center didn't show progress toward each Age II requirement or a preview of the resulting streetscape.

**After:** The card shows current and required counts, plus a preview of Age II's amber lamps and planters. Opening the card doesn't change progress or rewards.

**Evidence:** [Short-phone images](docs/evidence/2026-12-12-town-center-progress) · [Both touch flows and public release proof](https://github.com/neffer77/l33t-interview-code/issues/186#issuecomment-7659837395). Prepared readiness verifies the interface, not a player's learning.

### S · Find the first conflicting Tool Assignment in uncued Python · PR #267

**Release:** [PR #267](https://github.com/neffer77/l33t-interview-code/pull/267) shipped in [Pages build `6f53306`](https://github.com/neffer77/l33t-interview-code/actions/runs/49011841798). Five public browser viewports passed.

**Before:** The delayed scratch picker had no practice problem that distinguishes harmless repeated assignments from a tool assigned to a different crew.

**After:** Read a city work-order log and find the first conflicting assignment in Python. The optional exercise uses the existing 48-hour gate, independent draft and first-result record. There is no new City payout or mastery.

**Evidence:** [Real Python and release proof](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7658126275). The judge rejected three example-passing shortcuts and accepted two general solutions. This is task verification, not evidence of human learning transfer.

### S · See Age II's amber lamps and planters · PR #266

**Release:** [PR #266](https://github.com/neffer77/l33t-interview-code/pull/266) shipped in [Pages build `5b6abe3`](https://github.com/neffer77/l33t-interview-code/actions/runs/49008030367). Five public browser viewports passed.

**Before:** The regular City view hid the Town Center card, and Age II roads had a small generic post.

**After:** Open **City → More → Town Center** and advance normally. Age II roads gain copper-and-iron lamps and low curb planters. The same roads, building plots, and Build menu still work.

**Evidence:** [Matched phone crops](docs/evidence/2026-12-12-age-two-street-fixtures) · [Town Center, road taps, paid house and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/49008030367/job/150740161876) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7657606636). The browser used prepared readiness; it did not earn the age unlock.

### S · Give the Resilience Command Center a Level 3 lantern gallery · PR #265

**Release:** [PR #265](https://github.com/neffer77/l33t-interview-code/pull/265) first went live in [Pages build `5b6abe3`](https://github.com/neffer77/l33t-interview-code/actions/runs/49008030367), the combined #266 release. The original #265 deployment stopped before publishing.

**Before:** Level 3 fell back to a generic district building instead of extending the command center.

**After:** A jade-roof gallery and glowing amber arches frame the original fountain court. The upgrade preview shows the exact final model before paying, and the building stays on the same 2×2 lot.

**Evidence:** [Same-lot art and phone previews](docs/evidence/2026-12-12-resilience-center-tier-three) · [Paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/49008030367/job/150740161876) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7657606636). Prepared resources, not an earned unlock.

### S · Give the Optimization Institute a Level 3 research cupola · PR #264

**Release:** [PR #264](https://github.com/neffer77/l33t-interview-code/pull/264) shipped in [Pages build `48fe21c`](https://github.com/neffer77/l33t-interview-code/actions/runs/48996736067). Five public browser viewports passed.

**Before:** Level 3 used the generic building rather than growing the institute's teal computing wing.

**After:** A brass-framed research cupola tops the existing wing. The paid preview shows the actual final art, and the same four map tiles are retained after reload.

**Evidence:** [Same-lot art and phone previews](docs/evidence/2026-12-12-optimization-institute-tier-three) · [Paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48996736067/job/150703627301) · [Release proof](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7655795768). Prepared resources, not an earned unlock.

### S · Give the Routing Nexus a Level 3 signal crown · PR #259

**Release:** [PR #259](https://github.com/neffer77/l33t-interview-code/pull/259) shipped in [Pages build `2758e9f`](https://github.com/neffer77/l33t-interview-code/actions/runs/48989026594). Five public browser viewports passed.

**Before:** Upgrading to Level 3 still showed the generic district building.

**After:** The tower gains a cyan signal crown and keeps its forked antenna and low relay wing. The next-level preview shows the actual model before you spend. Same lot and prices.

**Evidence:** [Same-lot art and phone preview](docs/evidence/2026-12-12-routing-nexus-tier-three) · [Paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48989026594/job/150680778061). The browser used prepared resources, not an earned unlock. [Release proof](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7654470385).

### S · Give the Knowledge Exchange a Level 3 lantern room · PR #257

**Release:** [PR #257](https://github.com/neffer77/l33t-interview-code/pull/257) shipped in [Pages build `7974ec0`](https://github.com/neffer77/l33t-interview-code/actions/runs/48986609990). Five public browser viewports passed.

**Before:** The final upgrade still used generic art instead of extending the market.

**After:** The teal market gains a rooftop lantern room above its lit archive. You can see the exact next sprite before paying, and the building stays on the same 2×2 plot.

**Evidence:** [Same-lot art and phone preview](docs/evidence/2026-12-12-knowledge-exchange-tier-three) · [Paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48986609990/job/150671440344). Prepared resources; no native-device or earned-unlock claim. [Release proof](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7653959021).

### S · Recall the last Binary Search candidate before writing Python · PR #256

**Release:** [PR #256](https://github.com/neffer77/l33t-interview-code/pull/256) shipped in [Pages build `4440cf2`](https://github.com/neffer77/l33t-interview-code/actions/runs/48982940529). Five public browser viewports passed.

**Before:** The Supply Shelf Lookup job went straight to the editor without a chance to recall what Binary Search should return.

**After:** Optionally think through the last candidate before revealing the choices, or go straight to Write Python. An answer is practice only; the real judge still handles the job and its reward.

**Evidence:** [Both neighborhood routes](https://github.com/neffer77/l33t-interview-code/actions/runs/48982940529/job/150660958554) verified draft preservation, a genuine judge result, and no extra city payout. This does not establish interview transfer. [Release proof](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7653346208).

### S · See what your neighborhood jobs built and preview the next upgrade · PR #254

**Release:** [PR #254](https://github.com/neffer77/l33t-interview-code/pull/254) shipped in [Pages build `af83a9b`](https://github.com/neffer77/l33t-interview-code/actions/runs/48980551736). Five public browser viewports passed.

**Before:** The finished jobs left receipts, but the plot didn't show how much its building had improved or what an upgrade would change.

**After:** Tap the house to compare 38 current housing capacity with 50 at Level 3. A fully upgraded park compares its original 8 happiness with its current 16.

**Evidence:** [House and park touch routes](https://github.com/neffer77/l33t-interview-code/actions/runs/48980551736/job/150652147253). The house used legitimately earned reward supplies at normal cost; the already-maxed park showed its change without spending. [Release proof](https://github.com/neffer77/l33t-interview-code/issues/186#issuecomment-7653053280).

### M · Take a supply shelf lookup job from your block · PR #253

**Release:** [PR #253](https://github.com/neffer77/l33t-interview-code/pull/253) shipped in [Pages build `af9b783`](https://github.com/neffer77/l33t-interview-code/actions/runs/48975883859). Five exact public browser viewports passed.

**Before:** After the Depot job, the original house or park had no next coding job.

**After:** Tap that same plot to take an optional Binary Search supply-shelf job. A real Python pass earns the normal reward once; the finished job leaves a receipt on the same plot.

**Evidence:** [House and park touch routes](https://github.com/neffer77/l33t-interview-code/actions/runs/48975883859/job/150637114153) · [Live proof and starter backlog](https://github.com/neffer77/l33t-interview-code/issues/186#issuecomment-7652284194). Both routes kept failed drafts and the saved receipt after reload. Ordinary Code still passes without a City receipt. This is browser testing, not a native iPhone check or a learning outcome.

### S · Give the Resilience Command Center a Level 2 supply bay · PR #251

**Release:** [PR #251](https://github.com/neffer77/l33t-interview-code/pull/251) shipped in [Pages build `741f143`](https://github.com/neffer77/l33t-interview-code/actions/runs/48973178979). Five exact public browser viewports passed.

**Before:** The Center used a generic appearance at Level 2.

**After:** The compound gains a copper-roofed supply bay within its existing four-tile footprint. Its upgrade preview shows the actual new sprite before you spend. Prices and the Level 3 fallback are unchanged.

**Evidence:** [Same plot before and after](docs/evidence/2026-12-12-resilience-center-tier-two) · [Upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48973178979/job/150628468322) · [Remaining art and live proof](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7651833480). The browser used prepared resources rather than earning the unlock.

### S · Practice the busiest delivery stretch from scratch · PR #250

**Release:** [PR #250](https://github.com/neffer77/l33t-interview-code/pull/250) shipped in [Pages build `58d59c5`](https://github.com/neffer77/l33t-interview-code/actions/runs/48970534741). Five exact public browser viewports passed.

**Before:** The delayed scratch practice picker had no delivery-window problem.

**After:** Service Windows asks you to find the busiest stretch in a sorted delivery log without naming an approach. It stays optional, opens after the same 48-hour wait, and doesn't change City currency or mastery.

**Evidence:** [Unsolved phone screenshot](docs/evidence/2026-12-12-scratch-service-windows/phone.png) · [Short-phone Python checks](https://github.com/neffer77/l33t-interview-code/actions/runs/48970534741/job/150620079337) · [Learning backlog](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7651416849). The judge rejected three examples-only solutions and accepted two general solutions. This verifies the judge and saved first check, not interview transfer.

### S · Give the Optimization Institute a Level 2 computing wing · PR #248

**Release:** [PR #248](https://github.com/neffer77/l33t-interview-code/pull/248) shipped in [Pages build `15a392a`](https://github.com/neffer77/l33t-interview-code/actions/runs/48967055269). Five exact public browser viewports passed.

**Before:** Upgrading the Optimization Institute to Level 2 used a generic district building and had no dedicated appearance to preview.

**After:** The stepped research landmark gains a teal-glass computing wing on the same four-tile plot. You can preview the exact sprite before spending. Prices and the Level 3 fallback don't change.

**Evidence:** [Same lot before and after and short-phone preview](docs/evidence/2026-12-12-optimization-institute-tier-two) · [Paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48967055269/job/150609133128) · [Live proof](https://github.com/neffer77/l33t-interview-code/pull/248#issuecomment-7650858812). The browser used prepared resources, not an earned unlock.

### S · Show when scratch Python practice opens · PR #247

**Release:** [PR #247](https://github.com/neffer77/l33t-interview-code/pull/247) shipped in [Pages build `e5ee7f3`](https://github.com/neffer77/l33t-interview-code/actions/runs/48964436705). Five exact public browser viewports passed.

**Before:** The optional Try it from scratch button stayed out of sight until the wait ended. The Think first recap explained the wait but didn't give an opening time.

**After:** Once you've answered a Think first scenario, Code shows the opening time in your local time zone. The actual Try it from scratch button takes its place after the same 48-hour wait. No new requirement, hint, or reward.

**Evidence:** [320 × 335 Code tab](docs/evidence/2026-12-12-scratch-unlock-time/phone.png) · [Exact clock and real touch checks](https://github.com/neffer77/l33t-interview-code/actions/runs/48964436705/job/150600877047) · [Practice backlog](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7650487486). The browser checked the real boundary across a daylight-saving change and verified re-answer, reload and saved progress.

### S · Give Routing Nexus a Level 2 relay bay · PR #245

**Release:** [PR #245](https://github.com/neffer77/l33t-interview-code/pull/245) shipped in [Pages build `7d7b4d2`](https://github.com/neffer77/l33t-interview-code/actions/runs/48960605481). Five exact public browser viewports passed.

**Before:** Level 2 of the Routing Nexus still looked like the generic routing district building. There was no distinct appearance to preview before upgrading.

**After:** The forked signal tower gains a cyan-lit relay bay on the same lot. The inspector shows the exact next sprite before you pay. The price and Level 3 fallback stay the same.

**Evidence:** [Same lot before and after, plus the upgrade preview](docs/evidence/2026-12-12-routing-nexus-tier-two) · [Actual paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48960605481/job/150588715791) · [Remaining art](https://github.com/neffer77/l33t-interview-code/issues/213). The phone-size browser used prepared resources, not an earned unlock.

### S · Preview the next City upgrade before spending · PR #244

**Release:** [PR #244](https://github.com/neffer77/l33t-interview-code/pull/244) shipped in [Pages build `6fc4f78`](https://github.com/neffer77/l33t-interview-code/actions/runs/48956616664). Five exact public browser viewports passed.

**Before:** The City inspector listed upgrade costs and effects, but you couldn't see what the new building would look like.

**After:** Tap the Knowledge Exchange to compare the current market and the lit Level 2 archive before buying. If the next level has no dedicated art, the inspector doesn't show a substitute.

**Evidence:** [Short-phone screenshot](docs/evidence/2026-12-12-city-upgrade-preview/exchange-preview-320x390.png) · [Paid upgrade and reload](https://github.com/neffer77/l33t-interview-code/actions/runs/48956616664/job/150576014251) · [Art backlog](https://github.com/neffer77/l33t-interview-code/issues/213#issuecomment-7649305821). Two phone-sized browser views matched the actual sprites; the test used a prepared kit, not an earned unlock.

### S · Enter paired brackets in Try it from scratch · PR #242

**Release:** [PR #242](https://github.com/neffer77/l33t-interview-code/pull/242) shipped in [Pages build `a0ac08a`](https://github.com/neffer77/l33t-interview-code/actions/runs/48953534170). Five exact public browser viewports passed.

**Before:** The delayed practice editor lacked the regular Code tab's paired square and curly brackets, so those characters still took extra keyboard taps.

**After:** Tap `[]` or `{}` to insert both characters with the cursor inside or wrap selected code. The keys are available even after reopening a blank draft. Your first result and other drafts stay separate, and scratch practice doesn't award City currency or mastery.

**Evidence:** [Real Python phone tests](https://github.com/neffer77/l33t-interview-code/actions/runs/48953534170/job/150566107517) · [Starter loop notes](https://github.com/neffer77/l33t-interview-code/issues/186#issuecomment-7648873839). Tested at 320 × 335 and 390 × 500, with Check Python reachable and the original first result unchanged.

### S · Give the Knowledge Exchange a lit Level 2 archive · PR #241

**Release:** [PR #241](https://github.com/neffer77/l33t-interview-code/pull/241) shipped in [Pages build `98fd5f6`](https://github.com/neffer77/l33t-interview-code/actions/runs/48950609298). Five exact public browser viewports passed.

**Before:** Upgrading the Exchange to Level 2 used a generic building. Reloading a saved 2×2 site could also leave the other three tiles unlinked from the main plot.

**After:** The market grows a dedicated amber-lit archive. The four tiles still belong to one building after reload. Prices and the Level 3 fallback stay the same.

**Evidence:** [Same-lot before and after](docs/evidence/2026-12-11-knowledge-exchange-tier-two) · [Paid upgrade and reload checks](https://github.com/neffer77/l33t-interview-code/actions/runs/48950609298/job/150556646375) · [Remaining art](https://github.com/neffer77/l33t-interview-code/issues/213). The browser test used a prepared upgrade kit; it did not test earning the unlock.

### S · Unpack nested cargo labels in optional Python practice · PR #240

**Release:** [PR #240](https://github.com/neffer77/l33t-interview-code/pull/240) shipped in [Pages build `64a8092`](https://github.com/neffer77/l33t-interview-code/actions/runs/48948155420). Five exact public browser viewports passed.

**Before:** The delayed practice picker did not have a nested cargo-label challenge.

**After:** Packing Codes joins the optional problems available 48 hours after answering Think first. It keeps its own draft and original first-check result, and solving it never changes City currency or mastery.

**Evidence:** [Real Python touch checks](https://github.com/neffer77/l33t-interview-code/actions/runs/48948155420/job/150548792730) · [Learning backlog](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7647920689). Three example-passing shortcuts fail hidden tests; general recursive and iterative solutions pass. This is judge evidence, not evidence of interview transfer.

## December 11, 2026 · 26 shipped · 28 weighted

### S · Enter paired brackets in the regular phone Python editor · PR #238

**Release:** [PR #238](https://github.com/neffer77/l33t-interview-code/pull/238) shipped in [Pages build `2af14ee`](https://github.com/neffer77/l33t-interview-code/actions/runs/48943615534). Five exact public browser viewports passed.

**Before:** Writing lists and dictionaries in the main Code editor required reaching for the phone's symbol keyboard.

**After:** The `[]` and `{}` keys put the cursor between a new pair or wrap the selected code. Existing shortcuts, drafts, the real judge and rewards are unchanged. This release covers the main editor.

**Evidence:** [Real short-touch entry and Two Sum pass](https://github.com/neffer77/l33t-interview-code/actions/runs/48943615534/job/150534159538) · [Exact public check](https://github.com/neffer77/l33t-interview-code/issues/186#issuecomment-7647078559). The widths were browser checks, not native keyboard tests.

### S · See actual building art in the regular Build menu · PR #236

**Release:** [PR #236](https://github.com/neffer77/l33t-interview-code/pull/236) shipped in [Pages build `3e0737b`](https://github.com/neffer77/l33t-interview-code/actions/runs/48938967187). The exact public edge and all five browser viewports passed.

**Before:** The regular Build catalog mostly used small icons, even when the map had detailed building art.

**After:** All 14 compact previews show the existing Tier I map art beside each building name. If a dedicated frame is unavailable, the old icon remains. The first action and Close still fit on short phones. The starter picker, prices, training and saves are unchanged.

**Evidence:** [Four matched routes, including a 390 × 420 park reload and icon fallback](https://github.com/neffer77/l33t-interview-code/actions/runs/48938967187/job/150519411579) · [Public browser verification](https://github.com/neffer77/l33t-interview-code/actions/runs/48938967187/job/150523777656). This reuses the atlas with no new artwork downloads and is not a physical iPhone test.

### S · Pick a stack approach before writing Python on a City job · PR #235

**Release:** [PR #235](https://github.com/neffer77/l33t-interview-code/pull/235) shipped in [Pages build `185552c`](https://github.com/neffer77/l33t-interview-code/actions/runs/48936762846). All five public browser viewports passed.

**Before:** The Valid Parentheses job opened straight to the editor. Its judge cases also accepted per-bracket totals that missed crossed pairs.

**After:** Optionally decide which opener to check before typing. The explanation shows why `([)]` fails, then Write Python returns to the same draft and plot. The quiz never pays out; a real pass still runs the Python judge and can return to the original plot.

**Evidence:** [House and park routes](https://github.com/neffer77/l33t-interview-code/actions/runs/48936762846/job/150511824747) · [Exact public verification](https://github.com/neffer77/l33t-interview-code/actions/runs/48936762846/job/150517870378). The judge rejected the crossed-order shortcut and accepted an actual stack solution. This checks game behavior, not interview transfer.

### S · Keep the regular City Build menu closeable on short screens · PR #233

**Release:** [PR #233](https://github.com/neffer77/l33t-interview-code/pull/233) shipped in [Pages build `0ba5d8a`](https://github.com/neffer77/l33t-interview-code/actions/runs/48933020131). All five public browser viewports passed.

**Before:** After placing Recovery Park and reloading, the resource bar could cover the ordinary Build menu’s Close button on a 390 × 420 touch viewport.

**After:** Close has a reachable 44px target, and the first catalog action is still tappable. Close returns to City with the resource toggle and next coding job available. The earned starter picker and city rewards are unchanged.

**Evidence:** [Before](docs/evidence/2026-12-11-phone-build-catalog/before.jpg) · [After](docs/evidence/2026-12-11-phone-build-catalog/after.jpg) · [Four real input routes](https://github.com/neffer77/l33t-interview-code/actions/runs/48933020131/job/150499633881). Chromium touch emulation, not a physical iPhone.

### S · Preview the first house and park with real city art · PR #231

**Release:** [PR #231](https://github.com/neffer77/l33t-interview-code/pull/231) shipped in [Pages build `bd06c1c`](https://github.com/neffer77/l33t-interview-code/actions/runs/48923680143). All five public browser viewports passed.

**Before:** The two earned building choices described their effects but only showed small icons.

**After:** See the same Tier I house and park that will appear on the map, side by side with their effects and placement buttons. This uses the existing atlas art and does not change prices or rewards.

**Evidence:** [Before](docs/evidence/2026-12-11-starter-building-previews/before.jpg) · [After](docs/evidence/2026-12-11-starter-building-previews/after.jpg) · [Real browser routes](https://github.com/neffer77/l33t-interview-code/actions/runs/48923680143/job/150468788930). Exact pixels and both visible 44px buttons were checked on typed house, typed park and Assemble park paths.

### S · Tap earned city markers to see what your code changed · PR #229

**Release:** [PR #229](https://github.com/neffer77/l33t-interview-code/pull/229) shipped in [Pages build `eefa817`](https://github.com/neffer77/l33t-interview-code/actions/runs/48918916289). All five public browser viewports passed.

**Before:** You could see an earned plaque, sign, or crate, but tapping it could select the ground behind it.

**After:** Tap the marker to reopen the original plot's job receipts without leaving City or changing currency.

**Evidence:** [House plaque](docs/evidence/2026-12-11-tap-job-markers/house-plaque-receipt.jpg) · [Park sign before](docs/evidence/2026-12-11-tap-job-markers/park-sign-before.jpg) · [Park sign after](docs/evidence/2026-12-11-tap-job-markers/park-sign-receipt.jpg) · [Six actual marker checks](https://github.com/neffer77/l33t-interview-code/actions/runs/48918916289/job/150452867275). The checks tapped visible portions outside the plot and repeated the taps after the panel opened.

### S · Add a recognizable Codeopolis Home Screen icon · PR #228

**Release:** [PR #228](https://github.com/neffer77/l33t-interview-code/pull/228) shipped in [Pages build `1e58a1b`](https://github.com/neffer77/l33t-interview-code/actions/runs/48913301133). All five public browser sizes and the production launcher passed.

**Before:** The manifest had no custom icon for a Home Screen shortcut.

**After:** A little orange house and tree distinguish Codeopolis on the Home Screen. The normal browser and standalone launch use the same game, but an existing iOS browser save is not migrated into standalone storage. Keep using the original browser for an existing city.

**Evidence:** [Launcher preview](docs/evidence/2026-12-11-home-screen-icon/launcher-icon-preview.png) · [Public launch check](https://github.com/neffer77/l33t-interview-code/actions/runs/48913301133/job/150440656123). The maskable foreground fit within 197.0px of the 204.8px safe radius. Chromium reported no installability errors and opened City from the public launch path. This did not test a physical iPhone or offline play.

### S · Give the Resilience Command Center a lantern-lit courtyard · PR #226

**Release:** [PR #226](https://github.com/neffer77/l33t-interview-code/pull/226) shipped in [Pages build `7bb1abf`](https://github.com/neffer77/l33t-interview-code/actions/runs/48909752515). All five public browser sizes matched the exact build.

**Before:** The Tier I Center looked like the generic Core building and annex.

**After:** A round jade-green stone hall and a lantern-lit courtyard distinguish it on the city map. Its original 2×2 footprint, economy and upgrades are unchanged; later tiers still use their existing fallback.

**Evidence:** [Before](docs/evidence/2026-12-11-resilience-center/before.png) · [After](docs/evidence/2026-12-11-resilience-center/after.png) · [Hosted phone check](https://github.com/neffer77/l33t-interview-code/actions/runs/48907066014/job/150412621835). The test completed construction on a 390 × 500 browser, inspected the original four-cell plot and checked the Tier II fallback with a test-owned placement kit.

### S · Give the Optimization Institute a drafting terrace · PR #225

**Release:** [PR #225](https://github.com/neffer77/l33t-interview-code/pull/225) shipped in [Pages build `0071856`](https://github.com/neffer77/l33t-interview-code/actions/runs/48906142862). The exact public edge and all five browser viewports passed.

**Before:** The Tier I institute looked like the generic DP building with an annex.

**After:** Plum roofs, two stepped stone study rooms and an outdoor drafting terrace distinguish it from the Lab and the other landmarks. The 2×2 plot, economy and upgrade paths are unchanged.

**Evidence:** [Before](docs/evidence/2026-12-11-optimization-institute/before.png) · [After](docs/evidence/2026-12-11-optimization-institute/after.png) · [Source and checks](docs/superpowers/plans/2026-12-11-optimization-institute-tier-one.md). The actual short-phone flow confirmed the completed frame, occupied-cell inspector and existing Tier II fallback.

### S · Give the Routing Nexus a forked signal tower · PR #223

**Release:** [PR #223](https://github.com/neffer77/l33t-interview-code/pull/223) shipped in [Pages build `d14f01e`](https://github.com/neffer77/l33t-interview-code/actions/runs/48901292847). The exact public edge and all five browser viewports passed.

**Before:** The Tier I Nexus used the generic graph building with an annex.

**After:** A narrow tower, forked brass signals and branching stone paths make it distinct from the Transit Hub and the Knowledge Exchange. The plot footprint and later-tier visuals are unchanged.

**Evidence:** [Before](docs/evidence/2026-12-11-routing-nexus/before.png) · [After](docs/evidence/2026-12-11-routing-nexus/after.png) · [Source and checks](docs/superpowers/plans/2026-12-11-routing-nexus-tier-one.md). Actual short-phone placement and upgrade used a test-owned kit, not evidence of earning the unlock.

### S · Give the Knowledge Exchange its own market hall · PR #222

**Release:** [PR #222](https://github.com/neffer77/l33t-interview-code/pull/222) shipped in [Pages build `8da1535`](https://github.com/neffer77/l33t-interview-code/actions/runs/48898590702). The exact public build and all five deployed browser viewports were verified.

**Before:** The Tier I Knowledge Exchange used the generic hash building with an annex.

**After:** Its stone market hall and green roofs are recognizable on the city map. The original 2×2 plot and upgrade path stay the same; Tier II and III still use their existing visual fallback.

**Evidence:** [Before](docs/evidence/2026-12-11-knowledge-exchange/before.png) · [After](docs/evidence/2026-12-11-knowledge-exchange/after.png) · [Source and checks](docs/superpowers/plans/2026-12-11-knowledge-exchange-tier-one.md). A 390 × 500 touch test checked the full construction receipt, the far-corner inspector tap, and the normal Tier II upgrade with a test-owned kit.

### S · Show scratch practice progress at a glance · PR #220

**Release:** [PR #220](https://github.com/neffer77/l33t-interview-code/pull/220) shipped in [Pages build `e70ae53`](https://github.com/neffer77/l33t-interview-code/actions/runs/48891922151). The exact public build and all five deployed browser viewports were verified.

**Before:** The **Try it from scratch** picker did not show which problems had been started or passed.

**After:** A problem is **New**, **Draft**, or **Passed** based on the current saved code. Editing a passing solution puts it back in Draft; restoring the exact accepted text restores Passed. The first-check result is preserved, and nothing changes city rewards or mastery.

**Evidence:** [Phone-sized picker](docs/evidence/2026-12-11-scratch-progress/picker.png) · [Practice backlog and test record](https://github.com/neffer77/l33t-interview-code/issues/192#issuecomment-7638105090). Actual Python and draft recovery were checked at 390 × 500 and 320 × 335.

### S · Trace Street patrol from scratch · PR #219

**Release:** [PR #219](https://github.com/neffer77/l33t-interview-code/pull/219) shipped in [Pages build `52ce997`](https://github.com/neffer77/l33t-interview-code/actions/runs/48887958096). The exact public build and all five deployed browser viewports were verified.

**Before:** The delayed practice list covered deliveries, permit requests and branching routes, but not a route where locations must be derived from moves.

**After:** In **Try it from scratch**, follow a patrol and return the first step that revisits a location, including the starting point. The exercise uses the existing two-day wait and real Python judge, with its own saved draft and first check. There are no strategy cues, city rewards or mastery awards.

**Evidence:** [390px prompt](docs/evidence/2026-12-11-street-patrol/phone-prompt.jpg) · [design and checks](docs/superpowers/plans/2026-12-11-street-patrol-recall.md). Short-phone browser checks rejected origin-only, raw-letter and last-revisit shortcuts. An accepted list-based answer confirms the exercise doesn't require a particular data structure. This is not a learning result.

### S · Inspect a plot without covering it · PR #218

**Release:** [PR #218](https://github.com/neffer77/l33t-interview-code/pull/218) first went live in the verified descendant [Pages build `52ce997`](https://github.com/neffer77/l33t-interview-code/actions/runs/48887958096). The standalone push stopped before deployment.

**Before:** On a short phone screen, the starter building's full inspector could cover the selected plot and the rewards it had earned.

**After:** A compact panel leaves the original house or park and its props visible. **Details** opens the existing building controls.

**Evidence:** [390px before and after](docs/evidence/2026-12-11-short-phone-plot) · [bundled phone touch check](https://github.com/neffer77/l33t-interview-code/actions/runs/48887958096/job/150346702174). At 390 × 500, the real reduced-motion park flow kept the plot, building, sign and crate visible above the panel. The original physical-device redirect report stays open.

### S · See the checked crate after the depot job · PR #217

**Release:** [PR #217](https://github.com/neffer77/l33t-interview-code/pull/217) shipped in [Pages build `8c96308`](https://github.com/neffer77/l33t-interview-code/actions/runs/48879968615). The exact public build and all five deployed browser viewports were verified.

**Before:** The original plot's depot win updated its receipt, but left no second visible object.

**After:** A checked crate appears beside the original house plaque or park sign after its actual local depot win. Both props survive reload, never transfer to a replacement lot, and award no extra currency.

**Evidence:** [House and crate](docs/evidence/2026-12-11-depot-crate/house-and-crate.jpg) · [Park and crate](docs/evidence/2026-12-11-depot-crate/park-and-crate.jpg).

### S · See a plaque or sign after the first local coding win · PR #215

**Release:** [PR #215](https://github.com/neffer77/l33t-interview-code/pull/215) shipped in [Pages build `8d2dc9b`](https://github.com/neffer77/l33t-interview-code/actions/runs/48872741049). Exact public version and five deployed browser viewports verified.

**Before:** The first plot's job could leave an inspector receipt and toast, but no durable visual prop on the map.

**After:** A brass address plaque appears at the Housing Block or a teal wayfinding sign at Recovery Park after the first actual local win. It remains after reload but doesn't follow a relocated or replacement building. No added payout.

**Evidence:** [Housing Block plaque](docs/evidence/2026-12-11-city-job-markers/house-plaque.jpg) · [Recovery Park sign](docs/evidence/2026-12-11-city-job-markers/park-sign.jpg). Both are captures from the actual 390px browser flow, not mockups. Real touch, no added motion and exact map return tested.

### S · Continue unfinished coding from the original building · PR #212

**Release:** [PR #212](https://github.com/neffer77/l33t-interview-code/pull/212) shipped in [Pages build `9432065`](https://github.com/neffer77/l33t-interview-code/actions/runs/48867369671). Exact public version and five deployed browser viewports verified.

**Before:** The building still said Start after a typed local coding draft had been saved.

**After:** City shows **Continue: [challenge]** for the exact saved plot job. An unrelated Code draft or replacement plot does not claim the label. Resume uses the same editor and existing Back to your block path, without awarding anything new.

**Evidence:** [Plan and checks](docs/superpowers/plans/2026-12-11-continue-city-job.md). Real phone-sized map, Code and Assemble pathways covered draft recovery and the existing judge/payout and return rules.

### S · Resume the newest unfinished scratch draft · PR #210

**Release:** [PR #210](https://github.com/neffer77/l33t-interview-code/pull/210) shipped in [Pages build `62be2e5`](https://github.com/neffer77/l33t-interview-code/actions/runs/48862715060). The exact public build matched and all five deployed viewports passed.

**Where:** Code after the existing two-day **Try it from scratch** wait.

**Before:** Reopening Code meant finding the correct practice problem before getting back to its draft.

**After:** **Resume [problem]** opens the newest unfinished authored draft. It skips blank, signature-only and known accepted text, and leaves all first outcomes and rewards unchanged.

**Evidence:** [Plan and tests](docs/superpowers/plans/2026-12-11-resume-unaided-draft.md). Real phone-sized browser and Python tests verified reload, older-draft fallback after a pass, and in-session recovery when a storage write failed.

### S · Solve the branching Tunnel routes problem · PR #208

**Release:** [PR #208](https://github.com/neffer77/l33t-interview-code/pull/208) shipped in [Pages build `19cc93c`](https://github.com/neffer77/l33t-interview-code/actions/runs/48859166816). The exact public build matched and all five deployed viewports passed.

**Where:** Code → Try it from scratch → Tunnel routes.

**Before:** From-scratch practice tested depot accumulation and permit lookup, but had no problem with arbitrary branching.

**After:** The player finds the best complete tunnel route without approach cues. A correct recursive or iterative solution passes. All three drafts and first checks remain separate; no rewards or mastery.

**Evidence:** [Plan and tests](docs/superpowers/plans/2026-12-11-delayed-tunnel-practice.md). Real Python rejected shallow and first-branch-only solutions. This did not measure interview transfer.

### S · Solve Permit requests without hints · PR #207

**Release:** [PR #207](https://github.com/neffer77/l33t-interview-code/pull/207) shipped in [Pages build `2759b12`](https://github.com/neffer77/l33t-interview-code/actions/runs/48854476299). The exact public build matched and all five deployed viewports passed.

**Where:** Code → Try it from scratch after the existing two-day wait → Permit requests.

**Before:** Depot deliveries was the only unaided problem.

**After:** The second problem asks which IDs were filed across earlier batches. It gives examples and a signature but no solution cues. The real Python judge, draft and first result are separate from Depot. No city payout or interview mastery.

**Evidence:** [Plan and tests](docs/superpowers/plans/2026-12-11-delayed-permit-practice.md). Real Python rejected plausible shortcuts and passed a correct solution on a phone-sized browser; drafts and distinct first results survived reload. This did not measure interview transfer.

### S · Show what starter placement did · PR #205

**Release:** [PR #205](https://github.com/neffer77/l33t-interview-code/pull/205) shipped in [Pages build `76d963e`](https://github.com/neffer77/l33t-interview-code/actions/runs/48850472740). The exact public build matched and all five deployed viewports passed.

**Where:** Place the first Housing Block or Recovery Park on the City map.

**Before:** The extra Open Build card could cover part of the map while choosing a lot.

**After:** The card stays out of the way until placement ends. City names the placed building and labels the next coding job optional.

**Evidence:** [Plan and tests](docs/superpowers/plans/2026-12-11-starter-placement-stays-in-city.md). Three 390px Chromium touch routes stayed on City through the delayed placement animation. The original reported switch to Code was not reproduced and [#203](https://github.com/neffer77/l33t-interview-code/issues/203) remains open; no physical iPhone verification.

### M · Take the neighborhood job and return to the same plot · PRs #202 and #204

**Release:** [PR #202](https://github.com/neffer77/l33t-interview-code/pull/202) and [PR #204](https://github.com/neffer77/l33t-interview-code/pull/204) shipped together in [Pages build `50cb8a1`](https://github.com/neffer77/l33t-interview-code/actions/runs/48844036701). The original #202 deploy stopped before publication and is not counted separately.

**Where:** Inspect the original house or park after finishing its Valid Parentheses job.

**Before:** The plot showed its completed work, but the player had no next job there. A queued construction animation could also close the inspector while trying to tap the new job.

**After:** The inspector offers the optional depot job with the same Python editor, draft and judge. After a first real pass from the plot, **Back to your block** takes the player to the original placement. Construction payoff still plays without hiding the job button. No additional reward is granted for returning.

**Evidence:** [Plan and checks](docs/superpowers/plans/2026-12-11-return-from-third-map-job.md). Three real 390px touch routes covered the queued animation, draft reload, wrong and correct Python, and exact-plot return. The public build matched and all five deployed viewports passed. No physical iPhone or measured learning evidence.

### M · The original plot remembers its completed local job · PR #201

**Release:** [PR #201](https://github.com/neffer77/l33t-interview-code/pull/201) shipped in [Pages build `2043936`](https://github.com/neffer77/l33t-interview-code/actions/runs/48831487137). The exact public build matched and all five deployed viewports passed.

**Where:** Revisit the original house or park after the first successful coding job from the map.

**Before:** The confirmation vanished with the toast. Later on the map there was no record of what the code changed.

**After:** The original house shows “Address records checked” and the park shows “Park route signs checked” on inspection, even after reload. Another building on the same tile doesn't inherit the work. No changes to rewards or building effects.

### S · Compare your two first building choices · PR #199

**Release:** [PR #199](https://github.com/neffer77/l33t-interview-code/pull/199) shipped in [Pages build `7f2979e`](https://github.com/neffer77/l33t-interview-code/actions/runs/48826994754). The exact public build matched and all five deployed viewports passed.

**Where:** Pass the first Two Sum job → Choose your first building.

**Before:** The ordinary catalog placed five other cards between the earned Housing Block and Recovery Park.

**After:** The two funded options appear together before choosing a plot. The house adds population and uses energy; the park adds happiness. Other catalog cards remain available, and the ordinary order returns after placement.

**Evidence:** [Plan and checks](docs/superpowers/plans/2026-12-11-starter-choice-comparison.md). The real typed house and park routes and assisted park route passed at 390px, including side-by-side touch targets, actual spending, placement, and reload. No native iPhone verification.

### S · Go from an approach answer straight to the same job · PR #198

**Release:** [PR #198](https://github.com/neffer77/l33t-interview-code/pull/198) shipped in [Pages build `983dd5b`](https://github.com/neffer77/l33t-interview-code/actions/runs/48823087484). The exact public build matched and all five deployed viewports passed.

**Where:** Code → Pick an approach → answer the current job’s question.

**Before:** After seeing feedback, players had to go back and find the editor or Assemble again.

**After:** Feedback offers Write Python and, when that job has pieces, Assemble. Other practice questions only take the player back to the actual job. Drafts stay separate and a real pass still earns the usual reward.

**Evidence:** [Plan and tests](docs/superpowers/plans/2026-12-11-approach-to-code.md). 390px Chromium touch tests took both code routes through the real judge and kept the same once-earned starter choice. Native iPhone and learning outcomes were not measured.

### S · Keep Check Python within reach · PR #197

**Release:** [PR #197](https://github.com/neffer77/l33t-interview-code/pull/197) shipped in [Pages build `6bc911a`](https://github.com/neffer77/l33t-interview-code/actions/runs/48819681155). The exact public build matched and all five deployed viewports passed.

**Where:** Code → Try it from scratch.

**Before:** On a 320×335 simulated screen, focusing the textarea could scroll Check Python out of reach.

**After:** The existing Check Python button stays within reach as the editor scrolls on a narrow display. The judge, saved draft, delay and rewards are unchanged.

**Evidence:** [Plan and tests](docs/superpowers/plans/2026-12-11-scratch-check-reach.md). The button was hit-tested with the editor focused and an actual touch ran the Python tests. This was not a native keyboard test.

## December 10, 2026 · 6 shipped · 11 weighted

### M · Try it from scratch · PR #195

**Release:** [PR #195](https://github.com/neffer77/l33t-interview-code/pull/195) shipped in [Pages build `2d27ea6`](https://github.com/neffer77/l33t-interview-code/actions/runs/48652997847). The public edge matched and all five deployed viewports passed.

**Where:** Code → answer a Think first question → 48 hours later, Code → Try it from scratch.

**Before:** Players could practice recognizing an approach but had no delayed, uncued writing check tied to that practice.

**After:** A different depot problem starts with a Python signature and examples, without tags, hints, or pieces. The real judge checks examples and additional cases. The draft and first completed result stay on the device, separate from rewards, mastery, and the main coding job. Skipping all questions does not start the wait.

**Evidence:** [Plan and verification](docs/superpowers/plans/2026-12-10-unaided-python-check.md). Chromium and Linux WebKit at 390×500 verified the delay boundary, separate draft, real failed additional case and successful general solution. That verifies the feature, not player learning; no native iPhone validation.

### M · Think first, then show the choices · PR #194

**Release:** [PR #194](https://github.com/neffer77/l33t-interview-code/pull/194) shipped in [Pages build `8654808`](https://github.com/neffer77/l33t-interview-code/actions/runs/48649469355). The public edge matched and all five deployed viewports passed.

**Where:** Code → Think first.

**Before:** The practice question showed its choices immediately.

**After:** Three new city scenarios start without topic tags or choices. Think of a first move before tapping Show choices, or skip. Feedback explains the selected approach without touching the active coding job or awarding currency.

**Evidence:** [Plan and verification](docs/superpowers/plans/2026-12-10-think-first-round.md). Chromium and Linux WebKit at 390×500 exercised reveal, skip, feedback and return to the same draft. No native iPhone validation.

### M · Pick an approach before coding · PR #193

**Release:** [PR #193](https://github.com/neffer77/l33t-interview-code/pull/193) shipped in [Pages build `c03c6c3`](https://github.com/neffer77/l33t-interview-code/actions/runs/48646108172). The public edge matched and all five deployed viewports passed.

**Where:** Code → Pick an approach on a supported job.

**Before:** The editor showed the pattern label without asking the player to choose an approach.

**After:** Optional questions contrast a set for membership, a dictionary when you need the original index, and stopping a recursive visit. No quiz payout. A real Python pass still advances the city, but seeing an approach marks a later typed pass on that problem as supported.

**Evidence:** [Plan and verification](docs/superpowers/plans/2026-12-10-approach-practice.md). Chromium and Linux WebKit at 390×500 verified all three questions and both real Two Sum reward paths. No native iPhone validation. [Shared learning backlog #192](https://github.com/neffer77/l33t-interview-code/issues/192).

### M · Try one missing Two Sum step · PR #190

**Release:** [PR #190](https://github.com/neffer77/l33t-interview-code/pull/190) shipped in [Pages build `ab987f8`](https://github.com/neffer77/l33t-interview-code/actions/runs/48627249720). The public version matched the build and all five deployed viewports passed.

**Where:** Code → Two Sum → pass Assemble → Try one missing step.

**Before:** After finishing the tile solution, there was no quick way to test why its order mattered.

**After:** One optional practice prompt asks where to remember the current crate. Checking the real Python exposes the self-match bug with one crate; passing checks a distinct pair and other cases. It does not pay out or count as an independent solve. Choose your first building remains available before and during the drill.

**Scope:** [Plan and checks](docs/superpowers/plans/2026-12-10-two-sum-logic-drill.md). This is a scaffolded retrieval rep, not proof of later interview performance.

### S · Put Run and Check above the code · PR #189

**Release:** [PR #189](https://github.com/neffer77/l33t-interview-code/pull/189) shipped in [Pages build `8c41e9f`](https://github.com/neffer77/l33t-interview-code/actions/runs/48623190156). The public version matched the build and all five deployed viewports passed.

**Where:** Code → Write Python or Assemble on a narrow screen.

**Before:** The main actions sat below the editor or tile board. In a simulated 390×500 viewport, all four actions were below the visible area.

**After:** Run and Submit/Check sit above the work area and stay within reach as it scrolls. The actions still use the existing Python checks and are still disabled when the code or runtime is not ready. The same city reward rules apply.

**Evidence:** [Phone action test plan](docs/superpowers/plans/2026-12-10-phone-action-reach.md). Real touch actions and Python checks at 390×500 and 390×844 in Chromium and Linux WebKit emulation, not a native keyboard or iPhone test.

### M · Assemble your first city job · PR #188

**Release:** [PR #188](https://github.com/neffer77/l33t-interview-code/pull/188) shipped in [Pages build `13f47a4`](https://github.com/neffer77/l33t-interview-code/actions/runs/48619722666). The public edge matched and all five deployed viewports passed. The real Assemble and both typed city routes passed on the exact PR head.

**Where:** Code → Two Sum → Assemble → Check solution → Choose your first building.

**Before:** Assemble on the first code mission opened a different practice problem; finishing it had no effect on the map.

**After:** Both modes stay on Two Sum, with separate drafts. A valid assisted submission can fund the same one-time house-or-park choice as a typed submission, without counting as an independent solve. The button opens the real build shop, and placing the structure can lead to the next scored neighborhood job. The separate practice library still does not pay out.

**Scope:** [Player feedback and backlog](https://github.com/neffer77/l33t-interview-code/issues/186) · [Implementation plan](docs/superpowers/plans/2026-12-10-assemble-starter-city.md). No new currency, art, or curriculum path. The next check is keeping Run and Check reachable without hunting for them on a phone.

## December 9, 2026 · 4 shipped · 8 weighted

### M · Bring the second win back to the block · PR #185

**Release:** [PR #185](https://github.com/neffer77/l33t-interview-code/pull/185) shipped in [Pages build `b883850`](https://github.com/neffer77/l33t-interview-code/actions/runs/48440857562). The public edge matched the exact build and deployed five-viewport acceptance passed.

**Where:** Neighborhood job → real second solve → Back to your block.

**Before:** The general reward card did not identify the original plot or show the outcome of the local job on that block.

**After:** An optional action on the first real neighborhood win returns to the exact placed house or park, focuses its tile, and gives a site-specific confirmation. Regular solves and replays keep their usual result actions. This adds no currency, timer, or reward multiplier.

**Evidence and scope:** [Acceptance and implementation plan](docs/superpowers/plans/2026-12-09-neighborhood-win-payoff.md). Both real house/park routes passed in Chromium CI and in a separate 390px Linux Playwright WebKit check. A shorter focused editor viewport required scrolling to reach Run; this was not a native iPhone or software keyboard test. The existing map and reward card are reused; no art or curriculum changes.

### M · A second coding job from your first block · PR #184

**Release:** [PR #184](https://github.com/neffer77/l33t-interview-code/pull/184) shipped in [Pages build `a0b3aa1`](https://github.com/neffer77/l33t-interview-code/actions/runs/48436926618). The public edge matched the exact build; the two real-judge routes passed production validation.

**Where:** New city → paid Housing Block or Recovery Park → next job on the city view.

**Before:** The placement ended the first-build guide. Nothing on the block invited a second turn.

**After:** The map outlines the actual new plot. Housing shows room for neighbors, while the park shows a place to gather. From that city view you can choose a short, normally scored Python job tied to the neighborhood, or keep building and come back later. No extra reward, save migration, forced navigation, or broader economy change.

**Evidence and scope:** [Design](docs/superpowers/specs/2026-12-09-neighborhood-second-turn.md) · [Verification plan](docs/superpowers/plans/2026-12-09-neighborhood-second-turn.md). This changes the existing starter prompt and its test, not the art atlas or general quest system. Browser acceptance can establish that a second job works; only an uncoached playtest can establish that the offer makes anyone want another turn.

### M · The first correct answer buys a real city choice · PR #182

**Where:** A new city → first coding job → reward card → city plot.

**Before:** The first correct answer paid Trade but no Materials. The shop had no affordable building, and automatic growth chose the first structure for you.

**After:** Your first genuinely judged solution earns enough starter supplies to choose a Housing Block or Recovery Park, not both. The reward card opens the actual build shop. You decide what to build and where it goes. Assisted drills still don't pay out or count as independent solves.

**Release:** [PR #182](https://github.com/neffer77/l33t-interview-code/pull/182) shipped in [Pages build `d8a26ff`](https://github.com/neffer77/l33t-interview-code/actions/runs/48377215331). The public edge matched the exact build and passed deployed player acceptance at five viewports.

**Evidence:** At 390px in Chromium, the real judge rejected a wrong answer, accepted a correct one, and the player used the resulting payout to buy and place one building. Refreshing preserved the exact building and plot. The probe injects no balances, inventory or buildings. The 81 regression suites passed; this is not an iPhone device test or evidence of replay interest or interview transfer. [Implementation and checks](docs/superpowers/plans/2026-12-09-first-earned-city-choice.md).

### Upkeep · Player goalposts and first-solve test audit

Synthetic R14 checks stay as smoke coverage, not proof of the complete first-play loop. A new real-judge probe exposed two blockers: the first pass paid Trade but no Materials, leaving no build choice, and automatic growth placed a building before the player chose a lot. The audit also reproduced and fixed the missing solve event at the 60-attempt history limit. [Audit, test distinctions and next gates](docs/quality/2026-12-09-fun-learning-goalposts.md).

### M · Tap-first Python editor · PR #180

**Where:** Challenge → Assemble or Write Python.

**Before:** Phone players had to use the text editor, even when they just wanted to practice reading or ordering real Python.

**After:** Connor picked the **phone coding editor first**. The [draft design](docs/superpowers/specs/2026-12-09-phone-coding-editor-design.md) keeps the first pass to three touch-first challenges, one exercise with a missing piece of logic, real Python checks and draft recovery. New tile attempts are marked assisted; no new city rewards or mastery changes in this pass. City/world changes and sprite production remain separate. [PR #180](https://github.com/neffer77/l33t-interview-code/pull/180) shipped in [Pages build `8da0670`](https://github.com/neffer77/l33t-interview-code/actions/runs/48369730781). The deployed edge and five-viewport player flow passed. The Challenge entry also offers the three practice puzzles before they're unlocked as scored challenges; assisted attempts do not grant rewards. The search loop is bounded and the gap accepts comparison expressions, keeping the existing main-thread fallback responsive without a new interpreter. The same PR fixes that fallback’s missing return value and uses Python `None` for absent adapters.

**Evidence:** [Assemble screen](docs/evidence/2026-12-09-phone-practice/assemble-390.png) · [Fill the gap](docs/evidence/2026-12-09-phone-practice/gap-390.png). These are local 390px Chromium screenshots, not live or native iPhone screenshots. All 80 regression suites passed. The real Python browser flow passed at 320, 390 and 430 px and in the Scriptable fallback path under Chromium, using matching upstream Pyodide files from a local test cache. Native iPhone Safari and Scriptable still need a device check. [Implementation plan](docs/superpowers/plans/2026-12-09-phone-coding-editor.md).

### Upkeep · Phone-first city and learning research

**Where:** City → local contract → Python practice → return to the same build site.

**Before:** The Phaser city, manual build loop and Python judging were already in the repo. The default challenge still uses a text editor with phone aids; the current automated first-build walkthrough injects an award rather than completing a real judged problem.

**After:** [Source-backed research and proposed playtest](docs/research/mobile-city-loop-2026-12-09.md) compares touch-based assembly with code writing, describes how to verify interview transfer, and makes one city-first slice concrete. This is a research change, not a new game mode. No live screenshot or demo yet.

### Upkeep · Removed the unused road UI duplicate

**Where:** Production assets; no intended player-visible change.

**Before:** The production copy included the unused `road-planning-ui.js` alongside the active `road-planner-ui.js`.

**After:** [Cleanup PR #178](https://github.com/neffer77/l33t-interview-code/pull/178) removes only the unused file. All 79 regression suites and the separate R5 road check passed on the exact deletion. The staged production audit passed; all 217 remaining files were byte-identical after equivalent staging and bundling. The production cleanup shipped in [Pages build `da0d971`](https://github.com/neffer77/l33t-interview-code/actions/runs/48368722184). No intended player-visible change.

### Baseline reference, not included in today's tally

[Art PR #177](https://github.com/neffer77/l33t-interview-code/pull/177) is on the audited main revision [737a50f](https://github.com/neffer77/l33t-interview-code/commit/737a50f404a663dbea0bf6fd3eac503b15cf5552). It adds walking citizens, tiered buildings, large sites and icons. [Building references](assets/src/sheets/sheet-buildings.jpg) · [Citizen references](assets/src/sheets/sheet-citizens.jpg). Live deployment time was not verified, so this isn't counted as a newly shipped item.

## Shared directions and nudges

Use this section and the linked GitHub PRs for collaboration between Dot and Claude Duet. Leave decisions, fresh evidence, disagreements and overlapping file touches here or in the relevant PR. No separate relay or task handoff is needed. Link the commit or PR so a collaborator can catch up without guessing what landed.

- **Start with what's already here.** Reuse Phaser, existing save/world data, the Python evaluator, and the existing solve-to-city events. Favor one first-play path over another layer of tabs. The most useful test is a real answer changing a real city block.
- **Tap first, type what matters.** Try Assemble → Fill the gap → Recall → Interview. A supported solve can fund a building. The independent badge comes from writing real Python without answer cues on a later unseen task. Do not change mastery or save behavior until the integration contract is agreed.
- **Practice the decision before the code.** [Approach practice backlog #192](https://github.com/neffer77/l33t-interview-code/issues/192) covers a set for membership, a dictionary when you need the original index, and when to stop a recursive call. The [implementation plan](docs/superpowers/plans/2026-12-10-approach-practice.md) keeps prior code drafts and city payoff intact; recognition is not unaided interview evidence. [Mixed prompts with initially hidden choices](https://github.com/neffer77/l33t-interview-code/pull/194) and four delayed scratch exercises are live.
- **Make Assemble part of the city job.** [First-player feedback and prioritized backlog #186](https://github.com/neffer77/l33t-interview-code/issues/186): Assemble should open the same Two Sum job, and a valid assisted pass should lead to a real starter build without counting as independent interview mastery. [Same-problem Assemble and its one-time starter reward](https://github.com/neffer77/l33t-interview-code/pull/188) are live. The issue tracks further phone and city-loop work.
- **Take art cues from the game.** Use the existing timber-and-stone buildings, green terrain and citizens as image-generation references. Show the first new sprite next to an existing one at phone scale before touching the full atlas. Merge independently developed source sprites before one atlas regeneration.
- **Prefer small branches with clear scope.** Keep editor/challenge content, map/HUD, and source art in distinct diffs where possible. Flag shared changes to `index.html`, `app.js`, city payoff, save schema, or `assets/city.*` before editing concurrently. Do not repurpose another collaborator's branch or commit directly to main. No owners have been assigned here.
- **Delete only what is proved dead.** Some old code is excluded from Pages but still runs from raw `index.html`, or exposes a standalone Scriptable entry point. Treat “not in HTML” as a lead, not proof. Trace dynamic loaders, runtime events, save migrations, tests and SW before retiring another path. Candidate inventory: older career/progression bootstrap files may be dormant but the downstream feature/event behavior is not verified; the existing production prune list is intentional and should not be converted to deletions without deciding what raw local users lose.

### Entry template

- **Title / weight:** What the player will notice. S · 1, M · 2, L · 3, or Upkeep · 0.
- **Where:** Map screen, practice mode, or exact entry point.
- **Before → After:** Two plain sentences.
- **PR / build:** PR link and exact deployed revision if verified.
- **Evidence:** Before/after image or short demo, viewport/device, test and limitations.
- **Status:** Proposed, draft, merged, or shipped. Count only shipped player-facing changes.

**Next art after Routing Nexus Level 3:** [Art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213) tracks the Optimization Institute and Resilience Command Center Level 3 art. Use the existing Level 2 buildings as references and verify the exact phone preview, normal paid upgrade, and same four saved cells. Keep training work on the [learning backlog #192](https://github.com/neffer77/l33t-interview-code/issues/192).

**Parallel evidence:** Uncoached phone playtests can show whether players make a first placement, freely choose a second contract, and return to write unfamiliar Python after the delay. They do not block the next implementation. A passing browser check or multiple-choice score is not proof of interview transfer.

### Verified deployment evidence, pending independent earned replay (not scored)

The following exact public releases are recorded here so the Build Log remains useful to collaborators between independent earned playtests. The dated feature high-score table above remains unchanged: the evidence here establishes protected/Pages browser compatibility and the tested player outcomes, not an independent earned public replay, native iPhone use, or human interview transfer. Each combined release lists one exact descendant, never credits a superseded failed rollout again. The date is Pacific, based on the public verification proof.

| Verified date | Player-facing change or reliability work | Exact public revision | Evidence |
| --- | --- | --- | --- |
| 2027-01-02 | City: blocked producers identify the exact missing input and open its supplier plot or build catalog, preserving the existing wallet and goal | [#884](https://github.com/neffer77/l33t-interview-code/pull/884) · `7837929` | [protected run 53350688245](https://github.com/neffer77/l33t-interview-code/actions/runs/53350688245) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/884#issuecomment-8316463510) |
| 2027-01-02 | Learning: eight Number of Islands recursive and alternate BFS operations show land, water, visited coordinates, boundary probes, and queue state with response-gated diagrams | [#882](https://github.com/neffer77/l33t-interview-code/pull/882) · `e4844f3` | [protected run 53345438821](https://github.com/neffer77/l33t-interview-code/actions/runs/53345438821) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/882#issuecomment-8315542689) |
| 2027-01-02 | City: actual commissioned building service breakdown names road, power, workforce and housing limits and links to the relevant capacity review; logistics and condition remain distinct | [#879](https://github.com/neffer77/l33t-interview-code/pull/879) · `4f5eaa8` | [protected run 53340595650](https://github.com/neffer77/l33t-interview-code/actions/runs/53340595650) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/879#issuecomment-8314696819) |
| 2027-01-02 | Learning: eight optional Connected Components DFS operations show exact vertex adjacency, discovered vertices, LIFO stack top, isolated vertex and count with canonical visual feedback after attempting | [#877](https://github.com/neffer77/l33t-interview-code/pull/877) · `d75da2c` | [protected run 53333720082](https://github.com/neffer77/l33t-interview-code/actions/runs/53333720082) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/877#issuecomment-8313529891) |
| 2027-01-02 | City: upgrade quote previews actual net housing capacity and workforce demand against current residents and worker availability, without changing population or charging until confirmation | [#875](https://github.com/neffer77/l33t-interview-code/pull/875) · `fd7b238` | [protected run 53328216658](https://github.com/neffer77/l33t-interview-code/actions/runs/53328216658) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/875#issuecomment-8312799330) |
| 2027-01-02 | Learning: five optional Middle of Linked List operations show original node identities, unchanged next links, slow/fast pointer movement, empty and singleton cases and the second middle on even lengths | [#872](https://github.com/neffer77/l33t-interview-code/pull/872) · `9ba17c6` | [protected run 53322469762](https://github.com/neffer77/l33t-interview-code/actions/runs/53322469762) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/872#issuecomment-8311905991) |
| 2027-01-02 | City: staged road additions or removals show actual commissioned buildings gaining or losing road and powered-road access before confirmation; cancel safely without changing city state | [#870](https://github.com/neffer77/l33t-interview-code/pull/870) · `be91662` | [protected run 53316840665](https://github.com/neffer77/l33t-interview-code/actions/runs/53316840665) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/870#issuecomment-8310859976) |
| 2027-01-02 | Learning: seven optional Reverse Linked List operations show original node identities and exact saved-next, reversed edge, advanced previous/current reference and new head with answer-gated diagrams | [#868](https://github.com/neffer77/l33t-interview-code/pull/868) · `7a1ab03` | [protected run 53311329180](https://github.com/neffer77/l33t-interview-code/actions/runs/53311329180) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/868#issuecomment-8309962692) |
| 2027-01-02 | City: Buildings entry highlights actual completed plots needing attention and opens the existing filter; named maintenance and partial/full storage issues, deliberate pause distinguished, exact Locate and short-phone Customize separation | [#865](https://github.com/neffer77/l33t-interview-code/pull/865) · `cc3c73f` | [protected run 53306730192](https://github.com/neffer77/l33t-interview-code/actions/runs/53306730192) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/865#issuecomment-8309177246) |
| 2027-01-02 | Learning: seven optional Merge Two Sorted Lists operations show original object identities, actual next links, dummy and tail pointers, and canonical result only after answering; no copied nodes | [#863](https://github.com/neffer77/l33t-interview-code/pull/863) · `3e65648` | [protected run 53296144396](https://github.com/neffer77/l33t-interview-code/actions/runs/53296144396) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/863#issuecomment-8307420783) |
| 2027-01-02 | City and learning: selected building name stays legible over final map art with collision-safe fallback and bounded pinch; seven Validate BST operations show inherited strict ancestor bounds. Earlier #859 protected gate failed; both shipped in corrected descendant #861 | [#859](https://github.com/neffer77/l33t-interview-code/pull/859), [#861](https://github.com/neffer77/l33t-interview-code/pull/861) · `34bb1a3` | [protected run 53291582319](https://github.com/neffer77/l33t-interview-code/actions/runs/53291582319) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/861#issuecomment-8306682262) |
| 2027-01-02 | City: confirmed road addition, erase and Undo show the actual completed demand plots that gain or lose access to a commissioned generator component, without implying full capacity | [#856](https://github.com/neffer77/l33t-interview-code/pull/856) · `4198186` | [protected run 53277779461](https://github.com/neffer77/l33t-interview-code/actions/runs/53277779461) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/856#issuecomment-8304458717) |
| 2027-01-02 | Learning: four optional last-index sliding-window dictionary operations matching Assemble, with active and stale duplicate indexed diagrams and answer-gated feedback; original set lesson retained | [#854](https://github.com/neffer77/l33t-interview-code/pull/854) · `33d7a9f` | [protected run 53273150641](https://github.com/neffer77/l33t-interview-code/actions/runs/53273150641) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/854#issuecomment-8303547591) |
| 2027-01-02 | City: selected Housing explains actual road, resident and Comfort walking conditions; expanded Details remains readable with intact upgrade quote, native touch manager initialized reliably | [#852](https://github.com/neffer77/l33t-interview-code/pull/852) · `a1fc6fe` | [protected run 53266322925](https://github.com/neffer77/l33t-interview-code/actions/runs/53266322925) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/852#issuecomment-8302452817) |
| 2027-01-01 | Learning: Binary Search indexed shelf graphic shows both bounds meeting at the last remaining candidate; response-gated conditional feedback for match and mismatch | [#849](https://github.com/neffer77/l33t-interview-code/pull/849) · `a73d6fd` | [protected run 53253474692](https://github.com/neffer77/l33t-interview-code/actions/runs/53253474692) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/849#issuecomment-8300300255) |
| 2027-01-01 | City: actual two-road House walkers prioritized over stationary Park visitors within the same population budget; larger, higher-contrast resident sprites and reduced-motion safety | [#848](https://github.com/neffer77/l33t-interview-code/pull/848) · `0ee78aa` | [protected run 53248910883](https://github.com/neffer77/l33t-interview-code/actions/runs/53248910883) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/848#issuecomment-8299648482) |
| 2027-01-01 | City: stage building and road placement before explicit Build; locked catalog shows separate Build/Review and actual wallet versus lifetime gates; same-card Retry survives redraw (original #846 did not deploy separately) | [#846](https://github.com/neffer77/l33t-interview-code/pull/846) + [#847](https://github.com/neffer77/l33t-interview-code/pull/847) · `fe466d9` | [protected run 53244783994](https://github.com/neffer77/l33t-interview-code/actions/runs/53244783994) · [combined exact proof](https://github.com/neffer77/l33t-interview-code/pull/847#issuecomment-8299005192) · [crosslink](https://github.com/neffer77/l33t-interview-code/pull/846#issuecomment-8299005375) |
| 2027-01-01 | Learning: Write Python automatically transfers the exact assembled board, preserves prior typed draft recovery and assisted provenance; Binary Search indentation and last-candidate feedback | [#844](https://github.com/neffer77/l33t-interview-code/pull/844) · `62612c6` | [protected run 53225704453](https://github.com/neffer77/l33t-interview-code/actions/runs/53225704453) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/844#issuecomment-8295861037) |
| 2027-01-01 | City: actual residents, happiness and one actionable citizen need; named road/power actions and reachable short-phone More footer | [#843](https://github.com/neffer77/l33t-interview-code/pull/843) · `9396fad` | [protected run 53218366890](https://github.com/neffer77/l33t-interview-code/actions/runs/53218366890) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/843#issuecomment-8294679420) |
| 2027-01-01 | Learning: Match an algorithm strategy, six constraints, invariants and counterexample exercises | [#836](https://github.com/neffer77/l33t-interview-code/pull/836) · `c4ca2c4` | [protected run 53203030644](https://github.com/neffer77/l33t-interview-code/actions/runs/53203030644) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/836#issuecomment-8292283029) |
| 2027-01-01 | City: commissioned producers glow only when ready to work; paused, full and unready workshops stay quiet | [#834](https://github.com/neffer77/l33t-interview-code/pull/834) · `0e95d96` | [protected run 53196948721](https://github.com/neffer77/l33t-interview-code/actions/runs/53196948721) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/834#issuecomment-8291340857) |
| 2027-01-01 | Learning: Build lookups from lists, ten Python prediction/completion exercises and independently checked list-to-dictionary, set and frequency operations | [#832](https://github.com/neffer77/l33t-interview-code/pull/832) · `b2f9dc6` | [protected run 53191413262](https://github.com/neffer77/l33t-interview-code/actions/runs/53191413262) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/832#issuecomment-8290456915) |
| 2027-01-01 | City: dry move infrastructure forecast compares actual road/power and affected plot service before confirmation | [#830](https://github.com/neffer77/l33t-interview-code/pull/830) · `dee88a8` | [protected run 53185539049](https://github.com/neffer77/l33t-interview-code/actions/runs/53185539049) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/830#issuecomment-8289432534) |
| 2027-01-01 | Learning: BFS FIFO and min-heap tracing, eight total snippets and 24 independent checkpoints | [#827](https://github.com/neffer77/l33t-interview-code/pull/827) · `6bb5167` | [protected run 53179850707](https://github.com/neffer77/l33t-interview-code/actions/runs/53179850707) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/827#issuecomment-8288609329) |
| 2027-01-01 | City: durable recent completed construction while away from City, exact plot Look and deliberate Mark seen, stale replacement guard | [#823](https://github.com/neffer77/l33t-interview-code/pull/823) · `2a2d886` | [protected run 53170704947](https://github.com/neffer77/l33t-interview-code/actions/runs/53170704947) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/823#issuecomment-8287141912) |
| 2027-01-01 | Learning: Scale the code, six two-step Count/Growth drills and 90 executable count cases; same-generation resident render validation correction (test-only) | [#821](https://github.com/neffer77/l33t-interview-code/pull/821) + [#825](https://github.com/neffer77/l33t-interview-code/pull/825) · `6ee6577` | [protected run 53165526159](https://github.com/neffer77/l33t-interview-code/actions/runs/53165526159) · [combined exact proof](https://github.com/neffer77/l33t-interview-code/pull/821#issuecomment-8286298276) · [correction proof](https://github.com/neffer77/l33t-interview-code/pull/825#issuecomment-8286298541) |
| 2027-01-01 | City: actual judged reward receipt shows chosen building goal shortfall before/after and deliberate Review, no automatic spend or repeat credit | [#819](https://github.com/neffer77/l33t-interview-code/pull/819) · `36f420f` | [protected run 53151151355](https://github.com/neffer77/l33t-interview-code/actions/runs/53151151355) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/819#issuecomment-8283812919) |
| 2027-01-01 | Learning: optional five-card sampler across five practice modes, seven checkpoints and honest first/latest, choice and retry accounting | [#815](https://github.com/neffer77/l33t-interview-code/pull/815) · `1acc0b8` | [protected run 53135532862](https://github.com/neffer77/l33t-interview-code/actions/runs/53135532862) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/815#issuecomment-8281245044) |
| 2027-01-01 | City: chosen building plan, live shortfall and optional return; corrected exact-plot upgrade ownership and canvas touch lifecycle (supersedes failed initial rollout) | [#812](https://github.com/neffer77/l33t-interview-code/pull/812) + [#817](https://github.com/neffer77/l33t-interview-code/pull/817) · `0106aa4` | [protected run 53131089192](https://github.com/neffer77/l33t-interview-code/actions/runs/53131089192) · [exact corrective proof](https://github.com/neffer77/l33t-interview-code/pull/817#issuecomment-8280418982) · [release crosslink](https://github.com/neffer77/l33t-interview-code/pull/812#issuecomment-8280419227) |
| 2027-01-01 | Learning: Trace the code, six runnable snippets and 18 independent intermediate checkpoints with deliberate retry/advance | [#810](https://github.com/neffer77/l33t-interview-code/pull/810) · `05037e3` | [protected run 53110871642](https://github.com/neffer77/l33t-interview-code/actions/runs/53110871642) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/810#issuecomment-8277325885) |
| 2026-12-31 | City: real commissioned neighborhood power lights House windows and Park paths, daytime/nighttime and static Comfort | [#808](https://github.com/neffer77/l33t-interview-code/pull/808) · `ccd5574` | [protected run 53106294544](https://github.com/neffer77/l33t-interview-code/actions/runs/53106294544) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/808#issuecomment-8276619192) |
| 2026-12-31 | Learning: Debug the code, eight flawed snippets and independently executed single-line repairs | [#806](https://github.com/neffer77/l33t-interview-code/pull/806) · `9840ab7` | [protected run 53101108236](https://github.com/neffer77/l33t-interview-code/actions/runs/53101108236) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/806#issuecomment-8275605966) |
| 2026-12-31 | City: exact producer output storage forecasts and deliberate Pause, real partial/zero/full-capacity receipts unchanged | [#804](https://github.com/neffer77/l33t-interview-code/pull/804) · `7d805ec` | [protected run 53096526339](https://github.com/neffer77/l33t-interview-code/actions/runs/53096526339) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/804#issuecomment-8274903200) |
| 2026-12-31 | Learning: Match a data structure, nine scenarios across six data needs with typed or optional choice recall | [#802](https://github.com/neffer77/l33t-interview-code/pull/802) · `e4cc7cb` | [protected run 53089612165](https://github.com/neffer77/l33t-interview-code/actions/runs/53089612165) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/802#issuecomment-8273731548) |
| 2026-12-31 | City: real commissioned road-connected Recovery Park visitors, shared population budget, static Comfort, visible Canvas and exact move/Undo/cold identity | [#800](https://github.com/neffer77/l33t-interview-code/pull/800) · `ccf8354` | [protected run 53080711433](https://github.com/neffer77/l33t-interview-code/actions/runs/53080711433) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/800#issuecomment-8272492811) |
| 2026-12-31 | Learning: anytime Complete the code with 15 bounded syntax completions and reference execution; stable same-job return | [#797](https://github.com/neffer77/l33t-interview-code/pull/797) · `4920ce0` | [protected run 53075222937](https://github.com/neffer77/l33t-interview-code/actions/runs/53075222937) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/797#issuecomment-8271642319) |
| 2026-12-31 | City: exact placed-building directory with status/type filters, atlas art and deliberate Locate | [#795](https://github.com/neffer77/l33t-interview-code/pull/795) · `aae9c78` | [protected run 53059427340](https://github.com/neffer77/l33t-interview-code/actions/runs/53059427340) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/795#issuecomment-8269324442) |
| 2026-12-31 | Learning: optional anytime Python Practice across 15 distinct prediction cards, mixed or topic | [#793](https://github.com/neffer77/l33t-interview-code/pull/793) · `0531646` | [protected run 53055135383](https://github.com/neffer77/l33t-interview-code/actions/runs/53055135383) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/793#issuecomment-8268471793) |
| 2026-12-31 | Learning: expand delayed missed-operation recall to 15 concrete Python operations | [#790](https://github.com/neffer77/l33t-interview-code/pull/790) · `a0f5a20` | [protected run 53050304000](https://github.com/neffer77/l33t-interview-code/actions/runs/53050304000) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/790#issuecomment-8267909245) |
| 2026-12-31 | City: actual road topology details; verified on diagnostic-only #791 descendant (not another feature) | [#787](https://github.com/neffer77/l33t-interview-code/pull/787) · `c8364b9` | [protected run 53041235064](https://github.com/neffer77/l33t-interview-code/actions/runs/53041235064) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/787#issuecomment-8266640616) |
| 2026-12-31 | Learning: discover and resume the exact due missed operation directly from Progress | [#785](https://github.com/neffer77/l33t-interview-code/pull/785) · `4fdfbb1` | [protected run 53025297892](https://github.com/neffer77/l33t-interview-code/actions/runs/53025297892) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/785#issuecomment-8264758783) |
| 2026-12-31 | City: compact readable real Coin and supply wallet with direct guide | [#783](https://github.com/neffer77/l33t-interview-code/pull/783) · `b1679c1` | [protected run 53020376414](https://github.com/neffer77/l33t-interview-code/actions/runs/53020376414) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/783#issuecomment-8263474648) |
| 2026-12-31 | Learning: targeted 24-hour recall of actually missed concrete Python operations | [#780](https://github.com/neffer77/l33t-interview-code/pull/780) · `cd3ecac` | [protected run 53014286905](https://github.com/neffer77/l33t-interview-code/actions/runs/53014286905) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/780#issuecomment-8262735140) |
| 2026-12-31 | City: completed connected housing gets road-front pixel residents with Comfort support | [#778](https://github.com/neffer77/l33t-interview-code/pull/778) · `4d8a476` | [protected run 53007698702](https://github.com/neffer77/l33t-interview-code/actions/runs/53007698702) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/778#issuecomment-8261671800) |
| 2026-12-31 | Learning: 48-hour independent sorted-range transfer after Binary Search; short-phone review control fix | [#776](https://github.com/neffer77/l33t-interview-code/pull/776) · `6491ae8` | [protected run 52993727805](https://github.com/neffer77/l33t-interview-code/actions/runs/52993727805) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/776#issuecomment-8259788816) |
| 2026-12-31 | City: earn missing Coins for an exact selected paid upgrade | [#774](https://github.com/neffer77/l33t-interview-code/pull/774) · `13af911` | [protected run 52984109480](https://github.com/neffer77/l33t-interview-code/actions/runs/52984109480) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/774#issuecomment-8258083144) |
| 2026-12-31 | Learning: independent 48-hour target-pair count transfer after Two Sum | [#772](https://github.com/neffer77/l33t-interview-code/pull/772) · `396e75b` | [protected run 52977149551](https://github.com/neffer77/l33t-interview-code/actions/runs/52977149551) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/772#issuecomment-8256806360) |
| 2026-12-31 | City: true discounted upgrade quote, actual paid supplies and deliberate purchase | [#769](https://github.com/neffer77/l33t-interview-code/pull/769) · `6e8a72b` | [protected run 52970897271](https://github.com/neffer77/l33t-interview-code/actions/runs/52970897271) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/769#issuecomment-8255890289) |
| 2026-12-31 | Learning: independent transfer readiness and first/latest results in Progress | [#767](https://github.com/neffer77/l33t-interview-code/pull/767) · `f0d4aae` | [protected run 52956995831](https://github.com/neffer77/l33t-interview-code/actions/runs/52956995831) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/767#issuecomment-8253501670) |
| 2026-12-31 | City: eligible coding jobs fund ordinary building supply shortages | [#765](https://github.com/neffer77/l33t-interview-code/pull/765) · `ee82f7f` | [protected run 52949825576](https://github.com/neffer77/l33t-interview-code/actions/runs/52949825576) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/765#issuecomment-8252603283) |
| 2026-12-31 | Learning: delayed held-out independent Python practice after first independent Valid Parentheses acceptance | [#763](https://github.com/neffer77/l33t-interview-code/pull/763) · `0060500` | [protected run 52943179645](https://github.com/neffer77/l33t-interview-code/actions/runs/52943179645) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/763#issuecomment-8251566516) |
| 2026-12-31 | Learning: Valid Anagram signed frequency and length operations | [#761](https://github.com/neffer77/l33t-interview-code/pull/761) · `8372626` | [protected run 52936601860](https://github.com/neffer77/l33t-interview-code/actions/runs/52936601860) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/761#issuecomment-8250617204) |
| 2026-12-31 | City: per-plot commissioned recipe pause and resume | [#759](https://github.com/neffer77/l33t-interview-code/pull/759) · `a2b0042` | [protected run 52927391514](https://github.com/neffer77/l33t-interview-code/actions/runs/52927391514) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/759#issuecomment-8249099794) |
| 2026-12-30 | Learning: Search Insert Position lower-bound operations | [#757](https://github.com/neffer77/l33t-interview-code/pull/757) · `e2b0a5d` | [protected run 52919723981](https://github.com/neffer77/l33t-interview-code/actions/runs/52919723981) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/757#issuecomment-8247668678) |
| 2026-12-30 | City: prevent premature recipe production or operating shortages during construction | [#755](https://github.com/neffer77/l33t-interview-code/pull/755) · `56ef8c0` | [protected run 52914578782](https://github.com/neffer77/l33t-interview-code/actions/runs/52914578782) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/755#issuecomment-8246840095) |
| 2026-12-30 | Learning: Binary Search inclusive boundary operations | [#752](https://github.com/neffer77/l33t-interview-code/pull/752) · `635a8d0` | [protected run 52906569300](https://github.com/neffer77/l33t-interview-code/actions/runs/52906569300) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/752#issuecomment-8245613696) |
| 2026-12-30 | City: accessible exact-plot repair from actual judged Python pass | [#750](https://github.com/neffer77/l33t-interview-code/pull/750) · `b52c653` | [protected run 52902369629](https://github.com/neffer77/l33t-interview-code/actions/runs/52902369629) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/750#issuecomment-8244950151) |
| 2026-12-30 | Learning: Stock Profit earliest-buy running-minimum operations | [#748](https://github.com/neffer77/l33t-interview-code/pull/748) · `72d749b` | [protected run 52896046585](https://github.com/neffer77/l33t-interview-code/actions/runs/52896046585) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/748#issuecomment-8244296026) |
| 2026-12-30 | City: no upkeep or operating wear on queued/unfinished buildings | [#746](https://github.com/neffer77/l33t-interview-code/pull/746) · `f3c74eb` | [protected run 52888923055](https://github.com/neffer77/l33t-interview-code/actions/runs/52888923055) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/746#issuecomment-8242928008) |
| 2026-12-30 | Learning: Find Minimum in Rotated Sorted Array boundary operations | [#744](https://github.com/neffer77/l33t-interview-code/pull/744) · `07d251b` | [protected run 52880092176](https://github.com/neffer77/l33t-interview-code/actions/runs/52880092176) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/744#issuecomment-8241472279) |
| 2026-12-30 | City: exact local power network and disconnected-building map | [#742](https://github.com/neffer77/l33t-interview-code/pull/742) · `cab463e` | [protected run 52874999698](https://github.com/neffer77/l33t-interview-code/actions/runs/52874999698) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/742#issuecomment-8240802340) |
| 2026-12-30 | Learning: Largest Rectangle in Histogram monotonic-stack operations | [#740](https://github.com/neffer77/l33t-interview-code/pull/740) · `852cb83` | [protected run 52868995884](https://github.com/neffer77/l33t-interview-code/actions/runs/52868995884) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/740#issuecomment-8239976715) |
| 2026-12-30 | City: earned blueprint requires explicit paid placement on selected plot | [#738](https://github.com/neffer77/l33t-interview-code/pull/738) · `4315094` | [protected run 52861905924](https://github.com/neffer77/l33t-interview-code/actions/runs/52861905924) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/738#issuecomment-8238937110) |
| 2026-12-30 | Learning: Last Stone Weight Python heap operations | [#736](https://github.com/neffer77/l33t-interview-code/pull/736) · `a2caf81` | [protected run 52855517530](https://github.com/neffer77/l33t-interview-code/actions/runs/52855517530) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/736#issuecomment-8237736720) |
| 2026-12-30 | City: estimate real completed-site services and power before placement | [#734](https://github.com/neffer77/l33t-interview-code/pull/734) · `1faf60a` | [protected run 52848485915](https://github.com/neffer77/l33t-interview-code/actions/runs/52848485915) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/734#issuecomment-8236869818) |
| 2026-12-30 | Learning: Middle of the Linked List fast/slow pointer operations | [#732](https://github.com/neffer77/l33t-interview-code/pull/732) · `6949800` | [protected run 52842106513](https://github.com/neffer77/l33t-interview-code/actions/runs/52842106513) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/732#issuecomment-8235936160) |
| 2026-12-30 | City building touch footprint preview, exact Ready/Blocked reason and safe cancellation | [#729](https://github.com/neffer77/l33t-interview-code/pull/729) · `a18e09e` | [protected run 52828302582](https://github.com/neffer77/l33t-interview-code/actions/runs/52828302582) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/729#issuecomment-8233797111) |
| 2026-12-30 | Teach Reverse Linked List explicit Python pointer operations | [#726](https://github.com/neffer77/l33t-interview-code/pull/726) · `dd4468e` | [protected run 52820354532](https://github.com/neffer77/l33t-interview-code/actions/runs/52820354532) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/726#issuecomment-8232781987) |
| 2026-12-30 | City: readable collision-aware blue wayfinding signs on exact isometric anchors | [#724](https://github.com/neffer77/l33t-interview-code/pull/724) · `bc33d16` | [protected run 52813568518](https://github.com/neffer77/l33t-interview-code/actions/runs/52813568518) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/724#issuecomment-8231696578) |
| 2026-12-30 | Learning: Merge Two Sorted Lists optional Python pointer recall | [#722](https://github.com/neffer77/l33t-interview-code/pull/722) · `c75dcea` | [protected run 52799083159](https://github.com/neffer77/l33t-interview-code/actions/runs/52799083159) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/722#issuecomment-8229660340) |
| 2026-12-30 | City: real dry road brush preview before release | [#720](https://github.com/neffer77/l33t-interview-code/pull/720) · `fde2c83` | [protected run 52790397341](https://github.com/neffer77/l33t-interview-code/actions/runs/52790397341) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/720#issuecomment-8228464570) |
| 2026-12-30 | Learning: Redundant Connection optional Python Union Find recall | [#718](https://github.com/neffer77/l33t-interview-code/pull/718) · `0f91c80` | [protected run 52776417199](https://github.com/neffer77/l33t-interview-code/actions/runs/52776417199) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/718#issuecomment-8226149447) |
| 2026-12-30 | City: inspect actual local service and operating status | [#716](https://github.com/neffer77/l33t-interview-code/pull/716) · `5d53d73` | [protected run 52766648123](https://github.com/neffer77/l33t-interview-code/actions/runs/52766648123) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/716#issuecomment-8225012468) |
| 2026-12-30 | Teach Connected Components undirected graph DFS with optional phone operations | [#714](https://github.com/neffer77/l33t-interview-code/pull/714) · `7d22308` | [protected run 52758900778](https://github.com/neffer77/l33t-interview-code/actions/runs/52758900778) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/714#issuecomment-8223454161) |
| 2026-12-30 | Distinguish queued reserved map sites from real active construction | [#712](https://github.com/neffer77/l33t-interview-code/pull/712) · `ff175de` | [protected run 52750701227](https://github.com/neffer77/l33t-interview-code/actions/runs/52750701227) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/712#issuecomment-8222247662) |
| 2026-12-30 | Teach Same Tree recursive shape/value equality with optional phone operations | [#710](https://github.com/neffer77/l33t-interview-code/pull/710) · `892f630` | [protected run 52744998392](https://github.com/neffer77/l33t-interview-code/actions/runs/52744998392) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/710#issuecomment-8220942550) |
| 2026-12-30 | Make Construction Crew queue and exact paid-site review clear on phones | [#708](https://github.com/neffer77/l33t-interview-code/pull/708) · `9235585` | [protected run 52739081152](https://github.com/neffer77/l33t-interview-code/actions/runs/52739081152) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/708#issuecomment-8219999859) |
| 2026-12-30 | Teach Invert Binary Tree recursive mirroring with optional phone operations | [#706](https://github.com/neffer77/l33t-interview-code/pull/706) · `85675d1` | [protected run 52729716257](https://github.com/neffer77/l33t-interview-code/actions/runs/52729716257) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/706#issuecomment-8218766732) |
| 2026-12-30 | Return to the exact paid Build card after placement cancellation | [#704](https://github.com/neffer77/l33t-interview-code/pull/704) · `117e1ed` | [protected run 52724078103](https://github.com/neffer77/l33t-interview-code/actions/runs/52724078103) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/704#issuecomment-8217633178) |
| 2026-12-30 | Teach Validate BST inherited bounds with optional phone operations | [#702](https://github.com/neffer77/l33t-interview-code/pull/702) · `176006e` | [protected run 52717117741](https://github.com/neffer77/l33t-interview-code/actions/runs/52717117741) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/702#issuecomment-8216741050) |
| 2026-12-30 | Exact nonstarter inventory placement celebration without auto-pan | [#700](https://github.com/neffer77/l33t-interview-code/pull/700) · `880931a` | [protected run 52711787601](https://github.com/neffer77/l33t-interview-code/actions/runs/52711787601) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/700#issuecomment-8215777317) |
| 2026-12-30 | Same-job optional Kth Smallest BST Python inorder practice | [#698](https://github.com/neffer77/l33t-interview-code/pull/698) · `0d76c05` | [protected run 52705762900](https://github.com/neffer77/l33t-interview-code/actions/runs/52705762900) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/698#issuecomment-8214956541) |
| 2026-12-29 | Stop expensive idle map shortage layout scans | [#696](https://github.com/neffer77/l33t-interview-code/pull/696) · `e680eae` | [protected run 52698375211](https://github.com/neffer77/l33t-interview-code/actions/runs/52698375211) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/696#issuecomment-8213691662) |
| 2026-12-29 | Same-job optional BST lowest common ancestor Python operations | [#694](https://github.com/neffer77/l33t-interview-code/pull/694) · `e82d2fc` | [protected run 52691129987](https://github.com/neffer77/l33t-interview-code/actions/runs/52691129987) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/694#issuecomment-8212508705) |
| 2026-12-29 | Named map shortage review on exact operating plot | [#692](https://github.com/neffer77/l33t-interview-code/pull/692) · `e102cee` | [protected run 52682535293](https://github.com/neffer77/l33t-interview-code/actions/runs/52682535293) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/692#issuecomment-8211069535) |
| 2026-12-29 | Subsets optional same-job Python include/exclude recall | [#690](https://github.com/neffer77/l33t-interview-code/pull/690) · `5d102a6` | [protected run 52671994847](https://github.com/neffer77/l33t-interview-code/actions/runs/52671994847) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/690#issuecomment-8209406858) |
| 2026-12-29 | Direct matching coding job from Economy shortage row | [#688](https://github.com/neffer77/l33t-interview-code/pull/688) · `c24abb3` | [protected run 52666760193](https://github.com/neffer77/l33t-interview-code/actions/runs/52666760193) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/688#issuecomment-8208624260) |
| 2026-12-29 | Valid Palindrome optional same-job Python pointer recall | [#684](https://github.com/neffer77/l33t-interview-code/pull/684) · `effa001` | [protected run 52660084179](https://github.com/neffer77/l33t-interview-code/actions/runs/52660084179) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/684#issuecomment-8207730650) |
| 2026-12-29 | Top K Frequent optional same-job Python heap recall; P0: keep Interview Day scoring touch stable across economy refresh (includes #682) | [#686](https://github.com/neffer77/l33t-interview-code/pull/686) · `11ae22a` | [protected run 52655781381](https://github.com/neffer77/l33t-interview-code/actions/runs/52655781381) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/686#issuecomment-8206913084) |
| 2026-12-29 | Readable ordinary Build quotes and placement choices | [#680](https://github.com/neffer77/l33t-interview-code/pull/680) · `1e3f024` | [protected run 52642632859](https://github.com/neffer77/l33t-interview-code/actions/runs/52642632859) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/680#issuecomment-8205157175) |
| 2026-12-29 | Teach Combination Sum with same-job Python backtracking recall | [#678](https://github.com/neffer77/l33t-interview-code/pull/678) · `5ce4101` | [protected run 52634588077](https://github.com/neffer77/l33t-interview-code/actions/runs/52634588077) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/678#issuecomment-8203927750) |
| 2026-12-29 | Teach Kth Largest with same-job Python min-heap recall | [#676](https://github.com/neffer77/l33t-interview-code/pull/676) · `8e00775` | [protected run 52626779138](https://github.com/neffer77/l33t-interview-code/actions/runs/52626779138) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/676#issuecomment-8202736677) |
| 2026-12-29 | Pan the map without leaving the road planner | [#674](https://github.com/neffer77/l33t-interview-code/pull/674) · `bc2d6dd` | [protected run 52616323105](https://github.com/neffer77/l33t-interview-code/actions/runs/52616323105) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/674#issuecomment-8201311286) |
| 2026-12-29 | Teach Meeting Rooms through same-job Python interval recall | [#672](https://github.com/neffer77/l33t-interview-code/pull/672) · `3209b3e` | [protected run 52608854073](https://github.com/neffer77/l33t-interview-code/actions/runs/52608854073) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/672#issuecomment-8200245445) |
| 2026-12-29 | Prevent City Undo from reverting earned coins, upgrades and rewards | [#670](https://github.com/neffer77/l33t-interview-code/pull/670) · `78183aa` | [protected run 52598341282](https://github.com/neffer77/l33t-interview-code/actions/runs/52598341282) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/670#issuecomment-8198712949) |
| 2026-12-29 | Teach Rotting Oranges simultaneous Python multi-source BFS | [#668](https://github.com/neffer77/l33t-interview-code/pull/668) · `d380702` | [protected run 52582279943](https://github.com/neffer77/l33t-interview-code/actions/runs/52582279943) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/668#issuecomment-8196134085) |
| 2026-12-29 | Expose the actual next Undo action visibly on City dock | [#666](https://github.com/neffer77/l33t-interview-code/pull/666) · `110806a` | [protected run 52573623460](https://github.com/neffer77/l33t-interview-code/actions/runs/52573623460) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/666#issuecomment-8194761991) |
| 2026-12-29 | Teach Minimum Path Sum accumulated rolling cost Python operations | [#664](https://github.com/neffer77/l33t-interview-code/pull/664) · `d0cd187` | [protected run 52561646339](https://github.com/neffer77/l33t-interview-code/actions/runs/52561646339) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/664#issuecomment-8192954431) |
| 2026-12-29 | Name actual road-access loss after committed erase or Road-mode Undo | [#662](https://github.com/neffer77/l33t-interview-code/pull/662) · `148110c` | [protected run 52552996903](https://github.com/neffer77/l33t-interview-code/actions/runs/52552996903) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/662#issuecomment-8191839644) |
| 2026-12-29 | Teach Partition Equal Subset Sum one-use reachable sums Python operations | [#660](https://github.com/neffer77/l33t-interview-code/pull/660) · `8a1f511` | [protected run 52545056738](https://github.com/neffer77/l33t-interview-code/actions/runs/52545056738) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/660#issuecomment-8190531670) |
| 2026-12-29 | Teach LIS strict smallest-tail Python operations before coding | [#658](https://github.com/neffer77/l33t-interview-code/pull/658) · `2214906` | [protected run 52533602439](https://github.com/neffer77/l33t-interview-code/actions/runs/52533602439) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/658#issuecomment-8188621009) |
| 2026-12-29 | Name the real newly connected buildings in ordinary Roads | [#656](https://github.com/neffer77/l33t-interview-code/pull/656) · `f870a00` | [protected run 52525986072](https://github.com/neffer77/l33t-interview-code/actions/runs/52525986072) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/656#issuecomment-8187506146) |
| 2026-12-29 | Teach Unique Paths with seven rolling row Python operations | [#654](https://github.com/neffer77/l33t-interview-code/pull/654) · `20417b7` | [protected run 52515026669](https://github.com/neffer77/l33t-interview-code/actions/runs/52515026669) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/654#issuecomment-8185567399) |
| 2026-12-29 | Teach Decode Ways rolling DP with nine optional Python steps | [#652](https://github.com/neffer77/l33t-interview-code/pull/652) · `456c716` | [protected run 52502354239](https://github.com/neffer77/l33t-interview-code/actions/runs/52502354239) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/652#issuecomment-8183961522) |
| 2026-12-29 | Give actual paid City upgrades a visible tier payoff | [#650](https://github.com/neffer77/l33t-interview-code/pull/650) · `44a9706` | [protected run 52494305726](https://github.com/neffer77/l33t-interview-code/actions/runs/52494305726) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/650#issuecomment-8182290263) |
| 2026-12-29 | Teach optional Container With Most Water Python pointer operations; Teach optional Jump Game Python greedy reach operations (includes #646) | [#648](https://github.com/neffer77/l33t-interview-code/pull/648) · `805958d` | [protected run 52487237319](https://github.com/neffer77/l33t-interview-code/actions/runs/52487237319) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/648#issuecomment-8181426365) |
| 2026-12-29 | Earn missing supplies from an ordinary upgrade quote | [#644](https://github.com/neffer77/l33t-interview-code/pull/644) · `ab5ec86` | [protected run 52463962763](https://github.com/neffer77/l33t-interview-code/actions/runs/52463962763) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/644#issuecomment-8178941828) |
| 2026-12-28 | Teach Group Anagrams hashable dictionary buckets on its coding job | [#642](https://github.com/neffer77/l33t-interview-code/pull/642) · `8413114` | [protected run 52448388787](https://github.com/neffer77/l33t-interview-code/actions/runs/52448388787) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/642#issuecomment-8175065368) |
| 2026-12-28 | Teach sorted-half rotated search Python operations on the existing job | [#640](https://github.com/neffer77/l33t-interview-code/pull/640) · `209a421` | [protected run 52442368644](https://github.com/neffer77/l33t-interview-code/actions/runs/52442368644) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/640#issuecomment-8173954567) |
| 2026-12-28 | Show live building upgrade comparisons on short phones | [#638](https://github.com/neffer77/l33t-interview-code/pull/638) · `59ab765` | [protected run 52435470356](https://github.com/neffer77/l33t-interview-code/actions/runs/52435470356) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/638#issuecomment-8173015303) |
| 2026-12-28 | Teach Word Search DFS backtracking operations on its existing coding job | [#636](https://github.com/neffer77/l33t-interview-code/pull/636) · `66ec8b2` | [protected run 52427088700](https://github.com/neffer77/l33t-interview-code/actions/runs/52427088700) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/636#issuecomment-8171992353) |
| 2026-12-28 | Teach House Robber rolling DP operations on its existing coding job | [#633](https://github.com/neffer77/l33t-interview-code/pull/633) · `618dbad` | [protected run 52416931076](https://github.com/neffer77/l33t-interview-code/actions/runs/52416931076) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/633#issuecomment-8171047008) |
| 2026-12-28 | Keep ordinary construction completion local and noninteractive | [#631](https://github.com/neffer77/l33t-interview-code/pull/631) · `c35ace7` | [protected run 52399101252](https://github.com/neffer77/l33t-interview-code/actions/runs/52399101252) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/631#issuecomment-8167720217) |
| 2026-12-28 | Teach sorted interval merging Python operations on the same job | [#629](https://github.com/neffer77/l33t-interview-code/pull/629) · `bc2b4f1` | [protected run 52384164708](https://github.com/neffer77/l33t-interview-code/actions/runs/52384164708) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/629#issuecomment-8165202428) |
| 2026-12-28 | Teach prefix and suffix Python operations on the same Product Except Self job | [#627](https://github.com/neffer77/l33t-interview-code/pull/627) · `9661fb0` | [protected run 52370293515](https://github.com/neffer77/l33t-interview-code/actions/runs/52370293515) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/627#issuecomment-8164087213) |
| 2026-12-28 | Show readable, bounded actual production cues on the City map | [#619](https://github.com/neffer77/l33t-interview-code/pull/619) · `b381b9b` | [protected run 52359071284](https://github.com/neffer77/l33t-interview-code/actions/runs/52359071284) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/619#issuecomment-8161824016) |
| 2026-12-28 | Make accepted Assemble checks unambiguous and celebrate new successes | [#623](https://github.com/neffer77/l33t-interview-code/pull/623) · `3c57086` | [protected run 52352185516](https://github.com/neffer77/l33t-interview-code/actions/runs/52352185516) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/623#issuecomment-8160321805) |
| 2026-12-28 | Prevent cumulative first-house map canvas allocations; Keep automatic desktop camera fit from changing active placement targets (includes #624) | [#625](https://github.com/neffer77/l33t-interview-code/pull/625) · `95d875d` | [protected run 52338259475](https://github.com/neffer77/l33t-interview-code/actions/runs/52338259475) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/625#issuecomment-8157881796) |
| 2026-12-28 | Actual capacity-limited production receipts on inspected buildings | [#617](https://github.com/neffer77/l33t-interview-code/pull/617) · `ef4ebec` | [protected run 52252323039](https://github.com/neffer77/l33t-interview-code/actions/runs/52252323039) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/617#issuecomment-8144400931) |
| 2026-12-28 | Minimum Subarray Python operations, actual supply payoff and mobile Move/Close touch fixes (includes #612/#615) | [#614](https://github.com/neffer77/l33t-interview-code/pull/614) · `a7dbb74` | [protected run 52247952406](https://github.com/neffer77/l33t-interview-code/actions/runs/52247952406) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/614#issuecomment-8143608957) |
| 2026-12-27 | Think first: teach Character Replacement frequency and budget decisions | [#610](https://github.com/neffer77/l33t-interview-code/pull/610) · `ccff462` | [protected run 52237157784](https://github.com/neffer77/l33t-interview-code/actions/runs/52237157784) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/610#issuecomment-8141742647) |
| 2026-12-27 | Think first: teach Minimum Window Substring multiplicities | [#608](https://github.com/neffer77/l33t-interview-code/pull/608) · `c44851b` | [protected run 52231110578](https://github.com/neffer77/l33t-interview-code/actions/runs/52231110578) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/608#issuecomment-8140713314) |
| 2026-12-27 | Recurrent supplies, direct Economy/inspector jobs and Longest Substring while-vs-if recall (includes #603) | [#606](https://github.com/neffer77/l33t-interview-code/pull/606) · `93293e9` | [protected run 52227617276](https://github.com/neffer77/l33t-interview-code/actions/runs/52227617276) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/606#issuecomment-8140208035) |
| 2026-12-27 | Think first: Course Schedule and Coin Change | [#600](https://github.com/neffer77/l33t-interview-code/pull/600) · `45555bd` | [protected run 52219464841](https://github.com/neffer77/l33t-interview-code/actions/runs/52219464841) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/600#issuecomment-8139069239) |
| 2026-12-27 | City-first resource loop, exact resource reward receipts, catalog shortcuts and stronger phone Python recall | [#597](https://github.com/neffer77/l33t-interview-code/pull/597) · `40febac` | [protected run 52214176150](https://github.com/neffer77/l33t-interview-code/actions/runs/52214176150) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/597#issuecomment-8138050778) |
| 2026-12-27 | Reliable first-party Python grading and City progression | [#593](https://github.com/neffer77/l33t-interview-code/pull/593) · `5e41b2b` | [protected run 52209877731](https://github.com/neffer77/l33t-interview-code/actions/runs/52209877731) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/593#issuecomment-8137600843) |
| 2026-12-27 | Median Stream completes the ordinary Code Assemble board set | [#589](https://github.com/neffer77/l33t-interview-code/pull/589) · `661087b` | [protected run 52204170311](https://github.com/neffer77/l33t-interview-code/actions/runs/52204170311) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/589#issuecomment-8136782269) |
| 2026-12-27 | Mobile Assemble: Design Add and Search Words | [#585](https://github.com/neffer77/l33t-interview-code/pull/585) · `7a9864f` | [protected run 52198712692](https://github.com/neffer77/l33t-interview-code/actions/runs/52198712692) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/585#issuecomment-8136186848) |
| 2026-12-27 | Task Scheduler and Implement Trie mobile Assemble; first-party browser runtime (includes #575/#579) | [#582](https://github.com/neffer77/l33t-interview-code/pull/582) · `fb9dfec` | [protected run 52196189442](https://github.com/neffer77/l33t-interview-code/actions/runs/52196189442) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/582#issuecomment-8135172160) |
| 2026-12-27 | Remove Nth and K Closest mobile Assemble (includes #569) | [#572](https://github.com/neffer77/l33t-interview-code/pull/572) · `339a9f6` | [protected run 52185493798](https://github.com/neffer77/l33t-interview-code/actions/runs/52185493798) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/572#issuecomment-8133422233) |
| 2026-12-27 | Teach Middle of the Linked List with same-mission Assemble | [#565](https://github.com/neffer77/l33t-interview-code/pull/565) · `fedd5f8` | [protected run 52179008065](https://github.com/neffer77/l33t-interview-code/actions/runs/52179008065) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/565#issuecomment-8132565605) |
| 2026-12-27 | Last Stone Weight, Reverse Linked List and Merge Two Lists mobile Assemble (includes #557/#560) | [#561](https://github.com/neffer77/l33t-interview-code/pull/561) · `833775e` | [protected run 52175936248](https://github.com/neffer77/l33t-interview-code/actions/runs/52175936248) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/561#issuecomment-8131983179) |
| 2026-12-27 | Data type Recall, Age VI streetscape and Minimum Size Subarray Assemble (includes #552/#554) | [#556](https://github.com/neffer77/l33t-interview-code/pull/556) · `bb231d6` | [protected run 52165944667](https://github.com/neffer77/l33t-interview-code/actions/runs/52165944667) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/556#issuecomment-8130205241) |
| 2026-12-27 | Give Age V a distinct smart-node streetscape | [#551](https://github.com/neffer77/l33t-interview-code/pull/551) · `024a6f5` | [protected run 52144973184](https://github.com/neffer77/l33t-interview-code/actions/runs/52144973184) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/551#issuecomment-8127155934) |
| 2026-12-27 | Keep slow City scene initialization bounded and recoverable | [#549](https://github.com/neffer77/l33t-interview-code/pull/549) · `5285eaf` | [protected run 52138755085](https://github.com/neffer77/l33t-interview-code/actions/runs/52138755085) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/549#issuecomment-8125820226) |
| 2026-12-27 | Offer optional Python operations after either Recall outcome | [#546](https://github.com/neffer77/l33t-interview-code/pull/546) · `54d291e` | [protected run 52132652181](https://github.com/neffer77/l33t-interview-code/actions/runs/52132652181) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/546#issuecomment-8125238666) |
| 2026-12-27 | Show actual progress toward later City ages | [#543](https://github.com/neffer77/l33t-interview-code/pull/543) · `43b44e3` | [protected run 52127298130](https://github.com/neffer77/l33t-interview-code/actions/runs/52127298130) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/543#issuecomment-8124256521) |
| 2026-12-27 | Make the City jobs sheet easier to read and dismiss | [#541](https://github.com/neffer77/l33t-interview-code/pull/541) · `51027f6` | [protected run 52122021874](https://github.com/neffer77/l33t-interview-code/actions/runs/52122021874) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/541#issuecomment-8123118303) |
| 2026-12-27 | Show actual Recall research reward receipts | [#539](https://github.com/neffer77/l33t-interview-code/pull/539) · `3843a20` | [protected run 52119145588](https://github.com/neffer77/l33t-interview-code/actions/runs/52119145588) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/539#issuecomment-8122649888) |
| 2026-12-27 | Explain real City supplies on phones | [#538](https://github.com/neffer77/l33t-interview-code/pull/538) · `0d94b0c` | [protected run 52116540706](https://github.com/neffer77/l33t-interview-code/actions/runs/52116540706) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/538#issuecomment-8122127032) |
| 2026-12-27 | Make the mobile header shortcut reflect City-first navigation | [#536](https://github.com/neffer77/l33t-interview-code/pull/536) · `864a85c` | [protected run 52110017679](https://github.com/neffer77/l33t-interview-code/actions/runs/52110017679) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/536#issuecomment-8121198393) |
| 2026-12-27 | Practice choosing a pattern from ten fresh unlabeled scenarios | [#533](https://github.com/neffer77/l33t-interview-code/pull/533) · `de43aad` | [protected run 52104064382](https://github.com/neffer77/l33t-interview-code/actions/runs/52104064382) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/533#issuecomment-8120274579) |
| 2026-12-27 | Give Age IV a distinct industrial streetscape | [#531](https://github.com/neffer77/l33t-interview-code/pull/531) · `4ed2b92` | [protected run 52093630146](https://github.com/neffer77/l33t-interview-code/actions/runs/52093630146) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/531#issuecomment-8118875736) |
| 2026-12-27 | Finish practical Python operation coverage in Recall | [#530](https://github.com/neffer77/l33t-interview-code/pull/530) · `cfd7050` | [protected run 52088589050](https://github.com/neffer77/l33t-interview-code/actions/runs/52088589050) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/530#issuecomment-8117480144) |
| 2026-12-27 | Give phone Python editors one-tap Outdent and durable Shift+Tab | [#528](https://github.com/neffer77/l33t-interview-code/pull/528) · `0823147` | [protected run 52083614802](https://github.com/neffer77/l33t-interview-code/actions/runs/52083614802) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/528#issuecomment-8116800138) |
| 2026-12-26 | Make City jobs the clear next turn on the map | [#525](https://github.com/neffer77/l33t-interview-code/pull/525) · `bc7fd3c` | [protected run 52073779407](https://github.com/neffer77/l33t-interview-code/actions/runs/52073779407) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/525#issuecomment-8115037621) |
| 2026-12-26 | Keep City feedback local and honor reduced motion | [#523](https://github.com/neffer77/l33t-interview-code/pull/523) · `5c9580e` | [protected run 52069006881](https://github.com/neffer77/l33t-interview-code/actions/runs/52069006881) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/523#issuecomment-8114381980) |
| 2026-12-26 | Optional real Binary Search, Monotonic Stack, DP and Union-Find Recall operations (includes #519) | [#521](https://github.com/neffer77/l33t-interview-code/pull/521) · `c298d80` | [protected run 52060840311](https://github.com/neffer77/l33t-interview-code/actions/runs/52060840311) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/521#issuecomment-8113112767) |
| 2026-12-26 | Raise venue labels and remove the misleading purple city-score outline | [#517](https://github.com/neffer77/l33t-interview-code/pull/517) · `30da971` | [protected run 52054779337](https://github.com/neffer77/l33t-interview-code/actions/runs/52054779337) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/517#issuecomment-8111976229) |
| 2026-12-26 | Keep the entire first City goal above phone tabs and make City first | [#516](https://github.com/neffer77/l33t-interview-code/pull/516) · `82be5b7` | [protected run 52051407068](https://github.com/neffer77/l33t-interview-code/actions/runs/52051407068) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/516#issuecomment-8111549916) |
| 2026-12-26 | Separate free automatic city growth from earned construction supplies | [#515](https://github.com/neffer77/l33t-interview-code/pull/515) · `4ea9f41` | [protected run 52048825122](https://github.com/neffer77/l33t-interview-code/actions/runs/52048825122) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/515#issuecomment-8111063263) |
| 2026-12-26 | Preview real House and Park art on the first City goal | [#513](https://github.com/neffer77/l33t-interview-code/pull/513) · `dc3ee0a` | [protected run 52045934721](https://github.com/neffer77/l33t-interview-code/actions/runs/52045934721) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/513#issuecomment-8110576271) |
| 2026-12-26 | City-first default and eligible Recall Python practice (includes #508) | [#510](https://github.com/neffer77/l33t-interview-code/pull/510) · `86d0a37` | [protected run 52040576949](https://github.com/neffer77/l33t-interview-code/actions/runs/52040576949) · [exact proof](https://github.com/neffer77/l33t-interview-code/pull/510#issuecomment-8109661539) |
