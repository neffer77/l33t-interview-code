#!/usr/bin/env python3
"""A real earned Age I city transfers a recalled pattern into judged Python."""
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

spec=importlib.util.spec_from_file_location('age',Path(__file__).with_name('age-one-transfer-acceptance.py'))
AGE=importlib.util.module_from_spec(spec);spec.loader.exec_module(AGE)
guide_spec=importlib.util.spec_from_file_location('supplies',Path(__file__).with_name('mobile-startup-acceptance.py'))
SUPPLIES=importlib.util.module_from_spec(guide_spec);guide_spec.loader.exec_module(SUPPLIES)


RECALL_STATE="""()=>({pending:state.learning.pendingRecall,order:state.learning.recallPresentation,
  correct:state.learning.recallCorrect,total:state.learning.recallTotal,solved:state.solved.slice(),
  rewards:state.codingRewards?.solves||0,independent:Object.keys(state.skillGraphEvidence?.challenges||{}).sort(),
  draft:state.attempts['search-insert'],binary:state.attempts['binary-search']})"""

def check_binary_remedy(page,drill,draft,width):
    nextq=drill.get_by_role('button',name='Next recall',exact=True)
    drill.get_by_role('button',name='You must use recursion',exact=True).tap()
    expect(nextq).to_be_focused()
    expect(drill.locator('#recallDrill')).to_contain_text('Not quite')
    expect(drill.locator('#recallRewardReceipt')).to_contain_text('No Research points')
    remedy=drill.locator('#recallBinaryPrediction')
    expect(remedy.locator('summary')).to_have_text('Try a Python boundary (optional)')
    before=page.evaluate(RECALL_STATE)
    resources_before=page.evaluate('()=>({research:state.research,history:state.history.length})')
    assert before['draft']==draft and before['pending']['selected']!=0
    remedy.locator('summary').tap()
    expect(remedy).to_contain_text('value at mid is 9')
    # Test both branches as they occur, deliberately miss one new prediction
    # and answer the other correctly. Neither alters the original Recall.
    expected='lo = mid + 1' if 'for 13:' in remedy.inner_text() else 'hi = mid - 1'
    choice=expected if width==390 else ('hi = mid - 1' if expected=='lo = mid + 1' else 'lo = mid + 1')
    target=remedy.get_by_role('button',name=choice,exact=True)
    target.scroll_into_view_if_needed()
    assert target.evaluate('el=>{const r=el.getBoundingClientRect();return r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
    target.tap()
    expect(remedy.get_by_role('status')).to_contain_text('Correct.' if width==390 else 'Not quite.')
    expect(remedy.get_by_role('status')).to_contain_text('midpoint and everything')
    expect(target).to_be_disabled()
    after=page.evaluate(RECALL_STATE)
    for key in before:
        if key!='pending':assert after[key]==before[key],(key,before,after)
    assert after['pending']['question']==before['pending']['question'] and after['pending']['selected']==before['pending']['selected']
    assert isinstance(after['pending']['binaryBoundaryChoice'],int)
    assert page.evaluate('()=>({research:state.research,history:state.history.length})')==resources_before
    page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
    if not drill.is_visible():AGE.tab(page,'learning')
    expect(remedy).to_have_attribute('open','')
    expect(remedy.get_by_role('status')).to_contain_text('Correct.' if width==390 else 'Not quite.')
    expect(target).to_be_disabled()
    assert page.evaluate(RECALL_STATE)==after
    expect(drill.locator('[data-recall-practice]')).to_have_text('Practice: Search Insert Position')
    expect(nextq).to_be_visible()
    print(f'{width}: new optional Binary Search Python boundary prediction, original wrong score/research/draft unchanged and feedback cold-restored: OK',flush=True)


ADVANCED_OPERATIONS={
    'Sliding Window':('It always requires sorting','counts[s[left]] -= 1; left += 1'),
    'Intervals':('Reverse every interval','out[-1][1] = max(out[-1][1], end)'),
    'DFS / BFS':('How can I sort this list?','node = queue.popleft()'),
    'Greedy':('It must enumerate every possibility','reach = max(reach, i + nums[i])'),
    'Monotonic Stack':('Hash collisions','j = stack.pop()'),
    'Dynamic Programming':('Only recursion and trees','best = max(prev1, prev2 + 9)'),
    'Union Find':('Substring frequencies','parent[2] = 0'),
}

def check_advanced_remedy(page,drill,pattern,draft,width):
    wrong,correct=ADVANCED_OPERATIONS[pattern]
    drill.get_by_role('button',name=wrong,exact=True).tap()
    expect(drill.locator('#recallDrill')).to_contain_text('Not quite')
    expect(drill.locator('#recallRewardReceipt')).to_contain_text('No Research points')
    remedy=drill.locator('#recallOperationPrediction')
    expect(remedy.locator('summary')).to_have_text('Try a Python operation (optional)')
    before=page.evaluate(RECALL_STATE)
    research=page.evaluate('()=>state.research')
    assert before['draft']==draft
    remedy.locator('summary').tap()
    miss=pattern=='Sliding Window' and width==320
    choice='left += 1; counts[s[left]] -= 1' if miss else correct
    target=remedy.get_by_role('button',name=choice,exact=True)
    target.scroll_into_view_if_needed()
    assert target.evaluate('el=>{const r=el.getBoundingClientRect();return r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
    target.tap()
    expected_feedback='Not quite.' if miss else 'Correct.'
    expect(remedy.get_by_role('status')).to_contain_text(expected_feedback)
    expect(target).to_be_disabled()
    after=page.evaluate(RECALL_STATE)
    for key in before:
        if key!='pending':assert after[key]==before[key],(pattern,key,before,after)
    assert after['pending']['question']==before['pending']['question'] and after['pending']['selected']==before['pending']['selected']
    assert isinstance(after['pending']['operationChoice'],int)
    assert page.evaluate('()=>state.research')==research
    if pattern=='Monotonic Stack':
        # This early city does not unlock a monotonic-stack coding challenge.
        expect(drill.locator('[data-recall-practice]')).to_have_count(0)
    if pattern in ('Monotonic Stack','Sliding Window'):
        page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
        if not drill.is_visible():AGE.tab(page,'learning')
        expect(remedy).to_have_attribute('open','')
        expect(remedy.get_by_role('status')).to_contain_text(expected_feedback)
        expect(target).to_be_disabled()
        assert page.evaluate(RECALL_STATE)==after
        if pattern=='Monotonic Stack':
            expect(drill.locator('[data-recall-practice]')).to_have_count(0)
    expect(drill.get_by_role('button',name='Next recall',exact=True)).to_be_visible()
    print(f'{pattern}: missed concept → actual Python operation, original score/research/draft unchanged: OK',flush=True)



def check_optional_after_recall(page,drill,pattern,width):
    binary=pattern=='Binary Search'
    remedy=drill.locator('#recallBinaryPrediction' if binary else '#recallOperationPrediction')
    expect(remedy.locator('summary')).to_have_text('Try a Python boundary (optional)' if binary else 'Try a Python operation (optional)')
    assert not remedy.evaluate('el=>el.open'),'a correct or wrong concept answer never forces an operation step'
    nextq=drill.get_by_role('button',name='Next recall',exact=True)
    expect(nextq).to_be_visible()
    before=page.evaluate(RECALL_STATE)
    points=page.evaluate('()=>state.research')
    remedy.locator('summary').tap()
    if binary:
        choice='lo = mid + 1' if 'for 13:' in remedy.inner_text() else 'hi = mid - 1'
    else:
        choice={
            'Hash Map':'seen = {}; seen[n] = i',
            'Hash Set':'seen = set(); seen.add(n)',
            'Stack':'opener = stack.pop()',
            'Tree DFS':'return 1 + max(depth(node.left), depth(node.right))',
            'Heap':'heapq.heappop(best)',
        }[pattern]
    target=remedy.get_by_role('button',name=choice,exact=True)
    target.scroll_into_view_if_needed()
    assert target.evaluate('el=>{const r=el.getBoundingClientRect();return r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
    target.tap()
    expect(remedy.get_by_role('status')).to_contain_text('Correct.')
    if not binary:
        reason={
            'Hash Map':'dictionary maps each value',
            'Hash Set':'set() creates an empty set',
            'Stack':'empty guard prevents IndexError',
            'Tree DFS':'recursive calls return each child',
            'Heap':'removes the minimum root',
        }[pattern]
        expect(remedy.get_by_role('status')).to_contain_text(reason)
    expect(target).to_be_disabled()
    after=page.evaluate(RECALL_STATE)
    field='binaryBoundaryChoice' if binary else 'operationChoice'
    assert isinstance(after['pending'][field],int)
    assert {k:v for k,v in after['pending'].items() if k!=field}==before['pending']
    assert all(before[k]==after[k] for k in before if k!='pending')
    assert page.evaluate('()=>state.research')==points
    cold=pattern in ('Hash Map','Binary Search','Hash Set','Tree DFS')
    if cold:
        page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
        if not drill.is_visible():AGE.tab(page,'learning')
        expect(remedy).to_have_attribute('open','')
        expect(remedy.get_by_role('status')).to_contain_text('Correct.')
        expect(target).to_be_disabled()
    expect(nextq).to_be_visible()
    assert page.evaluate(RECALL_STATE)==after
    print(f'{width}: {pattern} optional Python after conceptual answer, no forced step or reward, cold restored={cold}: OK',flush=True)


SCENARIOS={
    'A depot receives unsorted crate IDs.':('Hash Map','A dictionary from ID to first index','A set of seen IDs','stores the earlier index'),
    'Two sorted shipping weights':('Two Pointers','A pointer at each end, shrinking toward the target','A dictionary of previous weights','move one endpoint'),
    'An inspector wants':('Sliding Window','Maintain a moving contiguous region and counts','Sort the entire signal list by color','shrink left'),
    'For every tower,':('Monotonic Stack','Keep unresolved tower indices in height order and pop smaller ones','Sort towers by height','shorter waiting indices'),
    'Find the smallest integer bus capacity':('Binary Search','Halve the candidate capacity range using feasibility checks','Always choose the largest capacity','Feasibility is monotonic'),
    'Permit reservations are unsorted':('Intervals','Sort by start time and merge against the latest end','Sort by duration and take the longest','preserve the maximum end'),
    'Every road takes exactly one minute.':('DFS / BFS','A FIFO queue exploring one distance layer at a time','Recursive depth-first search that stops at the first shelter','first shelter visit is shortest'),
    'Count how many ways to tile':('Dynamic Programming','Store counts for smaller lengths and reuse them','Always take the longer tile','overlapping subproblems'),
    'A repair crew can do only one':('Greedy','Pick the earliest finishing compatible job each time','Pick the longest job each time','at least as much time'),
    'Road connections are added one by one.':('Union Find','Maintain disjoint sets, merging their roots when a road is added','Sort all edges after every addition','Components only merge'),
    'A checkpoint receives a stream':('Hash Set','A set of IDs already seen','A dictionary of counts','stores no extra index or count'),
    'A permit uses pairs':('Stack','Keep unmatched openers in last-in-first-out order','Process openers in arrival order','latest opener must match'),
    'A city directory branches':('Tree DFS','Return 0 for a missing node, then combine both child depths','Follow only the left branch','base case stops recursive calls'),
    'Permit bids arrive':('Heap','Keep a min-heap containing at most the best k values','Keep a FIFO queue of only the first k bids','preserves the k largest'),

}

def check_unlabeled_scenario(page,drill,draft,width):
    body=drill.locator('#recallDrill')
    prompt=body.locator('p').inner_text()
    scenario=next((v for k,v in SCENARIOS.items() if prompt.startswith(k)),None)
    assert scenario,prompt
    pattern,correct,wrong,reason=scenario
    expect(body.locator('.tag')).to_have_text('Which approach?')
    expect(body).not_to_contain_text(reason)
    expect(body.locator('.recall-option')).to_have_count(4)
    before=page.evaluate(RECALL_STATE)
    assert before['draft']==draft
    persist_scenario=(pattern=='Hash Map' and width==390) or (pattern=='Greedy' and width==320)
    if persist_scenario:
        options=body.locator('.recall-option').all_text_contents()
        page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
        if not drill.is_visible():AGE.tab(page,'learning')
        expect(body.locator('.tag')).to_have_text('Which approach?')
        assert body.locator('.recall-option').all_text_contents()==options
        assert page.evaluate(RECALL_STATE)==before
    # Vary actual first answers across concepts, including a wrong Hash Map
    # on the narrow phone and a correct one on the wider phone.
    ok=(pattern not in ('Hash Map','Monotonic Stack','Greedy','Hash Set','Stack','Tree DFS','Heap') or width==390)
    b=body.get_by_role('button',name=correct if ok else wrong,exact=True)
    # Retain the real center-hit assertion, plus explicit size for every
    # answer (even a short distractor), and useful failure diagnostics.
    sizes=body.locator('.recall-option').evaluate_all('els=>els.map(el=>({text:el.textContent,height:el.getBoundingClientRect().height,minHeight:getComputedStyle(el).minHeight}))')
    assert all(item['height']>=44 for item in sizes),(width,pattern,sizes)
    b.scroll_into_view_if_needed()
    hit=b.evaluate("""el=>{const r=el.getBoundingClientRect(),owner=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {height:r.height,owned:el.contains(owner),owner:owner?.outerHTML.slice(0,220),rect:r.toJSON()}}""")
    assert hit['height']>=44 and hit['owned'],(width,pattern,hit)
    # Capture the actual trusted click before/after its existing handler.
    # The established Phase 6/7 reward chain can also auto-claim Memory
    # Calibration (two correct Recalls, +30 Research). Count that explicitly
    # only if the real contract was crossed and claimed on this tap. Do not
    # pause the economy or invoke answerRecall directly.
    b.evaluate('''el=>{
        window.__recallClickReward=null;
        el.addEventListener('click',e=>{
            window.__recallClickReward={trusted:e.isTrusted,before:state.research,correct:state.learning.recallCorrect,
              questsBefore:structuredClone(state.questMeta?.contracts||[]),
              discoveriesBefore:[...(state.discoveryMeta?.unlocked||[])]};
        },{capture:true,once:true});
        el.addEventListener('click',e=>{
            window.__recallClickReward.after=state.research;
            window.__recallClickReward.questsAfter=structuredClone(state.questMeta?.contracts||[]);
            window.__recallClickReward.discoveriesAfter=[...(state.discoveryMeta?.unlocked||[])];
        },{once:true});
    }''')
    b.tap()
    expect(body).to_contain_text('Correct' if ok else 'Not quite')
    expect(body).to_contain_text(pattern)
    expect(body).to_contain_text(reason)
    expect(body.locator('.recall-option')).to_have_count(0)
    after=page.evaluate(RECALL_STATE)
    assert after['total']==before['total']+1 and after['correct']==before['correct']+int(ok)
    assert after['pending']['question']==prompt
    reward=page.evaluate('()=>window.__recallClickReward')
    assert reward and reward['trusted'],(width,pattern,reward)
    assert reward['correct']==before['correct'],reward
    quest_before={q['id']:q for q in reward['questsBefore']}
    quest_after={q['id']:q for q in reward['questsAfter']}
    assert quest_before.keys()==quest_after.keys(),reward
    # The only newly eligible contract is the Recall daily quest, as actual
    # coding progress is unchanged. Use its real target and base, and prove
    # that it auto-claims exactly once with the established +30 bonus.
    reached=[q for q in quest_before.values() if ok and q['type']=='recall'
             and not q['claimed'] and reward['correct']+1-q.get('base',0)>=q['target']]
    claimed=[q for q in quest_after.values() if q['claimed'] and not quest_before[q['id']]['claimed']]
    assert [q['id'] for q in claimed]==[q['id'] for q in reached],reward
    assert all(q['rewardResearch']==30 and q['progress']==q['target'] for q in claimed),reward
    assert reward['discoveriesBefore']==reward['discoveriesAfter'],reward
    expected=4*int(ok)+30*len(reached)
    assert reward['after']==reward['before']+expected,(width,pattern,ok,expected,reward)
    receipt=body.locator('#recallRewardReceipt')
    expect(receipt).to_be_visible()
    expect(receipt).to_contain_text('+4 Research points' if ok else 'No Research points')
    expect(receipt).to_contain_text('coding jobs earn city supplies')
    if reached:expect(receipt).to_contain_text('+30 Research points from Memory Calibration')
    else:expect(receipt).not_to_contain_text('Memory Calibration')
    assert after['pending']['rewardReceipt']=={'baseResearch':4*int(ok),'dailyResearch':30*len(reached)},after
    receipt_text=receipt.inner_text()
    print(f'{width}: {pattern} actual click Research {reward["before"]} → {reward["after"]} (daily Recall bonus {30*len(reached)})',flush=True)
    for k in ('draft','binary','rewards','solved','independent'):
        assert after[k]==before[k],(pattern,k,before,after)
    if persist_scenario or reached:
        page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
        if not drill.is_visible():AGE.tab(page,'learning')
        expect(body).to_contain_text(pattern)
        expect(body).to_contain_text(reason)
        expect(receipt).to_have_text(receipt_text)
        assert page.evaluate(RECALL_STATE)==after
        expect(body.locator('.recall-option')).to_have_count(0)
    expect(drill.get_by_role('button',name='Next recall',exact=True)).to_be_visible()
    if pattern in ('Hash Map','Hash Set','Stack','Tree DFS','Heap'):
        check_optional_after_recall(page,drill,pattern,width)
        if pattern!='Hash Map':
            # New drills offer only practice of the exact relevant pattern.
            # In the real starter city the advanced tree and heap jobs must
            # stay locked. Early set/stack eligibility follows real gates.
            link=drill.locator('[data-recall-practice]')
            eligible=page.evaluate("pattern=>CHALLENGES.filter(c=>c.pattern===pattern&&unlocked(c)).map(c=>c.id)",pattern)
            if pattern in ('Tree DFS','Heap'):
                assert not eligible,(pattern,eligible)
            if eligible:
                expect(link).to_be_visible()
                assert link.get_attribute('data-recall-practice') in eligible
            else:expect(link).to_have_count(0)
    elif pattern!='Two Pointers':
        optional=drill.locator('#recallBinaryPrediction' if pattern=='Binary Search' else '#recallOperationPrediction')
        expect(optional.locator('summary')).to_be_visible()
        assert not optional.evaluate('el=>el.open'), 'all other optional operations can be skipped'
    print(f'{width}: fresh unlabeled {pattern} scenario; actual {"correct" if ok else "wrong"} answer, exact feedback and no independent credit: OK',flush=True)
    return pattern

def route(browser,url,width,height):
    with AGE.PHONE.mobile_context(browser,width,height,None,reduced_motion='reduce') as ctx:
        page=ctx.new_page();AGE.MOVE.build_actual_park(page,url)
        manager=page.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap(timeout=12000)
        SUPPLIES.assert_supplies_guide(page,earned=True,keyboard=width==390)
        AGE.tab(page,'learning')
        playlist=page.locator('#learningTab select.learning-select')
        playlist.select_option(label='Foundations Mix')
        page.locator('#learningPlaylistChoices').get_by_role('button',name='Search Insert Position',exact=True).tap(timeout=12000)
        code=page.locator('#challengeTab');editor=code.locator('#editor')
        expect(code.get_by_role('heading',name='Search Insert Position',exact=True)).to_be_visible(timeout=15000)
        draft='def search_insert(nums, target):\n    # preserve my own draft\n    pass'
        editor.fill(draft);editor.blur();AGE.tab(page,'learning')
        drill=page.locator('[data-recall-card]');link=drill.locator('[data-recall-practice]')
        nextq=drill.get_by_role('button',name='Next recall',exact=True)
        # Walk through normal quiz questions until the exact concept appears.
        # The current seed may choose any initial weak concept.
        seen_locked=False;tested_remedy=False;tested_advanced=set();tested_scenarios=set()
        for _ in range(56):
            expect(drill.locator('.recall-option').first).to_be_visible(timeout=15000)
            pattern=drill.locator('#recallDrill .tag').inner_text()
            expect(link).to_have_count(0)
            if pattern=='Which approach?':
                tested_scenarios.add(check_unlabeled_scenario(page,drill,draft,width))
            elif pattern=='Binary Search':
                if seen_locked and not tested_remedy:
                    check_binary_remedy(page,drill,draft,width)
                    tested_remedy=True
                else:
                    # Preserve the original correct-response-to-real-Python path.
                    drill.get_by_role('button',name='Every midpoint comparison must let you discard a guaranteed region',exact=True).tap()
                    if seen_locked and tested_remedy and len(tested_scenarios)==len(SCENARIOS):break
            else:
                if pattern in ADVANCED_OPERATIONS and pattern not in tested_advanced:
                    check_advanced_remedy(page,drill,pattern,draft,width)
                    tested_advanced.add(pattern)
                else:
                    drill.locator('.recall-option').first.tap()
                if pattern=='Monotonic Stack':
                    expect(link).to_have_count(0);seen_locked=True
            nextq.tap()
        else:raise AssertionError('No actual Binary Search recall after locked Monotonic Stack')
        assert tested_advanced==set(ADVANCED_OPERATIONS),tested_advanced
        assert tested_scenarios=={v[0] for v in SCENARIOS.values()},tested_scenarios
        expect(nextq).to_be_focused()
        check_optional_after_recall(page,drill,'Binary Search',width)
        expect(link).to_have_text('Practice: Search Insert Position')
        expect(page.locator('#learningCoachChoice')).to_be_visible()
        link.scroll_into_view_if_needed()
        hit=link.evaluate('''b=>{let r=b.getBoundingClientRect();return {height:r.height,owned:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}}''')
        assert hit['height']>=44 and hit['owned'],hit
        before=page.evaluate(RECALL_STATE);assert before['draft']==draft and 'search-insert' not in before['solved'],before
        link.tap();expect(code.get_by_role('heading',name='Search Insert Position',exact=True)).to_be_visible()
        expect(editor).to_have_value(draft);assert page.evaluate(RECALL_STATE)==before
        AGE.tab(page,'learning');expect(nextq).to_be_visible();expect(link).to_be_visible()
        # Saved pending question and independent, unsolved draft survive cold resume.
        page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
        if not drill.is_visible():AGE.tab(page,'learning')
        expect(link).to_have_text('Practice: Search Insert Position');assert page.evaluate(RECALL_STATE)==before
        link.tap();expect(editor).to_have_value(draft)
        editor.fill(AGE.SOLUTIONS['Search Insert Position']);editor.blur()
        submit=code.get_by_role('button',name='Submit mission',exact=True)
        growth_before=page.evaluate('()=>state.simCityGrowth?.history?.length||0')
        page.evaluate("""()=>{window.__growthSpends=[];Codeopolis.events.on('economy:spent',e=>{if(/^(building|upgrade):/.test(e.source||''))window.__growthSpends.push(e)})}""")
        expect(submit).to_be_enabled(timeout=60000);submit.tap()
        expect(code.locator('#feedback')).to_contain_text('✅ Mission cleared',timeout=45000)
        after=page.evaluate(RECALL_STATE)
        assert after['rewards']==before['rewards']+1 and set(after['solved'])==set(before['solved'])|{'search-insert'},after
        assert 'search-insert' in after['independent'] and after['pending']==before['pending'] and after['total']==before['total'],after
        growth=page.evaluate('()=>state.simCityGrowth?.history||[]');assert len(growth)==growth_before+1,growth
        discovery=page.locator('#discoveryOverlay')
        for _ in range(8):
            if not discovery.evaluate("el=>el.classList.contains('show')"):break
            discovery.locator('button.btn.primary').tap(timeout=10000)
        expect(page.locator('#rewardOverlay')).to_have_class(re.compile(r'\bshow\b'),timeout=25000)
        row=page.locator('#rewardCard .reward-city-growth')
        expect(row).to_be_visible();row.scroll_into_view_if_needed()
        assert row.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        expect(row).to_contain_text(growth[-1]['name'])
        expect(row).to_contain_text('Free bonus')
        expect(row).to_contain_text('upgraded automatically' if growth[-1]['kind']=='upgrade' else 'construction started')
        expect(page.locator('#rewardCard .reward-city-resource')).to_contain_text('for your city')
        assert page.evaluate('()=>window.__growthSpends')==[]
        AGE.dismiss(page);AGE.tab(page,'learning');expect(nextq).to_be_visible()
        assert page.evaluate(RECALL_STATE)['pending']==before['pending']
        nextq.tap();expect(drill.locator('.recall-option').first).to_be_visible()
        # The new independently judged practice paid real supplies. Cold restore
        # the city, and read the current wallet again without changing the draft.
        page.reload(wait_until='domcontentloaded');AGE.R14.wait_city(page)
        SUPPLIES.assert_supplies_guide(page,earned=True,keyboard=False)
        print(f'{width}x{height}: locked stack no unrelated link, Binary Search recall → existing Search Insert draft → real independent Python, pending quiz and score survive reload: OK',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',required=True);args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--no-sandbox'])
        for w,h in [(390,500),(320,390)]:route(browser,args.url,w,h)
        browser.close()
