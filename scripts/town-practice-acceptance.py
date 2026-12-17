#!/usr/bin/env python3
"""Verify one ordinary judged Code job makes the Town Center's count move."""
import argparse
import importlib.util
import json
import re
from pathlib import Path

from playwright.sync_api import TimeoutError, expect, sync_playwright


def load(filename):
    spec=importlib.util.spec_from_file_location(filename,Path(__file__).with_name(filename))
    m=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


TOWN=load('town-streetscape-acceptance.py')
PHONE=load('phone-practice-acceptance.py')
TITLE='Practice: Best Time to Buy and Sell Stock'
BAD='def max_profit(prices):\n    return -1\n'
OLD='def two_sum(nums, target):\n    pass  # preserved draft\n'
VALID='''def max_profit(prices):
    low = float('inf')
    best = 0
    for p in prices:
        best = max(best, p - low)
        low = min(low, p)
    return best
'''


def touch(page, button):
    button.scroll_into_view_if_needed()
    hit=button.evaluate("""b=>{
      const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,owned:b.contains(document.elementFromPoint(x,y)),height:r.height,width:r.width};
    }""")
    assert hit['owned'] and min(hit['height'],hit['width'])>=44,hit
    page.touchscreen.tap(hit['x'],hit['y'])


def town_over_regular_inspector(page, out):
    # The hosted failure occurred after the real Stock pass while City More
    # was expanded. Reopen the actual, ordinary upgrade inspector to pin both
    # overlapping surfaces without waiting for a payoff animation to hide one.
    TOWN.more(page,True)
    target=page.evaluate("""() => {
      const {world}=Codeopolis.game, m=Codeopolis.phaserCity.manager;
      const b=world.placedBuildings().find(p => {
        const fx=world.buildingEffects(p.x,p.y);
        return fx.level<fx.maxLevel && world.constructionProgress(p.tile)>=1
          && !!m.upgradeArt({id:p.id,x:p.x,y:p.y},[fx.level,fx.level+1]);
      });
      if(!b)return null;
      world.select(b.x,b.y);
      return [b.x,b.y];
    }""")
    assert target,'The real Code pass must leave a regular upgrade-capable plot for the overlap check'
    inspector=page.locator('#p1BuildingManager')
    expect(inspector).to_be_visible()
    expect(inspector).to_have_class(re.compile('p1-manager-has-preview'))
    expect(inspector).not_to_have_class(re.compile('p1-plot-peek'))
    town=page.get_by_role('button',name='Town Center',exact=True)
    box=town.evaluate("""b => {
      const r=b.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
      const stack=document.elementsFromPoint(x,y);
      return {x,y,w:r.width,h:r.height,owned:b.contains(stack[0]),
        stack:stack.slice(0,7).map(e=>[e.tagName,e.id,String(e.className)]),
        manager:getComputedStyle(document.querySelector('#p1BuildingManager')).zIndex,
        dock:getComputedStyle(b.closest('.hud-dock')).zIndex};
    }""")
    if out: page.screenshot(path=str(out/'town-with-regular-inspector-320x390.png'))
    assert box['owned'] and min(box['w'],box['h'])>=44,box
    page.touchscreen.tap(box['x'],box['y'])
    panel=page.get_by_role('dialog',name='Town Center',exact=True)
    expect(panel).to_be_visible()
    assert page.evaluate("""() => {
      const p=Codeopolis.game.world.world.selected;return [p.x,p.y];
    }""")==target
    print('Town Center 320×390 touch: expanded City More owns the action above the ordinary upgrade inspector without changing the selected plot: OK',flush=True)
    return panel


def progress(page):
    return page.evaluate("""() => {
      const C=Codeopolis,s=C.game.state,w=C.game.world;
      const a=C.AgeProgression.snapshot(s,w), position=C.AgeProgression.townshipProgress(a)[0];
      return {count:position.have,age:a.current.level,xp:s.xp,solved:s.solved,history:s.history.length,draft:s.attempts['two-sum']};
    }""")


def run(browser,args,width,height):
    with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce') as context:
        page=context.new_page()
        seed={
          'quality':{'onboardingDone':True},'xp':200,'eraLevel':1,'current':'two-sum',
          'solved':['two-sum','valid-parens'],
          'attempts':{'two-sum':OLD,'max-profit':BAD},
          'conceptMastery':{'concepts':{
             'hash_map':{'id':'hash_map','name':'Hash Map','district':'trade','xp':10,'solves':1},
             'stack':{'id':'stack','name':'Stack','district':'trade','xp':10,'solves':1}
          },'history':[]}
        }
        page.add_init_script("if(!localStorage.getItem('codeopolis-save')) localStorage.setItem('codeopolis-save', JSON.stringify("+json.dumps(seed)+"));")
        page.goto(args.url,wait_until='domcontentloaded')
        TOWN.CITY.wait_city(page)
        page.wait_for_function("() => !!Codeopolis.phaserCity.ages && !!Codeopolis.TownCenterAdvancement && !!Codeopolis.ConceptMastery && !!Codeopolis.CurriculumDistricts")
        shell=page.locator('#codeopolisIonicShell')
        tabs=shell.locator('ion-tab-bar')
        city=tabs.locator('ion-tab-button[data-tab="city"]')
        code=tabs.locator('ion-tab-button[data-tab="challenge"]')
        editor=page.locator('#challengeTab #editor')
        submit=page.locator('#challengeTab').get_by_role('button',name='Submit mission',exact=True)
        repeat=page.locator('#challengeTab').get_by_role('button',name='Re-submit',exact=True)
        reward=page.locator('#rewardCard')
        close_reward=reward.locator('[data-close-reward]').first
        baseline=progress(page)
        assert baseline['count']==2 and baseline['age']==1 and baseline['draft']==OLD,baseline
        panel=TOWN.open_town(page)
        choice=panel.get_by_role('button',name=TITLE,exact=True)
        expect(panel.locator('[data-town-practice]')).to_have_count(1)
        expect(panel.locator('[data-township-row="introduced"]')).to_contain_text('2/3')
        expect(panel.locator('[data-town-practice-receipt]')).to_have_count(0)
        expect(choice).to_have_attribute('data-town-practice','max-profit')
        assert progress(page)==baseline
        # Starting an exact plot job makes this painted option stale.
        had_r4=page.evaluate("""() => {
          const s=Codeopolis.game.state,exists=!!s.r4Construction;
          (s.r4Construction ||= {}).neighborhoodJob={challengeId:'valid-parens',buildingId:'house'};
          return exists;
        }""")
        touch(page,choice)
        expect(panel).to_be_visible()
        expect(choice).to_have_count(0)
        expect(shell).to_have_attribute('data-view','city')
        assert progress(page)==baseline
        page.evaluate("""exists => {
          const s=Codeopolis.game.state;
          if(exists) delete s.r4Construction.neighborhoodJob;
          else delete s.r4Construction;
          Codeopolis.phaserCity.ages.render();
        }""",had_r4)
        expect(choice).to_be_visible()
        choice.scroll_into_view_if_needed()
        if args.out:
            panel.screenshot(path=str(args.out/f'town-practice-{width}x{height}.png'))
        touch(page,choice)
        expect(panel).not_to_be_visible()
        expect(shell).to_have_attribute('data-view','challenge')
        expect(editor).to_have_value(BAD)
        assert progress(page)==baseline,'Opening Code must not earn anything or overwrite another draft'
        expect(submit).to_be_enabled(timeout=60000)
        submit.tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed',timeout=22000)
        assert progress(page)['count']==2
        city.tap()
        expect(shell).to_have_attribute('data-view','city')
        panel=TOWN.open_town(page)
        expect(panel.locator('[data-township-row="introduced"]')).to_contain_text('2/3')
        expect(panel.locator('[data-town-practice-receipt]')).to_have_count(0)
        touch(page,choice)
        expect(editor).to_have_value(BAD)
        editor.fill(VALID)
        submit.tap()
        page.wait_for_function("() => Codeopolis.game.state.solved.includes('max-profit')",timeout=25000)
        expect(reward).to_be_visible()
        close_reward.tap()
        city.tap()
        expect(shell).to_have_attribute('data-view','city')
        panel=town_over_regular_inspector(page,args.out) if width==320 else TOWN.open_town(page)
        expect(panel.locator('[data-township-row="introduced"]')).to_contain_text('3/3')
        expect(panel.locator('[data-town-practice-receipt]')).to_have_text('One Pass added to Introduced · 3/3',timeout=2200)
        expect(panel.locator('[data-town-practice]')).to_have_count(0)
        after=progress(page)
        assert after['count']==3 and after['xp']==baseline['xp']+100 and after['age']==1 and after['draft']==OLD,after
        panel.get_by_role('button',name='Close',exact=True).tap()
        code.tap()
        expect(editor).to_have_value(VALID)
        repeat.tap()
        expect(reward).to_contain_text('MASTERY REINFORCED',timeout=25000)
        close_reward.tap()
        city.tap()
        expect(shell).to_have_attribute('data-view','city')
        panel=TOWN.open_town(page)
        expect(panel.locator('[data-township-row="introduced"]')).to_contain_text('3/3')
        expect(panel.locator('[data-town-practice]')).to_have_count(0)
        expect(panel.locator('[data-town-practice-receipt]')).to_have_text('One Pass is already introduced. No new concept added.')
        assert progress(page)['count']==3 and progress(page)['draft']==OLD
        print(f"Town Center practice {width}×{height} touch: optional unlocked job, active origin protected, both drafts preserved, failed Python has no receipt; judged first pass displays exact count; replay says no new concept: OK",flush=True)


def run_desktop(browser,args):
    with browser.new_context(viewport={'width':1280,'height':800}, service_workers='block') as context:
        page=context.new_page()
        page.goto(args.url,wait_until='domcontentloaded')
        start=page.get_by_role('button',name='Start building',exact=True)
        if start.is_visible(): start.click()
        page.wait_for_function("() => !!Codeopolis.TownCenterAdvancement && !!Codeopolis.ConceptMastery && !!Codeopolis.phaserCity.ages")
        editor=page.locator('#challengeTab #editor')
        submit=page.locator('#challengeTab').get_by_role('button',name='Submit mission',exact=True)
        reward=page.locator('#rewardCard')
        def judge(code):
            editor.fill(code)
            expect(submit).to_be_enabled(timeout=45000)
            submit.click()
            expect(reward).to_be_visible(timeout=30000)
            reward.locator('[data-close-reward]').first.click()
        assert progress(page)['count']==0
        judge("""def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target-n in seen: return [seen[target-n], i]
        seen[n]=i
    return []
""")
        TOWN.CITY.wait_city(page)
        # A fresh desktop save can use manual construction. Place its starter
        # with real controls before asking Town Center for the next practice.
        open_build=page.get_by_role('button',name=re.compile(r'Open Build$'))
        if open_build.is_visible():
            open_build.click()
            catalog=page.locator('#p1BuildingCatalog')
            catalog.locator('[data-build-id="house"]').click()
            page.wait_for_function("() => Codeopolis.game.world.world.tool?.buildingId==='house'")
            for target in TOWN.CITY.aimed_map_points(page)[:16]:
                page.mouse.click(target['px'],target['py'])
                try:
                    page.wait_for_function("() => Codeopolis.game.world.placedBuildings().length===1",timeout=1200)
                    break
                except TimeoutError:
                    continue
            page.wait_for_function("() => Codeopolis.game.world.placedBuildings().length===1",timeout=5000)
        panel=TOWN.open_town(page,touch=False)
        receipt=panel.locator('[data-town-practice-receipt]')
        initial=progress(page)['count']
        assert initial in (0,1),initial
        expect(panel.locator('[data-township-row="introduced"]')).to_contain_text(f'{initial}/3')
        expect(receipt).to_have_count(0)
        panel.get_by_role('button',name='Practice: Valid Parentheses',exact=True).click()
        judge("""def is_valid(s):
    stack = []
    pairs = {')':'(', ']':'[', '}':'{'}
    for ch in s:
        if ch in '([{': stack.append(ch)
        elif not stack or stack.pop()!=pairs[ch]: return False
    return not stack
""")
        TOWN.CITY.wait_city(page)
        panel=TOWN.open_town(page,touch=False)
        expect(receipt).to_have_text(f'Stack added to Introduced · {initial+1}/3',timeout=2200)
        expect(panel.get_by_role('button',name=TITLE,exact=True)).to_be_enabled()
        if args.out: panel.screenshot(path=str(args.out/'town-receipt-desktop.png'))
        page.reload(wait_until='domcontentloaded')
        TOWN.CITY.wait_city(page)
        page.wait_for_function("() => !!Codeopolis.phaserCity.ages")
        panel=TOWN.open_town(page,touch=False)
        expect(receipt).to_have_text(f'Stack added to Introduced · {initial+1}/3')
        expect(panel.locator('[data-township-row="introduced"]')).to_contain_text(f'{initial+1}/3')
        assert progress(page)['count']==initial+1
        expect(panel.get_by_role('button',name=TITLE,exact=True)).to_be_enabled()
        print('Town Center progress receipt 1280×800 desktop: real ordinary Two Sum has no Town Center receipt; chosen Valid Parentheses adds Stack, next Stock and exact receipt survive reload: OK',flush=True)

def run_next_gate(browser,args,width,height):
    solutions={
        'two-sum': """def two_sum(nums, target):
    seen = {}
    for i,n in enumerate(nums):
        if target-n in seen: return [seen[target-n], i]
        seen[n] = i
    return []
""",
        'valid-parens': """def is_valid(s):
    stack = []
    pairs = {')':'(', ']':'[', '}':'{'}
    for ch in s:
        if ch in '([{': stack.append(ch)
        elif not stack or stack.pop()!=pairs[ch]: return False
    return not stack
""",
        'max-profit': VALID
    }
    with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce') as context:
        # Skip only the Phase 11 welcome overlay, not city state, learning, or rewards.
        context.add_init_script("""() => {
          if(!localStorage.getItem('codeopolis-save'))
            localStorage.setItem('codeopolis-save',JSON.stringify({quality:{onboardingDone:true}}));
        }""")
        page=context.new_page()
        page.goto(args.url+('&' if '?' in args.url else '?')+'r14qa=1',wait_until='domcontentloaded')
        shell=page.locator('#codeopolisIonicShell')
        expect(shell).to_be_visible(timeout=25000)
        tabs=shell.locator('ion-tab-bar')
        city=tabs.locator('ion-tab-button[data-tab="city"]')
        editor=page.locator('#challengeTab #editor')
        reward=page.locator('#rewardCard')
        submit=page.locator('#challengeTab').get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
        def go_city():
            city.tap()
            expect(shell).to_have_attribute('data-view','city')
            TOWN.CITY.wait_city(page)
            page.wait_for_function("() => !!Codeopolis.phaserCity.ages")
            inspector=page.locator('#p1BuildingManager')
            if inspector.is_visible():
                inspector.get_by_role('button',name='Close',exact=True).tap()
                expect(inspector).not_to_be_visible()
        def judge(code):
            editor.fill(code)
            expect(submit).to_be_enabled(timeout=45000)
            submit.tap()
            expect(reward).to_be_visible(timeout=25000)
        go_city()
        tabs.locator('ion-tab-button[data-tab="challenge"]').tap()
        expect(shell).to_have_attribute('data-view','challenge')
        expect(page.locator('#challengeTab')).to_contain_text('Attempts 0 · passes 0')
        judge(solutions['two-sum'])
        page.wait_for_function("() => Codeopolis.game.state.r4Construction?.stage==='build'",timeout=15000)
        page.locator('#rewardOverlay').get_by_role('button',name='Choose your first building →',exact=True).tap()
        expect(shell).to_have_attribute('data-view','city')
        TOWN.CITY.wait_city(page)
        catalog=page.locator('#p1BuildingCatalog')
        expect(catalog).to_be_visible(timeout=12000)
        catalog.locator('[data-build-id="house"]').tap()
        page.wait_for_function("() => Codeopolis.game.world.world.tool?.buildingId==='house'")
        for target in TOWN.CITY.aimed_map_points(page)[:16]:
            page.touchscreen.tap(target['px'],target['py'])
            try:
                page.wait_for_function("() => Codeopolis.game.world.placedBuildings().length===1",timeout=1200)
                break
            except TimeoutError:
                continue
        page.wait_for_function("() => Codeopolis.game.world.placedBuildings().length===1")
        go_city()
        panel=TOWN.open_town(page)
        touch(page,panel.get_by_role('button',name='Practice: Valid Parentheses',exact=True))
        judge(solutions['valid-parens'])
        reward.locator('[data-close-reward]').first.tap()
        go_city()
        panel=TOWN.open_town(page)
        touch(page,panel.get_by_role('button',name=TITLE,exact=True))
        judge(solutions['max-profit'])
        reward.locator('[data-close-reward]').first.tap()
        go_city()
        panel=TOWN.open_town(page)
        TOWN.check_counters(panel,(3,0,1))
        receipt=panel.locator('[data-town-practice-receipt]')
        expect(receipt).to_have_text('One Pass added to Introduced · 3/3')
        action=panel.locator('[data-town-next]')
        expect(action).to_have_count(1)
        expect(action).to_have_attribute('data-town-next','practicing')
        expect(panel.locator('[data-town-next-note]')).to_contain_text('Work toward Practicing')
        target=action.get_attribute('data-town-target')
        assert target in solutions,target
        before=progress(page)
        def mastery():
            return page.evaluate("""() => Object.values(Codeopolis.game.state.conceptMastery.concepts)
                .map(({id,xp,solves})=>({id,xp,solves})).sort((a,b)=>a.id.localeCompare(b.id))""")
        baseline=mastery()
        if args.out:
            action.scroll_into_view_if_needed()
            panel.screenshot(path=str(args.out/f'town-next-gate-{width}x{height}.png'))
        touch(page,action)
        expect(panel).not_to_be_visible()
        expect(shell).to_have_attribute('data-view','challenge')
        assert page.evaluate('() => Codeopolis.game.state.current')==target
        expect(editor).to_have_value(solutions[target])
        assert progress(page)==before and mastery()==baseline
        bad={
            'two-sum':'def two_sum(nums, target): return [-1, -1]',
            'valid-parens':'def is_valid(s): return None',
            'max-profit':BAD
        }[target]
        editor.fill(bad)
        submit.tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed',timeout=22000)
        assert mastery()==baseline,'A failed replay cannot add mastery credit'
        judge(solutions[target])
        expect(reward).to_contain_text('MASTERY REINFORCED')
        after=mastery()
        changed=[(a,b) for a,b in zip(after,baseline,strict=True) if a!=b]
        assert len(changed)==1 and changed[0][0]['xp']>changed[0][1]['xp'] and changed[0][0]['solves']==changed[0][1]['solves']+1,(baseline,after)
        reward.locator('[data-close-reward]').first.tap()
        go_city()
        panel=TOWN.open_town(page)
        expect(receipt).to_have_text('One Pass added to Introduced · 3/3')
        assert progress(page)['count']==3
        print(f'Town Center next gate {width}×{height} touch: real 3/3 · 0/2 · 1/2, one actionable credited replay, 44px link, original receipt and draft preserved: OK',flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',required=True)
    parser.add_argument('--runtime-cache',type=Path)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--chromium-path')
    parser.add_argument('--desktop-only',action='store_true')
    parser.add_argument('--next-gate-only',action='store_true')
    args=parser.parse_args()
    if args.out: args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium_path,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        if args.next_gate_only:
            for w,h in ((320,390),(390,500)): run_next_gate(browser,args,w,h)
        else:
            if not args.desktop_only:
                for w,h in ((320,390),(390,500)): run(browser,args,w,h)
            run_desktop(browser,args)
        browser.close()
