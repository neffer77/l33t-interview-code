#!/usr/bin/env python3
"""Earn actual discoveries through judged Python; verify readable exclusive receipts."""
import argparse, importlib.util, re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)
R14=move.starter.R14
SOLUTIONS={'Two Sum':move.starter.SOLUTION,'Valid Parentheses':move.starter.SECOND_SOLUTION,'Binary Search':move.starter.SHELF_SOLUTION,'Best Time to Buy and Sell Stock':'''def max_profit(prices):
    low,best=float('inf'),0
    for n in prices:
        best=max(best,n-low)
        low=min(low,n)
    return best
'''}
def tab(p,view):
    shell=p.locator('#codeopolisIonicShell')
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=15000)
    expect(shell).to_have_attribute('data-view',view)
def snap(p):
    return p.evaluate("""()=>({current:state.current,history:state.history.length,solved:[...state.solved],research:state.research,discoveries:[...state.discoveryMeta.unlocked],seen:[...state.discoveryMeta.seen],resources:Codeopolis.ConceptResources.balances(state),scores:Object.fromEntries(['arrays','hash','structures','search'].map(id=>[id,Codeopolis.game.phase7.economy.districtScore(id)])),placed:Codeopolis.game.world.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt,b.tile.level])})""")
def select(p,title):
    tab(p,'learning')
    # Adaptive Coach's ordinary practice route, not a named city mission.
    root=p.locator('#learningTab')
    b=root.get_by_role('button',name=re.compile(r'^\d+\. '+re.escape(title))).first
    if not b.is_visible():
        root.locator('select').first.select_option(label='Foundations Mix')
        b=root.get_by_role('button',name=title,exact=True)
    b.tap(timeout=12000)
    expect(p.locator('#challengeTab').get_by_role('heading',name=title,exact=True)).to_be_visible()
def judge(p,title):
    code=p.locator('#challengeTab')
    ed=code.locator('#editor');ed.fill(SOLUTIONS[title]);ed.blur()
    submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'));expect(submit).to_be_enabled(timeout=60000);submit.tap()
    expect(p.locator('#feedback')).to_contain_text('✅',timeout=45000)
def capture(p,out,name):
    if out:p.screenshot(path=str(out/name),timeout=12000)
def contrast(locator):
    return locator.evaluate("""el=>{
      const lum=rgb=>rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
      const rgb=s=>s.match(/\\d+(?:\\.\\d+)?/g).slice(0,3).map(Number);
      const col=getComputedStyle(el).color;
      // Use the lightest relevant opaque base of the actual dark celebration
      // surfaces; gradients/decorative overlays can only make them lighter.
      const bg=el.matches('.discovery-reward')?[23,40,67]:el.matches('h2')?[62,46,86]:[22,39,67];
      return {color:col,ratio:(Math.max(lum(rgb(col)),lum(bg))+.05)/(Math.min(lum(rgb(col)),lum(bg))+.05)};
    }""")
def modal(p,id):
    return p.locator('#'+id)
def ownership(p):
    return p.evaluate("""()=>['discoveryOverlay','rewardOverlay'].map(id=>{const e=document.getElementById(id),s=getComputedStyle(e);return {id,show:e.classList.contains('show'),inert:e.inert,aria:e.getAttribute('aria-hidden'),focus:e.contains(document.activeElement),visibility:s.visibility,display:s.display,opacity:s.opacity}})""")
def coached_city(p,out,check):
    manager=p.locator('#p1BuildingManager')
    if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
    def town_gate():
        tab(p,'learning');p.locator('#learningTab select').first.select_option(label='Graphs & Traversal')
        p.get_by_role('button',name='See Town Center requirements',exact=True).tap()
        dialog=p.get_by_role('dialog',name='Town Center',exact=True)
        expect(dialog).to_be_visible()
        print('Actual Age II gate',dialog.inner_text(),flush=True)
        return dialog
    dialog=town_gate()
    # Same-day anti-grind intentionally limits advancement. Simulate passage of
    # calendar time only in this local acceptance browser; all later solves
    # still use the real Python judge, no save/mastery/payout injection.
    p.clock.set_fixed_time(datetime.now(timezone.utc)+timedelta(days=3))
    print('Acceptance-only clock advanced three days for real spaced reviews',flush=True)
    for title in ('Two Sum','Valid Parentheses','Best Time to Buy and Sell Stock','Binary Search'):
        advance=dialog.get_by_role('button',name='Advance Town Center to Age 2',exact=True)
        if advance.is_visible():break
        dialog.get_by_role('button',name='Close',exact=True).tap()
        select(p,title);judge(p,title)
        d=modal(p,'discoveryOverlay')
        while d.evaluate("el=>el.classList.contains('show')"):d.locator('button.btn.primary').tap()
        r=modal(p,'rewardOverlay');expect(r).to_have_class(re.compile(r'\bshow\b'));r.get_by_role('button',name='Close',exact=True).tap()
        print('Earned spaced review',title,snap(p),flush=True)
        dialog=town_gate()
    advance=dialog.get_by_role('button',name='Advance Town Center to Age 2',exact=True)
    expect(advance).to_be_enabled(timeout=20000);advance.tap()
    if dialog.is_visible():dialog.get_by_role('button',name='Close',exact=True).tap()
    panel=p.locator('#p1BuildingManager')
    if panel.is_visible():panel.get_by_role('button',name='Close',exact=True).tap()
    # The naturally earned Age II unlock chain is Longest Substring -> 3Sum -> Islands.
    SOLUTIONS['Longest Substring Without Repeating Characters']="def length_of_longest_substring(s):\n    left=0; seen={}; best=0\n    for right,c in enumerate(s):\n        if c in seen: left=max(left,seen[c]+1)\n        seen[c]=right\n        best=max(best,right-left+1)\n    return best\n"
    SOLUTIONS['3Sum']="def three_sum(nums):\n    nums.sort(); out=[]\n    for i in range(len(nums)-2):\n        if i and nums[i]==nums[i-1]: continue\n        lo,hi=i+1,len(nums)-1\n        while lo<hi:\n            total=nums[i]+nums[lo]+nums[hi]\n            if total<0: lo+=1\n            elif total>0: hi-=1\n            else:\n                out.append([nums[i],nums[lo],nums[hi]]);lo+=1;hi-=1\n                while lo<hi and nums[lo]==nums[lo-1]: lo+=1\n                while lo<hi and nums[hi]==nums[hi+1]: hi-=1\n    return out\n"
    for title in ('Longest Substring Without Repeating Characters','3Sum'):
        tab(p,'learning');p.locator('#learningTab select').first.select_option(label='Arrays & Windows')
        # Observe the real selection at the end of its click handler, before
        # deferred animation frames can hide or repair the new workspace.
        p.evaluate('''title=>{window.__ageMissionOwnership=null;const listener=e=>{const button=e.target.closest('button');if(!button||button.textContent.trim()!==title)return;document.removeEventListener('click',listener);const shell=document.querySelector('#codeopolisIonicShell'),code=document.querySelector('#challengeTab');window.__ageMissionOwnership={view:shell.dataset.view,legacy:document.querySelector('.tabs button.active[data-tab]')?.dataset.tab,hidden:code.hidden,hiddenClass:code.classList.contains('hidden'),current:state.current}};document.addEventListener('click',listener)}''',title)
        p.locator('#learningTab').get_by_role('button',name=title,exact=True).tap()
        ownership_at_click=p.evaluate('()=>window.__ageMissionOwnership')
        print('Actual age mission immediate ownership',title,ownership_at_click,flush=True)
        assert ownership_at_click and ownership_at_click['view']==ownership_at_click['legacy']=='challenge' and not ownership_at_click['hidden'] and not ownership_at_click['hiddenClass'],ownership_at_click
        judge(p,title)
        d=modal(p,'discoveryOverlay')
        while d.evaluate("el=>el.classList.contains('show')"):
            d.locator('button.btn.primary').tap()
        r=modal(p,'rewardOverlay');expect(r).to_have_class(re.compile(r'\bshow\b'));r.get_by_role('button',name='Close',exact=True).tap()
    tab(p,'learning');p.locator('#learningTab select').first.select_option(label='Graphs & Traversal')
    p.locator('#learningTab').get_by_role('button',name='Number of Islands',exact=True).tap()
    code=p.locator('#challengeTab');expect(code.get_by_role('heading',name='Number of Islands',exact=True)).to_be_visible()
    code.get_by_role('button',name='Think first',exact=True).tap()
    think=p.locator('[data-approach-practice]')
    think.get_by_role('button',name='Show choices',exact=True).tap()
    think.get_by_role('button',name='Outside the grid, on water, or already visited',exact=True).tap()
    think.get_by_role('button',name='Write Python',exact=True).tap()
    SOLUTIONS['Number of Islands']="def num_islands(grid):\n    if not grid or not grid[0]: return 0\n    rows,cols=len(grid),len(grid[0]); seen=set()\n    def visit(r,c):\n        if not (0<=r<rows and 0<=c<cols): return\n        if grid[r][c]=='0' or (r,c) in seen: return\n        seen.add((r,c))\n        visit(r-1,c);visit(r+1,c);visit(r,c-1);visit(r,c+1)\n    count=0\n    for r in range(rows):\n        for c in range(cols):\n            if grid[r][c]=='1' and (r,c) not in seen:\n                count+=1;visit(r,c)\n    return count\n"
    before=snap(p);judge(p,'Number of Islands')
    d=modal(p,'discoveryOverlay')
    while d.evaluate("el=>el.classList.contains('show')"):d.locator('button.btn.primary').tap()
    r=modal(p,'rewardOverlay');expect(r).to_contain_text('COACHED SOLVE')
    expect(r).to_contain_text('Number of Islands')
    expect(r).to_contain_text('Research (tech)')
    post=snap(p);assert post['history']==before['history']+1 and post['resources']['research']>before['resources']['research']
    capture(p,out,'coached-islands.png')
    r.get_by_role('button',name='See it in your city →',exact=True).tap()
    expect(p.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
    check(ownership(p)[1]['visibility']=='hidden','Old coached reward painted over City')
    capture(p,out,'coached-islands-city.png')
    print('Real coached Number of Islands accepted, City Research awarded without lingering reward:',post,ownership(p),flush=True)

def route(browser,args):
    failures=[]
    def check(ok,msg):
        if not ok:failures.append(msg)
    with browser.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,reduced_motion='reduce',color_scheme='dark',service_workers='block') as ctx:
        p=ctx.new_page()
        try:move.build_actual_park(p,args.url)
        except Exception:
            print('Setup diagnostic',p.locator('body').inner_text()[:10000],flush=True)
            capture(p,args.out,'setup-failure.png')
            raise
        manager=p.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
        print('Earned Park and four solved missions',snap(p),flush=True)
        for title in ('Two Sum','Valid Parentheses','Best Time to Buy and Sell Stock'):
            select(p,title);judge(p,title)
            reward=modal(p,'rewardOverlay')
            expect(reward).to_contain_text('REVIEW COMPLETE',timeout=35000)
            # Any discovery generated before the target is genuinely earned;
            # don't fake or discard a queue. Dismiss using its actual control.
            discovery=modal(p,'discoveryOverlay')
            while discovery.locator('.discovery-card').is_visible() and discovery.evaluate("el=>el.classList.contains('show')"):
                discovery.locator('button.btn.primary').tap();p.wait_for_timeout(400)
            reward.get_by_role('button',name='Close',exact=True).tap()
            print('Prepared real replay',title,snap(p),flush=True)
        select(p,'Binary Search')
        before=snap(p);print('Before real Binary Search review',before,flush=True)
        judge(p,'Binary Search')
        d=modal(p,'discoveryOverlay');r=modal(p,'rewardOverlay')
        expect(d).to_have_class(re.compile(r'\bshow\b'),timeout=30000)
        after=snap(p);print('After real Binary Search review',after,flush=True)
        assert after['history']==before['history']+1 and 'Binary Search' in p.locator('#challengeTab').inner_text()
        actual_new=[x for x in after['discoveries'] if x not in before['discoveries']]
        assert actual_new==['fast-retrieval','systems-science'],actual_new
        assert after['research']-before['research']==115 and after['resources']['research']-before['resources']['research']==5,(before,after)
        mid_state=ctx.storage_state()
        if args.local_earned_state and args.out:ctx.storage_state(path=str(args.out/'pending-earned-state.json'))
        for index,title in enumerate(('Fast Retrieval Systems','Systems Science')):
            expect(d.locator('h2')).to_have_text(title)
            # Same real modal is reframed at three sizes and both OS themes.
            for width,height,theme in ((390,500,'dark'),(320,390,'light'),(1280,800,'dark')):
                p.set_viewport_size({'width':width,'height':height});p.emulate_media(color_scheme=theme,reduced_motion='no-preference' if width==1280 else 'reduce')
                p.wait_for_timeout(250)
                h=contrast(d.locator('h2'));pill=contrast(d.locator('.discovery-reward'));o=ownership(p)
                print('Discovery contrast/ownership',title,width,height,theme,h,pill,o,flush=True)
                check(h['ratio']>=4.5 and pill['ratio']>=4.5,f'{title} unreadable at {width} {theme}: {h} {pill}')
                check(o[0]['show'] and not o[0]['inert'] and o[0]['focus'] and o[1]['inert'] and not o[1]['show'],f'discovery/reward foreground not exclusive: {o}')
                target=d.locator('button.btn.primary').evaluate('''b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {height:r.height,owned:b.contains(hit),top:r.top,bottom:r.bottom,viewport:innerHeight}}''')
                print('Discovery action geometry',width,height,target,flush=True)
                check(target['height']>=44 and target['owned'] and target['top']>=0 and target['bottom']<=target['viewport'],f'Discovery action clipped: {target}')
                capture(p,args.out,f'discovery-{index}-{width}-{theme}.png')
            p.set_viewport_size({'width':390,'height':500});p.emulate_media(color_scheme='dark',reduced_motion='reduce')
            action=d.locator('button.btn.primary')
            label=action.inner_text();check(label==('Next discovery' if index==0 else 'Continue'),f'Incorrect action label: {label}')
            if index==0:
                p.keyboard.press('Tab');check(ownership(p)[0]['focus'],'Tab escaped discovery')
                p.keyboard.press('Shift+Tab');check(ownership(p)[0]['focus'],'Shift+Tab escaped discovery')
                action.focus();p.keyboard.press('Enter')
            else:action.tap()
            p.wait_for_timeout(400)
        expect(r).to_have_class(re.compile(r'\bshow\b'))
        expect(r).to_contain_text('REVIEW COMPLETE');expect(r).to_contain_text('Binary Search')
        for width,height,theme in ((390,500,'dark'),(320,390,'light'),(1280,800,'dark')):
            p.set_viewport_size({'width':width,'height':height});p.emulate_media(color_scheme=theme,reduced_motion='no-preference' if width==1280 else 'reduce')
            p.wait_for_timeout(250)
            values=[contrast(x) for x in r.locator('.reward-grid b').all()]
            o=ownership(p);print('Review contrast/ownership',width,height,theme,values,o,flush=True)
            check(all(x['ratio']>=4.5 for x in values),f'review values unreadable: {values}')
            check(o[0]['inert'] and not o[0]['show'] and not o[1]['inert'] and o[1]['show'] and o[1]['focus'],f'reward foreground not exclusive: {o}')
            capture(p,args.out,f'reward-{width}-{theme}.png')
        p.set_viewport_size({'width':390,'height':500});p.emulate_media(color_scheme='dark',reduced_motion='reduce')
        action=r.get_by_role('button',name='See it in your city →',exact=True);expect(action).to_be_visible();p.keyboard.press('Tab');check(ownership(p)[1]['focus'],'Tab escaped reward');action.tap()
        expect(p.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
        o=ownership(p);print('Actual reward City return',o,snap(p),flush=True)
        check(o[1]['inert'] and o[1]['aria']=='true' and (o[1]['visibility']=='hidden' or o[1]['display']=='none' or float(o[1]['opacity'])==0),f'old reward still visually present: {o}')
        capture(p,args.out,'city-return.png')
        p.reload(wait_until='domcontentloaded');R14.wait_city(p)
        cold=snap(p);assert cold['discoveries']==after['discoveries'] and cold['seen']==after['discoveries'] and cold['resources']==after['resources']
        assert cold['placed']==after['placed'] and cold['history']==after['history']
        print('Cold exact earned discovery/receipt state',cold,flush=True)
        if args.local_earned_state and args.out:ctx.storage_state(path=str(args.out/'earned-after-discoveries.json'))
        coached_city(p,args.out,check)
        # Reopen an authentic save captured between the judge and acknowledgment.
        # Both already-earned discoveries must still be available, no second grant.
        with browser.new_context(viewport={'width':320,'height':390},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce',storage_state=mid_state) as reopened:
            q=reopened.new_page();q.goto(args.url,wait_until='domcontentloaded')
            expect(q.locator('#mobileStartup')).to_be_hidden(timeout=60000)
            overlay=modal(q,'discoveryOverlay')
            for title in ('Fast Retrieval Systems','Systems Science'):
                expect(overlay.locator('h2')).to_have_text(title,timeout=20000)
                expect(overlay).to_have_class(re.compile(r'\bshow\b'))
                q.keyboard.press('Escape')
            expect(overlay).not_to_have_class(re.compile(r'\bshow\b'))
            saved=snap(q);assert saved['discoveries']==after['discoveries'] and saved['seen']==after['discoveries'] and saved['resources']==after['resources'] and saved['research']==after['research']
            print('Reopened authentic pending discovery queue, Escape advances only one and no repeated grants: OK',flush=True)
        assert not failures,'\n'.join(failures)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',required=True);parser.add_argument('--chromium-path');parser.add_argument('--canvas-runtime',action='store_true');parser.add_argument('--out',type=Path);parser.add_argument('--local-earned-state',action='store_true');args=parser.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium_path,args=['--no-sandbox']+(['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
        try:route(b,args)
        finally:b.close()
