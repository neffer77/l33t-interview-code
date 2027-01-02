#!/usr/bin/env python3
"""Earn a city, open an actual crisis, then exercise its exact coding response."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import importlib.util
from pathlib import Path
import re
from playwright.sync_api import expect, sync_playwright, TimeoutError as PlaywrightTimeout

spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)
R14=move.starter.R14
SOLUTIONS={
    'Two Sum':move.starter.SOLUTION,
    'Valid Parentheses':move.starter.SECOND_SOLUTION,
    'Binary Search':move.starter.SHELF_SOLUTION,
    'Best Time to Buy and Sell Stock':"""def max_profit(prices):
    low, best = float('inf'), 0
    for n in prices:
        best=max(best,n-low)
        low=min(low,n)
    return best
""",
    'Group Anagrams':"""def group_anagrams(strs):
    groups={}
    for s in strs:
        key=''.join(sorted(s))
        groups.setdefault(key,[]).append(s)
    return list(groups.values())
""",
 'Search Insert Position':"""def search_insert(nums,target):
    lo,hi=0,len(nums)
    while lo<hi:
        mid=(lo+hi)//2
        if nums[mid]<target:
            lo=mid+1
        else:
            hi=mid
    return lo
""",
    'Contains Duplicate':"""def contains_duplicate(nums):
    seen=set()
    for n in nums:
        if n in seen: return True
        seen.add(n)
    return False
"""
}

def capture(page,out,name):
    if out:
        try:page.screenshot(path=out/name,timeout=8000)
        except PlaywrightTimeout:print('Optional screenshot timed out:',name,flush=True)

def tab(page,name):
    view={'City':'city','Code':'challenge','Learn':'learning'}[name]
    shell=page.locator('#codeopolisIonicShell')
    expect(shell.get_by_role('tab',name=name,exact=True)).to_be_visible()
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=12000)
    expect(shell).to_have_attribute('data-view',view)

def crisis_state(page):
    return page.evaluate("""()=>{const s=Codeopolis.game.state;return {active:s.cityCrises?.active||null,
        history:s.cityCrises?.history||[],job:s.worldOriginMissions?.active||null,
        worldHistory:s.worldOriginMissions?.history||[],money:s.money,challenge:s.current,
        owned:s.buildings,placed:Codeopolis.game.world.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y})),solved:s.solved}}""")

def submit(page,text):
    code=page.locator('#challengeTab')
    editor=code.locator('#editor')
    expect(editor).to_be_visible(timeout=20000)
    editor.fill(text);editor.blur()
    submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
    expect(submit).to_be_enabled(timeout=60000);submit.tap()
    reward=page.locator('#rewardOverlay.show')
    discovery=page.locator('#discoveryOverlay.show')
    expect(reward.or_(discovery).first).to_be_visible(timeout=35000)
    # A newly eligible problem may genuinely earn a discovery before the reward.
    while discovery.is_visible():discovery.locator('button.btn.primary').tap()
    expect(reward).to_be_visible(timeout=35000)
    expect(reward).to_contain_text(re.compile('REVIEW COMPLETE|MISSION SOLVED'))
    reward.get_by_role('button',name='Close',exact=True).tap()

def play(page,url,out):
    # Genuine fresh Two Sum, paid Park, and three real neighborhood jobs.
    move.build_actual_park(page,url)
    manager=page.locator('#p1BuildingManager')
    if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
    result=crisis_state(page)
    print('Earned city before crisis',result,flush=True)
    # A third paid lot creates the pressure required by the ordinary city sim.
    if len(result['placed'])<3:
        build=page.get_by_role('button',name=re.compile('^🏗️ Build$'))
        build.tap()
        catalog=page.locator('#p1BuildingCatalog')
        purchase=catalog.locator('[data-build-id="house"]')
        expect(purchase).to_be_enabled();purchase.tap()
        hud=page.locator('.p1-placement-hud')
        expect(hud).to_contain_text('Place Housing Block')
        R14.wait_city(page)
        points=R14.aimed_map_points(page);assert points
        site=points[0];tap_build(page,site)
        expect(hud).to_be_hidden()
    # Actual simulation ticks, not injected crisis or save.
    fab=page.locator('.r11-crisis-fab')
    expect(fab).to_be_visible(timeout=135000)
    if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
    print('Natural active crisis',crisis_state(page),flush=True)
    # Wait for natural escalation if it initially spawned below L3.
    expect(fab).to_contain_text('L3',timeout=145000)
    fab.tap()
    panel=page.locator('.r11-crisis-panel')
    expect(panel).to_be_visible()
    # Crisis details should not be painted under unrelated floating controls.
    expect(page.locator('.r12-custom-fab')).to_be_hidden()
    expect(page.locator('.hud-dock')).to_be_hidden()
    close=panel.locator('[data-r11-close]')
    expect(close).to_be_visible()
    assert close.bounding_box()['height']>=44
    expect(panel.locator('[data-r11-mitigation]')).to_contain_text('Level 3 → 2')
    before=crisis_state(page);assert before['active']['severity']==3
    capture(page,out,'crisis-level3.png')
    pay=panel.locator('[data-r11-stabilize]')
    expect(pay).to_be_enabled();pay.tap()
    expect(fab).to_contain_text('L2');expect(panel.locator('[data-r11-mitigation]')).to_contain_text('Level 2 → 1')
    expect(pay).to_be_enabled();pay.tap()
    expect(fab).to_contain_text('L1');expect(pay).to_be_disabled()
    expect(panel.locator('[data-r11-mitigation]')).to_contain_text('No further Coins')
    capture(page,out,'crisis-level1.png')
    paid=crisis_state(page)
    assert paid['active']['id']==before['active']['id'] and paid['active']['stabilizations']==before['active']['stabilizations']+2
    page.reload(wait_until='domcontentloaded');R14.wait_city(page)
    expect(fab).to_contain_text('L1');fab.tap()
    expect(panel.locator('[data-r11-stabilize]')).to_be_disabled()
    # The city names an exact available problem before opening Code.
    chosen=panel.locator('[data-r11-job]').inner_text()
    title=next((t for t in SOLUTIONS if chosen.startswith('Coding job: '+t+'.')),None)
    assert title,chosen
    panel.get_by_role('button',name='Resolve with coding',exact=True).tap()
    code=page.locator('#challengeTab');editor=code.locator('#editor');heading=code.get_by_role('heading',name=title,exact=True)
    expect(heading).to_be_visible(timeout=20000)
    context=page.locator('#worldMissionContext')
    expect(context.locator('.world-mission-objective')).to_have_text(title)
    active=crisis_state(page)
    assert active['job']['source']=='crisis' and active['job']['crisisId']==active['active']['id']
    assert active['challenge']==active['job']['challengeId']==active['active']['challengeId']
    draft=SOLUTIONS[title]+'\n# Keep this draft on the exact crisis\n'
    editor.fill(draft);editor.blur()
    page.reload(wait_until='domcontentloaded')
    expect(heading).to_be_visible(timeout=45000);expect(editor).to_have_value(draft)
    expect(context.locator('.world-mission-objective')).to_have_text(title)
    capture(page,out,'crisis-code-cold.png')
    # Solve an ordinary different unlocked challenge through Learn.
    other=next(t for t in ('Valid Parentheses','Best Time to Buy and Sell Stock','Binary Search','Two Sum') if t!=title)
    tab(page,'Learn')
    page.get_by_role('button',name=other,exact=True).filter(visible=True).first.tap(timeout=12000)
    expect(code.get_by_role('heading',name=other,exact=True)).to_be_visible()
    expect(context).to_be_hidden()
    submit(page,SOLUTIONS[other])
    assert crisis_state(page)['active']['id']==active['active']['id']
    assert crisis_state(page)['job']['crisisId']==active['active']['id']
    tab(page,'City');expect(fab).to_be_visible(timeout=30000)
    fab.tap();panel.get_by_role('button',name='Resolve with coding',exact=True).tap()
    expect(heading).to_be_visible();expect(editor).to_have_value(draft)
    before_resolution=page.evaluate("""()=>{const w=Codeopolis.game.world,a=state.cityCrises.active;
      const affected=w.placedBuildings().filter(b=>w.buildingCrisisStatus(b.x,b.y)?.affected);
      return {severity:a.severity,count:affected.filter(b=>a.affected.some(x=>x.x===b.x&&x.y===b.y)).length,
        spillover:affected.filter(b=>!a.affected.some(x=>x.x===b.x&&x.y===b.y)).length};}""")
    submit(page,draft)
    tab(page,'City');expect(fab).to_be_hidden(timeout=30000)
    done=crisis_state(page)
    assert done['active'] is None and done['job'] is None
    assert sum(x['id']==active['active']['id'] and x['status']=='resolved' for x in done['history'])==1
    assert sum(x.get('crisisId')==active['active']['id'] for x in done['worldHistory'])==1
    receipt=done['history'][0]['receipt']
    assert receipt['crisisId']==active['active']['id'] and receipt['challengeTitle']==title,receipt
    assert receipt['severity']==before_resolution['severity'] and receipt['lossPct']=={1:28,2:50,3:68}[receipt['severity']],receipt
    assert receipt['affectedCount']==before_resolution['count'] and receipt['spilloverCount']==before_resolution['spillover'],receipt
    def verify_receipt():
        manager=page.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
        fab=page.locator('#p1ServicesFab')
        if not fab.is_visible():page.locator('.hud-dock-more').tap()
        expect(fab).to_be_visible(timeout=10000);fab.tap()
        services=page.locator('#p1ServicesPanel');card=services.locator('[data-service-crisis-receipt]')
        expect(card).to_be_visible(timeout=15000)
        expect(card).to_contain_text(title)
        expect(card).to_contain_text(f"Level {receipt['severity']}")
        expect(card).to_contain_text(f"{receipt['lossPct']}% crisis penalty removed on {receipt['affectedCount']} affected building")
        disconnected=page.evaluate("()=>Codeopolis.game.world.cityServiceSummary().disconnected")
        if disconnected:expect(card).to_contain_text(f"{disconnected} building"+('' if disconnected==1 else 's')+' without road access')
        expect(card).to_contain_text('not all underlying causes')
        services.get_by_role('button',name='Close services').tap()
        return disconnected
    disconnected=verify_receipt()
    page.set_viewport_size({'width':320,'height':390})
    page.reload(wait_until='domcontentloaded');R14.wait_city(page)
    expect(fab).to_be_hidden()
    verify_receipt()
    cold=crisis_state(page);assert cold['history'][0]['id']==active['active']['id'] and cold['job'] is None
    assert cold['history'][0]['receipt']==receipt, cold
    print('Actual crisis penalty removed; judged problem, exact affected count and remaining roads persist on 390x500 and cold 320x390:',receipt,disconnected,flush=True)
    print('Real crisis response: exact named Python/draft after reload, unrelated judge ignored, exact independent judge resolves once; two mitigations reach L1, no further payment: OK',flush=True)
    capture(page,out,'crisis-resolved.png')

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--url',required=True)
    cli.add_argument('--chromium-path')
    cli.add_argument('--canvas-runtime',action='store_true')
    cli.add_argument('--out',type=Path)
    args=cli.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.chromium_path,args=['--no-sandbox']+(['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
        ctx=b.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
        page=ctx.new_page()
        try:play(page,args.url,args.out)
        except Exception:
            capture(page,args.out,'crisis-failure.png')
            print('STATE AT FAILURE',crisis_state(page),flush=True)
            raise
        finally:ctx.close();b.close()
