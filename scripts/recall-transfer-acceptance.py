#!/usr/bin/env python3
"""A real earned Age I city transfers a recalled pattern into judged Python."""
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

spec=importlib.util.spec_from_file_location('age',Path(__file__).with_name('age-one-transfer-acceptance.py'))
AGE=importlib.util.module_from_spec(spec);spec.loader.exec_module(AGE)

RECALL_STATE="""()=>({pending:state.learning.pendingRecall,order:state.learning.recallPresentation,
  correct:state.learning.recallCorrect,total:state.learning.recallTotal,solved:state.solved.slice(),
  rewards:state.codingRewards?.solves||0,independent:Object.keys(state.skillGraphEvidence?.challenges||{}).sort(),
  draft:state.attempts['search-insert'],binary:state.attempts['binary-search']})"""

def check_binary_remedy(page,drill,draft,width):
    nextq=drill.get_by_role('button',name='Next recall',exact=True)
    drill.get_by_role('button',name='You must use recursion',exact=True).tap()
    expect(nextq).to_be_focused()
    expect(drill.locator('#recallDrill')).to_contain_text('Not quite')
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


def route(browser,url,width,height):
    with AGE.PHONE.mobile_context(browser,width,height,None,reduced_motion='reduce') as ctx:
        page=ctx.new_page();AGE.MOVE.build_actual_park(page,url)
        manager=page.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap(timeout=12000)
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
        seen_locked=False;tested_remedy=False;tested_advanced=set()
        for _ in range(24):
            expect(drill.locator('.recall-option').first).to_be_visible(timeout=15000)
            pattern=drill.locator('#recallDrill .tag').inner_text()
            expect(link).to_have_count(0)
            if pattern=='Binary Search':
                if seen_locked and not tested_remedy:
                    check_binary_remedy(page,drill,draft,width)
                    tested_remedy=True
                else:
                    # Preserve the original correct-response-to-real-Python path.
                    drill.get_by_role('button',name='Every midpoint comparison must let you discard a guaranteed region',exact=True).tap()
                    if seen_locked and tested_remedy:break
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
        expect(nextq).to_be_focused()
        expect(drill.locator('#recallBinaryPrediction')).to_have_count(0)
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
        print(f'{width}x{height}: locked stack no unrelated link, Binary Search recall → existing Search Insert draft → real independent Python, pending quiz and score survive reload: OK',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',required=True);args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--no-sandbox'])
        for w,h in [(390,500),(320,390)]:route(browser,args.url,w,h)
        browser.close()
