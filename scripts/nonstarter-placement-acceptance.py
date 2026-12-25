#!/usr/bin/env python3
"""Real earned nonstarter purchase, cancellation, paid inventory and reload."""
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)
R14=move.starter.R14
SOLUTIONS={'Two Sum':move.starter.SOLUTION,'Valid Parentheses':move.starter.SECOND_SOLUTION,'Binary Search':move.starter.SHELF_SOLUTION,'Best Time to Buy and Sell Stock':'''def max_profit(prices):
    low, best = float('inf'), 0
    for price in prices:
        low = min(low, price)
        best = max(best, price-low)
    return best
'''}

def tab(page,view):
    shell=page.locator('#codeopolisIonicShell')
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=15000)
    expect(shell).to_have_attribute('data-view',view)

def snapshot(page):
    return page.evaluate("""()=>({money:state.money,research:state.research,resources:Codeopolis.ConceptResources.balances(state),
      owned:[...state.buildings],tech:[...state.tech],solved:[...state.solved],
      placed:Codeopolis.game.world.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y})),
      tool:Codeopolis.game.world.world.tool})""")

def snap(page,out,name):
    if out:page.screenshot(path=out/name,timeout=10000)

def close_manager(page):
    manager=page.locator('#p1BuildingManager')
    if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()

def earn_research(page):
    # Real judged timed mock, not a fabricated balance. All eligible missions
    # in the earned city are solved using genuine Python submissions.
    tab(page,'mock')
    button=page.locator('#mockTab').get_by_role('button',name=re.compile('^30 min · '))
    button.tap();tab(page,'mock')
    problems=page.locator('#mockTab .mock-problem');expect(problems.first).to_be_visible()
    count=problems.count()
    for index in range(count):
        problem=problems.nth(index);label=problem.inner_text();title=next(k for k in SOLUTIONS if k in label)
        problem.tap()
        code=page.locator('#challengeTab')
        expect(code.get_by_role('heading',name=title,exact=True)).to_be_visible()
        editor=code.locator('#editor');editor.fill(SOLUTIONS[title]);editor.blur()
        submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'));expect(submit).to_be_enabled(timeout=60000);submit.tap()
        reward=page.locator('#rewardOverlay.show');expect(reward).to_contain_text('REVIEW COMPLETE',timeout=35000)
        reward.get_by_role('button',name='Close',exact=True).tap()
        tab(page,'mock')
    expect(page.locator('#mockTab .mock-header')).to_contain_text(f'{count}/{count} solved')
    before=snapshot(page)['research']
    page.get_by_role('button',name='End & score interview',exact=True).tap()
    expect(page.get_by_role('heading',name=re.compile('Mock Interview Center'))).to_be_visible()
    after=snapshot(page)['research'];assert after>before,(before,after)
    print('Genuine timed mock earned research',before,after,flush=True)

def buy_ready_farm(page):
    close_manager(page);tab(page,'city')
    print('Fresh earned city before farm research',snapshot(page),flush=True)
    for _ in range(3):
        if snapshot(page)['research']>=160:break
        earn_research(page)
    assert snapshot(page)['research']>=160,'Real earned research insufficient'
    tab(page,'city');R14.wait_city(page)
    build=page.get_by_role('button',name=re.compile('^🏗️ Build$'))
    build.tap()
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    wind=catalog.locator('article:has([data-build-id="solar"])')
    expect(wind).to_be_visible()
    wind.get_by_role('button',name='Review Wind Farm research',exact=True).tap()
    panel=page.locator('#researchTab');expect(panel).to_be_visible()
    for tech in ('arrays','energy'):
        row=panel.locator(f'[data-legacy-tech="{tech}"]')
        row.get_by_role('button',name='Research',exact=True).tap()
        expect(row.get_by_role('button',name='Researched',exact=True)).to_be_disabled()
    panel.get_by_role('button',name='Back to Wind Farm',exact=True).tap()
    expect(wind.locator('[data-build-id="solar"]')).to_be_enabled()
    cost=page.evaluate("()=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'solar').economyCost")
    before=snapshot(page);wind.locator('[data-build-id="solar"]').tap()
    hud=page.locator('.p1-placement-hud');expect(hud).to_contain_text('Place Wind Farm')
    paid=snapshot(page);assert paid['owned'].count('solar')==before['owned'].count('solar')+1
    assert paid['placed']==before['placed']
    assert all(paid['resources'][k]==before['resources'][k]-v for k,v in cost['resources'].items()),(cost,before,paid)
    assert abs((before['money']-paid['money'])-cost['money'])<3,(cost,before,paid)
    print('Actual paid Wind Farm',cost,paid,flush=True)
    return paid

def no_charge(page,paid):
    current=snapshot(page)
    assert current['owned']==paid['owned'] and current['resources']==paid['resources'] and current['placed']==paid['placed'],(current,paid)
    assert current['money']>=paid['money']-0.01,(current,paid)
    assert current['solved']==paid['solved'] and current['tech']==paid['tech']

def cancel_touch(page,hud,out,name,mouse=False):
    cancel=hud.get_by_role('button',name='Cancel',exact=True)
    expect(cancel).to_be_visible()
    hit=cancel.evaluate("""b=>{const r=b.getBoundingClientRect();const v=visualViewport;
      const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {
      x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      top:r.top,bottom:r.bottom,inside:r.top>=v.offsetTop&&r.bottom<=v.offsetTop+v.height,
      hit:h?.className,clear:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))
      }}""")
    print('Physical Cancel hit:',hit,flush=True);snap(page,out,name)
    if mouse:page.mouse.click(hit['x'],hit['y'])
    else:page.touchscreen.tap(hit['x'],hit['y'])
    expect(hud).to_be_hidden(timeout=5000)
    assert hit['clear'] and hit['inside'] and min(hit['w'],hit['h'])>=44,hit

def resume(page):
    build=page.get_by_role('button',name=re.compile('^🏗️ Build$'))
    expect(build).to_be_visible()
    if page.viewport_size['width']>=900:build.click()
    else:build.tap()
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    action=catalog.locator('[data-build-id="solar"]')
    expect(action).to_contain_text('Place owned')
    if page.viewport_size['width']>=900:action.click()
    else:action.tap()
    expect(page.locator('.p1-placement-hud')).to_contain_text('Place Wind Farm')

def cold(page):
    page.reload(wait_until='domcontentloaded');R14.wait_city(page)
    if page.viewport_size['width']<900:
        shell=page.locator('#codeopolisIonicShell')
        if shell.get_attribute('data-view')!='city':tab(page,'city')
    close_manager(page)

def main(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
        page=ctx.new_page();move.build_actual_park(page,args.url)
        paid=buy_ready_farm(page);hud=page.locator('.p1-placement-hud')
        cancel_touch(page,hud,args.out,'390-paid.png')
        no_charge(page,paid);cold(page);no_charge(page,paid)
        resume(page);no_charge(page,paid);page.set_viewport_size({'width':320,'height':390})
        cancel_touch(page,hud,args.out,'320-paid.png');no_charge(page,paid)
        cold(page);no_charge(page,paid);resume(page);no_charge(page,paid)
        cancel=hud.get_by_role('button',name='Cancel',exact=True);cancel.focus();expect(cancel).to_be_focused()
        page.keyboard.press('Enter');expect(hud).to_be_hidden();no_charge(page,paid)
        expect(page.get_by_role('button',name=re.compile('^🏗️ Build$'))).to_be_focused()
        print('390×500 and 320×390 actual nonstarter Wind Farm Cancel touch/keyboard, paid inventory through reload, no duplicate charge: OK',flush=True)
        saved=ctx.storage_state()
        resume(page);no_charge(page,paid);R14.wait_city(page)
        points=R14.aimed_map_points(page);assert points,'Placement must leave a usable visible tile'
        site=points[0];page.touchscreen.tap(site['px'],site['py']);expect(hud).to_be_hidden()
        new=snapshot(page);assert new['resources']==paid['resources'] and new['owned']==paid['owned'] and len(new['placed'])==len(paid['placed'])+1
        assert any(p['id']=='solar' and p['x']==site['x'] and p['y']==site['y'] for p in new['placed'])
        cold(page);assert snapshot(page)['placed']==new['placed']
        snap(page,args.out,'320-placed-cold.png')
        print('320×390 actual paid inventory resumes, valid map touch places once, reload retains same wind farm/wallet: OK',flush=True)
    with browser.new_context(viewport={'width':1280,'height':800},storage_state=saved,reduced_motion='reduce',service_workers='block') as desk:
        page=desk.new_page();page.goto(args.url,wait_until='domcontentloaded');R14.wait_city(page);close_manager(page)
        no_charge(page,paid);resume(page);cancel_touch(page,page.locator('.p1-placement-hud'),args.out,'desktop-paid.png',mouse=True);no_charge(page,paid)
        print('1280×800 desktop genuine paid save Cancel mouse and inventory: OK',flush=True)

if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('--url',required=True);cli.add_argument('--chromium-path');cli.add_argument('--canvas-runtime',action='store_true');cli.add_argument('--out',type=Path);args=cli.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        launch=['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(executable_path=args.chromium_path,args=launch)
        main(browser,args);browser.close()
