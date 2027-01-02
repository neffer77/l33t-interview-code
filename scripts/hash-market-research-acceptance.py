#!/usr/bin/env python3
"""Actual earned city research, direct Hash Market gate review and cold save."""
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
spec=importlib.util.spec_from_file_location('paid',Path(__file__).with_name('nonstarter-placement-acceptance.py'))
paid=importlib.util.module_from_spec(spec);spec.loader.exec_module(paid)
R14=paid.R14

def snapshot(p):
    return p.evaluate("""()=>({research:state.research,tech:[...state.tech],resources:Codeopolis.ConceptResources.balances(state),
        owned:[...state.buildings],placed:Codeopolis.game.world.placedBuildings().map(b=>[b.id,b.x,b.y]),
        lifetime:{...state.learningResources.earned},solved:[...state.solved],xp:state.xp,current:state.current,drafts:state.attempts,
        tool:Codeopolis.game.world.world.tool,history:state.codingRewards.history,
        expected:Codeopolis.TechnologyTree.TECHS.filter(t=>state.tech.includes(t.id)).length,
        indexed:Codeopolis.TechnologyTree.status(state,'indexed_data')})""")
def unchanged(before,after):
    for k in ('research','tech','resources','owned','placed','lifetime','solved','xp','current','drafts','tool','history'):
        assert before[k]==after[k],(k,before,after)
def touch(p,b):
    b.scroll_into_view_if_needed(timeout=8000)
    expect(b).to_be_visible(timeout=8000)
    hit=b.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      viewport:r.top>=0&&r.bottom<=innerHeight,owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}}""")
    assert min(hit['w'],hit['h'])>=44 and hit['viewport'] and hit['owned'],hit
    if p.viewport_size['width']>=900:p.mouse.click(hit['x'],hit['y'])
    else:p.touchscreen.tap(hit['x'],hit['y'])
def open_market(p):
    paid.close_manager(p)
    build=p.locator('#p1BuildFab');expect(build).to_be_visible()
    if p.viewport_size['width']>=900:build.click()
    else:build.tap()
    card=p.locator('#p1BuildingCatalog:not(.hidden) article:has([data-build-id="market"])')
    expect(card).to_be_visible()
    return card
def market_clarity(p,card,label,returned=False):
    # Read exact authoritative model, not the screen's own helper.
    model=p.evaluate("""()=>{const C=Codeopolis,w=C.game.world,b=C.BuildingRegistry.status(w,state,'market'),
      t=C.TechnologyTree.status(state,'indexed_data'),g=b.resourceGate;
      return {locked:!!b.locked,owned:b.owned,affordable:b.affordable,gate:g.gate,earned:g.earned,district:g.districtLevel,
        lifetime:{...state.learningResources.earned},indexed:t,
        city:cityResearchPath('maps').at(-1),cost:b.economyCost};}""")
    expect(card.locator('.p1-catalog-name')).to_contain_text('Hash Market')
    expect(card.locator('[data-catalog-frame="bld-market-1"]')).to_have_count(1)
    build=card.locator('[data-build-id="market"]')
    review=card.get_by_role('button',name='Review Indexed Data',exact=True)
    status='Locked' if model['locked'] else 'Need supplies' if not model['owned'] and not model['affordable'] else ''
    action=f"Place owned ×{model['owned']}" if model['owned'] else 'Build'
    expect(build).to_have_text(action+(f' · {status}' if status else ''))
    if status:expect(build).to_be_disabled()
    else:expect(build).to_be_enabled()
    expect(review).to_be_enabled()
    if returned:
        expect(build).to_be_in_viewport(ratio=1)
        expect(review).to_be_in_viewport(ratio=1)
        # Both actual adjacent controls remain visible, owned and >=44px,
        # not hidden below the new progress detail on the shortest phone.
        geometry=card.locator('.p1-market-actions').evaluate("""row=>{
          const grid=row.closest('.p1-catalog-grid').getBoundingClientRect();
          return [...row.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {
            w:r.width,h:r.height,inside:r.top>=grid.top&&r.bottom<=grid.bottom,
            owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}})}""")
        assert len(geometry)==2 and all(g['owned'] and g['inside'] and min(g['w'],g['h'])>=44 for g in geometry),geometry
    # The screenshot uses two different measurements of Trade. Require the
    # actual wallet and separate lifetime totals, not a shared 24 denominator.
    indexed=model['indexed']
    wallet=next(r for r in indexed['requirements'] if r['type']=='resource')
    assert wallet['id']=='trade' and wallet['need']==24
    wallet_text=(f"Trade in wallet: {wallet['have']} · Indexed Data already researched" if indexed['unlocked'] else
        f"Trade in wallet for Indexed Data: {wallet['have']} / {wallet['need']}"+(f" · {wallet['need']-wallet['have']} more needed in wallet" if not wallet['met'] else ''))
    expect(card.locator('[data-market-wallet-trade]')).to_have_text(wallet_text)
    expect(card.locator('[data-market-wallet-trade]')).to_have_attribute('data-met',str(indexed['unlocked'] or wallet['met']).lower())
    gate=model['gate'];assert gate['resourceId']=='trade' and gate['minEarned']==24
    def lifetime(id,have,need):
        name='Trade' if id=='trade' else 'Materials'
        node=card.locator(f'[data-market-lifetime="{id}"]')
        expect(node).to_have_text(f'Lifetime {name} earned: {have} / {need}'+(f' · {need-have} more to earn' if have<need else ''))
        expect(node).to_have_attribute('data-met',str(have>=need).lower())
    lifetime('trade',model['earned'],gate['minEarned'])
    lifetime('materials',model['lifetime']['materials'],gate['support']['materials'])
    expect(card.locator('[data-market-lifetime="district"]')).to_have_text(f"Trade district level: {model['district']} / {gate['minDistrictLevel']}")
    expect(card.locator('[data-market-research]')).to_contain_text('Spending does not reduce lifetime earned.')
    if not indexed['unlocked']:
        for req in indexed['requirements']:
            if req['type']=='resource':continue
            key=req['id'] if req['type']=='tech' else req['type']
            expect(card.locator(f'[data-market-indexed-requirement="{key}"]')).to_have_attribute('data-met',str(req['met']).lower())
    # A real tap on the disabled construction action neither buys, unlocks,
    # chooses a plot nor starts a coding mission; Review stays separate.
    if status:
        before=snapshot(p)
        p.evaluate("""()=>{window.__blockedMarketSpends=[];window.__blockedMarketCleanup=Codeopolis.events.on('economy:spent',e=>window.__blockedMarketSpends.push(e))}""")
        try:
            touch(p,build)
            unchanged(before,snapshot(p))
            assert p.evaluate('()=>window.__blockedMarketSpends.length')==0
        finally:p.evaluate('()=>window.__blockedMarketCleanup?.()')
    print('Actual Hash Market distinct paid Build, wallet/lifetime gates and no blocked action',label,model,flush=True)


def proof(p,card,args,label,purchase=False):
    market_clarity(p,card,label+' before review')
    before=snapshot(p)
    expect(card.locator('[data-market-research]')).to_contain_text('Hash Infrastructure')
    expect(card.locator('[data-market-research]')).to_contain_text('Indexed Data')
    touch(p,card.get_by_role('button',name='Review Indexed Data',exact=True))
    modal=p.locator('#cityTechnologyDialog[open]')
    expect(modal).to_be_visible()
    expect(modal.locator('[data-tech-count]')).to_contain_text(f"{before['expected']}/12")
    indexed=modal.locator('[data-tech-node="indexed_data"]');expect(indexed).to_be_visible()
    assert indexed.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
    expect(indexed).to_contain_text('Foundational Engineering')
    expect(indexed).to_contain_text('24 Trade')
    expect(indexed).to_contain_text('available in wallet')
    expect(modal).to_contain_text('Lifetime earned Trade is a different unlock milestone')
    expect(indexed).to_contain_text('Age 2')
    expect(indexed).to_contain_text('2 concepts')
    unchanged(before,snapshot(p))
    if args.out:p.screenshot(path=args.out/f'{label}-tech.png')
    cost=indexed.get_by_text(re.compile(r'24 Trade · .* available'))
    cost.scroll_into_view_if_needed()
    expect(cost).to_be_in_viewport()
    expect(modal.get_by_role('button',name='Back to Hash Market',exact=True)).to_be_in_viewport()

    if purchase:
        for id,cost in [('arrays',40),('maps',70)]:
            row=modal.locator(f'[data-city-research="{id}"]')
            expect(row).to_be_visible()
            old=snapshot(p)
            touch(p,row.get_by_role('button',name='Research',exact=True))
            expect(row).to_contain_text('Researched')
            now=snapshot(p)
            assert now['research']==old['research']-cost and now['tech']==old['tech']+[id],(old,now)
            assert now['resources']==old['resources'] and now['lifetime']==old['lifetime'] and now['owned']==old['owned'] and now['placed']==old['placed']
        expect(modal.locator('[data-tech-count]')).to_contain_text(f"{before['expected']}/12")
    current=snapshot(p)
    # Confirm the actual remaining gate; don't fabricate mastery or age.
    if not current['indexed']['researchable'] and not current['indexed']['unlocked']:
        expect(indexed).to_contain_text('Locked')
        expect(indexed.locator('[data-research-tech="indexed_data"]')).to_have_count(0)
    touch(p,modal.get_by_role('button',name='Back to Hash Market',exact=True))
    expect(modal).to_have_count(0)
    expect(card).to_have_attribute('data-review-card','market')
    expect(card.locator('.p1-building-title')).to_be_focused()
    review=card.get_by_role('button',name='Review Indexed Data',exact=True)
    expect(review).to_be_in_viewport(ratio=1)
    geometry=review.evaluate('''b=>{const r=b.getBoundingClientRect(),grid=b.closest('.p1-catalog-grid').getBoundingClientRect();
      return {w:r.width,h:r.height,top:r.top,bottom:r.bottom,gridTop:grid.top,gridBottom:grid.bottom,
      owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}}''')
    assert min(geometry['w'],geometry['h'])>=44 and geometry['owned'] and geometry['top']>=geometry['gridTop'] and geometry['bottom']<=geometry['gridBottom'],geometry
    market_clarity(p,card,label+' after review',returned=True)
    print('Hash Market return primary Review, nine physical hit points and full grid containment:',label,geometry,flush=True)
    unchanged(current,snapshot(p))
    if args.out:p.screenshot(path=args.out/f'{label}-market.png')
    price=card.locator('[data-catalog-cost]')
    exact=p.evaluate("""()=>{const C=Codeopolis,s=C.BuildingRegistry.status(C.game.world,state,'market'),c=s.economyCost;
      return s.owned?'Already paid · No second payment':[c.money+' Coins',...Object.entries(c.resources).map(([id,n])=>n+' '+C.ConceptResources.RESOURCE_DEFS[id].name)].join(' · ')}""")
    expect(price).to_have_text(exact)
    price.scroll_into_view_if_needed()
    expect(price).to_be_in_viewport(ratio=1)
    assert price.evaluate('n=>parseFloat(getComputedStyle(n).fontSize)>=14&&n.scrollWidth<=n.clientWidth+1')
    close=p.locator('#p1BuildingCatalog .p1-catalog-close')
    expect(close).to_be_in_viewport(ratio=1)
    assert close.evaluate('b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
    if args.out:p.screenshot(path=args.out/f'{label}-market-price.png')
    unchanged(current,snapshot(p))
    return card,current

def main(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
        p=ctx.new_page();paid.move.build_actual_park(p,args.url)
        # A real timed mock funds the legacy research, exactly as the Wind Farm route.
        for _ in range(3):
            if snapshot(p)['research']>=110:break
            paid.earn_research(p)
        assert snapshot(p)['research']>=110
        paid.tab(p,'city');R14.wait_city(p)
        card=open_market(p)
        card,earned=proof(p,card,args,'390',purchase=True)
        expect(card.locator('[data-market-research]')).to_contain_text('Hash Infrastructure')
        expect(card.locator('[data-market-research]')).to_contain_text('Researched')
        if not earned['indexed']['unlocked']:expect(card.locator('[data-build-id="market"]')).to_be_disabled()
        print('390×500 real Hash Market review, separate ordinary purchases, honest concept count and return without buying building: OK',flush=True)
        # Catalog close, cold save and tiny phone.
        p.locator('#p1BuildingCatalog .p1-catalog-close').tap()
        p.set_viewport_size({'width':320,'height':390});paid.cold(p)
        unchanged(earned,snapshot(p));card=open_market(p)
        card,current=proof(p,card,args,'320')
        action=card.get_by_role('button',name='Review Indexed Data',exact=True);action.scroll_into_view_if_needed();action.focus()
        p.keyboard.press('Enter');dialog=p.locator('#cityTechnologyDialog[open]');expect(dialog).to_be_visible()
        p.keyboard.press('Escape');expect(dialog).to_have_count(0)
        expect(card.locator('.p1-building-title')).to_be_focused();unchanged(current,snapshot(p))
        # The persistent generic Earn supplies action remains a distinct way
        # to choose a real job; browsing never starts a problem, purchases a
        # Market, or claims it funded research. No building→problem binding.
        touch(p,p.locator('#p1BuildingCatalog [data-catalog-jobs]'))
        jobs=p.locator('#r13CityJobs.show');expect(jobs).to_be_visible()
        expect(jobs.get_by_role('heading',name=re.compile('City jobs'))).to_be_visible()
        unchanged(current,snapshot(p))
        touch(p,jobs.get_by_role('button',name='Done',exact=True));expect(jobs).not_to_be_visible()
        unchanged(current,snapshot(p));card=open_market(p)
        print('320×390 actual generic Earn supplies browses City jobs without choosing a mission or spending',flush=True)
        # Standalone button must work with More expanded, no information rail.
        p.locator('#p1BuildingCatalog .p1-catalog-close').tap()
        more=p.locator('.hud-dock-more')
        if more.get_attribute('aria-expanded')!='true':more.tap()
        fab=p.locator('[data-tech-toggle]');touch(p,fab);expect(dialog).to_be_visible()
        expect(dialog.locator('[data-tech-count]')).to_contain_text(f"{current['expected']}/12")
        touch(p,dialog.get_by_role('button',name='Close',exact=True));expect(dialog).to_have_count(0)
        unchanged(current,snapshot(p))
        print('320×390 genuine cold save, direct and dock Tech, physical touch/keyboard, Back and Escape preserve research/ownership: OK',flush=True)
        storage=ctx.storage_state()
    with browser.new_context(viewport={'width':1280,'height':800},is_mobile=False,reduced_motion='reduce',service_workers='block',storage_state=storage) as ctx:
        p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');R14.wait_city(p)
        card=open_market(p);_,current=proof(p,card,args,'desktop')
        unchanged(earned,current)
        print('1280×800 desktop genuine earned save opens the same research and returns: OK',flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',required=True);parser.add_argument('--out',type=Path)
    parser.add_argument('--chromium-path');parser.add_argument('--canvas-runtime',action='store_true')
    args=parser.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        launch={'executable_path':args.chromium_path} if args.chromium_path else {}
        launch['args']=['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(**launch)
        main(browser,args)
        browser.close()
