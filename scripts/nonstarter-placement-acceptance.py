#!/usr/bin/env python3
"""Real earned nonstarter purchase, cancellation, paid inventory and reload."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright, TimeoutError as PlaywrightTimeout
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

# Keep the original trusted event through nested programmatic click
# dispatch (inspectIssue closes the expanded tools dock synchronously).
RECIPE_TOUCH_TRACE = r"""selector=>{const C=Codeopolis,w=C.game.world,read=()=>JSON.parse(JSON.stringify({
  money:state.money,resources:C.ConceptResources.balances(state),solved:state.solved,drafts:state.attempts,
  owned:state.buildings,current:state.current,placed:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt])}));
  let original=null;const trace=window.__recipeTouch={nested:[]};
  const capture=e=>{if(!original&&e.isTrusted&&e.target.closest(selector)){original=e;trace.trusted=true;trace.before=read()}};
  const bubble=e=>{if(!original||trace.after)return;
    if(e===original)trace.after=read();
    else trace.nested.push({trusted:e.isTrusted,target:String(e.target.className||e.target.id||'').slice(0,100)});
  };
  document.addEventListener('click',capture,true);document.addEventListener('click',bubble);
  window.__recipeTouchCleanup=()=>{document.removeEventListener('click',capture,true);document.removeEventListener('click',bubble)};
}"""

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
    # Read the exact named paid quote before committing. It is not a second
    # sticker price or an icon legend. The same actual ledger is checked below.
    name_cost=page.evaluate("""cost=>[cost.money+' Coins',...Object.entries(cost.resources).map(([k,v])=>v+' '+Codeopolis.ConceptResources.RESOURCE_DEFS[k].name)].join(' · ')""",cost)
    expect(wind.locator('[data-catalog-cost]')).to_have_text(name_cost)
    expect(wind.locator('[data-catalog-missing]')).to_have_count(0)
    # Browse the ordinary Ready filter, not the research-return shortcut.
    catalog.locator('[data-catalog-filter="ready"]').tap()
    action=wind.locator('[data-build-id="solar"]')
    action.scroll_into_view_if_needed()
    original=return_origin(page,action)
    assert original['filter']=='ready' and original['scroll']>0,original
    assert action.evaluate("""b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
    before=snapshot(page);action.tap()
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
    expect(page.locator('.city-placement-cue')).to_have_count(0)
    assert hit['clear'] and hit['inside'] and min(hit['w'],hit['h'])>=44,hit

def return_origin(page,action):
    return action.evaluate("""b=>{const r=b.getBoundingClientRect(),g=b.closest('.p1-catalog-grid'),gr=g.getBoundingClientRect();
      return {filter:document.querySelector('[data-catalog-filter][aria-pressed="true"]')?.dataset.catalogFilter,
        scroll:g.scrollTop,offset:r.top-gr.top,height:r.height,visible:r.top>=gr.top-1&&r.bottom<=gr.bottom+1};
    }""")

def check_return(page,paid,*,after_cold=False):
    build=page.get_by_role('button',name=re.compile('^🏗️ Build$'));expect(build).to_be_visible()
    if not after_cold:
        # No automatic catalog open or stale placement target on Cancel.
        expect(page.locator('#p1BuildingCatalog')).to_be_hidden()
        assert snapshot(page)['tool']['mode']=='inspect'
        expect(page.locator('#p1ConstructionToast')).to_contain_text('Open Build to return to its card')
    def view():
        return page.evaluate("""()=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
          return {selection:C.game.world.world.selected,tool:C.game.world.world.tool,camera:[cam.scrollX,cam.scrollY,cam.zoom],
            current:state.current,xp:state.xp,solves:state.codingRewards?.solves||0,history:state.codingRewards?.history||[]};}""")
    before=view()
    build.tap()
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    action=catalog.locator('[data-build-id="solar"]')
    expect(action).to_contain_text('Place owned')
    if after_cold:
        # Navigation-only bookmark is intentionally not saved; entitlement is.
        expect(catalog.locator('[data-catalog-filter="all"]')).to_have_attribute('aria-pressed','true')
        expect(catalog.get_by_role('button',name='Close building catalog')).to_be_focused()
    else:
        expect(catalog.locator('[data-catalog-filter="ready"]')).to_have_attribute('aria-pressed','true')
        expect(action).to_be_focused()
        proof=action.evaluate("""b=>{const r=b.getBoundingClientRect(),g=b.closest('.p1-catalog-grid'),gr=g.getBoundingClientRect();
          const points=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)));
          return {w:r.width,h:r.height,scroll:g.scrollTop,visible:r.top>=gr.top-1&&r.bottom<=gr.bottom+1,
            owned:points.every(v=>b.contains(v)),focused:document.activeElement===b,
            animation:getComputedStyle(b.closest('.p1-catalog')).animationName,
            reduced:Codeopolis.CityPayoff.reducedMotion()};}""")
        assert proof['visible'] and proof['owned'] and proof['focused'] and min(proof['w'],proof['h'])>=44 and proof['scroll']>0,proof
        if proof['reduced']:assert proof['animation']=='none',proof
        expect(page.locator('#p1ConstructionToast')).not_to_be_visible()
        print('Exact paid card return with live filter, visible focused action and all nine owned hit points',page.viewport_size,proof,flush=True)
    assert view()==before,'Opening a returned paid card must not change camera, selection, job or reward state'
    no_charge(page,paid)
    return catalog,action

def choose_ready_and_place(page,paid):
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    if not catalog.is_visible():page.get_by_role('button',name=re.compile('^🏗️ Build$')).tap()
    catalog.locator('[data-catalog-filter="ready"]').tap()
    action=catalog.locator('[data-build-id="solar"]');expect(action).to_be_enabled()
    action.scroll_into_view_if_needed();origin=return_origin(page,action)
    assert origin['filter']=='ready' and origin['scroll']>0,origin
    action.tap();expect(page.locator('.p1-placement-hud')).to_contain_text('Place Wind Farm')
    no_charge(page,paid)

def resume(page):
    build=page.get_by_role('button',name=re.compile('^🏗️ Build$'))
    expect(build).to_be_visible()
    if page.viewport_size['width']>=900:build.click()
    else:build.tap()
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    action=catalog.locator('[data-build-id="solar"]')
    expect(action).to_contain_text('Place owned')
    expect(action.locator('..').locator('[data-catalog-cost]')).to_have_text('Already paid · No second payment')
    expect(action.locator('..').locator('[data-catalog-missing]')).to_have_count(0)
    if page.viewport_size['width']>=900:action.click()
    else:action.tap()
    expect(page.locator('.p1-placement-hud')).to_contain_text('Place Wind Farm')

def cold(page):
    page.reload(wait_until='domcontentloaded');R14.wait_city(page)
    if page.viewport_size['width']<900:
        shell=page.locator('#codeopolisIonicShell')
        if shell.get_attribute('data-view')!='city':tab(page,'city')
    close_manager(page)

def observe_inventory_payoff(page):
    # Observe actual canvas press, committed receipt, and City presentation.
    # Do not modify camera, inventory, construction, or the selected target.
    page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,p=C.phaserCity,s=p.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
      const snap=()=>({camera:[cam.scrollX,cam.scrollY,cam.zoom],selected:w.world.selected,view:C.ManualConstructionLoop.currentView(),
        manager:p.manager.isOpen(),solves:state.codingRewards?.solves||0,xp:state.xp,solved:[...state.solved],owned:[...state.buildings],resources:C.ConceptResources.balances(state)});
      const trace=window.__inventoryPayoff={pressed:null,receipts:[],played:[],debits:[],close:[]};
      document.addEventListener('pointerdown',e=>{
        if(e.target===p.game.canvas)trace.pressed={...snap(),trusted:e.isTrusted,type:e.pointerType};
        if(e.target.closest?.('.p1-manager-close'))trace.close.push({trusted:e.isTrusted,type:e.pointerType,active:!!document.querySelector('.city-placement-cue')});
      },true);
      C.events.on('placement:confirmed',e=>trace.receipts.push({...e,snap:snap()}));
      C.events.on('city-payoff:played',e=>{if(e.presentation==='inventory-placement')trace.played.push({...e,snap:snap()})});
      C.events.on('economy:spent',e=>trace.debits.push({...e}));
    }""")


def check_inventory_payoff(page,site,out,mode):
    cue=page.locator('.city-placement-cue')
    expect(cue).to_be_visible(timeout=8000)
    # The cue must be the committed plot, not the preview or a background
    # growth event; it may use the existing title lane on a short phone.
    proof=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),s=C.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main,
      node=document.querySelector('.city-placement-cue'),r=node.getBoundingClientRect(),cs=getComputedStyle(node),
      points=[.08,.5,.92].flatMap(a=>[.08,.5,.92].map(b=>document.elementFromPoint(r.left+r.width*a,r.top+r.height*b))),
      header=node.closest('ion-header'),home=header?.querySelector('[data-codeopolis-home]'),more=header?.querySelector('#codeopolisMoreButton'),
      a=home?.getBoundingClientRect(),b=more?.getBoundingClientRect(),hr=header?.getBoundingClientRect(),
      own=(el,box)=>!!el&&!!box&&el.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)),
      interactive='button,ion-button,ion-buttons,a,input,select,textarea,[role="button"],[data-codeopolis-home]';
      return {id:t.buildingId,placedAt:t.placedAt,status:t.constructionStatus,job:w.constructionJobAt(p.x,p.y),
        dataset:[node.dataset.buildingId,Number(node.dataset.x),Number(node.dataset.y),Number(node.dataset.placedAt),node.dataset.constructionStatus],
        text:node.textContent,aria:node.getAttribute('aria-label'),role:node.getAttribute('role'),pointer:cs.pointerEvents,
        readable:r.width>0&&r.height>0&&cs.visibility==='visible'&&cs.clipPath==='none'&&Number(cs.opacity)>0&&node.scrollWidth<=node.clientWidth+1&&node.scrollHeight<=node.clientHeight+1,
        inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,placement:node.dataset.placement,motion:node.dataset.motion,
        allMap:points.every(v=>v===C.phaserCity.game.canvas),headerProof:header?{allHeader:points.every(v=>!!v&&header.contains(v)&&!v.closest(interactive)),inLane:r.left>=a.right+5&&r.right<=b.left-5&&r.top>=hr.top&&r.bottom<=hr.bottom,homeOwn:own(home,a),moreOwn:own(more,b),title:header.querySelector('#codeopolisIonicTitle')?.textContent?.trim()}:null,
        camera:[cam.scrollX,cam.scrollY,cam.zoom],pan:cam.panEffect.isRunning,manager:C.phaserCity.manager.isOpen(),selected:w.world.selected,
        duplicateToast:document.querySelector('#p1ConstructionToast.show')?.textContent||null,trace:window.__inventoryPayoff};
    }""",site)
    trace=proof['trace'];target=[proof['id'],site['x'],site['y'],proof['placedAt']]
    assert proof['id']=='solar' and proof['status'] in ('active','queued') and proof['job']['enqueuedAt']==proof['placedAt'],proof
    assert proof['dataset']==target+[proof['status']],proof
    assert proof['text']==('✓ Wind Farm queued' if proof['status']=='queued' else '✓ Wind Farm placed'),proof
    assert ('Queued for a builder.' if proof['status']=='queued' else 'Construction started.') in proof['aria'],proof
    assert proof['role']=='status' and proof['pointer']=='none' and proof['readable'] and proof['inside'],proof
    if proof['placement'] in ('plot','status'):assert proof['allMap'],proof
    else:
        assert proof['placement']=='status-header' and proof['headerProof']=={'allHeader':True,'inLane':True,'homeOwn':True,'moreOwn':True,'title':'City'},proof
    assert proof['motion']==('static' if mode=='reduce' else 'subtle'),proof
    assert trace['pressed']['trusted'] and trace['pressed']['type']=='touch'
    assert len(trace['receipts'])==1 and trace['receipts'][0]['fromInventory'] is True and not trace['receipts'][0]['moved'],trace
    assert [trace['receipts'][0][k] for k in ('id','x','y','placedAt')]==target,trace
    assert len(trace['played'])==1 and [trace['played'][0][k] for k in ('id','x','y','placedAt')]==target,trace
    assert proof['camera']==trace['pressed']['camera']==trace['receipts'][0]['snap']['camera']==trace['played'][0]['snap']['camera'] and not proof['pan'],proof
    assert proof['selected']=={'x':site['x'],'y':site['y']} and proof['manager'] and trace['played'][0]['snap']['view']=='city',proof
    assert not trace['debits'] and not proof['duplicateToast'],proof
    for k in ('solves','xp','solved','owned','resources'):assert trace['pressed'][k]==trace['played'][0]['snap'][k],(k,proof)
    # A real next action remains available immediately, during the cue.
    close=page.locator('#p1BuildingManager').get_by_role('button',name='Close',exact=True)
    hit=close.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      owned:[.08,.5,.92].every(a=>[.08,.5,.92].every(c=>b.contains(document.elementFromPoint(r.left+r.width*a,r.top+r.height*c))))}}""")
    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
    page.touchscreen.tap(hit['x'],hit['y'])
    expect(page.locator('#p1BuildingManager')).not_to_be_visible()
    touches=page.evaluate('()=>window.__inventoryPayoff.close')
    assert touches and touches[-1]=={'trusted':True,'type':'touch','active':True},touches
    snap(page,out,f'placed-receipt-{page.viewport_size["width"]}-{mode}.png')
    print('Exact inventory placement: no second debit or camera move, readable safe cue and trusted Close during it',page.viewport_size,mode,proof,flush=True)


def complete_paid_farm(page,paid,site,out,mode):
    # The actual paid Wind Farm was just placed with a trusted map tap. Keep
    # the real previous neighborhood inspector open using its visible action.
    close_manager(page)
    page.get_by_role('button',name='Find my last job',exact=True).tap()
    manager=page.locator('#p1BuildingManager')
    expect(manager).to_be_visible()
    expect(manager).to_contain_text('Park route signs checked')
    # Wait for the deliberate find-last-job focus (not construction feedback)
    # to finish, then record the actual player-selected plot and manual camera.
    page.wait_for_function("""()=>{const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      return !s.cameras.main.panEffect.isRunning&&!s.cameras.main.zoomEffect.isRunning}""")
    page.wait_for_timeout(500)
    target=page.evaluate("""({x,y})=>{
      const C=Codeopolis,w=C.game.world,t=w.tile(x,y),job=w.constructionJobAt(x,y);
      if(!job||t?.buildingId!=='solar')return null;
      return {id:'solar',x,y,placedAt:t.placedAt,duration:job.durationMs};
    }""",site)
    assert target,'real farm construction must still be active'
    before=page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
      const rect=n=>{const r=n?.getBoundingClientRect();return r?[r.left,r.top,r.width,r.height]:null};
      const geometry=()=>({canvas:rect(C.phaserCity.game.canvas),header:rect(document.querySelector('#codeopolisIonicShell > ion-header')),
        home:rect(document.querySelector('[data-codeopolis-home]')),more:rect(document.querySelector('#codeopolisMoreButton'))});
      const snap=()=>({camera:[cam.scrollX,cam.scrollY,cam.zoom],selected:{...w.world.selected},
        geometry:geometry(),manager:C.phaserCity.manager.isOpen(),solves:C.game.state.codingRewards?.solves||0,xp:C.game.state.xp,
        solved:[...C.game.state.solved],owned:[...C.game.state.buildings]});
      window.__ordinaryCompletionGeometry=geometry;
      const trace=window.__ordinaryCompletion={base:snap(),played:[],completed:[],touches:[]};
      C.events.on('world:construction-complete',e=>trace.completed.push({...e,at:performance.now()}));
      C.events.on('city-payoff:played',e=>{if(e.presentation==='ordinary-completion')trace.played.push({...e,snap:snap(),at:performance.now()})});
      document.addEventListener('pointerdown',e=>{
        if(e.target.closest?.('ion-tab-button[data-tab="challenge"]')||e.composedPath().some(n=>n?.dataset?.tab==='challenge'))
          trace.touches.push({trusted:e.isTrusted,type:e.pointerType,active:!!document.querySelector('.city-completion-cue'),at:performance.now()});
      },true);
      return trace.base;
    }""")
    shown=page.wait_for_function("""p=>{
      const e=window.__ordinaryCompletion.played.find(e=>e.id===p.id&&e.x===p.x&&e.y===p.y&&e.placedAt===p.placedAt),
        node=document.querySelector('.city-completion-cue'),tab=document.querySelector('ion-tab-button[data-tab="challenge"]');
      if(!e||!node||!tab)return null;
      const r=node.getBoundingClientRect(),tr=tab.getBoundingClientRect(),cs=getComputedStyle(node);
      const points=[.08,.5,.92].flatMap(a=>[.08,.5,.92].map(b=>document.elementFromPoint(r.left+r.width*a,r.top+r.height*b)));
      const canvas=Codeopolis.phaserCity.game.canvas,allMap=points.every(v=>v===canvas);
      const cam=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
      const header=node.closest('ion-header'),title=header?.querySelector('#codeopolisIonicTitle'),
        home=header?.querySelector('[data-codeopolis-home]'),more=header?.querySelector('#codeopolisMoreButton'),
        hr=header?.getBoundingClientRect(),a=home?.getBoundingClientRect(),b=more?.getBoundingClientRect();
      const centerOwn=(el,box)=>{const hit=box&&document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);return !!el&&!!hit&&el.contains(hit)};
      const interactive='button,ion-button,ion-buttons,a,input,select,textarea,[role="button"],[data-codeopolis-home]';
      const headerProof=header?{allHeader:points.every(v=>v&&header.contains(v)&&!v.closest(interactive)),
        inLane:!!a&&!!b&&r.left>=a.right+5&&r.right<=b.left-5&&r.top>=hr.top&&r.bottom<=hr.bottom,
        title:title?.textContent?.trim(),titleOpacity:title&&getComputedStyle(title).opacity,
        homeOwn:centerOwn(home,a),moreOwn:centerOwn(more,b)}:null;
      return {e,currentGeometry:window.__ordinaryCompletionGeometry(),headerProof,
        readable:r.width>0&&r.height>0&&cs.visibility==='visible'&&cs.clipPath==='none'&&Number(cs.opacity)>0
          &&node.scrollWidth<=node.clientWidth+1&&node.scrollHeight<=node.clientHeight+1,
        cueRect:[r.left,r.top,r.width,r.height],hits:points.map(v=>v?.tagName+'#'+(v?.id||'')),
        currentCamera:[cam.scrollX,cam.scrollY,cam.zoom],currentInspector:Codeopolis.phaserCity.manager.isOpen(),text:node.textContent,pointer:cs.pointerEvents,role:node.getAttribute('role'),placement:node.dataset.placement,
        motion:node.dataset.motion,attributes:[node.dataset.buildingId,Number(node.dataset.x),Number(node.dataset.y),Number(node.dataset.placedAt)],
        allMap,inside:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,
        tab:{px:tr.left+tr.width/2,py:tr.top+tr.height/2}};
    }""",arg=target,polling=50,timeout=target['duration']+8000).json_value()
    # The next trusted touch occurs *during* the actual cue, not once it expires.
    page.touchscreen.tap(shown['tab']['px'],shown['tab']['py'])
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','challenge')
    trace=page.evaluate('()=>window.__ordinaryCompletion')
    assert len([e for e in trace['completed'] if [e['id'],e['x'],e['y'],e['placedAt']]==[target[k] for k in ('id','x','y','placedAt')]])==1,trace
    assert len([e for e in trace['played'] if e['placedAt']==target['placedAt']])==1,trace
    assert shown['attributes']==[target[k] for k in ('id','x','y','placedAt')],shown
    assert shown['role']=='status' and shown['pointer']=='none' and 'Wind Farm complete' in shown['text'],shown
    print('Actual completion surface measurement:',shown,flush=True)
    assert shown['inside'] and shown['readable'],shown
    if shown['placement'] in ('plot','status'):
        assert shown['allMap'],shown
    else:
        # The actual short-phone map can be entirely occupied. The only
        # alternative is the measured noninteractive title gap, with all nine
        # points owned by header, normal title DOM intact, and both native
        # header controls still owning their original center hit.
        assert shown['placement']=='status-header',shown
        assert shown['headerProof']=={'allHeader':True,'inLane':True,'title':'City','titleOpacity':'0','homeOwn':True,'moreOwn':True},shown
    assert shown['motion']==('static' if mode=='reduce' else 'subtle'),shown
    assert shown['e']['snap']==before,(shown,before)
    assert shown['currentCamera']==before['camera'] and shown['currentInspector'] is True and shown['currentGeometry']==before['geometry'],(shown,before)
    assert trace['touches'] and trace['touches'][-1]['trusted'] and trace['touches'][-1]['type']=='touch' and trace['touches'][-1]['active'],trace
    expect(page.locator('.city-completion-cue')).to_have_count(0,timeout=4000)
    expect(page.locator('.city-completion-header-active')).to_have_count(0)
    expect(page.locator('#codeopolisIonicTitle')).to_have_text('Code')
    # A cold reopen keeps the exact complete farm and never replays its status.
    tab(page,'city');cold(page)
    actual=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y);
      return {id:t?.buildingId,placedAt:t?.placedAt,status:t?.constructionStatus,job:w.constructionJobAt(p.x,p.y),
        solves:C.game.state.codingRewards?.solves||0,xp:C.game.state.xp,solved:[...C.game.state.solved],owned:[...C.game.state.buildings]}}""",target)
    assert actual['id']==target['id'] and actual['placedAt']==target['placedAt'] and actual['status']=='complete' and actual['job'] is None,actual
    for key in ('solves','xp','solved','owned'):assert actual[key]==before[key],(key,actual,before)
    expect(page.locator('.city-completion-cue')).to_have_count(0)
    expect(page.locator('.city-completion-header-active')).to_have_count(0)
    expect(page.locator('#codeopolisIonicTitle')).to_have_text('City')
    print(f'Ordinary paid Wind Farm {page.viewport_size} {mode}: actual completed plot {target}, {shown["placement"]}, manual camera/inspector and one trusted immediate next tab, same completed saved instance and no coding credit: OK',flush=True)


def open_crew(page):
    fab=page.locator('#p1ConstructionFab')
    if not fab.is_visible():
        page.locator('.hud-dock-more').tap()
    fab.scroll_into_view_if_needed();expect(fab).to_be_visible()
    fab.tap();panel=page.locator('#p1ConstructionPanel')
    expect(panel).to_be_visible();expect(panel.get_by_role('heading',name='Construction crew')).to_be_visible()
    close=panel.get_by_role('button',name='Close',exact=True)
    hit=close.evaluate("""b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height,
      owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)))),
      inside:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}}""")
    assert hit['owned'] and hit['inside'] and min(hit['w'],hit['h'])>=44,hit
    return panel

def construction_art(page,site,kind,placed_at=None):
    page.wait_for_function("""v=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),r=s.buildingRefs.get(v.site.x+','+v.site.y);
      return r&&(v.kind==='complete'?r.stage==='complete'&&!r.constructionMarker:r.constructionMark?.kind===v.kind&&r.constructionMarker?.active);}""",
      arg={'site':site,'kind':kind},timeout=5000)
    page.wait_for_function('()=>!!Codeopolis.game.world.buildingOperationStatus',timeout=10000)
    proof=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),t=w.tile(p.x,p.y),
      r=s.buildingRefs.get(p.x+','+p.y),m=r.constructionMark,g=r.constructionMarker,j=w.constructionJobAt(p.x,p.y);
      return {id:t.buildingId,at:t.placedAt,status:t.constructionStatus,job:j?.status||null,stage:r.stage,frame:r.image.frame.name,
        texture:r.image.texture.key,alpha:r.image.alpha,visible:r.image.visible,mark:m?{kind:m.kind,bucket:m.bucket,points:m.points}:null,
        actual:s.tilePolygon(p.x,p.y),markerActive:!!g?.active,markerPainted:!!g&&s.children.exists(g)&&g.visible&&g.commandBuffer.length>0,
        tween:!!g&&s.tweens.isTweening(g),dust:!!r.dust,footprint:r.footprint,operation:w.buildingOperationStatus(p.x,p.y)};}""",site)
    assert proof['id']=='solar' and proof['status']==kind and proof['texture']=='city' and proof['visible'] and proof['alpha']==1 and not proof['dust'],proof
    if placed_at is not None:assert proof['at']==placed_at,proof
    op=proof['operation'];assert op['id']=='solar' and op['x']==site['x'] and op['y']==site['y'],proof
    if kind=='complete':
        assert op['operating'] and op['constructionStatus'] is None and op['upkeep']['money']>0,proof
        assert proof['stage']=='complete' and proof['frame']=='bld-solar-1' and not proof['mark'] and not proof['markerActive'],proof
    else:
        assert not op['operating'] and op['constructionStatus']==kind and op['upkeep']=={'money':0,'wear':0} and op['cycles']==0 and op['health']==100 and not op['needsAttention'],proof
        assert proof['job']==kind and proof['mark']['kind']==kind and proof['markerActive'] and proof['markerPainted'] and not proof['tween'],proof
        assert proof['mark']['points']==proof['actual'] and proof['footprint']=={'w':1,'h':1},proof
        if kind=='queued':assert proof['stage']=='queued' and proof['frame']=='prop-timber' and proof['mark']['bucket']==0,proof
        else:assert proof['stage'] in ('foundation','frame','shell') and proof['frame']=='build-'+proof['stage'] and 0<=proof['mark']['bucket']<=11,proof
    return proof

def directory_touch(page,button):
    button.scroll_into_view_if_needed()
    hit=button.evaluate("""b=>{const r=b.getBoundingClientRect(),points=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)));
      return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:points.every(p=>b.contains(p)),owners:points.map(p=>p?.id||p?.className)}}""")
    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
    page.touchscreen.tap(hit['x'],hit['y'])

def open_directory(page,filter_value='all',layout_proof=False):
    fab=page.locator('#cityBuildingsFab')
    if layout_proof:
        more=page.locator('.hud-dock-more')
        if more.get_attribute('aria-expanded')=='true':directory_touch(page,more)
        custom=page.locator('.r12-custom-fab');expect(custom).to_be_visible()
        custom_hit=custom.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}""")
        assert custom_hit['owned'],custom_hit
    if not fab.is_visible():page.locator('.hud-dock-more').tap()
    if layout_proof:
        fab.scroll_into_view_if_needed()
        proof=fab.evaluate("""b=>{const d=b.closest('.hud-dock'),custom=document.querySelector('.r12-custom-fab'),n=+b.dataset.attentionCount,original=b.textContent,scroll=d.scrollTop;
          const inspect=e=>{const r=e.getBoundingClientRect(),points=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)));
            return {text:e.textContent,rect:[r.x,r.y,r.width,r.height],owned:points.every(p=>e.contains(p)),owners:points.map(p=>p?.id||p?.className),readable:e.scrollWidth<=e.clientWidth+1};};
          const compact=inspect(b),other=inspect(custom);let previous;
          try{b.textContent='🏘️ Buildings · '+n+(n===1?' needs help':' need help');d.scrollTop=scroll;previous=inspect(b)}
          finally{b.textContent=original;d.scrollTop=scroll}
          const dr=d.getBoundingClientRect(),cr=custom.getBoundingClientRect();
          return {n,compact,previous,restored:inspect(b),custom:other,clearance:dr.top-cr.bottom,aria:b.getAttribute('aria-label'),scroll:[scroll,d.scrollTop]};}""")
        assert proof['n']>0 and proof['compact']['text']==f'🏘️ Buildings · {proof["n"]}!' and str(proof['n']) in proof['aria'] and 'attention' in proof['aria'],proof
        assert proof['compact']['rect'][2]<proof['previous']['rect'][2] and proof['restored']['owned'] and proof['restored']['readable'] and min(proof['restored']['rect'][2:])>=44,proof
        if page.viewport_size['height']<=550:assert proof['clearance']>=-1,proof
        print('Actual old-wide vs compact Buildings attention at same dock scroll; genuine Customize hit retained:',page.viewport_size,custom_hit,proof,flush=True)
    directory_touch(page,fab)
    panel=page.locator('#cityBuildingsPanel');expect(panel).to_be_visible()
    expect(panel.get_by_role('heading',name='Buildings')).to_be_visible()
    if filter_value is not None and panel.get_by_label('Filter buildings').input_value()!=filter_value:
        panel.get_by_label('Filter buildings').select_option(filter_value)
    return panel

def directory_state(page):
    return page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,cam=C.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
      return {current:state.current,solved:[...state.solved],owned:[...state.buildings],resources:C.ConceptResources.balances(state),
        attempts:{...state.attempts},solves:state.codingRewards?.solves||0,plots:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt]),
        camera:[cam.scrollX,cam.scrollY,cam.zoom],selected:w.world.selected,tool:w.world.tool};}""")

def check_directory_completed(page,lots,out,mode):
    before=directory_state(page);panel=open_directory(page,layout_proof=True)
    assert directory_state(page)==before,'Opening directory must not choose plot or reposition camera'
    expect(panel.locator('.city-buildings-row')).to_have_count(len(before['plots']))
    assert any(p[0] in ('park','house') for p in before['plots']),before
    for p in lots:
        r=panel.locator(f'[data-building-id="solar"][data-x="{p["x"]}"][data-y="{p["y"]}"]')
        expect(r).to_have_attribute('data-placed-at',str(p['placedAt']))
        expect(r).to_have_attribute('data-status','complete');expect(r).to_contain_text('Tier 1')
        expect(r.locator('canvas[data-directory-frame="bld-solar-1"]')).to_have_count(1)
    # Native select is a real filter, not a change to any city model.
    panel.get_by_label('Filter buildings').select_option('type:solar')
    expect(panel.locator('.city-buildings-row')).to_have_count(2)
    panel.get_by_label('Filter buildings').select_option('construction')
    expect(panel.locator('.city-buildings-row')).to_have_count(0)
    expect(panel.locator('.city-buildings-empty')).to_contain_text('No matching')
    panel.get_by_label('Filter buildings').select_option('type:solar')
    directory_touch(page,panel.get_by_role('button',name='Back',exact=True));expect(panel).to_be_hidden()
    assert directory_state(page)==before,'Back must preserve selection and camera'
    cold(page);close_manager(page);before=directory_state(page);panel=open_directory(page)
    target=lots[1];row=panel.get_by_role('button',name=f'Locate Wind Farm at plot {target["x"]}, {target["y"]}',exact=True)
    page.evaluate("""()=>{window.__directoryTouch=null;document.addEventListener('pointerdown',e=>{if(e.target.closest('.city-buildings-row'))window.__directoryTouch={trusted:e.isTrusted,type:e.pointerType};},{capture:true,once:true})}""")
    directory_touch(page,row);expect(panel).to_be_hidden()
    manager=page.locator('#p1BuildingManager');expect(manager).to_be_visible()
    proof=page.evaluate("""()=>({selected:Codeopolis.game.world.world.selected,plot:Codeopolis.phaserCity.manager.selected(),touch:window.__directoryTouch})""")
    assert proof['selected']=={'x':target['x'],'y':target['y']} and proof['plot']['tile']['placedAt']==target['placedAt'] and proof['touch']=={'trusted':True,'type':'touch'},proof
    after=directory_state(page)
    for field in ('current','solved','owned','resources','attempts','solves','plots','tool'):assert after[field]==before[field],(field,before,after)
    directory_touch(page,manager.get_by_role('button',name='Close',exact=True))
    snap(page,out,f'directory-located-{page.viewport_size["width"]}-{mode}.png')
    print('Directory exact cold same-name Wind Farm, filters, real trusted Locate and Back, unchanged wallet/learning/ownership:',page.viewport_size,target,flush=True)

def check_storage_directory_attention(page,lot,kind,out,mode):
    # Existing earned paid producer and disclosed real storage-model fixture.
    # Observe actual synchronous directory click boundaries; passive time
    # cannot be mistaken for an inspection expense.
    page.wait_for_function("""()=>{const C=Codeopolis,w=C.game.world,rows=C.CityBuildingsUI.filter(C.CityBuildingsUI.model(w),'attention'),b=document.querySelector('#cityBuildingsFab');
      return b?.dataset.attentionCount===String(rows.length)&&rows.length>0;}""",timeout=15000)
    page.evaluate("""()=>{const C=Codeopolis,d=C.phaserCity.buildingsDirectory,w=C.game.world,s=C.game.state;
      const read=()=>JSON.stringify([s.money,C.ConceptResources.balances(s),s.buildings,s.solved,s.attempts,s.assemblyEditorSources,s.current,s.codingRewards.history,w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt])]);
      window.__attentionClicks=[];
      for(const key of ['open','locate']){const old=d[key];d[key]=function(...args){const before=read();try{return old.apply(this,args)}finally{window.__attentionClicks.push({key,before,after:read()});d[key]=old}}}
    }""")
    before=directory_state(page);panel=open_directory(page,None)
    expect(panel.get_by_label('Filter buildings')).to_have_value('attention')
    count=page.evaluate("""()=>{const C=Codeopolis,d=C.phaserCity.buildingsDirectory,rows=C.CityBuildingsUI.filter(C.CityBuildingsUI.model(C.game.world),'attention');
      return {actual:rows.map(b=>[b.id,b.x,b.y,b.placedAt]),caption:d.fab.dataset.attentionCount,display:[...d.panel.querySelectorAll('.city-buildings-row')].map(b=>[b.dataset.buildingId,+b.dataset.x,+b.dataset.y,+b.dataset.placedAt])};}""")
    assert int(count['caption'])==len(count['actual']) and count['display']==count['actual'],count
    assert directory_state(page)==before,(before,directory_state(page))
    if kind=='paused':panel.get_by_label('Filter buildings').select_option('all')
    row=panel.get_by_role('button',name=f'Locate Wind Farm at plot {lot["x"]}, {lot["y"]}',exact=True)
    expect(row).to_have_attribute('data-placed-at',str(lot['placedAt']))
    expect(row).to_have_attribute('data-status','complete')
    if kind=='paused':
        expect(row).to_contain_text('Production paused')
        assert 'storage' not in row.get_attribute('data-attention-kinds').split()
    else:
        expect(row).to_contain_text('Only 1 of 2 Infrastructure fits' if kind=='partial' else 'Storage full: Infrastructure')
        assert 'storage' in row.get_attribute('data-attention-kinds').split()
    snap(page,out,f'directory-attention-{kind}-{page.viewport_size["width"]}-{mode}.png')
    page.evaluate("""()=>{window.__attentionNative=null;document.addEventListener('pointerdown',e=>{const b=e.target.closest('.city-buildings-row');if(b)window.__attentionNative={trusted:e.isTrusted,type:e.pointerType,at:+b.dataset.placedAt};},{once:true,capture:true})}""")
    directory_touch(page,row);expect(panel).to_be_hidden()
    manager=page.locator('#p1BuildingManager');expect(manager).to_be_visible()
    assert page.evaluate('()=>window.__attentionNative')=={'trusted':True,'type':'touch','at':lot['placedAt']}
    assert page.evaluate('()=>Codeopolis.phaserCity.manager.selected().tile.placedAt')==lot['placedAt']
    trace=page.evaluate('()=>window.__attentionClicks')
    assert [r['key'] for r in trace]==['open','locate'] and all(r['before']==r['after'] for r in trace),trace
    after=directory_state(page)
    for field in ('current','solved','owned','resources','attempts','solves','plots','tool'):assert after[field]==before[field],(field,before,after)
    directory_touch(page,manager.get_by_role('button',name='Close',exact=True))
    # Explicit All is respected on Back/re-entry; the single native map
    # button never forces the player back into the attention view.
    panel=open_directory(page,'all');directory_touch(page,panel.get_by_role('button',name='Back',exact=True));expect(panel).to_be_hidden()
    panel=open_directory(page,None);expect(panel.get_by_label('Filter buildings')).to_have_value('all')
    directory_touch(page,panel.get_by_role('button',name='Back',exact=True));expect(panel).to_be_hidden()
    print('Actual native directory attention and exact paid storage site, cold/All preserved, unchanged synchronous wallet and learning:',page.viewport_size,kind,count,lot,flush=True)


def check_park_visitor(page,out,mode):
    # Earned Park/House and two real paid, completed Wind Farms came from the
    # previous genuine judge path. Its earlier deterministic farm road/stock
    # fixture is disclosed above. Here native player road edits alone grant
    # Park access; positive population must come from the real running model.
    close_manager(page)
    park=page.evaluate("""()=>{const w=Codeopolis.game.world,b=w.placedBuildings().find(b=>b.id==='park');
      return {id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt}}""")
    def locate_park():
        panel=open_directory(page)
        directory_touch(page,panel.get_by_role('button',name=f'Locate Recovery Park at plot {park["x"]}, {park["y"]}',exact=True))
        close_manager(page)
    locate_park()
    # World tiles are keyed by coordinates. Move/Undo intentionally delete
    # and reinsert anchors, so object enumeration order is not identity.
    # Retain exact placed multiset (including tiers and immutable attributes)
    # and prove uniqueness rather than silently dropping duplicate rows.
    def stable_state():
        snapshot=page.evaluate("""()=>{const w=Codeopolis.game.world;return {solved:state.solved,drafts:state.attempts,owned:state.buildings,current:state.current,
          history:state.codingRewards.history,plots:w.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt,
            level:w.buildingLevel(b.x,b.y),footprint:b.tile.footprint||{w:1,h:1},specialization:b.tile.specialization||null,
            recipePausedAt:b.tile.recipePausedAt||null})).sort((a,b)=>a.y-b.y||a.x-b.x)}}""")
        assert len({(b['x'],b['y']) for b in snapshot['plots']})==len(snapshot['plots']),snapshot['plots']
        return snapshot
    stable=stable_state()
    road=page.locator('#p1RoadFab');directory_touch(page,road)
    hud=page.locator('.p1-road-hud');expect(hud).to_be_visible()
    aim="""p=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.roads.scene,cam=s.cameras.main,canvas=s.game.canvas,r=canvas.getBoundingClientRect(),scale=s.scale,
      at=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
      const a=at(r.left,r.top),b=at(r.right,r.top),d=at(r.left,r.bottom),ax=b.x-a.x,ay=b.y-a.y,bx=d.x-a.x,by=d.y-a.y,det=ax*by-bx*ay;
      if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
      const fp=w.footprintCellsAt(p.x,p.y)?.cells||[p],unique=new Map(fp.flatMap(q=>w.neighbors(q.x,q.y)).map(n=>[n.x+','+n.y,n]));
      const edges=[...unique.values()].filter(n=>w.tile(n.x,n.y)?.road||w.canSetRoad(n.x,n.y,true).ok);
      return edges.map(n=>{const points=[];for(const [dx,dy] of [[0,0],[-.25,0],[.25,0],[0,-.25],[0,.25],[-.25,-.25],[.25,.25]]){
        const v=s.toWorld(n.x+dx,n.y+dy),xx=v.x-a.x,yy=v.y-a.y,
          px=Math.round(r.left+(xx*by-yy*bx)/det*r.width),py=Math.round(r.top+(ax*yy-ay*xx)/det*r.height),
          tile=s.fromWorld(at(px,py).x,at(px,py).y);
        if(tile.x===n.x&&tile.y===n.y&&document.elementFromPoint(px,py)===canvas)points.push({px,py});
      }return {...n,road:!!w.tile(n.x,n.y)?.road,point:points[0]||null};});
    }"""
    def roads():
        return page.evaluate(aim,park)
    # The farm recipe fixture can leave a real House walker eligible.
    # Isolate the original Park-only visual test with genuine visible road
    # erases, not an artificial population/budget. After proving Park, add
    # a real two-cell House walk back with the same city's Park still connected.
    house=page.evaluate("""()=>{const w=Codeopolis.game.world,b=w.placedBuildings().find(b=>b.id==='house');
      return {id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt}}""")
    directory_touch(page,hud.get_by_role('button',name='Done',exact=True))
    def locate_house():
        panel=open_directory(page)
        directory_touch(page,panel.get_by_role('button',name=f'Locate Housing Block at plot {house["x"]}, {house["y"]}',exact=True))
        close_manager(page)
    def inspect_street(kind):
        panel=open_directory(page)
        directory_touch(page,panel.get_by_role('button',name=f'Locate Housing Block at plot {house["x"]}, {house["y"]}',exact=True))
        manager=page.locator('#p1BuildingManager')
        details=manager.get_by_role('button',name='Details',exact=True)
        fixed_rows=lambda:manager.evaluate("""m=>[...m.querySelectorAll(':scope > .p1-manager-job-history,:scope > .p1-manager-next-job,:scope > .p1-upgrade-quote,:scope > .p1-manager-actions')].map(el=>({kind:el.className,text:el.textContent,shown:el.getClientRects().length>0}))""")
        collapsed=fixed_rows()
        direct_quote=any('p1-upgrade-quote' in r['kind'] for r in collapsed)
        def fixed_hits():
            proof=manager.evaluate("""m=>[...m.querySelectorAll(':scope > .p1-manager-actions button,.p1-manager-close,.p1-plot-details-toggle')].map(b=>{const r=b.getBoundingClientRect();return {text:b.textContent,w:r.width,h:r.height,own:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}})""")
            assert proof and all(min(r['w'],r['h'])>=44 and r['own'] for r in proof),proof
            return proof
        if direct_quote:
            assert any('p1-manager-actions' in r['kind'] and r['shown'] for r in collapsed) and any('p1-upgrade-quote' in r['kind'] and r['shown'] for r in collapsed),collapsed
            expect(details).to_be_visible()
            initial_hits=fixed_hits()
        opened=details.is_visible()
        if opened:
            directory_touch(page,details);assert all(not row['shown'] for row in fixed_rows()),fixed_rows()
        line=manager.locator('[data-street-activity]')
        expect(line).to_have_attribute('data-street-activity',kind,timeout=8000)
        move.starter.reveal_street_activity(page,line)
        measured=line.evaluate("""el=>{const r=el.getBoundingClientRect(),pane=el.closest('.p1-plot-details'),p=pane.getBoundingClientRect(),m=el.closest('#p1BuildingManager');
          const selected=Codeopolis.phaserCity.manager.selected();
          return {text:el.textContent,kind:el.dataset.streetActivity,lot:{id:selected.tile.buildingId,x:selected.x,y:selected.y,placedAt:selected.tile.placedAt},
            inside:r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1,
            owned:m.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),fit:el.scrollWidth<=el.clientWidth+1,
            actions:m.querySelectorAll('[data-plot-service-action="road"]').length};}""")
        assert measured['lot']==house and measured['inside'] and measured['owned'] and measured['fit'],measured
        assert measured['text'].startswith('Street activity: '),measured
        if kind=='no-road':
            assert measured['actions']==1,measured
            if opened:
                less=manager.get_by_role('button',name='Less',exact=True)
                directory_touch(page,less);expect(line).not_to_be_visible()
                assert fixed_rows()==collapsed,(collapsed,fixed_rows())
                if direct_quote:assert [x['text'] for x in fixed_hits()]==[x['text'] for x in initial_hits]
                # Real second Details touch brings the exact Plan back,
                # without modifying the quote, road or selected plot.
                directory_touch(page,details);assert all(not row['shown'] for row in fixed_rows()),fixed_rows()
                move.starter.reveal_street_activity(page,line)
            plan=manager.locator('[data-plot-service-action="road"]')
            # Capture the actual synchronous Plan action boundary, not a
            # wall-clock wallet comparison during legitimate farm ticks.
            page.evaluate("""()=>{const C=Codeopolis,r=C.phaserCity.roads,w=C.game.world,raw=r.startServiceLot;
              const read=()=>JSON.stringify({money:state.money,resources:C.ConceptResources.balances(state),current:state.current,solved:state.solved,
                owned:state.buildings,drafts:state.attempts,history:state.codingRewards.history,roads:w.roadTiles(),placed:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt])});
              window.__streetPlan=null;r.startServiceLot=function(lot,options){const before=read();try{const ok=raw.call(this,lot,options);
                window.__streetPlan={lot,ok,before,after:read()};return ok;}finally{r.startServiceLot=raw}};}""")
            directory_touch(page,plan);expect(hud).to_be_visible()
            result=page.evaluate('()=>window.__streetPlan')
            assert result and result['ok'] and result['lot']==house and result['before']==result['after'],result
            directory_touch(page,hud.get_by_role('button',name='Done',exact=True));close_manager(page)
        else:
            assert measured['actions']==0,measured
            less=manager.get_by_role('button',name='Less',exact=True)
            if less.is_visible():
                directory_touch(page,less);expect(line).not_to_be_visible();assert fixed_rows()==collapsed,(collapsed,fixed_rows())
                if direct_quote:assert [x['text'] for x in fixed_hits()]==[x['text'] for x in initial_hits]
            close_manager(page)
        assert stable_state()==stable
        print('Housing inspector exact street projection, intact ordinary quote/actions on Less, no fabricated occupancy, deliberate existing road action only:',page.viewport_size,mode,measured,collapsed,flush=True)
    locate_house();directory_touch(page,road)
    for _ in range(4):
        occupied=[e for e in page.evaluate(aim,house) if e['road']]
        if not occupied:break
        point=next((e for e in occupied if e['point']),None)
        assert point,('House fixture road must be reachable after Locate',house,occupied)
        tap_road(page,point['point']['px'],point['point']['py'])
        page.wait_for_function("p=>!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=point,timeout=6000)
    assert not any(e['road'] for e in page.evaluate(aim,house))
    directory_touch(page,hud.get_by_role('button',name='Done',exact=True))
    inspect_street('no-road')
    locate_park();directory_touch(page,road)
    # Native exact erase of any already adjacent road (from the prior farm
    # recipe fixture), then choose a physically owned adjoining cell.
    for _ in range(4):
        edges=roads();occupied=[e for e in edges if e['road']]
        if not occupied:break
        point=next((e for e in occupied if e['point']),None)
        assert point,('Adjacent prior road must be truly reachable after Locate',park,edges)
        tap_road(page,point['point']['px'],point['point']['py'])
        page.wait_for_function("p=>!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=point,timeout=6000)
    assert not any(e['road'] for e in roads()),roads()
    def no_visitor():
        page.wait_for_function("""()=>{const s=Codeopolis.phaserCity.roads.scene;
          return !s.livingCitizens?.some(c=>c.parkVisitor&&c.sprite?.active&&s.children.exists(c.sprite))}""",timeout=8000)
    no_visitor()
    edge=next((e for e in sorted(roads(),key=lambda r:(-(r['x']+r['y']),r['x'])) if e['point'] and not e['road']),None)
    assert edge,('No native canvas-owned Park edge',park,roads())
    page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,canvas=C.phaserCity.game.canvas,raw=w.setRoad;
      window.__parkRoadPress=[];window.__parkRoadBoundary=[];window.__restoreParkRoad=()=>{w.setRoad=raw};
      const read=()=>({resources:C.ConceptResources.balances(state),money:state.money,solves:state.codingRewards.solves,
        current:state.current,owned:state.buildings,drafts:state.attempts});
      canvas.addEventListener('pointerdown',e=>window.__parkRoadPress.push({trusted:e.isTrusted,type:e.pointerType}),true);
      w.setRoad=function(...args){const before=JSON.stringify(read());const result=raw.apply(this,args);
        window.__parkRoadBoundary.push({args,before,after:JSON.stringify(read()),ok:result.ok});return result};
    }""")
    tap_road(page,edge['point']['px'],edge['point']['py'])
    page.wait_for_function("p=>!!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=edge,timeout=6000)
    assert page.evaluate("p=>Codeopolis.game.world.buildingServiceStatus(p.x,p.y).roadConnected",park)
    proof=page.evaluate("()=>({touch:window.__parkRoadPress,rows:window.__parkRoadBoundary})")
    page.evaluate('()=>window.__restoreParkRoad()')
    assert proof['touch']==[{'trusted':True,'type':'touch'}] and proof['rows'] and all(r['before']==r['after'] and r['ok'] for r in proof['rows']),proof
    directory_touch(page,hud.get_by_role('button',name='Done',exact=True));expect(hud).not_to_be_visible()
    def ready():
        check="""p=>{const C=Codeopolis,s=C.phaserCity.roads.scene,w=C.game.world,pop=C.PopulationSimulation.summary(state,w),b=s.snapshot.buildings.find(b=>b.id==='park'&&b.x===p.x&&b.y===p.y&&b.placedAt===p.placedAt),
          v=s.livingCitizens?.find(c=>c.parkVisitor&&c.park?.placedAt===p.placedAt),sprite=v?.sprite,cam=s.cameras.main;
          if(!b||!sprite?.active||!sprite.visible||!cam.renderList.includes(sprite))return null;
          return {park:v.park,path:v.route,activity:v.activity,frame:sprite.frame?.name,static:!v.step&&!s.tweens.isTweening(sprite),
            noInput:!sprite.input,visible:sprite.visible,alpha:sprite.alpha,population:pop.population,
            road:w.buildingServiceStatus(p.x,p.y).roadConnected,happiness:w.buildingEffects(p.x,p.y).happiness,count:s.livingCitizens.length,
            budget:C.LivingCityCitizens.populationFor({...s.snapshot,populationSummary:pop}),exactRoad:v.route.every(r=>w.tile(r.x,r.y)?.road)};}"""
        try:result=page.wait_for_function(check,arg=park,timeout=20000).json_value()
        except Exception:
            print('Park visitor actual state',page.viewport_size,page.evaluate("""()=>{const C=Codeopolis,s=C.phaserCity.roads.scene;
              return {population:C.PopulationSimulation.summary(state,C.game.world),buildings:s.snapshot.buildings.map(b=>[b.id,b.x,b.y,b.progress,b.service?.roadConnected,b.effects?.happiness,b.operation?.status]),
                plan:C.LivingCityCitizens.localPlans(s.snapshot),citizens:s.livingCitizens?.map(c=>[c.id,c.park,c.route,c.sprite?.visible,c.sprite?.alpha])}}"""),flush=True)
            raise
        assert result['park']==park and result['activity']=='resting' and result['frame']=='cit-gardener-f0' and result['static'] and result['noInput'] and result['visible'] and result['alpha']>0 and result['population']>0 and result['road'] and result['happiness']>0 and result['count']<=result['budget'] and result['exactRoad'],result
        assert result['path']==[{'x':edge['x'],'y':edge['y']}],result
        return result
    entered=ready()
    # True final Canvas counterfactual: only visitor visibility is toggled,
    # no model, movement, camera, road or input edits. Confirm restored pixels.
    pixels=page.evaluate("""async()=>{const C=Codeopolis,s=C.phaserCity.roads.scene,canvas=s.game.canvas,cam=s.cameras.main,ctx=canvas.getContext('2d');
      const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))),get=()=>s.livingCitizens.find(c=>c.parkVisitor)?.sprite;
      for(let retry=0;retry<4;retry++){
        await frame();const v=get();if(!v?.active||!cam.renderList.includes(v))continue;
        const b=v.getBounds(),r=cam.worldView,x=Math.max(0,Math.floor((b.left-r.x)*canvas.width/r.width)),y=Math.max(0,Math.floor((b.top-r.y)*canvas.height/r.height)),
          right=Math.min(canvas.width,Math.ceil((b.right-r.x)*canvas.width/r.width)),bottom=Math.min(canvas.height,Math.ceil((b.bottom-r.y)*canvas.height/r.height)),w=right-x,h=bottom-y;
        if(w<=0||h<=0)throw Error('Visitor must have Canvas pixels');
        const take=()=>ctx.getImageData(x,y,w,h).data,shown=take();let hidden,hiddenList;
        try{v.setVisible(false);await frame();hidden=take();hiddenList=cam.renderList.includes(v)}
        finally{if(v.active)v.setVisible(true)}
        await frame();if(v!==get()||!v.active)continue;
        const restored=take();let changed=0;
        for(let i=0;i<shown.length;i+=4){let diff=0,rest=0;
          for(let k=0;k<3;k++){diff+=Math.abs(shown[i+k]-hidden[i+k]);rest+=Math.abs(shown[i+k]-restored[i+k])}
          if(diff>24&&rest<4)changed++;
        }
        return {changed,hiddenList,restored:cam.renderList.includes(v),frame:v.frame.name};
      }return {invalidated:true}
    }""")
    assert pixels.get('changed',0)>=6 and not pixels['hiddenList'] and pixels['restored'],pixels
    snap(page,out,f'park-visitor-{page.viewport_size["width"]}-{mode}.png')
    # Exact edge erase, Undo, cold restore, no additional visitor credit.
    directory_touch(page,road)
    actual=next(e for e in roads() if e['x']==edge['x'] and e['y']==edge['y'])
    assert actual['road'] and actual['point'],actual
    tap_road(page,actual['point']['px'],actual['point']['py'])
    page.wait_for_function("p=>!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=edge,timeout=6000);no_visitor()
    directory_touch(page,page.locator('#p1UndoFab'))
    page.wait_for_function("p=>!!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=edge,timeout=6000);ready()
    directory_touch(page,hud.get_by_role('button',name='Done',exact=True));cold(page);close_manager(page)
    locate_park();saved=ready()
    # Relocate the exact same paid Park to a real visible legal plot with no
    # adjacent road. The old graphic must not be left behind; a native Undo
    # restores the original instance and its genuine road visitor.
    page.evaluate("""()=>{const p=Codeopolis.phaserCity.placement,s=p.scene,log=window.__parkMoveBoundary={events:[],frames:{key:null,count:0}};
      const c=s.game.canvas,m=s.game.input,t=m.touch;
      const summarize=el=>el&&{tag:el.tagName,id:el.id||null,cls:String(el.className||'').slice(0,160),canvas:el===c};
      const pointers=()=>m.pointers.map(k=>({id:k.id,active:k.active,down:k.isDown,identifier:k.identifier,wasTouch:k.wasTouch}));
      const state=()=>({manager:m.enabled,touch:t?.enabled,target:summarize(t?.target),scene:s.input.enabled,configTouch:s.game.config.inputTouch,deviceTouch:s.game.device?.input?.touch??null,navigatorPoints:navigator.maxTouchPoints,documentTouch:'ontouchstart' in document.documentElement,
        sceneActive:s.sys.isActive(),over:m.isOver,pointers:pointers()});
      const readTouch=list=>Array.from(list||[],k=>({id:k.identifier,x:k.clientX,y:k.clientY,target:summarize(k.target)}));
      const record=(phase,e)=>{if(log.events.length>=240)return;log.events.push({phase,type:e.type,trusted:e.isTrusted,
        prevented:e.defaultPrevented,cancelable:e.cancelable,pointer:e.pointerType,pointerId:e.pointerId,
        target:summarize(e.target),x:e.clientX,y:e.clientY,touches:readTouch(e.touches),changed:readTouch(e.changedTouches),
        state:state(),at:performance.now()});};
      const contacts=['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchend','touchcancel'];
      const listeners=[];
      const observe=(node,name,type,capture)=>{const fn=e=>record(name,e);
        node.addEventListener(type,fn,{capture,passive:true});listeners.push(()=>node.removeEventListener(type,fn,capture));};
      for(const type of contacts){observe(window,'window-capture',type,true);observe(document,'document-capture',type,true);
        observe(c,'canvas-capture',type,true);observe(c,'canvas-after-native',type,false);observe(window,'window-bubble',type,false);}
      // Exact installed Phaser TouchManager handler calls these methods
      // synchronously only if its native event and enabled gates pass.
      // These wrappers forward the original event AND original return
      // untouched; the test never invokes a handler itself.
      for(const name of ['onTouchStart','onTouchEnd','onTouchCancel']){
        const original=m[name];m[name]=function(e){record('phaser-'+name+'-entry',e);
          try{return original.apply(this,arguments)}finally{record('phaser-'+name+'-exit',e)}};
        listeners.push(()=>{m[name]=original});
      }
      window.__parkMoveBoundaryCleanup=()=>listeners.forEach(fn=>fn());
      s.scale.on('resize',()=>log.events.push({type:'resize',down:p.down&&{...p.down}}));
      Codeopolis.events.on('world:tool',()=>log.events.push({type:'tool',tool:p.tool()}));
      window.__parkMoveRead=()=>{const c=s.game.canvas,r=c.getBoundingClientRect(),q=s.scale.canvasBounds,cam=s.cameras.main,h=p.hud.getBoundingClientRect();
        return {rect:[r.left,r.top,r.width,r.height],bounds:[q.left,q.top,q.width,q.height],page:[scrollX,scrollY],
          camera:[cam.scrollX,cam.scrollY,cam.zoom,cam.width,cam.height],hud:[h.left,h.top,h.width,h.height],
          pan:cam.panEffect.isRunning,zoom:cam.zoomEffect.isRunning,pinch:!!s.pinch,input:s.input.enabled,
          pointers:pointers(),manager:state(),down:p.down,tool:p.tool(),target:p.previewTarget,impact:p.impactPreview};};
    }""")
    panel=open_directory(page)
    directory_touch(page,panel.get_by_role('button',name=f'Locate Recovery Park at plot {park["x"]}, {park["y"]}',exact=True))
    manager=page.locator('#p1BuildingManager')
    details=manager.get_by_role('button',name='Details',exact=True)
    if details.is_visible():directory_touch(page,details)
    directory_touch(page,manager.get_by_role('button',name=re.compile('Move')))
    placement=page.locator('.p1-placement-hud');expect(placement).to_contain_text('Move Recovery Park')
    # Actual City move must not be a second City navigation. Wait only for
    # the real held-tool geometry to settle before choosing the native
    # target, not for a fabricated preview or repeated touch.
    R14.observe_placement(page)
    try:
        page.wait_for_function("""()=>{const a=window.__parkMoveRead(),f=window.__parkMoveBoundary.frames;
          if(a.pan||a.zoom||a.pinch||!a.input||a.down||a.pointers.some(p=>p.down)||a.tool.mode!=='building'||a.tool.buildingId!=='park')return false;
          const key=JSON.stringify([a.rect,a.bounds,a.camera,a.hud]);
          f.count=key===f.key?f.count+1:0;f.key=key;return f.count>=6;}""",timeout=8000)
    except Exception:
        print('Park Move real input readiness failure',page.viewport_size,mode,page.evaluate('()=>({geometry:window.__parkMoveRead(),events:window.__parkMoveBoundary.events})'),flush=True)
        raise
    candidates=R14.aimed_map_points(page)
    target=next((p for p in candidates if (p['x'],p['y'])!=(park['x'],park['y']) and page.evaluate(
        "p=>!Codeopolis.game.world.neighbors(p.x,p.y).some(n=>Codeopolis.game.world.tile(n.x,n.y)?.road)",p)),None)
    assert target,('No genuine visible disconnected relocation tile',park,candidates)
    # Preserve the existing actual resident/visitor payoff route and also
    # prove the ordinary non-generator predicts its own lost road access.
    # Confirm the detached, read-only model is capable of the requested
    # forecast before the one real native touch. This is not a UI action.
    planned=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.placement.scene,c=s.game.canvas,r=c.getBoundingClientRect(),cam=s.cameras.main,
      model=JSON.stringify({state,edit:w.ensureEditState()}),tile=s.fromWorld(...(()=>{const q=cam.getWorldPoint((p.px-r.left)*s.scale.baseSize.width/r.width,(p.py-r.top)*s.scale.baseSize.height/r.height);return [q.x,q.y]})()),
      prediction=w.previewRelocationImpact('park',p.x,p.y);
      return {prediction,unchanged:model===JSON.stringify({state,edit:w.ensureEditState()}),tile,owned:document.elementFromPoint(p.px,p.py)===c,geometry:window.__parkMoveRead()};}""",target)
    assert planned['owned'] and planned['tile']['x']==target['x'] and planned['tile']['y']==target['y'] and planned['unchanged'],planned
    native=planned['geometry']['manager']
    assert native['configTouch'] and native['touch'] and native['target']['canvas'],('Native touch manager must be present after genuine cold reload',native)

    f=planned['prediction'];assert f and f['id']=='park' and f['placedAt']==park['placedAt'] and f['before']['roadConnected'] and not f['after']['roadConnected'],planned
    device=page.context.new_cdp_session(page)
    released=False
    try:
        device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':target['px'],'y':target['py'],'id':1}]})
        expect(placement.locator('[data-placement-impact]')).to_contain_text('Road access lost')
        park_preview=page.evaluate('()=>Codeopolis.phaserCity.placement.impactPreview')
        assert park_preview==f,(planned,park_preview)
        trace=page.evaluate('()=>({native:window.__r14Placement,events:window.__parkMoveBoundary.events,geometry:window.__parkMoveRead()})')
        assert any(e['trusted'] and e['type']=='touch' and e['canvas'] for e in trace['native']['dom']),trace
        assert any(e['tile']['x']==target['x'] and e['tile']['y']==target['y'] and e['canPlace']['ok'] for e in trace['native']['phaser']),trace
        assert trace['geometry']['down'] and trace['geometry']['target']['ok'] and trace['geometry']['impact']==f,trace
        assert stable_state()==stable
        device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});released=True
        end_trace=page.evaluate('()=>window.__parkMoveBoundary.events')
        assert any(e.get('phase')=='phaser-onTouchStart-entry' and e['trusted'] and e['target']['canvas'] for e in end_trace),end_trace
        assert any(e.get('phase')=='phaser-onTouchEnd-entry' and e['trusted'] and e['target']['canvas'] for e in end_trace),end_trace
        print('Exact held native Park Move: unchanged detached preflight, trusted mapped tile and matching forecast before commit',page.viewport_size,mode,planned,trace,end_trace,flush=True)
    except Exception:
        print('Park Move forecast native failure diagnostic',page.viewport_size,mode,target,planned,page.evaluate('()=>({native:window.__r14Placement,events:window.__parkMoveBoundary.events,geometry:window.__parkMoveRead()})'),flush=True)
        snap(page,out,f'park-move-forecast-failure-{page.viewport_size["width"]}-{mode}.png')
        raise
    finally:
        if not released:device.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
        device.detach();page.evaluate('()=>window.__parkMoveBoundaryCleanup()')
    expect(placement).to_be_hidden();close_manager(page)
    moved=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);return {id:t?.buildingId,placedAt:t?.placedAt,road:w.buildingServiceStatus(p.x,p.y)?.roadConnected}}""",target)
    assert moved=={'id':'park','placedAt':park['placedAt'],'road':False},moved
    no_visitor()
    directory_touch(page,page.locator('#p1UndoFab'));close_manager(page);locate_park();restored=ready()
    assert restored['park']==park
    now=stable_state()
    assert now==stable,(stable,now)
    print('Actual earned commissioned Park, native road connection/erase/Undo, cold and moved/restored exact visitor, real population and visible pixels (existing farm fixture disclosed):',page.viewport_size,mode,entered,pixels,saved,flush=True)
    # Both genuine venues now coexist. The House gets a road segment by
    # deliberate trusted edits, and no Park visitor can displace its walker.
    locate_house();directory_touch(page,road)
    points=page.evaluate(aim,house)
    first=next((e for e in sorted(points,key=lambda r:(-(r['x']+r['y']),r['x'])) if e['point'] and not e['road']),None)
    assert first,('No visible real House doorstep',house,points)
    tap_road(page,first['point']['px'],first['point']['py'])
    page.wait_for_function("p=>!!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=first,timeout=6000)
    adjacent=page.evaluate(aim,first)
    second=next((e for e in adjacent if e['road']),None)
    if not second:
        second=next((e for e in adjacent if e['point'] and not e['road']),None)
        assert second,('No visible second road adjacent to real House doorstep',first,adjacent)
        tap_road(page,second['point']['px'],second['point']['py'])
        page.wait_for_function("p=>!!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=second,timeout=6000)
    directory_touch(page,hud.get_by_role('button',name='Done',exact=True))
    mixed=page.wait_for_function("""p=>{const C=Codeopolis,s=C.phaserCity.roads.scene,w=C.game.world,cam=s.cameras.main,box=s.game.canvas.getBoundingClientRect();
      const c=s.livingCitizens?.find(c=>c.neighborhood&&c.home?.placedAt===p.house.placedAt&&c.route.length===2),v=c?.sprite;
      if(!v?.active||!v.visible||!cam.renderList.includes(v))return null;
      const r=cam.worldView,px=box.left+(v.x-r.x)/r.width*box.width,py=box.top+(v.y-r.y)/r.height*box.height;
      if(document.elementFromPoint(px,py)!==s.game.canvas)return null;
      return {home:c.home,path:c.route,road:c.route.every(r=>w.tile(r.x,r.y)?.road),parkRoad:w.buildingServiceStatus(p.park.x,p.park.y).roadConnected,
        walking:!!c.step&&s.tweens.isTweening(c.step),xy:[v.x,v.y],alpha:v.alpha,scale:v.scaleX,canvas:document.elementFromPoint(px,py)===s.game.canvas,
        input:!!v.input,population:C.PopulationSimulation.summary(state,w).population,count:s.livingCitizens.length,budget:C.LivingCityCitizens.populationFor(s.snapshot)};}""",arg={'house':house,'park':park},timeout=10000).json_value()
    assert mixed['home']==house and mixed['road'] and mixed['parkRoad'] and mixed['canvas'] and not mixed['input'] and mixed['alpha']>=.95 and mixed['scale']>=1.2 and mixed['count']<=mixed['budget']<=mixed['population'],mixed
    assert mixed['walking']==(mode=='normal'),mixed
    assert abs(mixed['path'][0]['x']-mixed['path'][1]['x'])+abs(mixed['path'][0]['y']-mixed['path'][1]['y'])==1,mixed
    if mode=='normal':
        page.wait_for_function("""p=>{const c=Codeopolis.phaserCity.roads.scene.livingCitizens.find(c=>c.neighborhood&&c.home?.placedAt===p.house.placedAt);
          return c&&Math.hypot(c.sprite.x-p.xy[0],c.sprite.y-p.xy[1])>1}""",arg={'house':house,'xy':mixed['xy']},timeout=7000)
    assert stable_state()==stable
    print('Actual earned House and Park coexist, trusted connected roads, exact prioritized visible resident and shared population budget:',page.viewport_size,mode,mixed,flush=True)
    snap(page,out,f'house-park-walker-{page.viewport_size["width"]}-{mode}.png')
    expected='walking' if mode=='normal' else 'comfort'
    inspect_street(expected)
    # The existing earned city persists the road, not a fabricated citizen
    # save. Reopen the exact selected home after genuine cold load.
    before=stable_state();cold(page);close_manager(page)
    inspect_street(expected)
    assert stable_state()==before==stable
    # Park is not a residence, so no misleading housing street explanation.
    panel=open_directory(page)
    directory_touch(page,panel.get_by_role('button',name=f'Locate Recovery Park at plot {park["x"]}, {park["y"]}',exact=True))
    expect(page.locator('#p1BuildingManager [data-street-activity]')).to_have_count(0)
    close_manager(page)

def check_offscreen_completion_journal(page,paid,out,mode):
    # Actual earned paid inventory, no timer manipulation, synthetic
    # completion, or fabricated resources. Place and leave City immediately.
    no_charge(page,paid);resume(page);R14.wait_city(page)
    points=R14.aimed_map_points(page);assert points
    site=points[0];tap_build(page,site)
    expect(page.locator('.p1-placement-hud')).to_be_hidden();close_manager(page)
    target=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y),j=w.constructionJobAt(p.x,p.y);
      return {id:t?.buildingId,x:p.x,y:p.y,placedAt:t?.placedAt,duration:j?.durationMs,job:j?.status}}""",site)
    assert target['id']=='solar' and target['job']=='active' and target['duration'],target
    page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,shell=document.querySelector('#codeopolisIonicShell');
      window.__recentBuildTrace={actual:[],debits:[],tab:null};
      C.events.on('world:construction-complete',e=>{
        if(e.id===p.id&&e.x===p.x&&e.y===p.y&&e.placedAt===p.placedAt)
          window.__recentBuildTrace.actual.push({event:structuredClone(e),view:shell.dataset.view,
            row:w.recentConstructionCompletions().find(r=>r.placedAt===p.placedAt&&r.x===p.x&&r.y===p.y),
            status:w.tile(p.x,p.y).constructionStatus,job:w.constructionJobAt(p.x,p.y),
            production:C.CitySupplyRuntime.latestProduction(state,w,p.x,p.y)||null});
      });
      C.events.on('economy:spent',e=>{if(/^(building|upgrade):/.test(e.source||''))window.__recentBuildTrace.debits.push(e)});
      document.addEventListener('pointerdown',e=>{if(e.composedPath().some(n=>n?.dataset?.tab==='challenge'))
        window.__recentBuildTrace.tab={trusted:e.isTrusted,type:e.pointerType};},true);
    }""",target)
    tab(page,'challenge')
    code=page.locator('#challengeTab');editor=code.locator('#editor');expect(editor).to_be_visible()
    draft=editor.input_value()+'\n# Keep this exact draft during construction'
    editor.fill(draft);editor.blur();expect(editor).to_have_value(draft)
    def stable():
        return page.evaluate("""()=>{const w=Codeopolis.game.world;return {current:state.current,attempts:state.attempts,
          assembly:state.assemblyEditorSources||null,solved:state.solved,mastery:state.mastery,xp:state.xp,
          history:state.history,reward:state.codingRewards,earned:state.learningResources?.earned,
          active:state.learningCity?.active||null,pending:state.learningCity?.pending||null,goal:state.learningCity?.purchaseGoal||null,
          worldJob:state.worldOriginMissions?.active||null,neighborhood:state.r4Construction?.neighborhoodJob||null,
          owned:state.buildings,plots:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt,w.buildingLevel(b.x,b.y)]).sort((a,b)=>a[2]-b[2]||a[1]-b[1])}}""")
    before=stable()
    assert before['attempts'][before['current']]==draft
    expect(page.locator('#codeopolisIonicTitle')).to_have_text('Code')
    # Timer progresses while the Code editor remains visible. The real
    # completion event must already own the journal row; immediately saved.
    page.wait_for_function("""p=>{const tr=window.__recentBuildTrace,s=JSON.parse(localStorage.getItem('codeopolis-save')||'{}');
      return tr.actual.length===1&&s.world?.construction?.recentCompletions?.some(r=>r.id===p.id&&r.x===p.x&&r.y===p.y&&r.placedAt===p.placedAt&&!r.seen)}""",
      arg=target,timeout=target['duration']+18000)
    trace=page.evaluate('()=>window.__recentBuildTrace')
    assert trace['tab']=={'trusted':True,'type':'touch'} and not trace['debits'] and len(trace['actual'])==1,trace
    actual=trace['actual'][0];row=actual['row']
    assert actual['view']=='challenge' and actual['status']=='complete' and actual['job'] is None and actual['production'] is None and not row['seen'],actual
    assert [row[k] for k in ('id','x','y','placedAt')]==[target[k] for k in ('id','x','y','placedAt')],actual
    assert row['completedAt']>=row['placedAt']
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','challenge')
    expect(editor).to_have_value(draft);expect(page.locator('.city-completion-cue')).to_have_count(0)
    expect(page.locator('#rewardOverlay.show')).to_have_count(0);assert stable()==before
    # Reload directly from Code after persisted completion. The City's
    # in-memory cue must not replay; the exact recent row remains available.
    page.reload(wait_until='domcontentloaded')
    shell=page.locator('#codeopolisIonicShell');expect(shell).to_be_visible(timeout=30000)
    expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
    if shell.get_attribute('data-view')!='city':tab(page,'city')
    R14.wait_city(page);close_manager(page)
    expect(page.locator('.city-completion-cue')).to_have_count(0)
    expect(page.locator('#rewardOverlay.show')).to_have_count(0)
    assert stable()==before
    current=page.evaluate("""()=>Codeopolis.game.world.recentConstructionCompletions()""")
    assert row in current and len(current)<=4,current
    unseen=sum(not r['seen'] for r in current)
    more=page.locator('.hud-dock-more')
    expect(more).to_have_attribute('data-completed-unseen',str(unseen))
    expect(more).to_have_class(re.compile(r'completion-ready'))
    assert more.inner_text()==('⚠ More' if ' attention' in ' '+(more.get_attribute('class') or '') else '✓ More')
    directory_touch(page,more)
    crew=page.locator('#p1ConstructionFab')
    expect(crew).to_have_attribute('data-completed-unseen',str(unseen));expect(crew).to_contain_text('✓ '+str(unseen))
    directory_touch(page,crew)
    panel=page.locator('#p1ConstructionPanel:not(.hidden)');expect(panel.get_by_role('heading',name='Recent completions')).to_be_visible()
    selector=f'[data-completed-project="solar"][data-completion-x="{target["x"]}"][data-completion-y="{target["y"]}"][data-completion-placed-at="{target["placedAt"]}"]'
    notice=panel.locator(selector);expect(notice).to_be_visible();expect(notice).to_contain_text('Wind Farm')
    expect(notice).to_contain_text('Construction complete');expect(notice).to_have_attribute('data-seen','false')
    expect(notice).to_have_attribute('data-completed-at',str(row['completedAt']))
    assert notice.evaluate("""b=>{const effects=[b,...b.querySelectorAll('*')];return effects.every(n=>getComputedStyle(n).animationName==='none')}""")
    look=notice.locator('[data-completion-look]')
    look.scroll_into_view_if_needed();snap(page,out,f'recent-completion-{page.viewport_size["width"]}-{mode}.png')
    page.evaluate("""()=>{window.__recentLook=null;document.addEventListener('pointerdown',e=>{
      if(e.target.closest('[data-completion-look]'))window.__recentLook={trusted:e.isTrusted,type:e.pointerType};
    },true)}""")
    page.evaluate(RECIPE_TOUCH_TRACE,'[data-completion-look]')
    try:directory_touch(page,look)
    finally:page.evaluate('()=>window.__recipeTouchCleanup()')
    charge=page.evaluate('()=>window.__recipeTouch')
    assert charge.get('trusted') and charge.get('before')==charge.get('after') and charge.get('after'),charge
    expect(panel).to_be_hidden()
    manager=page.locator('#p1BuildingManager');expect(manager).to_be_visible()
    selected=page.evaluate("""()=>{const b=Codeopolis.phaserCity.manager.selected();
      return {id:b.tile.buildingId,x:b.x,y:b.y,placedAt:b.tile.placedAt}}""")
    assert selected=={k:target[k] for k in ('id','x','y','placedAt')} and page.evaluate('()=>window.__recentLook')=={'trusted':True,'type':'touch'},selected
    assert stable()==before
    assert page.evaluate("p=>Codeopolis.game.world.recentConstructionCompletions().find(r=>r.placedAt===p.placedAt&&r.x===p.x&&r.y===p.y).seen",target) is False
    directory_touch(page,manager.get_by_role('button',name='Close',exact=True))
    panel=open_crew(page);notice=panel.locator(selector)
    mark=notice.locator('[data-completion-seen]');expect(mark).to_be_enabled()
    page.evaluate(RECIPE_TOUCH_TRACE,'[data-completion-seen]')
    try:directory_touch(page,mark)
    finally:page.evaluate('()=>window.__recipeTouchCleanup()')
    charge=page.evaluate('()=>window.__recipeTouch')
    assert charge.get('trusted') and charge.get('before')==charge.get('after') and charge.get('after'),charge
    expect(notice).to_have_attribute('data-seen','true')
    expect(mark).to_be_disabled();expect(crew).to_have_attribute('data-completed-unseen',str(unseen-1))
    assert stable()==before
    persisted=page.evaluate("p=>JSON.parse(localStorage.getItem('codeopolis-save')).world.construction.recentCompletions.find(r=>r.placedAt===p.placedAt&&r.x===p.x&&r.y===p.y)",target)
    assert persisted=={**row,'seen':True},persisted
    directory_touch(page,panel.get_by_role('button',name='Close',exact=True));cold(page)
    assert stable()==before;expect(page.locator('.city-completion-cue')).to_have_count(0)
    panel=open_crew(page);notice=panel.locator(selector);expect(notice).to_have_attribute('data-seen','true')
    directory_touch(page,notice.locator('[data-completion-look]'));expect(manager).to_be_visible()
    # Real native relocation preserves identity and tier, but the journal
    # must not leave an actionable stale row behind at the old anchor.
    page.wait_for_function("""()=>{const cam=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
      return !cam.panEffect.isRunning&&!cam.zoomEffect.isRunning}""")
    move_button=manager.locator('.p1-move');directory_touch(page,move_button)
    expect(page.locator('.p1-placement-hud')).to_be_visible()
    spots=R14.aimed_map_points(page);destination=next((p for p in spots if (p['x'],p['y'])!=(target['x'],target['y'])),None);assert destination,spots
    page.touchscreen.tap(destination['px'],destination['py'])
    expect(page.locator('.p1-placement-hud')).to_be_hidden()
    page.wait_for_function("""p=>{const w=Codeopolis.game.world,t=w.tile(p.to.x,p.to.y);
      return t?.buildingId===p.target.id&&t.placedAt===p.target.placedAt&&!w.tile(p.target.x,p.target.y)?.buildingId}""",arg={'target':target,'to':destination},timeout=6000)
    close_manager(page);panel=open_crew(page);expect(panel.locator(selector)).to_have_count(0)
    after=stable()
    assert {k:v for k,v in after.items() if k!='plots'}=={k:v for k,v in before.items() if k!='plots'},(after,before)
    expected=[p if p[:4]!=[target['id'],target['x'],target['y'],target['placedAt']] else [target['id'],destination['x'],destination['y'],target['placedAt'],p[4]] for p in before['plots']]
    assert after['plots']==sorted(expected,key=lambda p:(p[2],p[1])),(after,expected)
    print('Actual offscreen construction completion journal:',page.viewport_size,mode,actual,'one exact persisted row, no replay, native Look/Mark seen, stale moved row gone, exact drafts/ledger/ownership and plot identity intact',flush=True)


def workshop_status(page,lots,present,mode):
    # Sample the exact current renderer + model together. A building ready
    # to run with room is not an output receipt; the previous actual receipt
    # may or may not exist, and is never replayed by this marker.
    try:
        proof=page.wait_for_function("""v=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),A=C.AmbientCityActivity,m=s.ambientActivityByPlot;
      if(!A||!m)return null;
      const rows=v.lots.map((p,i)=>{const t=w.tile(p.x,p.y),supply=w.buildingSupplyStatus(p.x,p.y),item=m.get(p.x+','+p.y),marker=item?.marker,
        actual=!!marker?.active&&s.children.exists(marker),ready=supply?.state==='running'&&supply.networkConnected&&supply.outputStorage?.some(r=>r.fits>0);
        return {id:t?.buildingId,at:t?.placedAt,state:supply?.state,room:supply?.outputStorage||[],ready:!!ready,
          marker:actual?{id:item.row.id,at:item.row.placedAt,kind:item.row.kind,resource:item.row.resource,mode:item.row.mode,animated:item.animated,
            comfort:item.comfort,alpha:item.light.alpha,tweens:s.tweens.getTweensOf(item.light).length,
            name:marker.name,visible:marker.visible,noInput:!marker.input&&!marker.list.some(n=>n.input),shape:marker.list.length}:null,
          stale:!!item&&!actual,expect:v.present[i]};});
      const sample={rows,count:m.size,budget:A.MAX_EFFECTS};window.__workshopLast=sample;
      if(rows.some(r=>r.stale||!!r.marker!==r.expect))return null;
      return sample;
    }""",arg={'lots':lots,'present':present},timeout=10000).json_value()
    except PlaywrightTimeout:
        print('Workshop actual transition timeout:',page.viewport_size,page.evaluate('()=>window.__workshopLast||null'),flush=True)
        raise
    assert proof['count']<=proof['budget'],proof
    for p,r,expected in zip(lots,proof['rows'],present):
        assert r['id']=='solar' and r['at']==p['placedAt'],proof
        if not expected:assert r['marker'] is None;continue
        m=r['marker'];assert r['ready'] and m['id']=='solar' and m['at']==p['placedAt'] and m['resource']=='infrastructure' and m['mode']=='ready' and m['name']=='workshop-readiness' and m['visible'] and m['noInput'] and m['shape']==3,proof
        assert m['comfort']==(mode=='reduce') and m['animated']==(mode!='reduce'),proof
        if mode=='reduce':assert m['tweens']==0 and m['alpha']==1,proof
        else:assert m['tweens']==1 and .70<=m['alpha']<=1,proof
    return proof

def workshop_pixels(page,lot,mode,out):
    # Actual final Canvas contribution of the exact producer marker. Only
    # its presentation is briefly hidden, and the same tween is paused for
    # comparison; neither world, camera, model nor receipt is changed.
    visible="""p=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),m=s.ambientActivityByPlot?.get(p.x+','+p.y),cam=s.cameras.main,c=s.game.canvas;
      if(!m?.marker?.active||!m.marker.visible||!cam.renderList.includes(m.marker)||cam.panEffect.isRunning||cam.zoomEffect.isRunning)return false;
      const box=m.marker.getBounds(),v=cam.worldView,r=c.getBoundingClientRect(),x=r.left+(box.centerX-v.x)*r.width/v.width,y=r.top+(box.centerY-v.y)*r.height/v.height;
      const owner=document.elementFromPoint(x,y);window.__workshopPixelOwner={x,y,owner:owner?.id||owner?.className||owner?.tagName,canvas:owner===c};
      return x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&owner===c;
    }"""
    cleared=False
    try:
        page.wait_for_function(visible,arg=lot,timeout=2500)
    except PlaywrightTimeout:
        print('Workshop initial physical map owner:',page.viewport_size,page.evaluate('()=>window.__workshopPixelOwner||null'),flush=True)
        # Only the real visible Clear map controls option may remove a
        # competing HUD. Never fake canvas ownership or move the plot.
        more=page.locator('.hud-dock-more')
        if more.get_attribute('aria-expanded')!='true':directory_touch(page,more)
        directory_touch(page,page.locator('.hud-map-clear-control'))
        cleared=True
        page.wait_for_function(visible,arg=lot,timeout=10000)
    stable=page.evaluate("""p=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),A=C.AmbientCityActivity,k=p.x+','+p.y;
      const snap=s.adapter.snapshot(),item=s.ambientActivityByPlot.get(k),before=JSON.stringify(state);
      A.render(s,snap);A.render(s,snap);
      return {same:s.ambientActivityByPlot.get(k)===item,unchanged:JSON.stringify(state)===before};
    }""",lot)
    assert stable=={'same':True,'unchanged':True},stable
    pixels=page.evaluate("""async p=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),c=s.game.canvas,cam=s.cameras.main,ctx=c.getContext('2d'),
      get=()=>s.ambientActivityByPlot?.get(p.x+','+p.y),frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      for(let attempt=0;attempt<4;attempt++){
        await frame();const item=get(),m=item?.marker;
        if(!m?.active||!cam.renderList.includes(m))continue;
        const box=m.getBounds(),v=cam.worldView,x=Math.max(0,Math.floor((box.x-v.x)*c.width/v.width)),y=Math.max(0,Math.floor((box.y-v.y)*c.height/v.height)),
          right=Math.min(c.width,Math.ceil((box.right-v.x)*c.width/v.width)),bottom=Math.min(c.height,Math.ceil((box.bottom-v.y)*c.height/v.height)),w=right-x,h=bottom-y;
        if(w<=0||h<=0)throw Error('Workshop marker must own visible Canvas pixels');
        const tweens=s.tweens.getTweensOf(item.light),alpha=item.light.alpha;for(const t of tweens)t.pause();
        const sample=()=>ctx.getImageData(x,y,w,h).data;
        let shown,hidden,restored,hiddenList;
        try{await frame();if(item!==get())continue;shown=sample();m.setVisible(false);await frame();hidden=sample();hiddenList=cam.renderList.includes(m);
          if(item!==get())continue;m.setVisible(true);await frame();restored=sample();
        }finally{if(m.active)m.setVisible(true);if(item.light.active)item.light.setAlpha(alpha);for(const t of tweens)t.resume();}
        if(item!==get()||!m.active)continue;
        let changed=0;for(let i=0;i<shown.length;i+=4){let diff=0,rest=0;for(let k=0;k<3;k++){diff+=Math.abs(shown[i+k]-hidden[i+k]);rest+=Math.abs(shown[i+k]-restored[i+k]);}if(diff>24&&rest<4)changed++;}
        return {changed,hiddenList,restored:cam.renderList.includes(m),noInput:!m.input&&!m.list.some(q=>q.input),box:[x,y,w,h],resource:item.row.resource,at:item.row.placedAt};
      }return {invalidated:true};
    }""",lot)
    assert pixels.get('changed',0)>=6 and not pixels['hiddenList'] and pixels['restored'] and pixels['noInput'] and pixels['resource']=='infrastructure' and pixels['at']==lot['placedAt'],pixels
    snap(page,out,f'workshop-ready-{page.viewport_size["width"]}-{mode}.png')
    if cleared:directory_touch(page,page.locator('.hud-map-restore'))
    print('Actual workshop readiness marker Canvas pixel counterfactual:',page.viewport_size,mode,pixels,flush=True)

def check_crew_queue(page,paid,out,mode):
    # Both sites come from actual earned money/materials and genuine catalog
    # purchases in the cloned earned save; no fabricated queue/timing.
    resume(page);R14.wait_city(page)
    points=R14.aimed_map_points(page);assert points
    first=points[0];tap_build(page,first)
    hud=page.locator('.p1-placement-hud');expect(hud).to_be_hidden()
    close_manager(page)
    build=page.get_by_role('button',name=re.compile('^🏗️ Build$'));build.tap()
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    action=catalog.locator('[data-build-id="solar"]');expect(action).to_be_enabled()
    expect(action).to_have_text('Build')
    quote=page.evaluate("()=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'solar').economyCost")
    before=snapshot(page);action.tap();expect(hud).to_contain_text('Place Wind Farm')
    second_paid=snapshot(page)
    assert second_paid['owned'].count('solar')==before['owned'].count('solar')+1
    assert all(second_paid['resources'][k]==before['resources'][k]-v for k,v in quote['resources'].items()),(before,second_paid,quote)
    assert abs((before['money']-second_paid['money'])-quote['money'])<3,(before,second_paid,quote)
    points=R14.aimed_map_points(page);assert points
    second=points[0];tap_build(page,second);expect(hud).to_be_hidden()
    assert (first['x'],first['y'])!=(second['x'],second['y'])
    close_manager(page)
    active_art=construction_art(page,first,'active');queued_art=construction_art(page,second,'queued')
    workshop_status(page,[{**first,'placedAt':active_art['at']},{**second,'placedAt':queued_art['at']}],[False,False],mode)
    listing=open_directory(page)
    for site,kind in ((first,'active'),(second,'queued')):
        row=listing.locator(f'[data-building-id="solar"][data-x="{site["x"]}"][data-y="{site["y"]}"]')
        expect(row).to_have_attribute('data-status',kind)
    snap(page,out,f'directory-queue-{page.viewport_size["width"]}-{mode}.png')
    directory_touch(page,listing.get_by_role('button',name='Back',exact=True));expect(listing).to_be_hidden()

    print('Distinct actually drawn construction states',page.viewport_size,mode,active_art,queued_art,flush=True)
    # Both actual paid same-name plots exist but neither is commissioned.
    # Advance one real supply cycle deterministically in the isolated earned
    # browser fixture; never change funding/road/queue or mock a production.
    supply=page.evaluate("""lots=>{const C=Codeopolis,w=C.game.world,R=C.CitySupplyRuntime,read=()=>({money:state.money,resources:C.ConceptResources.balances(state),solves:state.codingRewards?.solves||0,solved:[...state.solved],owned:[...state.buildings],attempts:{...state.attempts}}),
      before=read(),rows=lots.map(p=>{const b=w.placedBuildings().find(b=>b.x===p.x&&b.y===p.y),at=b.tile.placedAt,st=w.buildingSupplyStatus(p.x,p.y),start=read(),row=R.runBuilding(state,w,b,{cycle:C.CitySupplyModel.ensure(state).cycle+1});return {at,st,row,unchanged:JSON.stringify(start)===JSON.stringify(read()),receipt:R.latestProduction(state,w,p.x,p.y)||null,offer:C.InterviewCityCampaign.plotSupplyOffer(state,w,{id:b.id,x:b.x,y:b.y,placedAt:at})}}),
      cycle=R.cycle(state,w),after=read();
      return {before,after,rows,cycle:cycle.rows.filter(r=>r.id==='solar'),shortages:cycle.entry.shortages.filter(r=>r.id==='solar'),summary:cycle.summary.construction};}""",[first,second])
    assert supply['summary']==2 and len(supply['cycle'])==2 and not supply['shortages'],supply
    for row,kind in zip(supply['rows'],('active','queued')):
        assert row['st']['state']=='construction' and row['st']['constructionStatus']==kind and row['st']['due'] is False and row['st']['missing']=={},row
        assert row['row']['ran'] is False and row['unchanged'] and row['receipt'] is None and row['offer'] is None,row
    assert all(r['ran'] is False and r['state']=='construction' for r in supply['cycle']),supply
    for k in ('solves','solved','owned','attempts','resources'):assert supply['before'][k]==supply['after'][k],(k,supply)
    print('Actual paid queued and active Wind Farms: genuine recipe call + isolated deterministic cycle, no operating shortage/credit/debit/output/receipt',page.viewport_size,supply,flush=True)
    snap(page,out,f'crew-map-{page.viewport_size["width"]}-{mode}.png')
    panel=open_crew(page)
    def row(site):
        return panel.locator(f'[data-building-id="solar"][data-x="{site["x"]}"][data-y="{site["y"]}"]')
    a,b=row(first),row(second)
    expect(a).to_have_attribute('data-construction-status','active')
    expect(b).to_have_attribute('data-construction-status','queued')
    expect(a).to_contain_text('Building');expect(a).to_contain_text('remaining')
    expect(b).to_contain_text('Queue 1');expect(b).to_contain_text('Waiting for a builder')
    expect(panel.locator('.p1-construction-summary')).to_contain_text('1 of 1 builders busy · 1 waiting')
    expect(b.locator('.p1-boost')).to_be_hidden()
    first_at=int(a.get_attribute('data-placed-at'));second_at=int(b.get_attribute('data-placed-at'))
    identities=page.evaluate("""p=>{const w=Codeopolis.game.world;return p.map(v=>[w.tile(v.x,v.y).placedAt,w.constructionJobAt(v.x,v.y).enqueuedAt])}""",[first,second])
    assert identities==[[first_at,first_at],[second_at,second_at]],identities
    assert [active_art['at'],queued_art['at']]==[first_at,second_at]
    # Capture stable actual node identities through a measurable countdown
    # update, not a synthetic click or model advancement.
    page.evaluate("""()=>{window.__crewNodes=[document.querySelector('.p1-construction-head button'),
      ...document.querySelectorAll('.p1-construction-review')];window.__crewActive=document.querySelector('[data-construction-status="active"] .p1-construction-detail').textContent;}""")
    page.wait_for_function("""()=>{const active=document.querySelector('[data-construction-status="active"] .p1-construction-detail');
      return active&&active.textContent!==window.__crewActive}""",timeout=3000)
    assert page.evaluate("""()=>window.__crewNodes.every(n=>n.isConnected)&&window.__crewNodes[0]===document.querySelector('.p1-construction-head button')""")
    review=b.get_by_role('button',name=f'Review Wind Farm at plot {second["x"]}, {second["y"]}',exact=True)
    review.scroll_into_view_if_needed()
    hit=review.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
    page.evaluate("""()=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
      window.__crewReview={debits:[],trusted:null};C.events.on('economy:spent',e=>window.__crewReview.debits.push(e));
      document.addEventListener('pointerdown',e=>{if(e.target.closest('.p1-construction-review'))window.__crewReview.trusted={trusted:e.isTrusted,type:e.pointerType,camera:[cam.scrollX,cam.scrollY,cam.zoom],solved:[...state.solved],current:state.current,owned:[...state.buildings],money:state.money,resources:C.ConceptResources.balances(state)}} ,true);}""")
    page.touchscreen.tap(hit['x'],hit['y']);expect(panel).to_be_hidden()
    manager=page.locator('#p1BuildingManager');expect(manager).to_be_visible()
    proof=page.evaluate("""()=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
      return {selected:C.game.world.world.selected,inspector:C.phaserCity.manager.selected(),trace:window.__crewReview,
        camera:[cam.scrollX,cam.scrollY,cam.zoom],current:state.current,solved:[...state.solved],owned:[...state.buildings]}}""")
    assert proof['selected']=={'x':second['x'],'y':second['y']} and proof['inspector']['tile']['placedAt']==second_at,proof
    # Unfinished sites deliberately do not expose the completed plot
    # service panel. Keep the commissioning boundary in its existing
    # operation line, adjacent to the upkeep/wear promise.
    expect(manager.locator('[data-plot-service]')).not_to_be_visible()
    expect(manager.locator('[data-plot-repair-action]')).not_to_be_visible()
    expect(manager.locator('[data-production-cycle]')).not_to_be_visible()
    expect(manager.locator('[data-upgrade-funding]')).not_to_be_visible()
    operation=manager.locator('[data-plot-operation]');expect(operation).to_have_attribute('data-operation-state','queued')
    expect(operation).to_contain_text('No upkeep or operating wear until complete.')
    expect(operation).to_contain_text('No supply production until complete.')
    operation.scroll_into_view_if_needed();expect(operation).to_be_in_viewport(ratio=1)
    press=proof['trace']['trusted'];assert press['trusted'] and press['type']=='touch' and not proof['trace']['debits']
    for k in ('camera','current','solved','owned'):assert proof[k]==press[k],(k,proof)
    # This handoff used to leave More expanded, forcing the ordinary
    # inspector behind the resource HUD. Prove actual visible Close owns
    # nine native touch points, then restore the resource strip naturally.
    close=manager.get_by_role('button',name='Close',exact=True)
    ownership=close.evaluate("""b=>{const r=b.getBoundingClientRect(),m=b.closest('#p1BuildingManager'),hud=document.querySelector('#p2ResourceHud'),
      points=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)));
      return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
        all:points.every(v=>b.contains(v)),owners:points.map(v=>v?.id||v?.className),
        moreOpen:!!document.querySelector('.hud-dock-open'),managerZ:getComputedStyle(m).zIndex,hudZ:getComputedStyle(hud).zIndex};}""")
    print('Crew inspector Close ownership',page.viewport_size,ownership,flush=True)
    assert ownership['all'] and ownership['inside'] and min(ownership['w'],ownership['h'])>=44 and not ownership['moreOpen'],ownership
    page.evaluate("""()=>{window.__crewInspectorClose=null;document.addEventListener('pointerdown',e=>{
      if(e.target.closest('.p1-manager-close'))window.__crewInspectorClose={trusted:e.isTrusted,type:e.pointerType};},{once:true,capture:true})}""")
    page.touchscreen.tap(ownership['x'],ownership['y']);expect(manager).to_be_hidden()
    assert page.evaluate('()=>window.__crewInspectorClose')=={'trusted':True,'type':'touch'}
    resource=page.locator('#p2ResourceHud');expect(resource).to_be_visible()
    assert resource.evaluate("""h=>{const r=h.getBoundingClientRect();return h.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""),'Resource HUD reclaims actual hit ownership after Close'
    # Open the real Economy sheet (not a forced DOM state) while the exact
    # second paid site is still queued/active. Its row describes the builder
    # rather than presenting a premature operational or funding problem.
    fab=page.locator('.r9ef')
    if not fab.is_visible():
        page.locator('.hud-dock-more').tap()
    expect(fab).to_be_visible();fab.tap()
    economy=page.locator('#r9Economy');expect(economy).to_be_visible()
    erow=economy.locator(f'[data-r9-plot="solar:{second["x"]}:{second["y"]}:{second_at}"]')
    expect(erow).to_have_attribute('data-r9-supply-state','construction')
    expect(erow.locator('.r9status')).to_contain_text('Production starts after completion')
    erow.locator('.r9status').scroll_into_view_if_needed();expect(erow.locator('.r9status')).to_be_in_viewport(ratio=1)
    expect(erow.locator('[data-r9-earn],[data-r9-inspect]')).to_have_count(0)
    done=economy.get_by_role('button',name='Done',exact=True)
    hit=done.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
    snap(page,out,f'crew-production-{page.viewport_size["width"]}-{mode}.png')
    page.touchscreen.tap(hit['x'],hit['y']);expect(economy).not_to_be_visible()
    panel=open_crew(page);b=row(second)
    # Wait for actual elapsed construction time to release a builder. There
    # must never be a guessed queue finish timestamp.
    expect(b).to_have_attribute('data-construction-status','active',timeout=25000)
    expect(b).to_have_attribute('data-placed-at',str(second_at))
    expect(b).to_contain_text('remaining');expect(a).to_have_count(0)
    construction_art(page,first,'complete',first_at)
    promoted_art=construction_art(page,second,'active',second_at)
    assert promoted_art['frame']!='prop-timber',promoted_art
    expect(panel.locator('.p1-construction-summary')).to_contain_text('1 of 1 builders busy · 0 waiting')
    assert page.evaluate("""()=>window.__crewNodes[2].isConnected"""),'queued plot review survived transition'
    snap(page,out,f'crew-{page.viewport_size["width"]}-{mode}.png')
    cold(page)
    # Reopen the actual saved construction queue. If real elapsed reload
    # crosses completion, the exact finished lot remains authoritative.
    panel=open_crew(page)
    result=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y),j=w.constructionJobAt(p.x,p.y);
      return {id:t.buildingId,at:t.placedAt,status:t.constructionStatus,job:j?.enqueuedAt||null}}""",second)
    assert result['id']=='solar' and result['at']==second_at and result['status'] in ('active','complete'),result
    if result['status']=='active':
        construction_art(page,second,'active',second_at)
        assert result['job']==second_at
        expect(panel.locator(f'[data-building-id="solar"][data-placed-at="{second_at}"]')).to_have_attribute('data-construction-status','active')
    page.wait_for_function("""p=>Codeopolis.game.world.tile(p.x,p.y)?.constructionStatus==='complete'""",arg=second,timeout=25000)
    expect(panel.locator(f'[data-building-id="solar"][data-placed-at="{second_at}"]')).to_have_count(0)
    construction_art(page,second,'complete',second_at)
    final=snapshot(page)
    assert final['owned']==second_paid['owned'] and final['solved']==second_paid['solved'] and final['tech']==second_paid['tech']
    assert len(final['placed'])==len(paid['placed'])+2
    assert page.evaluate('()=>window.Codeopolis.game.world.world.construction.queue.length')==0
    completed_supply=page.evaluate("""lot=>{const C=Codeopolis,w=C.game.world,t=w.tile(lot.x,lot.y),st=w.buildingSupplyStatus(lot.x,lot.y);return {at:t.placedAt,st,receipt:C.CitySupplyRuntime.latestProduction(state,w,lot.x,lot.y)||null}}""",second)
    assert completed_supply['at']==second_at and completed_supply['st']['state']!='construction',completed_supply
    assert completed_supply['receipt'] is None,'Completion without an actual eligible cycle must not fabricate production'
    print('Paid same-site commissioned recipe now reports actual operating constraint:',completed_supply,flush=True)
    # Both actual paid sites are now commissioned. Isolate a deterministic
    # funded, road-adjacent operating fixture using real road and stock model
    # operations (not fake learning credit). Pause/resume themselves must be
    # trusted phone touches; actual R9 recipes prove the resulting boundary.
    panel.get_by_role('button',name='Close',exact=True).tap()
    lots=[{'id':'solar','x':first['x'],'y':first['y'],'placedAt':first_at},
          {'id':'solar','x':second['x'],'y':second['y'],'placedAt':second_at}]
    check_directory_completed(page,lots,out,mode)
    setup=page.evaluate("""lots=>{const C=Codeopolis,w=C.game.world,M=C.CitySupplyModel,roads=[];
      for(const p of lots){if(w.buildingSupplyStatus(p.x,p.y).networkConnected)continue;
        const n=w.neighbors(p.x,p.y).find(n=>w.canSetRoad(n.x,n.y,true).ok&&!w.decorationAt?.(n.x,n.y));
        if(!n)return {ok:false,p};roads.push(w.setRoad(n.x,n.y,true));}
      M.grant(state,{compute:12},'test:producer-operation-stock');persist(false);
      return {ok:true,roads,states:lots.map(p=>w.buildingSupplyStatus(p.x,p.y)),compute:C.ConceptResources.balances(state).compute,
        money:state.money};}""",lots)
    assert setup['ok'] and all(r['ok'] for r in setup['roads']) and all(r['state']=='running' for r in setup['states']) and setup['compute']>=3 and setup['money']>=3,setup
    ready_lights=workshop_status(page,lots,[True,True],mode)
    # Explicitly locate the exact paid site, then close the inspector. The
    # marker is noninteractive over its real sprite and owns actual Canvas.
    panel=open_directory(page);target_lamp=lots[1]
    directory_touch(page,panel.get_by_role('button',name=f'Locate Wind Farm at plot {target_lamp["x"]}, {target_lamp["y"]}',exact=True))
    service=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,m=document.querySelector('#p1BuildingManager'),st=w.buildingServiceStatus(p.x,p.y),v=C.PlotServiceStatus.describe(st,true);
      return {at:w.tile(p.x,p.y).placedAt,city:st.city,view:v,hidden:{
        breakdown:m.querySelector('[data-plot-service-breakdown]').hidden,
        capacity:m.querySelector('[data-plot-capacity-copy]').hidden,review:m.querySelector('[data-plot-capacity-review]').hidden}};}""",target_lamp)
    assert service['at']==target_lamp['placedAt'] and service['hidden']=={'breakdown':not bool(service['view']['breakdown']),'capacity':not bool(service['view']['capacityReview']),'review':not bool(service['view']['capacityReview'])},service
    print('Real early paid city: explanation and review present only for actual service/capacity constraint:',service,flush=True)
    close_manager(page)
    workshop_pixels(page,target_lamp,mode,out)
    def open_economy():
        if not fab.is_visible():page.locator('.hud-dock-more').tap()
        expect(fab).to_be_visible();fab.tap();expect(economy).to_be_visible()
    def economy_row(p):
        return economy.locator(f'[data-r9-plot="solar:{p["x"]}:{p["y"]}:{p["placedAt"]}"]')
    def touch(button,selector):
        button.scroll_into_view_if_needed();expect(button).to_be_visible()
        hit=button.evaluate("""b=>{const r=b.getBoundingClientRect(),points=[.15,.5,.85].flatMap(x=>[.15,.5,.85].map(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))),
          box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,height:r.height,clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,scrollTop:e.scrollTop}};
          return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,own:points.every(p=>b.contains(p)),
          owners:points.map(p=>p?.tagName+'#'+(p?.id||'')+'.'+(p?.className||'')),
          button:box(b),details:box(b.closest('.p1-plot-details')),header:box(b.closest('.p1-manager-head')),manager:box(b.closest('#p1BuildingManager'))}}""")
        assert hit['own'] and min(hit['w'],hit['h'])>=44,hit
        page.evaluate(RECIPE_TOUCH_TRACE,selector)
        try:
            page.touchscreen.tap(hit['x'],hit['y'])
            trace=page.evaluate('()=>window.__recipeTouch')
        finally:
            page.evaluate('()=>window.__recipeTouchCleanup()')
        assert trace.get('trusted') and 'before' in trace and 'after' in trace and trace['before']==trace['after'],trace
        if selector=='[data-r9-inspect]':
            print('Original inspect touch exact bubble after nested dispatch:',page.viewport_size,trace['nested'],flush=True)
    open_economy();a,b=map(economy_row,lots)
    expect(a).to_have_attribute('data-r9-supply-state','running');expect(b).to_have_attribute('data-r9-supply-state','running')
    touch(b.locator('[data-r9-pause]'),'[data-r9-pause]')
    expect(b).to_have_attribute('data-r9-supply-state','plot-paused')
    expect(b.locator('.r9status')).to_contain_text('Paused at this plot')
    expect(a).to_have_attribute('data-r9-supply-state','running')
    paused_lights=workshop_status(page,lots,[True,False],mode)
    # Directly run the real exact recipe at a deterministic cycle boundary;
    # do not advance unrelated upkeep/tax or manufacture a judge result.
    proof=page.evaluate("""lots=>{const C=Codeopolis,w=C.game.world,R=C.CitySupplyRuntime,M=C.CitySupplyModel,
      read=()=>({money:state.money,resources:C.ConceptResources.balances(state),solved:[...state.solved],drafts:{...state.attempts},owned:[...state.buildings]}),
      run=p=>R.runBuilding(state,w,w.placedBuildings().find(b=>b.x===p.x&&b.y===p.y),{cycle:M.ensure(state).cycle+1}),
      before=read(),old=R.latestProduction(state,w,lots[1].x,lots[1].y)||null,paused=run(lots[1]),afterPause=read(),
      still=R.latestProduction(state,w,lots[1].x,lots[1].y)||null,live=run(lots[0]),after=read();
      persist(false);return {before,afterPause,after,old,still,paused,live,receipt:R.latestProduction(state,w,lots[0].x,lots[0].y)};}""",lots)
    assert proof['paused']['ran'] is False and proof['paused']['state']=='plot-paused' and proof['before']==proof['afterPause'] and proof['old']==proof['still'],proof
    assert proof['live']['ran'] and proof['live']['produced']['infrastructure']==2 and proof['receipt']==proof['live']['row'],proof
    assert proof['after']['money']==proof['before']['money']-1 and proof['after']['resources']['compute']==proof['before']['resources']['compute']-1,proof
    for k in ('solved','drafts','owned'):assert proof['after'][k]==proof['before'][k],proof
    cold(page);open_economy();b=economy_row(lots[1])
    expect(b).to_have_attribute('data-r9-supply-state','plot-paused')
    workshop_status(page,lots,[True,False],mode)
    expect(b.locator('[data-r9-pause]')).to_have_attribute('aria-pressed','true')
    inspect=b.locator('[data-r9-inspect]');inspect.scroll_into_view_if_needed();inspect.tap()
    expect(economy).not_to_be_visible();expect(manager).to_be_visible()
    assert page.evaluate('()=>Codeopolis.phaserCity.manager.selected().tile.placedAt')==second_at
    toggle=manager.locator('[data-plot-production-toggle]')
    expect(toggle).to_have_text('Resume this recipe')
    expect(manager.locator('[data-plot-service-supply]')).to_have_text('Production: Paused at this plot')
    # No scroll is needed for this ordinary producer's primary action: its
    # fixed header and the fixed Close must both own all nine points.
    # Include clipping/overlap/owner diagnostics to catch a shallow details
    # viewport, not just a Playwright visible flag.
    geom=toggle.evaluate("""b=>{const header=b.closest('.p1-manager-head'),m=b.closest('#p1BuildingManager'),
      close=m.querySelector('.p1-manager-close'),title=m.querySelector('.p1-manager-title'),tabs=document.querySelector('#codeopolisIonicShell ion-tab-bar'),
      box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,w:r.width,h:r.height}},
      review=e=>{const r=e.getBoundingClientRect(),p=[.1,.5,.9].flatMap(x=>[.15,.5,.85].map(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)));
        return {box:box(e),owned:p.every(n=>e.contains(n)),owners:p.map(n=>n?.tagName+'#'+(n?.id||'')+'.'+(n?.className||'')),
          readable:e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1,text:e.textContent}},
      a=review(b),c=review(close),t=box(title),h=box(header),n=box(tabs),
      inside=v=>v.left>=0&&v.right<=innerWidth&&v.top>=0&&v.bottom<=(n?.top||innerHeight),
      noOverlap=(a,b)=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top;
      return {a,c,title:t,head:h,tabs:n,manager:box(m),fixed:!!header&&header.parentElement===m&&!b.closest('.p1-plot-details'),
        fits:inside(a.box)&&inside(c.box)&&inside(t),separate:noOverlap(a.box,c.box)&&noOverlap(a.box,t)&&noOverlap(c.box,t),
        titleReadable:title.scrollWidth<=title.clientWidth+1&&title.scrollHeight<=title.clientHeight+1};}""")
    print('Recipe inspector fixed-header geometry at actual viewport',page.viewport_size,geom,flush=True)
    assert geom['fixed'] and geom['fits'] and geom['separate'] and geom['titleReadable'],geom
    for v in (geom['a'],geom['c']):assert min(v['box']['w'],v['box']['h'])>=44 and v['owned'] and v['readable'],geom
    snap(page,out,f'producer-paused-inspector-{page.viewport_size["width"]}-{mode}.png')
    touch(toggle,'[data-plot-production-toggle]')
    expect(toggle).to_have_text('Pause this recipe')
    workshop_status(page,lots,[True,True],mode)
    resumed=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,R=C.CitySupplyRuntime,M=C.CitySupplyModel,
      b=w.placedBuildings().find(b=>b.x===p.x&&b.y===p.y),before=C.ConceptResources.balances(state),r=R.runBuilding(state,w,b,{cycle:M.ensure(state).cycle+1}),
      after=C.ConceptResources.balances(state);persist(false);return {before,after,r,at:b.tile.placedAt}}""",lots[1])
    assert resumed['at']==second_at and resumed['r']['ran'] and resumed['r']['produced']['infrastructure']==2, resumed
    assert resumed['after']['compute']==resumed['before']['compute']-1,resumed
    cold(page);open_economy();expect(economy_row(lots[1]).locator('[data-r9-pause]')).to_have_attribute('aria-pressed','false')
    expect(economy_row(lots[1])).to_have_attribute('data-r9-supply-state','running')
    snap(page,out,f'producer-pause-{page.viewport_size["width"]}-{mode}.png')
    # Real paid producer, explicitly labeled storage-capacity fixture. No
    # fabricated payout: fill via actual bounded grant, then run the genuine
    # model recipe. The current warehouse policy still permits a zero grant
    # with input cost; the new forecast lets a player deliberately pause.
    producer=lots[0];a=economy_row(producer)
    room=page.evaluate("""()=>{const C=Codeopolis,M=C.CitySupplyModel,wallet=C.ConceptResources.ensure(state),
      missing=wallet.capacity.infrastructure-wallet.balances.infrastructure-1;
      M.grant(state,{infrastructure:Math.max(0,missing)},'test:capacity-headroom');persist(false);
      return {stored:wallet.balances.infrastructure,capacity:wallet.capacity.infrastructure}}""")
    assert room['stored']==room['capacity']-1,room
    expect(a.locator('.r9status')).to_contain_text('Only 1 of 2 Infrastructure fits')
    expect(a.locator('.r9status')).to_contain_text('Pause this recipe')
    expect(a).to_have_attribute('data-r9-output-limited','')
    workshop_status(page,lots,[True,True],mode)
    touch(economy.get_by_role('button',name='Done',exact=True),'#r9Economy [data-x]')
    check_storage_directory_attention(page,producer,'partial',out,mode)
    open_economy();a=economy_row(producer)
    def recipe_boundary():
        return page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,R=C.CitySupplyRuntime,M=C.CitySupplyModel,
          b=w.placedBuildings().find(b=>b.x===p.x&&b.y===p.y&&b.tile.placedAt===p.placedAt),
          read=()=>({money:state.money,resources:C.ConceptResources.balances(state),solved:state.solved,drafts:state.attempts,owned:state.buildings,history:state.codingRewards.history}),
          before=read(),old=R.latestProduction(state,w,p.x,p.y)||null,r=R.runBuilding(state,w,b,{cycle:M.ensure(state).cycle+1}),
          after=read(),receipt=R.latestProduction(state,w,p.x,p.y)||null;
          persist(false);return {before,after,old,r,receipt}}""",producer)
    partial=recipe_boundary()
    assert partial['r']['ran'] and partial['r']['produced']=={'infrastructure':1},partial
    assert partial['after']['resources']['infrastructure']==room['capacity'] and partial['receipt']==partial['r']['row'],partial
    assert partial['after']['resources']['compute']==partial['before']['resources']['compute']-1 and partial['after']['money']==partial['before']['money']-1,partial
    for k in ('solved','drafts','owned','history'):assert partial['after'][k]==partial['before'][k],partial
    expect(a.locator('.r9status')).to_contain_text('Storage full: Infrastructure')
    full_lights=workshop_status(page,lots,[False,False],mode)
    snap(page,out,f'producer-full-warning-{page.viewport_size["width"]}-{mode}.png')
    touch(a.locator('[data-r9-pause]'),'[data-r9-pause]')
    expect(a).to_have_attribute('data-r9-supply-state','plot-paused')
    stopped=recipe_boundary()
    assert not stopped['r']['ran'] and stopped['before']==stopped['after'] and stopped['old']==stopped['receipt'],stopped
    cold(page);open_economy();a=economy_row(producer);expect(a).to_have_attribute('data-r9-supply-state','plot-paused')
    workshop_status(page,lots,[False,False],mode)
    touch(economy.get_by_role('button',name='Done',exact=True),'#r9Economy [data-x]')
    check_storage_directory_attention(page,producer,'paused',out,mode)
    open_economy();a=economy_row(producer)
    touch(a.locator('[data-r9-inspect]'),'[data-r9-inspect]')
    expect(manager).to_be_visible()
    assert page.evaluate('()=>Codeopolis.phaserCity.manager.selected().tile.placedAt')==producer['placedAt']
    toggle=manager.locator('[data-plot-production-toggle]')
    touch(toggle,'[data-plot-production-toggle]')
    expect(manager.locator('[data-plot-service-supply]')).to_contain_text('Storage full: Infrastructure')
    zero=recipe_boundary()
    assert zero['r']['ran'] and zero['r']['produced']=={} and zero['receipt']['outputs']=={},zero
    assert zero['before']['resources']['infrastructure']==zero['after']['resources']['infrastructure']==room['capacity'],zero
    assert zero['after']['resources']['compute']==zero['before']['resources']['compute']-1 and zero['after']['money']==zero['before']['money']-1,zero
    for k in ('solved','drafts','owned','history'):assert zero['before'][k]==zero['after'][k],zero
    expect(manager.locator('[data-production-output]')).to_have_text('No supplies stored (storage full)')
    workshop_status(page,lots,[False,False],mode)
    # Deliberate model fixture frees two real stored supplies; not a fake
    # learning award or a UI purchase. The existing real recipe refills them.
    assert page.evaluate("()=>Codeopolis.ConceptResources.spend(state,{infrastructure:2},'test:free-output-storage').ok")
    expect(manager.locator('[data-plot-service-supply]')).to_have_text('Production: Ready for recipe cycle')
    freed_lights=workshop_status(page,lots,[True,True],mode)
    positive=recipe_boundary()
    assert positive['r']['ran'] and positive['r']['produced']=={'infrastructure':2} and positive['after']['resources']['infrastructure']==room['capacity'],positive
    expect(manager.locator('[data-production-output]')).to_have_text('+2 Infrastructure')
    workshop_status(page,lots,[False,False],mode)
    close_manager(page);cold(page);close_manager(page)
    workshop_status(page,lots,[False,False],mode)
    check_storage_directory_attention(page,producer,'full',out,mode)
    print('Truthful workshop state at both paid sites: ready / exact pause / full / freed room / refill and cold, actual receipts unchanged:',page.viewport_size,mode,ready_lights,paused_lights,full_lights,freed_lights,flush=True)
    print('Capacity fixture on actual paid Wind Farm: partial grant 1, trusted pause no cost, exact cold same plot, zero receipt and true freed-space +2',page.viewport_size,partial,stopped,zero,positive,flush=True)
    print('Actual two paid commissioned Wind Farms, trusted local pause/reload/inspector resume, isolated real funded recipe proof (not learning credit):',page.viewport_size,proof,resumed,flush=True)

    check_park_visitor(page,out,mode)
    check_paid_plot_capacity_review(page,lots[1],out,mode)
    print(f'{page.viewport_size} {mode}: two actual paid Wind Farms, same-name exact queued plot review, stable countdown controls, actual builder release, no premature upkeep/wear or repair, cold identity and commissioned upkeep: OK',flush=True)


def check_live_supply_source(page,origin,kind,out,mode):
    # Isolated, previously earned and paid Farm. The only fixture change
    # for its shortage is downward, through actual resource spend. Later
    # source labs are the existing disclosed model-placed capacity fixture.
    close_manager(page)
    setup=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,s=C.game.state,M=C.CitySupplyModel;
      const read=()=>({xp:s.xp,solved:s.solved,reward:s.codingRewards.history,attempts:s.attempts,current:s.current,owned:s.buildings});
      const before=JSON.stringify(read()),balance=C.ConceptResources.balances(s),spend={};
      for(const id of ['compute','research'])if(balance[id]>0)spend[id]=balance[id];
      if(Object.keys(spend).length&&!C.ConceptResources.spend(s,spend,'test:source-shortfall').ok)return {error:spend};
      persist(false);
      return {at:w.tile(p.x,p.y).placedAt,st:w.buildingSupplyStatus(p.x,p.y),spend,unchanged:before===JSON.stringify(read()),placed:w.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y,at:b.tile.placedAt}))};}""",origin)
    assert setup.get('unchanged') and setup['at']==origin['placedAt'] and setup['st']['state']=='shortage' and setup['st']['missing']['compute']==1,setup
    if kind=='catalog':assert not any(p['id']=='lab' for p in setup['placed']),setup
    else:assert any(p['id']=='lab' for p in setup['placed']),setup
    # Exact state is saved; cold reload must not invent supply or erase the
    # current producer identity. No study/reward claimed for fixture setup.
    cold(page);close_manager(page)
    fab=page.locator('.r9ef')
    if not fab.is_visible():page.locator('.hud-dock-more').tap()
    directory_touch(page,fab)
    economy=page.locator('#r9Economy');expect(economy).to_be_visible()
    row=economy.locator(f'[data-r9-plot="solar:{origin["x"]}:{origin["y"]}:{origin["placedAt"]}"]')
    expect(row).to_have_attribute('data-r9-supply-state','shortage')
    source=page.evaluate("p=>Codeopolis.phaserCity.economy.sourceOffer(p)",origin)
    assert source['kind']==kind and source['id']=='lab' and source['resource']=='compute' and source['quantity']==2,source
    expect(row.locator('.r9source')).to_contain_text('Local Compute source:')
    expect(row.locator('.r9source')).to_contain_text(source['name'])
    expect(row.locator('.r9source')).to_contain_text('up to 2 Compute per eligible cycle')
    action=row.locator('[data-r9-source]');expect(action).to_have_attribute('data-r9-source-kind',kind)
    if kind=='plot':
        assert any(p['id']==source['id'] and p['x']==source['x'] and p['y']==source['y'] and p['at']==source['placedAt'] for p in setup['placed']),source
        expect(row.locator('.r9source')).to_contain_text(f'tile {source["x"]}, {source["y"]}')
    page.evaluate("""()=>{const C=Codeopolis,ui=C.phaserCity.economy,w=C.game.world,cam=C.phaserCity.roads.scene.cameras.main,raw=ui.reviewSource;
      const read=()=>JSON.stringify({money:state.money,resources:C.ConceptResources.balances(state),solved:state.solved,current:state.current,attempts:state.attempts,
        owned:state.buildings,reward:state.codingRewards.history,tiles:w.world.tiles,selected:w.world.selected,tool:w.world.tool,goal:state.learningCity?.purchaseGoal,camera:[cam.scrollX,cam.scrollY,cam.zoom]});
      window.__sourceReview=null;window.__sourceTap=null;
      document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('[data-r9-source]');if(b)window.__sourceTap={trusted:e.isTrusted,type:e.pointerType,id:b.dataset.r9SourceId,kind:b.dataset.r9SourceKind};},{once:true,capture:true});
      ui.reviewSource=function(issue,source){const before=read();try{const ok=raw.call(this,issue,source);window.__sourceReview={ok,issue,source,unchanged:before===read()};return ok}finally{ui.reviewSource=raw}};}""")
    directory_touch(page,action)
    native=page.evaluate('()=>window.__sourceTap');proof=page.evaluate('()=>window.__sourceReview')
    assert native=={'trusted':True,'type':'touch','id':'lab','kind':kind} and proof['ok'] and proof['unchanged'] and proof['source']==source,(native,proof,source)
    assert all(proof['issue'][k]==origin[k] for k in origin),proof
    if kind=='catalog':
        expect(economy).to_be_hidden();catalog=page.locator('#p1BuildingCatalog');expect(catalog).to_be_visible()
        card=catalog.locator('[data-review-card="lab"]');expect(card).to_be_visible()
        expect(card).to_contain_text(source['name'])
        # The existing actual locked/unaffordable quote remains authoritative.
        expect(card.locator('[data-build-id="lab"]')).to_have_count(1)
        snap(page,out,f'supply-source-catalog-{page.viewport_size["width"]}-{mode}.png')
        directory_touch(page,catalog.get_by_role('button',name='Close building catalog',exact=True))
        expect(catalog).to_be_hidden()
    else:
        key=f'{source["id"]}:{source["x"]}:{source["y"]}:{source["placedAt"]}'
        candidate=economy.locator(f'[data-r9-plot="{key}"][data-r9-review]');expect(candidate).to_be_visible()
        assert candidate.evaluate("""r=>{const q=r.querySelector('strong').getBoundingClientRect(),b=r.closest('.r9body').getBoundingClientRect();return q.top>=b.top-1&&q.top<b.bottom&&q.left>=b.left&&q.right<=b.right}"""),source
        snap(page,out,f'supply-source-existing-{page.viewport_size["width"]}-{mode}.png')
        directory_touch(page,economy.get_by_role('button',name='Done',exact=True));expect(economy).to_be_hidden()
    print('Actual paid Wind Farm shortage, source from real recipe; cold exact source/catalog, trusted action nine points and unchanged quote/wallet/drafts/model:',page.viewport_size,mode,kind,source,native,flush=True)


def check_paid_plot_capacity_review(page,target_lamp,out,mode):
    # Isolated test city, after all genuine paid/crew/park routes. Additional
    # completed research labs use real placement/footprint and service rules,
    # not synthetic population, economy, a completed judge, or fake mastery.
    # The selected Farm remains the same previously earned, paid, cold lot.
    check_live_supply_source(page,target_lamp,'catalog',out,mode)
    close_manager(page)
    setup=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,s=C.game.state;
      const evidence=()=>JSON.stringify({solved:s.solved,current:s.current,attempts:s.attempts,reward:s.codingRewards.history,money:s.money,resources:C.ConceptResources.balances(s)});
      const before=evidence(),original=w.cityServiceSummary(),added=[];
      for(let i=0;i<8&&w.cityServiceSummary().workerDemand-w.cityServiceSummary().workers<8;i++){
        s.buildings.push('lab');let site=null;
        for(let y=0;y<w.world.height&&!site;y++)for(let x=0;x<w.world.width&&!site;x++)
          if(w.canPlaceBuilding('lab',x,y).ok&&!w.decorationAt?.(x,y))site={x,y};
        if(!site){s.buildings.pop();break}
        const result=w.placeBuilding('lab',site.x,site.y,{construction:false});
        if(!result.ok){s.buildings.pop();return {error:result,site,added}}
        added.push({...site,id:'lab',at:w.tile(site.x,site.y).placedAt,profile:w.serviceProfile(site.x,site.y)});
      }
      const st=w.buildingServiceStatus(p.x,p.y),view=C.PlotServiceStatus.describe(st,true);
      return {original,city:st.city,added,view,at:w.tile(p.x,p.y).placedAt,unchanged:before===evidence()};}""",target_lamp)
    assert setup.get('unchanged') and setup['at']==target_lamp['placedAt'] and setup['added'] and setup['city']['workerDemand']>setup['city']['workers'],setup
    assert any(row['kind']=='workforce' for row in setup['view']['capacityReview']['rows']),setup
    print('Disclosed extra model-placed labs (not earned) on real paid Farm test save; true workforce shortfall with no ledger or population assignment:',setup,flush=True)
    close_manager(page)
    panel=open_directory(page)
    directory_touch(page,panel.get_by_role('button',name=f'Locate Wind Farm at plot {target_lamp["x"]}, {target_lamp["y"]}',exact=True))
    manager=page.locator('#p1BuildingManager');expect(manager).to_be_visible()
    # Compare the live DOM and live model in one generation (population
    # ticks legitimately refresh percentages while the player scrolls).
    details=manager.get_by_role('button',name='Details',exact=True)
    if details.is_visible():directory_touch(page,details)
    line=manager.locator('[data-plot-service-breakdown]')
    cap=manager.locator('[data-plot-capacity-copy]')
    review=manager.locator('[data-plot-capacity-review]')
    # Verify a genuine shortage before attempting to scroll a hidden line.
    model=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),st=w.buildingServiceStatus(p.x,p.y);return {at:t.placedAt,city:st.city,view:C.PlotServiceStatus.describe(st,true)};}""",target_lamp)
    assert model['at']==target_lamp['placedAt'] and model['view']['breakdown'] and model['view']['capacityReview'],model
    print('Actual capacity fixture before scrolling: ' ,model,flush=True)
    expect(line).to_be_visible();expect(cap).to_be_visible()
    for explanation in (line,cap):
        explanation.scroll_into_view_if_needed();expect(explanation).to_be_in_viewport(ratio=1)
        assert explanation.evaluate("""e=>{const r=e.getBoundingClientRect(),d=e.closest('.p1-plot-details').getBoundingClientRect();
           return e.scrollWidth<=e.clientWidth+1&&r.left>=d.left-1&&r.right<=d.right+1&&r.top>=d.top-1&&r.bottom<=d.bottom+1;}""")
    expect(review).to_be_visible();review.scroll_into_view_if_needed()
    expected=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),st=C.PlotServiceStatus.describe(w.buildingServiceStatus(p.x,p.y),true),
      m=document.querySelector('#p1BuildingManager'),b=m.querySelector('[data-plot-capacity-review]');
      return {id:t.buildingId,at:t.placedAt,breakdown:st.breakdown,review:st.capacityReview,
        actual:{breakdown:m.querySelector('[data-plot-service-breakdown]').textContent,capacity:m.querySelector('[data-plot-capacity-copy]').textContent,kind:b.dataset.capacityKind}};}""",target_lamp)
    assert expected['id']=='solar' and expected['at']==target_lamp['placedAt'] and expected['review'] and expected['breakdown'],expected
    assert expected['actual']=={'breakdown':expected['breakdown']['text'],'capacity':expected['review']['text'],'kind':expected['review']['kind']},expected
    # Forward the real action while recording the exact synchronous state.
    page.evaluate("""()=>{const C=Codeopolis,ui=C.phaserCity.services,w=C.game.world,scene=C.phaserCity.roads.scene,raw=ui.openCapacity;
      const read=()=>JSON.stringify({money:state.money,resources:C.ConceptResources.balances(state),solved:state.solved,current:state.current,attempts:state.attempts,
        owned:state.buildings,reward:state.codingRewards.history,tiles:w.world.tiles,selected:w.world.selected,tool:w.world.tool,camera:[scene.cameras.main.scrollX,scene.cameras.main.scrollY,scene.cameras.main.zoom]});
      window.__plotCapacityReview=null;window.__plotCapacityTap=null;
      document.addEventListener('pointerdown',e=>{const button=e.target.closest?.('[data-plot-capacity-review]');if(button)window.__plotCapacityTap={trusted:e.isTrusted,type:e.pointerType,kind:button.dataset.capacityKind};},{capture:true,once:true});
      ui.openCapacity=function(kind){const before=read();try{const ok=raw.call(this,kind);
        window.__plotCapacityReview={kind,ok,unchanged:before===read(),selected:w.world.selected};return ok;}finally{ui.openCapacity=raw}};}""")
    directory_touch(page,review)
    services=page.locator('#p1ServicesPanel');expect(services).to_be_visible();expect(manager).to_be_hidden()
    evidence=page.evaluate('()=>window.__plotCapacityReview')
    native=page.evaluate('()=>window.__plotCapacityTap');assert native=={'trusted':True,'type':'touch','kind':expected['review']['kind']},native
    assert evidence=={'kind':expected['review']['kind'],'ok':True,'unchanged':True,'selected':{'x':target_lamp['x'],'y':target_lamp['y']}},evidence
    card=services.locator({'power':'[data-service-power]','workforce':'[data-service-card="workforce"]','housing':'[data-service-card="housing"]'}[expected['review']['kind']])
    expect(card).to_be_visible()
    assert card.evaluate("""e=>{const r=e.getBoundingClientRect(),p=e.closest('#p1ServicesPanel').getBoundingClientRect(),head=e.closest('#p1ServicesPanel').querySelector('.p1-services-head').getBoundingClientRect();
      return r.top>=head.bottom-1&&r.top<p.bottom&&r.left>=p.left&&r.right<=p.right;}"""),evidence
    snap(page,out,f'plot-capacity-review-{page.viewport_size["width"]}-{mode}.png')
    directory_touch(page,services.get_by_role('button',name='Close services',exact=True));expect(services).to_be_hidden()
    print('Actual paid commissioned plot service multiplier and capacity review, cold-earned city, native exact plot and unchanged wallet/drafts/model/camera:',page.viewport_size,mode,expected,evidence,flush=True)
    check_live_supply_source(page,target_lamp,'plot',out,mode)

def check_dry_paid_preview(page,paid,mode,out):
    hud=page.locator('.p1-placement-hud')
    status=hud.locator('[data-placement-status]')
    impact=hud.locator('[data-placement-impact]')
    cancel=hud.get_by_role('button',name='Cancel',exact=True)
    def boundary():
        return page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,e=w.ensureEditState(),p=C.phaserCity,cam=p.game.scene.getScene('CodeopolisCity').cameras.main;
          return {camera:[cam.scrollX,cam.scrollY,cam.zoom],inventory:w.inventory(),tiles:JSON.stringify(w.world.tiles),selected:w.world.selected,
            stats:JSON.stringify(w.world.stats),undo:e.undo.length,tx:!!e.tx,
            resources:C.ConceptResources.balances(state),xp:state.xp,solved:[...state.solved],
            rewards:state.codingRewards?.history||[],current:state.current};}""")
    def preview(target,ok):
        observed=page.evaluate("""()=>{const p=Codeopolis.phaserCity.placement,v=p.preview;
          return {target:p.previewTarget,active:!!v?.active,visible:!!v?.visible,
            interactive:!!v?.input,children:v?.list?.map(c=>({visible:c.visible,interactive:!!c.input,text:c.text||null}))||[]};}""")
        assert observed['target'] and observed['target']['id']=='solar' and observed['target']['ok']==ok,observed
        assert [observed['target']['x'],observed['target']['y']]==[target['x'],target['y']],(target,observed)
        assert observed['active'] and observed['visible'] and not observed['interactive'] and all(c['visible'] and not c['interactive'] for c in observed['children']),observed
        assert len(observed['children'])==2 and observed['children'][1]['text'].startswith('✓' if ok else '✕'),observed
        assert observed['target']['cells']==[{'x':target['x'],'y':target['y']}],observed
        hit=cancel.evaluate("""b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&
          r.top>=0&&r.bottom<=innerHeight&&[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}""")
        assert hit,observed
        return observed
    def touch(kind,point=None):
        device.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':point['px'],'y':point['py'],'id':1}] if point else []})
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    # A held, trusted touch must predict a real occupied tile without changing
    # any world/ledger state; rejected release must keep the inventory and
    # exact error. Then a valid dry touch is cancelled, not purchased.
    def occupied():
        samples=R14.aimed_map_points(page,rejected=True)
        return next((p for p in samples if page.evaluate(
            """p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);return !!(t?.buildingId||t?.occupiedBy)}""",p)),None),samples
    device=page.context.new_cdp_session(page)
    blocked,candidates=occupied()
    # A cold short-phone view may legitimately be framed at bare land. Pan
    # the actual canvas, as a player can during paid placement. Never write
    # the camera or city from the test just to make an illegal plot visible.
    for step in range(8):
        if blocked:break
        drag=page.evaluate("""()=>{
          const C=Codeopolis,s=C.phaserCity.placement.scene,w=C.game.world,
            c=s.game.canvas,r=c.getBoundingClientRect(),cam=s.cameras.main,scale=s.scale;
          const sx=scale.baseSize.width/r.width,sy=scale.baseSize.height/r.height;
          const p=(x,y)=>cam.getWorldPoint((x-r.left)*sx,(y-r.top)*sy);
          const a=p(r.left,r.top),b=p(r.right,r.top),d=p(r.left,r.bottom);
          const u=b.x-a.x,v=b.y-a.y,m=d.x-a.x,n=d.y-a.y,det=u*n-v*m;
          if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
          const left=Math.max(12,r.left+12),right=Math.min(innerWidth-12,r.right-12),
            top=Math.max(65,r.top+12),bottom=Math.min(innerHeight-100,r.bottom-12);
          const free=[];for(let y=top;y<=bottom;y+=12)for(let x=left;x<=right;x+=12)
            if(document.elementFromPoint(x,y)===c)free.push({x,y});
          const center={x:(left+right)/2,y:(top+bottom)/2};
          free.sort((x,y)=>Math.hypot(x.x-center.x,x.y-center.y)-Math.hypot(y.x-center.x,y.y-center.y));
          const goal=free[0];if(!goal)return null;
          const plots=w.placedBuildings().map(t=>{const z=s.toWorld(t.x,t.y),dx=z.x-a.x,dy=z.y-a.y;
            const px=r.left+(dx*n-dy*m)/det*r.width,py=r.top+(u*dy-v*dx)/det*r.height;
            return {id:t.id,x:t.x,y:t.y,px,py,d:Math.hypot(goal.x-px,goal.y-py)}});
          plots.sort((a,b)=>a.d-b.d);const t=plots[0];if(!t)return null;
          const dx=goal.x-t.px,dy=goal.y-t.py,dist=Math.hypot(dx,dy);
          for(const f of [1,.8,.6,.4,.25]){const ratio=Math.min(1,100/Math.max(1,dist))*f;
            const x=Math.round(dx*ratio),y=Math.round(dy*ratio);if(Math.hypot(x,y)<12)continue;
            for(const a of free){const b={x:a.x+x,y:a.y+y};
              if([0,.25,.5,.75,1].every(k=>document.elementFromPoint(a.x+x*k,a.y+y*k)===c))
                return {a,b,target:t,goal,camera:[cam.scrollX,cam.scrollY,cam.zoom]};}}
          return {target:t,goal,free:free.length,camera:[cam.scrollX,cam.scrollY,cam.zoom]};
        }""")
        assert drag and 'a' in drag,('No native canvas-owned pan towards an actual occupied site',drag,candidates)
        before_pan=boundary()
        device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':drag['a']['x'],'y':drag['a']['y'],'id':1}]})
        device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':drag['b']['x'],'y':drag['b']['y'],'id':1}]})
        touch('touchEnd')
        after_pan=boundary()
        assert after_pan['camera']!=before_pan['camera'],('Native drag failed to pan',drag,after_pan)
        assert {k:v for k,v in before_pan.items() if k!='camera'}=={k:v for k,v in after_pan.items() if k!='camera'},(before_pan,after_pan)
        assert page.evaluate("()=>{const p=Codeopolis.phaserCity.placement;return !p.down&&!p.stagedPlacement&&!p.preview&&window.__r14Placement.receipts.length===0}")
        expect(hud.locator('[data-placement-confirm]')).to_be_disabled()
        no_charge(page,paid)
        blocked,candidates=occupied()
        print('Actual native paid-placement pan toward occupied plot, no staging or edit',page.viewport_size,drag,after_pan['camera'],blocked,flush=True)
    assert blocked,('No actual visible occupied footprint after genuine pan',page.viewport_size,candidates,snapshot(page))
    prior=boundary()
    touch('touchStart',blocked)
    rejected=preview(blocked,False)
    expect(status).to_contain_text('Blocked · Another building occupies part of this footprint')
    expect(impact).to_be_hidden()
    assert page.evaluate('()=>!Codeopolis.phaserCity.placement.impactPreview')
    assert boundary()==prior,'Blocked preview changed city model'
    snap(page,out,f'placement-blocked-{page.viewport_size["width"]}-{mode}.png')
    touch('touchEnd')
    expect(status).to_contain_text(rejected['target']['reason'])
    assert boundary()==prior and page.locator('.city-placement-cue').count()==0
    trace=page.evaluate('()=>window.__r14Placement')
    assert any(e['trusted'] and e['canvas'] and e['type']=='touch' for e in trace['dom']),trace
    assert trace['receipts']==[{'kind':'placement:rejected','id':'solar','x':blocked['x'],'y':blocked['y'],'reason':rejected['target']['reason'],'at':trace['receipts'][0]['at']}],trace
    valid=R14.aimed_map_points(page)[0]
    touch('touchStart',valid);preview(valid,True)
    expect(status).to_contain_text('Select this tile · 0 extra cost')
    expect(impact).to_be_visible()
    forecast=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,forecast=C.phaserCity.placement.impactPreview;
      const road=w.neighbors(p.x,p.y).some(n=>w.tile(n.x,n.y)?.road);
      const el=document.querySelector('[data-placement-impact]'),r=el.getBoundingClientRect(),cs=getComputedStyle(el);
      return {forecast,road,text:el.textContent,static:cs.animationName==='none',
        readable:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>0&&el.scrollHeight<=el.clientHeight+1};
    }""",valid)
    assert forecast['forecast'] and forecast['forecast']['id']=='solar' and [forecast['forecast']['x'],forecast['forecast']['y']]==[valid['x'],valid['y']],forecast
    assert forecast['forecast']['roadConnected']==forecast['road'] and forecast['readable'] and forecast['static'],forecast
    assert 'Completed-site estimate today' in forecast['text'] and ('Road connected' if forecast['road'] else 'No road') in forecast['text'],forecast
    if not forecast['road']:assert forecast['forecast']['gridSupplyDelta']==0 and forecast['forecast']['newlyPowered']==[] and '0 grid power' in forecast['text'],forecast
    assert boundary()==prior
    snap(page,out,f'placement-ready-{page.viewport_size["width"]}-{mode}.png')
    touch('touchCancel')
    expect(status).to_contain_text('Select a tile, then Build')
    expect(impact).to_be_hidden()
    assert page.evaluate('()=>!Codeopolis.phaserCity.placement.preview&&!Codeopolis.phaserCity.placement.down&&!Codeopolis.phaserCity.placement.impactPreview')
    assert boundary()==prior and page.evaluate('()=>window.__r14Placement.receipts.length')==1
    # A completed tap is now still a ghost: no placement or receipt until
    # a separate deliberate Build. Cancel that selected target with an
    # actual owned control and resume the exact paid inventory.
    touch('touchStart',valid);touch('touchEnd')
    expect(hud.locator('[data-placement-confirm]')).to_be_enabled()
    assert boundary()==prior and page.evaluate('()=>window.__r14Placement.receipts.length')==1
    assert page.evaluate("p=>{const s=Codeopolis.phaserCity.placement.stagedPlacement;return s?.x===p.x&&s?.y===p.y&&s?.id==='solar'}",valid)
    cancel_touch(page,hud,out,f'placement-staged-cancel-{page.viewport_size["width"]}-{mode}.png')
    no_charge(page,paid);resume(page);R14.wait_city(page)
    assert page.evaluate('()=>!Codeopolis.phaserCity.placement.stagedPlacement')
    no_charge(page,paid)
    print('Trusted held occupied rejection and valid dry touch cancellation, exact static impact/footprint and nine owned Cancel points',page.viewport_size,mode,rejected,forecast,flush=True)
    return valid

def check_selected_plot_name(page,site,mode,out):
    # Exact paid and commissioned Wind Farm from the preceding real route.
    # No synthetic selection or camera writes: directory Locate, Close,
    # optional Clear map, trusted pinch/pan and a genuine final plot tap.
    lot=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);
      return {id:t.buildingId,x:p.x,y:p.y,placedAt:t.placedAt,name:w.buildingDef(t.buildingId).name};}""",site)
    assert lot['id']=='solar' and lot['name']=='Wind Farm',lot
    def durable():
        return page.evaluate("""()=>{const C=Codeopolis,w=C.game.world;return {current:state.current,solved:state.solved,owned:state.buildings,drafts:state.attempts,
          reward:state.codingRewards.history,resources:C.ConceptResources.balances(state),
          plots:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt,b.tile.level||1]).sort((a,b)=>a[2]-b[2]||a[1]-b[1])}}""")
    before=durable()
    panel=open_directory(page);directory_touch(page,panel.get_by_role('button',name=f'Locate Wind Farm at plot {lot["x"]}, {lot["y"]}',exact=True))
    manager=page.locator('#p1BuildingManager');expect(manager).to_be_visible()
    expect(manager.locator('.p1-manager-title')).to_contain_text('Wind Farm')
    page.wait_for_function("()=>!Codeopolis.phaserCity.roads.scene.cameras.main.panEffect.isRunning&&!Codeopolis.phaserCity.roads.scene.cameras.main.zoomEffect.isRunning")
    directory_touch(page,manager.get_by_role('button',name='Close',exact=True));expect(manager).to_be_hidden()
    more=page.locator('.hud-dock-more')
    if more.get_attribute('aria-expanded')!='true':directory_touch(page,more)
    directory_touch(page,page.locator('.hud-map-clear-control'))
    restore=page.locator('.hud-map-restore');expect(restore).to_be_visible()
    def frame():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    def camera():
        return page.evaluate('()=>{const c=Codeopolis.phaserCity.roads.scene.cameras.main;return [c.scrollX,c.scrollY,c.zoom]}')
    def read(target=None):
        return page.evaluate("""p=>{const C=Codeopolis,s=C.phaserCity.roads.scene,c=s.game.canvas,cam=s.cameras.main,r=c.getBoundingClientRect(),w=C.game.world,l=s.selectedPlotLabel;
          const art=s.buildingRefs.get(p.x+','+p.y)?.image,box=l?.getBounds(),roof=art?.getBounds(),v=cam.worldView;
          const project=(x,y)=>({x:r.left+(x-v.x)*r.width/v.width,y:r.top+(y-v.y)*r.height/v.height});
          const a=box&&project(box.x,box.y),b=box&&project(box.right,box.bottom);
          const safe=box&&[.08,.5,.92].every(x=>[.08,.5,.92].every(y=>document.elementFromPoint(a.x+(b.x-a.x)*x,a.y+(b.y-a.y)*y)===c));
          const plain=q=>q&&{x:q.x,y:q.y,width:q.width,height:q.height};
          const artBoxes=[...s.buildingRefs.values()].map(q=>q.image?.getBounds?.()).filter(Boolean);
          const warning=s.children.getByName('plot-service:'+p.x+','+p.y);
          const badges=s.children.list.filter(o=>o!==l&&o.type==='Text'&&o.active&&o.visible&&o.depth>=9999).map(o=>o.getBounds());
          const venues=[...s.systemVenueAnchors.values()].filter(a=>a.label?.visible).map(a=>a.label.getBounds());
          const overlaps=(a,b)=>a.x+a.width>b.x&&b.x+b.width>a.x&&a.y+a.height>b.y&&b.y+b.height>a.y;
          const gap=5/Math.min(r.width/cam.width,r.height/cam.height)/cam.zoom;
          const obstacles=[...artBoxes.map(b=>({kind:'art',b})),...badges.map(b=>({kind:'badge',b})),...venues.map(b=>({kind:'venue',b})),
            ...(s.snapshot.roads||[]).map(t=>{const p=s.toWorld(t.x,t.y);return {kind:'road',b:{x:p.x-34,y:p.y-36,width:82,height:54}}}),
            ...(s.livingCitizens||[]).filter(t=>t.sprite?.active&&t.sprite.visible!==false).map(t=>({kind:'citizen',b:t.sprite.getBounds()}))];
          const slots=box&&roof&&[[roof.centerX,roof.y-gap],[roof.centerX,roof.y-gap-box.height-gap],[roof.centerX,roof.y-gap-2*(box.height+gap)],
            [roof.x-gap-box.width/2,roof.centerY+box.height/2],[roof.right+gap+box.width/2,roof.centerY+box.height/2],
            [roof.x-gap-box.width/2,roof.y-gap],[roof.right+gap+box.width/2,roof.y-gap],
            [roof.centerX,roof.bottom+gap+box.height],[roof.x-gap-box.width/2,roof.bottom+gap+box.height],[roof.right+gap+box.width/2,roof.bottom+gap+box.height]].map(([x,y])=>{
            const q={x:x-box.width/2,y:y-box.height,width:box.width,height:box.height},lo=project(q.x,q.y),hi=project(q.x+q.width,q.y+q.height);
            const collision=obstacles.filter(o=>overlaps({x:q.x-gap,y:q.y-gap,width:q.width+2*gap,height:q.height+2*gap},o.b)).map(o=>({kind:o.kind,b:plain(o.b)}));
            const clipped=lo.x<Math.max(0,r.left)+2||lo.y<Math.max(0,r.top)+2||hi.x>Math.min(innerWidth,r.right)-2||hi.y>Math.min(innerHeight,r.bottom)-2;
            const owner=[.08,.5,.92].flatMap(a=>[.08,.5,.92].map(b=>{const el=document.elementFromPoint(lo.x+(hi.x-lo.x)*a,lo.y+(hi.y-lo.y)*b);return el===c?'CANVAS':el?.tagName+'#'+el?.id+'.'+el?.className}));
            return {screen:[lo.x,lo.y,hi.x,hi.y],collision,clipped,owner,legal:!collision.length&&!clipped&&owner.every(t=>t==='CANVAS')};
          });
          return {identity:s.selectedPlotIdentity,selection:w.world.selected,tool:w.world.tool?.mode,lotAt:w.tile(p.x,p.y)?.placedAt,slots,
            roofScreen:roof&&[project(roof.x,roof.y),project(roof.right,roof.bottom)],gesture:window.__selectedNameGestures,
            text:l?.text,visible:!!l?.visible,render:!!l&&cam.renderList.includes(l),alpha:l?.alpha,input:!!l?.input,tween:!!l&&s.tweens.isTweening(l),
            font:l&&parseFloat(l.style.fontSize)*l.scaleX*cam.zoom*r.width/cam.width,box:plain(box),roof:plain(roof),safe,
            warning:warning&&{text:warning.text,visible:warning.visible,bounds:plain(warning.getBounds())},
            blocked:box&&[...artBoxes,...badges,...venues].some(o=>overlaps(box,o)),
            camera:[cam.scrollX,cam.scrollY,cam.zoom],canvas:plain(r),screen:a&&[a.x,a.y,b.x,b.y]};}""",target or lot)
    def proof(target=None):
        expected=target or lot
        try:
            page.wait_for_function("""()=>{const s=Codeopolis.phaserCity.roads.scene,l=s.selectedPlotLabel;
              return l?.active&&l.visible&&s.cameras.main.renderList.includes(l);}""",timeout=8000)
        except Exception:
            print('Selected name unavailable, exact layout and native gesture evidence:',read(expected),flush=True)
            raise
        q=read(expected)
        assert q['selection']=={'x':expected['x'],'y':expected['y']} and q['lotAt']==expected['placedAt'] and q['identity'].startswith(f'{expected["id"]}:{expected["x"]}:{expected["y"]}:{expected["placedAt"]}:') and q['text']==expected['name'],q
        assert q['visible'] and q['render'] and q['alpha']==1 and not q['input'] and not q['tween'] and 11<=q['font']<=15 and q['safe'] and not q['blocked'],q
        assert q['warning'] and q['warning']['visible'],q
        assert durable()==before,(before,durable())
        return q
    initial=proof()
    page.evaluate("""()=>{const c=Codeopolis.phaserCity.game.canvas;window.__selectedNameGestures=[];
      for(const t of ['touchstart','touchmove','touchend','touchcancel'])c.addEventListener(t,e=>window.__selectedNameGestures.push({type:t,trusted:e.isTrusted,points:[...e.touches].map(p=>[p.clientX,p.clientY])}),{capture:true,passive:true});}""")
    device=page.context.new_cdp_session(page)
    def pinch(expand):
        fingers=page.evaluate("""p=>{const C=Codeopolis,s=C.phaserCity.roads.scene,c=s.game.canvas,r=c.getBoundingClientRect(),cam=s.cameras.main,v=cam.worldView;
          const q=s.toWorld(p.x,p.y),cx=r.left+(q.x-v.x)*r.width/v.width,cy=r.top+(q.y-v.y)*r.height/v.height;
          const options=[];for(let y=r.top+12;y<r.bottom-12;y+=8)for(let x=r.left+52;x<r.right-52;x+=8)
            if([-48,-22,0,22,48].every(dx=>document.elementFromPoint(x+dx,y)===c))options.push({x,y,d:Math.hypot(x-cx,y-cy)});
          return options.sort((a,b)=>a.d-b.d)[0]||null;}""",lot)
        assert fingers,('No real two-touch canvas room',read())
        pose=camera()
        def midpoint_world():
            return page.evaluate("""p=>{const s=Codeopolis.phaserCity.roads.scene,c=s.game.canvas,cam=s.cameras.main,r=c.getBoundingClientRect(),v=cam.worldView;
              return [v.x+(p.x-r.left)*v.width/r.width,v.y+(p.y-r.top)*v.height/r.height];}""",fingers)
        anchor=midpoint_world();a,b=(22,48) if expand else (48,22)
        def pair(distance):return [{'x':fingers['x']-distance,'y':fingers['y'],'id':0},{'x':fingers['x']+distance,'y':fingers['y'],'id':1}]
        device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pair(a)})
        frame()
        device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':pair(b)})
        frame()
        device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});frame()
        actual=camera();after_anchor=midpoint_world()
        traces=page.evaluate('()=>window.__selectedNameGestures.slice(-8)')
        assert (actual[2]>pose[2] if expand else actual[2]<pose[2]),(pose,actual,fingers,traces)
        assert any(t['type']=='touchstart' and t['trusted'] and len(t['points'])==2 for t in traces) and any(t['type']=='touchmove' and t['trusted'] and len(t['points'])==2 for t in traces),(traces,pose,actual)
        # The centered anchor must stay fixed unless the actual map extent
        # forces a clamp. A zoom-out can make the whole map narrower than
        # the viewport; then the only correct camera is centered on it.
        geom=page.evaluate("""p=>{const s=Codeopolis.phaserCity.roads.scene,c=s.game.canvas,cam=s.cameras.main,r=c.getBoundingClientRect();
          return {point:[(p.x-r.left)*cam.width/r.width,(p.y-r.top)*cam.height/r.height],viewport:[cam.width,cam.height],world:[s.layout.worldWidth,s.layout.worldHeight],round:cam.roundPixels};}""",fingers)
        expected=[];unbounded=[]
        for coord,screen,view,extent in zip(anchor,geom['point'],geom['viewport'],geom['world']):
            shown=view/actual[2];ideal=coord-view/2-(screen-view/2)/actual[2]
            unbounded.append(ideal)
            edge=(shown-view)/2
            framed=extent/2-view/2 if shown>=extent else min(max(ideal,edge),extent-shown+edge)
            expected.append(int(framed//1) if geom['round'] else framed)
        print('Native selected-name pinch projection:',{'pose':pose,'actual':actual,'anchor':anchor,'after':after_anchor,'fingers':fingers,'trace':traces,'geometry':geom,'ideal':unbounded,'expected':expected},flush=True)
        assert all(abs(x-y)<=2 for x,y in zip(actual[:2],expected)),(anchor,after_anchor,pose,actual,geom,expected,traces)
    def settled_layout():
        page.wait_for_function("""()=>{const s=Codeopolis.phaserCity.roads.scene,c=s.cameras.main,k=JSON.parse(s.selectedPlotLayoutKey||'[]');
          return s.selectedPlotLabel?.active&&k[9]===c.zoom&&k[10]===c.scrollX&&k[11]===c.scrollY;}""",timeout=8000)
        frame()
    auto_restored=[]
    def clear_state():
        return page.evaluate("""()=>{const h=Codeopolis.phaserCity.host,r=h.querySelector('.hud-map-restore'),m=h.querySelector('.hud-dock-more'),dock=h.querySelector('.hud-dock');
          return {clear:h.classList.contains('hud-map-clear'),restoreHidden:r?.hidden,moreVisibility:getComputedStyle(m).visibility,dockOpen:dock.classList.contains('hud-dock-open')};}""")
    def inspect_exact(target):
        before_clear=clear_state()
        assert before_clear['clear']==(not before_clear['restoreHidden']),before_clear
        point=page.wait_for_function("""p=>{const s=Codeopolis.phaserCity.roads.scene,c=s.game.canvas,cam=s.cameras.main,r=c.getBoundingClientRect(),v=cam.worldView;
          for(const dx of [0,-.2,.2])for(const dy of [0,-.2,.2]){const q=s.toWorld(p.x+dx,p.y+dy),x=Math.round(r.left+(q.x-v.x)*r.width/v.width),y=Math.round(r.top+(q.y-v.y)*r.height/v.height),
            t=s.fromWorld(...(()=>{const z=cam.getWorldPoint((x-r.left)*s.scale.baseSize.width/r.width,(y-r.top)*s.scale.baseSize.height/r.height);return [z.x,z.y]})());
            if(t.x===p.x&&t.y===p.y&&document.elementFromPoint(x,y)===c)return {x,y};}return null;}""",arg=target,timeout=5000).json_value()
        assert point,('No real owned map point for exact lot',target,read(target))
        page.evaluate("""()=>{const c=Codeopolis.phaserCity.game.canvas;window.__selectedNameNative=null;c.addEventListener('pointerdown',e=>window.__selectedNameNative={trusted:e.isTrusted,type:e.pointerType},{once:true,capture:true})}""")
        page.touchscreen.tap(point['x'],point['y']);expect(manager).to_be_visible()
        assert page.evaluate('()=>window.__selectedNameNative')=={'trusted':True,'type':'touch'}
        expect(manager.locator('.p1-manager-title')).to_contain_text(target['name'])
        assert page.evaluate("p=>{const w=Codeopolis.game.world;return w.world.selected?.x===p.x&&w.world.selected?.y===p.y&&w.tile(p.x,p.y)?.placedAt===p.placedAt}",target),target
        # A real inspector intentionally cancels Clear map: the UI must
        # restore the existing controls rather than leave its own modal
        # without an exit. This is the actual 390px fallback path.
        expect(restore).to_be_hidden()
        page.wait_for_function("()=>!Codeopolis.phaserCity.host.classList.contains('hud-map-clear')")
        modal_state=clear_state()
        assert not modal_state['clear'] and modal_state['restoreHidden'],modal_state
        directory_touch(page,manager.get_by_role('button',name='Close',exact=True))
        expect(manager).to_be_hidden()
        after_clear=clear_state()
        assert not after_clear['clear'] and after_clear['restoreHidden'] and after_clear['moreVisibility']=='visible',after_clear
        if before_clear['clear']:
            auto_restored.append({'target':target,'before':before_clear,'modal':modal_state,'after':after_clear})
            print('Exact native inspector intentionally restored map controls:',auto_restored[-1],flush=True)
    def near_proof():
        # A hidden name is correct only if *every* nearby slot really
        # collides/clips/is occluded. Reframe with genuine native input to
        # prove visible near text, never assign the camera/selection state.
        settled_layout();q=read()
        if q['visible']:return proof()
        for _ in range(3):
            print('Selected-name near actual safe fallback:',q,flush=True)
            assert q['selection']=={'x':lot['x'],'y':lot['y']} and q['lotAt']==lot['placedAt'] and q['text']==lot['name'] and q['tool']=='inspect' and q['slots'] and all(not s['legal'] for s in q['slots']),q
            assert durable()==before,(before,durable())
            candidates=[s for s in q['slots'] if not s['collision']]
            assert candidates,('No collision-free near candidate to frame',q)
            r=q['canvas'];cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
            def delta(s):
                x,y,right,bottom=s['screen'];return cx-(x+right)/2,cy-(y+bottom)/2
            dx,dy=delta(min(candidates,key=lambda s:sum(abs(v) for v in delta(s))))
            clamp=lambda v,lim:round(min(lim,max(-lim,v)))
            dx,dy=clamp(dx,round(r['width']*.30)),clamp(dy,round(r['height']*.30))
            assert abs(dx)+abs(dy)>8,q
            gesture=page.evaluate("""d=>{const c=Codeopolis.phaserCity.game.canvas,r=c.getBoundingClientRect();
              for(let y=r.top+12;y<r.bottom-12;y+=8)for(let x=r.left+12;x<r.right-12;x+=8)
                if([0,.25,.5,.75,1].every(f=>document.elementFromPoint(x+d[0]*f,y+d[1]*f)===c))return [{x,y},{x:x+d[0],y:y+d[1]}];return null;}""",[dx,dy])
            assert gesture,('No real native camera pan corridor',dx,dy,q)
            pose=camera()
            device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[gesture[0]]});frame()
            device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[gesture[1]]});frame()
            device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});frame()
            after=camera();trace=page.evaluate('()=>window.__selectedNameGestures.slice(-5)')
            assert after!=pose and any(t['type']=='touchmove' and t['trusted'] and len(t['points'])==1 for t in trace),(pose,after,gesture,trace)
            settled_layout();q=read()
            if q['visible']:return proof()
        raise AssertionError(('Native near framing still has no safe visible label',q))
    def far_proof():
        settled_layout();q=read()
        if q['visible']:return proof()
        assert q['selection']=={'x':lot['x'],'y':lot['y']} and q['lotAt']==lot['placedAt'] and q['slots'] and all(not s['legal'] for s in q['slots']),q
        assert q['warning'] and q['warning']['visible'] and not q['render'] and not q['input'],q
        zoom=camera()[2]
        print('Crowded far exact lot uses authoritative inspector; all nearby map slots blocked:',q,flush=True)
        inspect_exact(lot)
        assert camera()[2]==zoom and durable()==before,(q,camera())
        # At minimum zoom the whole map may be clamped, leaving a
        # genuinely impossible selected-lot label. Prove another real
        # reachable, completed plot has a visible safe label at that same
        # zoom, then deliberately reselect the original Wind Farm.
        alternatives=page.evaluate("""p=>{const C=Codeopolis,s=C.phaserCity.roads.scene,c=s.game.canvas,cam=s.cameras.main,r=c.getBoundingClientRect(),v=cam.worldView,w=C.game.world;
          return w.placedBuildings().filter(b=>b.x!==p.x||b.y!==p.y).filter(b=>!w.constructionJobAt(b.x,b.y)&&s.children.getByName('plot-service:'+b.x+','+b.y)?.visible).map(b=>{
            const pt=s.toWorld(b.x,b.y),x=Math.round(r.left+(pt.x-v.x)*r.width/v.width),y=Math.round(r.top+(pt.y-v.y)*r.height/v.height);
            return {id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt,name:w.buildingDef(b.id).name,owned:document.elementFromPoint(x,y)===c};}).filter(b=>b.owned);}""",lot)
        for target in alternatives:
            inspect_exact(target);settled_layout();candidate=read(target)
            assert camera()[2]==zoom and durable()==before,(target,camera())
            if candidate['visible']:
                visible=proof(target)
                snap(page,out,f'selected-name-far-alternate-{page.viewport_size["width"]}-{mode}.png')
                inspect_exact(lot);settled_layout()
                assert camera()[2]==zoom and durable()==before,(lot,camera())
                return {**q,'alternate':visible,'fallbackInspector':True}
            assert candidate['slots'] and all(not s['legal'] for s in candidate['slots']),candidate
        raise AssertionError(('No actual safe far label on any reachable completed plot',q,alternatives))
    try:
        # If initial framing is already at minimum, first move toward near.
        if camera()[2]<=.57:pinch(True)
        pinch(False);far=far_proof()
        snap(page,out,f'selected-name-far-{page.viewport_size["width"]}-{mode}.png')
        pinch(True);near=near_proof()
        assert near['camera'][2]>far['camera'][2],(near,far)
        snap(page,out,f'selected-name-near-{page.viewport_size["width"]}-{mode}.png')
        gesture=page.evaluate("""()=>{const c=Codeopolis.phaserCity.game.canvas,r=c.getBoundingClientRect();
          for(let y=r.top+20;y<r.bottom-20;y+=8)for(let x=r.left+38;x<r.right-38;x+=8)
            if([-24,0,24].every(dx=>document.elementFromPoint(x+dx,y)===c))return [{x,y},{x:x+24,y}];return null;}""")
        assert gesture,read()
        pose=camera()
        device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[gesture[0]]});frame()
        device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[gesture[1]]});frame()
        device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});frame()
        assert camera()!=pose,(pose,camera())
        panned=near_proof()
    finally:device.detach()
    # Actual Canvas pixels disappear only when the existing selected label
    # is temporarily hidden, and restore without changing model/selection.
    pixels=page.evaluate("""async()=>{const s=Codeopolis.phaserCity.roads.scene,c=s.game.canvas,cam=s.cameras.main,ctx=c.getContext('2d'),
      frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      for(let retry=0;retry<4;retry++){
        await frame();const l=s.selectedPlotLabel;if(!l?.visible||!cam.renderList.includes(l))continue;
        const q=l.getBounds(),v=cam.worldView,x=Math.max(0,Math.floor((q.x-v.x)*c.width/v.width)),y=Math.max(0,Math.floor((q.y-v.y)*c.height/v.height)),
          right=Math.min(c.width,Math.ceil((q.right-v.x)*c.width/v.width)),bottom=Math.min(c.height,Math.ceil((q.bottom-v.y)*c.height/v.height)),w=right-x,h=bottom-y;
        if(w<=0||h<=0)continue;
        const take=()=>ctx.getImageData(x,y,w,h).data,shown=take();let hidden;
        try{l.setVisible(false);await frame();hidden=take()}finally{if(l.active)l.setVisible(true)}
        await frame();if(l!==s.selectedPlotLabel||!l.visible)continue;
        const restored=take();let changed=0;for(let i=0;i<shown.length;i+=4){
          let d=0,r=0;for(let k=0;k<3;k++){d+=Math.abs(shown[i+k]-hidden[i+k]);r+=Math.abs(shown[i+k]-restored[i+k])}
          if(d>24&&r<5)changed++;
        }return {changed,restored:cam.renderList.includes(l)};
      }return {invalidated:true};}""")
    assert pixels.get('changed',0)>=10 and pixels['restored'],pixels
    # If the real far fallback opened an inspector it deliberately
    # restored the controls. Do not try to press the now-hidden button.
    # Re-enter the same real Clear option only after proving that exact
    # automatic exit, then exercise the deliberate Show controls action.
    if auto_restored:
        q=clear_state()
        assert not q['clear'] and q['restoreHidden'] and q['moreVisibility']=='visible',(q,auto_restored)
        expect(restore).to_be_hidden()
        expect(more).to_be_visible()
        if more.get_attribute('aria-expanded')!='true':directory_touch(page,more)
        directory_touch(page,page.locator('.hud-map-clear-control'))
        expect(restore).to_be_visible()
        assert clear_state()['clear'],clear_state()
    else:
        expect(restore).to_be_visible()
        assert clear_state()['clear'],clear_state()
    directory_touch(page,restore);expect(restore).to_be_hidden()
    q=clear_state();assert not q['clear'] and q['restoreHidden'] and q['moreVisibility']=='visible',q
    assert durable()==before,(before,durable())
    # Native exact plot tap opens the canonical inspector rather than
    # selecting a floating annotation; close restores ordinary controls.
    inspect_exact(lot)
    assert durable()==before,(before,durable())
    print('Actual paid commissioned exact selected plot label, native far/near pinch and pan, no art/badge collision, warning retained, real pixels and native reopen/Close, unchanged ledger:',page.viewport_size,mode,initial,far,near,panned,pixels,flush=True)


def check_powered_road_receipt(page,setup,mode,out):
    # Existing disclosed deterministic road fixture connects the actual
    # earned commissioned Wind Farm and real House/Park. Use a detached
    # copy only to identify a real bridge; all edits below are native.
    candidates=page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,original=w.infrastructureNetwork(),out=[];
      const lot=b=>({id:b.id,x:b.x,y:b.y,placedAt:w.tile(b.x,b.y).placedAt,name:w.buildingDef(b.id).name});
      const completed=b=>{const t=w.tile(b.x,b.y);return Number.isFinite(t?.placedAt)&&!['active','queued'].includes(t.constructionStatus)};
      for(const road of w.roadTiles()){
        const copy=Object.create(Object.getPrototypeOf(w)),cl=structuredClone({state:w.state,model:w.world});copy.world=cl.state.world=cl.model;copy.state=copy.previewEffectState=cl.state;
        copy.tile(road.x,road.y).road=false;const next=copy.infrastructureNetwork();
        const lost=original.buildings.filter(b=>completed(b)&&b.profile?.powerDemand>0&&b.powerConnected&&!next.buildings.find(n=>n.x===b.x&&n.y===b.y)?.powerConnected);
        const remote=lost.filter(b=>['house','park'].includes(b.id)&&next.buildings.find(n=>n.x===b.x&&n.y===b.y)?.roadConnected);
        if(remote.length)out.push({x:road.x,y:road.y,lost:lost.map(lot),remote:remote.map(lot)});
      }return out;}""")
    assert candidates,('No actual remote bridge in disclosed topology',setup)
    hud=page.locator('.p1-road-hud');fab=page.locator('#p1RoadFab');done=hud.get_by_role('button',name='Done',exact=True)
    def points(targets):
        return page.evaluate("""targets=>{const p=Codeopolis.phaserCity,s=p.roads.scene,c=s.game.canvas,r=c.getBoundingClientRect(),cam=s.cameras.main;
          const screen=(x,y)=>{const v=s.toWorld(x,y),q=cam.worldView;return {px:Math.round(r.left+(v.x-q.x)/q.width*r.width),py:Math.round(r.top+(v.y-q.y)/q.height*r.height)}};
          return targets.map(t=>{const center=screen(t.x,t.y);let point=null;
            for(const dx of [0,-.23,.23])for(const dy of [0,-.23,.23]){
              const a=screen(t.x+dx,t.y+dy),q=cam.getWorldPoint((a.px-r.left)*s.scale.baseSize.width/r.width,(a.py-r.top)*s.scale.baseSize.height/r.height),hit=s.fromWorld(q.x,q.y);
              if(!point&&hit.x===t.x&&hit.y===t.y&&document.elementFromPoint(a.px,a.py)===c)point=a;
            }return {...t,center,point};});}""",targets)
    def frame():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    def enter():
        close_manager(page)
        if not fab.is_visible():directory_touch(page,page.locator('.hud-dock-more'))
        directory_touch(page,fab);expect(hud).to_be_visible();frame()
    def find_bridge():
        for lot in [setup['target'],*setup['targets']]:
            panel=open_directory(page);name={'solar':'Wind Farm','house':'Housing Block','park':'Recovery Park'}[lot['id']]
            directory_touch(page,panel.get_by_role('button',name=f'Locate {name} at plot {lot["x"]}, {lot["y"]}',exact=True))
            page.wait_for_function("()=>!Codeopolis.phaserCity.roads.scene.cameras.main.panEffect.isRunning&&!Codeopolis.phaserCity.roads.scene.cameras.main.zoomEffect.isRunning")
            enter()
            visible=next((x for x in points(candidates) if x['point']),None)
            if visible:return visible
            directory_touch(page,done)
        # Last deliberate locate/road mode may leave a bridge under the
        # HUD. Use the real Pan controls and native drag rather than editor
        # state or camera mutation.
        enter()
        pan=hud.get_by_role('button',name='Pan map',exact=True)
        resume=hud.get_by_role('button',name='Resume painting',exact=True)
        before=page.evaluate('()=>JSON.stringify(Codeopolis.game.world.roadTiles())')
        directory_touch(page,pan);expect(resume).to_be_visible()
        device=page.context.new_cdp_session(page)
        try:
            for _ in range(6):
                readings=points(candidates);target=min(readings,key=lambda p:abs(p['center']['px']-page.viewport_size['width']/2)+abs(p['center']['py']-page.viewport_size['height']*.38))
                dx=page.viewport_size['width']/2-target['center']['px'];dy=page.viewport_size['height']*.38-target['center']['py']
                gesture=page.evaluate("""d=>{const c=Codeopolis.phaserCity.game.canvas,r=c.getBoundingClientRect();
                  for(const f of [1,.75,.5,.25]){const dx=Math.round(d.dx*f),dy=Math.round(d.dy*f);if(Math.abs(dx)+Math.abs(dy)<16)continue;
                    for(let y=r.top+12;y<r.bottom-12;y+=8)for(let x=r.left+12;x<r.right-12;x+=8)
                      if([0,.25,.5,.75,1].every(t=>document.elementFromPoint(x+dx*t,y+dy*t)===c))return [{x,y},{x:x+dx,y:y+dy}];}
                  return null;}""",{'dx':dx,'dy':dy})
                if not gesture:break
                device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[gesture[0]]})
                device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[gesture[1]]})
                device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});frame()
                assert before==page.evaluate('()=>JSON.stringify(Codeopolis.game.world.roadTiles())')
                directory_touch(page,resume);frame()
                visible=next((x for x in points(candidates) if x['point']),None)
                if visible:return visible
                directory_touch(page,pan)
        finally:device.detach()
        raise AssertionError(('No genuinely reachable bridge after actual Locate and Pan',page.viewport_size,points(candidates)))
    target=find_bridge()
    point=target['point']
    expected={(x['id'],x['x'],x['y'],x['placedAt']) for x in target['lost']}
    def durable():
        return page.evaluate("""()=>{const C=Codeopolis,w=C.game.world;return {current:state.current,solved:state.solved,owned:state.buildings,drafts:state.attempts,
          history:state.codingRewards.history,plots:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt,b.tile.level||1]).sort((a,b)=>a[2]-b[2]||a[1]-b[1])}}""")
    stable=durable()
    page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,r=C.phaserCity.roads,raw=w.setRoad,undo=w.undoCityEdit,forecast=r.forecastRoadAccess,c=r.scene.game.canvas;
      const read=()=>JSON.stringify({money:state.money,resources:C.ConceptResources.balances(state),current:state.current,owned:state.buildings,drafts:state.attempts,history:state.codingRewards.history});
      const trace=window.__powerRoadBoundary={edits:[],touches:[],debits:[],forecasts:[]};
      c.addEventListener('pointerdown',e=>trace.touches.push({trusted:e.isTrusted,type:e.pointerType}),true);
      w.setRoad=function(...args){const before=read(),result=raw.apply(this,args);trace.edits.push({kind:'road',args,ok:result.ok,unchanged:before===read()});return result};
      w.undoCityEdit=function(...args){const before=read(),result=undo.apply(this,args);trace.edits.push({kind:'undo',ok:result.ok,unchanged:before===read()});return result};
      const dry=()=>JSON.stringify({ledger:read(),tiles:w.world.tiles,stats:w.world.stats,selected:w.world.selected,undo:w.ensureEditState().undo,
        save:localStorage.getItem('codeopolis-save')});
      r.forecastRoadAccess=function(...args){const before=dry(),result=forecast.apply(this,args);trace.forecasts.push({unchanged:before===dry(),result});return result};
      C.events.on('economy:spent',e=>trace.debits.push(e));window.__restorePowerRoad=()=>{w.setRoad=raw;w.undoCityEdit=undo;r.forecastRoadAccess=forecast};}""")
    def receipt(connected):
        line=hud.locator('.p1-road-edge')
        expect(line).to_be_visible()
        proof=line.evaluate("""e=>{const r=e.getBoundingClientRect(),hud=e.closest('.p1-road-hud'),b=hud.querySelector('.p1-road-done'),br=b.getBoundingClientRect(),c=Codeopolis.phaserCity.roads,
          info=c.roadOutcome?.powerLots||[],net=Codeopolis.game.world.infrastructureNetwork();
          return {text:e.textContent,aria:e.getAttribute('aria-label'),lots:info,loss:e.parentElement.classList.contains('has-loss'),
            out:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1,
            static:getComputedStyle(e).animationName==='none',done:br.height>=44&&br.width>=44&&[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(br.left+br.width*x,br.top+br.height*y)))),
            model:net.buildings.map(b=>({id:b.id,x:b.x,y:b.y,power:b.powerConnected,road:b.roadConnected}))};}""")
        assert {(x['id'],x['x'],x['y'],x['placedAt']) for x in proof['lots']}==expected and all(x['connected']==connected for x in proof['lots']),proof
        assert proof['static'] and proof['out'] and proof['done'] and proof['loss']==(not connected),proof
        assert ('Powered road gained:' if connected else 'Powered road lost:') in proof['aria'] and 'not full grid capacity or building output' in proof['aria'],proof
        for x in target['lost']:assert f'{x["name"]} at plot {x["x"]}, {x["y"]}' in proof['aria'],proof
        for x in target['remote']:assert any(b['x']==x['x'] and b['y']==x['y'] and b['road'] and b['power']==connected for b in proof['model']),proof
        assert stable==durable()
        return proof
    def forecast_proof(connected):
        line=hud.locator('.p1-road-forecast')
        expect(line).to_be_visible()
        proof=line.evaluate("""e=>{const r=e.getBoundingClientRect(),h=e.closest('.p1-road-hud'),p=Codeopolis.phaserCity.roads,
          b=h.querySelector('.p1-road-confirm'),br=b.getBoundingClientRect(),done=h.querySelector('.p1-road-done'),dr=done.getBoundingClientRect();
          const owned=(n,q)=>q.width>=44&&q.height>=44&&[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>n.contains(document.elementFromPoint(q.left+q.width*x,q.top+q.height*y))));
          return {text:e.textContent,aria:e.getAttribute('aria-label'),effect:p.stagedImpact,loss:e.dataset.loss,
            fit:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1,
            static:getComputedStyle(e).animationName==='none'&&getComputedStyle(e).pointerEvents==='none',confirm:owned(b,br),done:owned(done,dr)};}""")
        key='powerGained' if connected else 'powerLost'
        assert {(x['id'],x['x'],x['y'],x['placedAt']) for x in proof['effect'][key]}==expected,proof
        assert proof['fit'] and proof['static'] and proof['confirm'] and proof['done'],proof
        assert ('Powered road gained:' if connected else 'Powered road lost:') in proof['aria'] and 'Forecast only' in proof['aria'] and 'not full grid capacity or building output' in proof['aria'],proof
        assert ('Grid +' if connected else 'Grid −')+str(len(expected)) in proof['text'],proof
        for x in target['lost']:assert f'{x["name"]} at plot {x["x"]}, {x["y"]}' in proof['aria'],proof
        assert stable==durable()
        return proof
    def no_forecast():
        expect(hud.locator('.p1-road-forecast')).to_be_hidden()
        assert page.evaluate('()=>!Codeopolis.phaserCity.roads.stagedImpact')
    try:
        # The native tile release is only a staged preview; no new receipt
        # before the explicit Erase/Build button commits.
        page.touchscreen.tap(point['px'],point['py'])
        expect(hud.locator('.p1-road-confirm')).to_be_enabled()
        assert page.evaluate('()=>!Codeopolis.phaserCity.roads.roadOutcome&&window.__powerRoadBoundary.edits.length===0')
        preview_loss=forecast_proof(False)
        snap(page,out,f'powered-road-dry-loss-{page.viewport_size["width"]}-{mode}.png')
        # Pan discards the staged selection without writing a road/receipt.
        directory_touch(page,hud.get_by_role('button',name='Pan map',exact=True))
        no_forecast()
        assert page.evaluate('()=>window.__powerRoadBoundary.edits.length===0')
        directory_touch(page,hud.get_by_role('button',name='Resume painting',exact=True))
        point=points([target])[0]['point'];assert point
        page.touchscreen.tap(point['px'],point['py']);forecast_proof(False)
        confirm_road(page,False);no_forecast()
        lost=receipt(False)
        snap(page,out,f'powered-road-loss-{page.viewport_size["width"]}-{mode}.png')
        directory_touch(page,page.locator('#p1UndoFab'))
        gained=receipt(True)
        snap(page,out,f'powered-road-gain-{page.viewport_size["width"]}-{mode}.png')
        point=points([target])[0]['point'];assert point,('Undo moved bridge out of real input ownership',target)
        tap_road(page,point['px'],point['py'],False);receipt(False)
        point=points([target])[0]['point'];assert point,('Erase moved bridge out of real input ownership',target)
        page.touchscreen.tap(point['px'],point['py'])
        preview_gain=forecast_proof(True)
        snap(page,out,f'powered-road-dry-gain-{page.viewport_size["width"]}-{mode}.png')
        confirm_road(page,True);no_forecast();receipt(True)
        trace=page.evaluate('()=>window.__powerRoadBoundary')
        assert len(trace['edits'])==4 and all(e['ok'] and e['unchanged'] for e in trace['edits']) and not trace['debits'],trace
        assert len(trace['touches'])==4 and all(e=={'trusted':True,'type':'touch'} for e in trace['touches']),trace
        assert trace['forecasts'] and all(f['unchanged'] for f in trace['forecasts']),trace
    finally:page.evaluate('()=>window.__restorePowerRoad()')
    directory_touch(page,done)
    assert page.evaluate('()=>!Codeopolis.phaserCity.roads.roadOutcome')
    cold(page)
    assert durable()==stable and not page.evaluate('()=>!!Codeopolis.phaserCity.roads.roadOutcome||!!Codeopolis.phaserCity.roads.stagedImpact')
    expect(page.locator('.p1-road-forecast')).to_be_hidden()
    print('Actual earned paid commissioned City, remote powered-road confirmed erase/add/Undo, native touches, exact names/identity, synchronous unchanged wallet/ledger, no cold replay (previous road topology fixture disclosed)',page.viewport_size,mode,target,preview_loss,preview_gain,lost,gained,trace,flush=True)


def check_dry_move_impact(page,site,mode,out):
    # Separate deterministic road-connectivity fixture on the preceding real
    # earned and commissioned Wind Farm + starter Park/House. Only roads are
    # established here using the actual world methods. Moving, cancellation,
    # commit and Undo all use visible, trusted native phone controls.
    setup=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,solar=w.tile(p.x,p.y),key=q=>q.x+','+q.y;
      const targets=w.placedBuildings().filter(b=>['house','park'].includes(b.id)).map(b=>({id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt}));
      const edges=b=>[...new Map((w.footprintCellsAt(b.x,b.y)?.cells||[b]).flatMap(c=>w.neighbors(c.x,c.y)).filter(n=>w.tile(n.x,n.y)?.road||w.canSetRoad(n.x,n.y,true).ok).map(n=>[key(n),n])).values()];
      const origin=edges(p).sort((a,b)=>a.y-b.y||a.x-b.x)[0];
      if(!origin||!targets.length||solar?.buildingId!=='solar')return {ok:false,targets,origin};
      const laid=[],add=n=>{if(!w.tile(n.x,n.y)?.road){const r=w.setRoad(n.x,n.y,true);if(!r.ok)throw Error(r.reason);laid.push(n)}};
      const link=target=>{const q=[origin],parents=new Map([[key(origin),null]]);
        for(let i=0;i<q.length;i++){const n=q[i];if(key(n)===key(target)){for(let at=n;at;at=parents.get(key(at)))add(at);return true}
          for(const z of w.neighbors(n.x,n.y)){const k=key(z);if(!parents.has(k)&&(w.tile(z.x,z.y)?.road||w.canSetRoad(z.x,z.y,true).ok)){parents.set(k,n);q.push(z)}}}
        return false};
      // Attach one actual adjacent road per consumer and merge any otherwise
      // competing adjacent road components so authoritative walking order
      // cannot pick a different component at one of these exact buildings.
      const all=[p,...targets];add(origin);
      for(const b of all){const adjacent=edges(b),existing=adjacent.filter(n=>w.tile(n.x,n.y)?.road),wanted=existing.length?existing:adjacent.slice(0,1);
        for(const n of wanted)if(!link(n))return {ok:false,targets,laid,n};}
      const net=w.infrastructureNetwork(),site=net.buildings.find(b=>b.x===p.x&&b.y===p.y&&b.id==='solar');
      if(!site)return {ok:false,targets,laid};
      const complete=w.placedBuildings().filter(b=>b.id!=='solar'&&!w.constructionJobAt(b.x,b.y)),affected=net.buildings.filter(b=>b.powerConnected&&b.profile?.powerDemand>0&&complete.some(t=>t.x===b.x&&t.y===b.y&&t.id===b.id))
        .map(b=>({id:b.id,name:w.buildingDef(b.id).name,x:b.x,y:b.y,placedAt:w.tile(b.x,b.y).placedAt}));
      persist(false);return {ok:site.roadConnected&&site.powerConnected&&targets.every(t=>affected.some(a=>a.id===t.id&&a.x===t.x&&a.y===t.y)),
        target:{id:'solar',x:p.x,y:p.y,placedAt:solar.placedAt},targets,affected,laid};
    }""",site)
    assert setup['ok'] and setup['affected'],setup
    target=setup['target'];close_manager(page)
    manager=page.locator('#p1BuildingManager');hud=page.locator('.p1-placement-hud');impact=hud.locator('[data-placement-impact]')
    cancel=hud.get_by_role('button',name='Cancel',exact=True);status=hud.locator('[data-placement-status]')
    def start_move():
        panel=open_directory(page)
        directory_touch(page,panel.get_by_role('button',name=f'Locate Wind Farm at plot {target["x"]}, {target["y"]}',exact=True))
        expect(manager).to_be_visible()
        page.wait_for_function("""()=>{const cam=Codeopolis.phaserCity.placement.scene.cameras.main;return !cam.panEffect.isRunning&&!cam.zoomEffect.isRunning}""")
        details=manager.get_by_role('button',name='Details',exact=True)
        if details.is_visible():directory_touch(page,details)
        directory_touch(page,manager.locator('.p1-move'))
        expect(hud).to_contain_text('Move Wind Farm')
        expect(impact).to_be_hidden()
    def durable():
        return page.evaluate("""()=>{const w=Codeopolis.game.world;return {current:state.current,solved:state.solved,owned:state.buildings,
          drafts:state.attempts,assemble:state.assemblyEditorSources||null,history:state.codingRewards.history,
          plots:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt,b.tile.level||1,b.tile.specialization||null]).sort((a,b)=>a[2]-b[2]||a[1]-b[1])}}""")
    before=durable();start_move()
    page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,p=C.phaserCity,raw=w.previewRelocationImpact,place=w.placeBuilding,undo=w.undoCityEdit,
      read=()=>JSON.stringify({money:state.money,resources:C.ConceptResources.balances(state),current:state.current,solved:state.solved,
        drafts:state.attempts,assemble:state.assemblyEditorSources||null,history:state.codingRewards.history,owned:state.buildings,xp:state.xp});
      const trace=window.__moveImpactTrace={forecast:[],commit:[],undo:[],native:[],debits:[]};
      const whole=()=>JSON.stringify({state,edit:w.ensureEditState()});
      w.previewRelocationImpact=function(...args){const before=whole(),result=raw.apply(this,args);
        trace.forecast.push({args,result,unchanged:before===whole()});return result};
      w.placeBuilding=function(...args){const before=read(),forecast=structuredClone(p.placement.impactPreview),result=place.apply(this,args);
        if(args[3]?.relocation)trace.commit.push({args,forecast,result,unchanged:before===read()});return result};
      w.undoCityEdit=function(...args){const before=read(),result=undo.apply(this,args);
        trace.undo.push({result,unchanged:before===read()});return result};
      p.game.canvas.addEventListener('pointerdown',e=>trace.native.push({trusted:e.isTrusted,type:e.pointerType}),true);
      C.events.on('economy:spent',r=>trace.debits.push(r));
      window.__restoreMoveTrace=()=>{w.previewRelocationImpact=raw;w.placeBuilding=place;w.undoCityEdit=undo};
    }""")
    device=page.context.new_cdp_session(page)
    def touch(kind,p=None):
        device.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':p['px'],'y':p['py'],'id':1}] if p else []})
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    def isolated():
        candidates=R14.aimed_map_points(page)
        dest=next((p for p in candidates if (p['x'],p['y'])!=(target['x'],target['y']) and page.evaluate(
            "p=>!Codeopolis.game.world.neighbors(p.x,p.y).some(n=>Codeopolis.game.world.tile(n.x,n.y)?.road)",p)),None)
        assert dest,('No genuine visible disconnected destination',target,candidates,setup)
        return dest
    def dry(dest):
        touch('touchStart',dest)
        expect(status).to_contain_text('Release to move')
        expect(impact).to_be_visible()
        proof=page.evaluate("""()=>{const C=Codeopolis,p=C.phaserCity.placement,w=C.game.world,e=document.querySelector('[data-placement-impact]'),
          r=e.getBoundingClientRect(),b=p.hud.querySelector('[data-placement-cancel]'),br=b.getBoundingClientRect(),cs=getComputedStyle(e);
          return {forecast:p.impactPreview,text:e.textContent,aria:e.getAttribute('aria-label'),target:p.previewTarget,
            readable:r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1,
            static:cs.animationName==='none',owned:br.width>=44&&br.height>=44&&[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(br.left+br.width*x,br.top+br.height*y)))),
            source:w.tile(p.impactPreview.from.x,p.impactPreview.from.y)?.placedAt};
        }""")
        f=proof['forecast']
        assert f['kind']=='move' and f['id']=='solar' and f['placedAt']==target['placedAt']==proof['source'] and f['from']=={'x':target['x'],'y':target['y']},proof
        assert [f['x'],f['y']]==[dest['x'],dest['y']] and proof['target']['ok'] and f['before']['roadConnected'] and f['before']['powerConnected'] and not f['after']['roadConnected'] and not f['after']['powerConnected'],proof
        assert f['gridSupplyDelta']<0 and f['gainedPower']==[] and sorted(f['lostPower'],key=lambda a:(a['x'],a['y']))==sorted(setup['affected'],key=lambda a:(a['x'],a['y'])),proof
        assert 'Move estimate today' in proof['text'] and 'Road access lost' in proof['text'] and 'powered-road access' in proof['text'] and proof['readable'] and proof['static'] and proof['owned'],proof
        for lot in setup['affected']:assert f'{lot["name"]} at plot {lot["x"]}, {lot["y"]}' in proof['aria'],proof
        assert durable()==before
        return proof
    try:
        rejected=R14.aimed_map_points(page,rejected=True);assert rejected,rejected
        touch('touchStart',rejected[0]);expect(impact).to_be_hidden()
        assert page.evaluate('()=>!Codeopolis.phaserCity.placement.previewTarget.ok&&!Codeopolis.phaserCity.placement.impactPreview')
        touch('touchCancel');expect(impact).to_be_hidden()
        dest=isolated();proof=dry(dest)
        snap(page,out,f'move-impact-{page.viewport_size["width"]}-{mode}.png')
        touch('touchCancel');expect(impact).to_be_hidden()
        assert page.evaluate('()=>!Codeopolis.phaserCity.placement.impactPreview&&!Codeopolis.phaserCity.placement.down')
        # Actual held pointer drag clears the preview and must not move.
        dest=isolated();dry(dest)
        moved={**dest,'px':dest['px']+(-18 if dest['px']>page.viewport_size['width']/2 else 18)}
        touch('touchMove',moved);expect(impact).to_be_hidden()
        touch('touchEnd');expect(hud).to_be_visible()
        assert durable()==before and page.evaluate('()=>!Codeopolis.phaserCity.placement.impactPreview&&!Codeopolis.phaserCity.placement.down')
        directory_touch(page,cancel);expect(hud).to_be_hidden();assert durable()==before
        start_move();dest=isolated();proof=dry(dest)
        touch('touchEnd');expect(hud).to_be_hidden();expect(impact).to_be_hidden()
        actual=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y),n=w.infrastructureNetwork(),site=n.buildings.find(b=>b.x===p.x&&b.y===p.y&&b.id==='solar');
          return {placedAt:t?.placedAt,roadConnected:site?.roadConnected,powerConnected:site?.powerConnected,grid:n.powerSupply,other:n.buildings.map(b=>({id:b.id,x:b.x,y:b.y,powerConnected:b.powerConnected}))}}""",dest)
        assert actual['placedAt']==target['placedAt'] and not actual['roadConnected'] and not actual['powerConnected'],actual
        for lot in setup['affected']:assert any(o['id']==lot['id'] and o['x']==lot['x'] and o['y']==lot['y'] and not o['powerConnected'] for o in actual['other']),actual
        close_manager(page);directory_touch(page,page.locator('#p1UndoFab'));close_manager(page)
        assert durable()==before
        restored=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y),n=w.infrastructureNetwork();
          return {at:t?.placedAt,road:n.buildings.find(b=>b.id==='solar'&&b.x===p.x&&b.y===p.y)?.roadConnected,others:n.buildings.map(b=>({id:b.id,x:b.x,y:b.y,powered:b.powerConnected}))}}""",target)
        assert restored['at']==target['placedAt'] and restored['road'],restored
        for lot in setup['affected']:assert any(o['id']==lot['id'] and o['x']==lot['x'] and o['y']==lot['y'] and o['powered'] for o in restored['others']),restored
        trace=page.evaluate('()=>window.__moveImpactTrace')
        assert trace['forecast'] and all(r['unchanged'] for r in trace['forecast']),trace
        assert len(trace['commit'])==len(trace['undo'])==1 and trace['commit'][0]['unchanged'] and trace['undo'][0]['unchanged'] and not trace['debits'],trace
        assert trace['commit'][0]['result']['relocated'] and trace['undo'][0]['result']['ok'] and trace['commit'][0]['forecast']==proof['forecast'],trace
        assert len(trace['native'])>=3 and all(r=={'trusted':True,'type':'touch'} for r in trace['native']),trace
    finally:
        page.evaluate('()=>window.__restoreMoveTrace()')
    cold(page);assert durable()==before;expect(impact).to_be_hidden()
    assert page.evaluate("p=>Codeopolis.game.world.tile(p.x,p.y)?.placedAt===p.placedAt&&Codeopolis.game.world.infrastructureStatus(p.x,p.y)?.powerConnected",target)
    print('Actual paid commissioned Wind Farm, deterministic real road fixture disclosed, blocked and native dry/cancel then exact powered→isolated Move, other consumers and native Undo/cold, unchanged synchronous wallet/drafts/ledger:',page.viewport_size,mode,setup,proof,actual,restored,flush=True)
    check_powered_road_receipt(page,setup,mode,out)

def observe_exact_impact(page):
    # Capture the preview from the real physical press and compare it to a
    # read-only copy of the independently committed world in the actual event.
    # The boundary excludes future construction/resource ticks.
    page.evaluate("""()=>{const C=Codeopolis,p=C.phaserCity,w=C.game.world,s=p.game.scene.getScene('CodeopolisCity');
      const detached=()=>{const copy=Object.create(Object.getPrototypeOf(w)),cl=structuredClone({state:w.state,model:w.world});
        copy.world=cl.state.world=cl.model;copy.state=copy.previewEffectState=cl.state;return copy};
      const trace=window.__exactPlacementImpact={press:null,actual:null};
      s.input.on('pointerdown',pointer=>{
        if(p.placement.tool().buildingId!=='solar')return;
        const prior=detached().infrastructureNetwork();
        trace.press={impact:structuredClone(p.placement.impactPreview),prior:prior.buildings.map(b=>({id:b.id,x:b.x,y:b.y,connected:b.powerConnected})),supply:prior.powerSupply};
      });
      C.events.on('world:building-placed',row=>{
        if(row.id!=='solar'||!trace.press||trace.actual)return;
        const c=detached(),net=c.infrastructureNetwork(),site=net.buildings.find(b=>b.x===row.x&&b.y===row.y&&b.id===row.id);
        const fx=c.buildingEffects(row.x,row.y),prior=new Map(trace.press.prior.map(b=>[b.x+','+b.y,b]));
        const newlyPowered=net.buildings.filter(b=>{const old=prior.get(b.x+','+b.y);return old?.id===b.id&&!old.connected&&b.powerConnected&&b.profile.powerDemand>0})
          .map(b=>({id:b.id,x:b.x,y:b.y,placedAt:c.tile(b.x,b.y).placedAt}));
        trace.actual={id:row.id,x:row.x,y:row.y,roadConnected:site.roadConnected,powerConnected:site.powerConnected,
          dedicatedSupply:site.profile.powerSupply,gridSupplyDelta:net.powerSupply-trace.press.supply,powerDemand:site.profile.powerDemand,
          workerDemand:site.profile.workerDemand,housingCapacity:site.profile.housingCapacity,happiness:fx.happiness,newlyPowered};
      });
    }""")


def main(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
        page=ctx.new_page();move.build_actual_park(page,args.url)
        paid=buy_ready_farm(page);hud=page.locator('.p1-placement-hud')
        cancel_touch(page,hud,args.out,'390-paid.png')
        no_charge(page,paid)
        catalog,action=check_return(page,paid);action.tap();expect(hud).to_be_visible();no_charge(page,paid)
        cancel_touch(page,hud,args.out,'390-return-cancel.png');no_charge(page,paid)
        cold(page);no_charge(page,paid)
        catalog,action=check_return(page,paid,after_cold=True)
        catalog.get_by_role('button',name='Close building catalog').tap()
        resume(page);no_charge(page,paid);page.set_viewport_size({'width':320,'height':390})
        cancel_touch(page,hud,args.out,'320-paid.png');no_charge(page,paid)
        cold(page);no_charge(page,paid)
        choose_ready_and_place(page,paid)
        cancel_touch(page,hud,args.out,'320-return-cancel.png')
        catalog,action=check_return(page,paid);action.tap();expect(hud).to_be_visible();no_charge(page,paid)
        cancel=hud.get_by_role('button',name='Cancel',exact=True);cancel.focus();expect(cancel).to_be_focused()
        page.keyboard.press('Enter');expect(hud).to_be_hidden();no_charge(page,paid)
        expect(page.get_by_role('button',name=re.compile('^🏗️ Build$'))).to_be_focused()
        print('390×500 and 320×390 actual nonstarter Wind Farm Cancel touch/keyboard, paid inventory through reload, no duplicate charge: OK',flush=True)
        saved=ctx.storage_state()
        resume(page);no_charge(page,paid);R14.wait_city(page)
        points=R14.aimed_map_points(page);assert points,'Placement must leave a usable visible tile'
        site=points[0];tap_build(page,site);expect(hud).to_be_hidden()
        new=snapshot(page);assert new['resources']==paid['resources'] and new['owned']==paid['owned'] and len(new['placed'])==len(paid['placed'])+1
        assert any(p['id']=='solar' and p['x']==site['x'] and p['y']==site['y'] for p in new['placed'])
        cold(page);assert snapshot(page)['placed']==new['placed']
        expect(page.locator('.city-placement-cue')).to_have_count(0)
        snap(page,args.out,'320-placed-cold.png')
        print('320×390 actual paid inventory resumes, valid map touch places once, reload retains same wind farm/wallet: OK',flush=True)
    # Keep the original immediate paid-plot cold-reopen route above. Repeat
    # the actual placement from its genuinely earned paid inventory to let
    # construction complete in-view on both phone sizes and motion settings.
    for width,height,mode in [(320,390,'reduce'),(390,500,'normal')]:
        with browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,
                                 storage_state=saved,reduced_motion='reduce' if mode=='reduce' else 'no-preference',
                                 service_workers='block') as completion:
            page=completion.new_page();page.goto(args.url,wait_until='domcontentloaded');R14.wait_city(page);close_manager(page)
            if mode=='normal':
                # The cloned earned save has the previous OS Comfort default.
                # Use the normal preference setter+persistence, not seeded data.
                page.wait_for_function("()=>!!Codeopolis.game?.phase11?.ui")
                page.evaluate("()=>Codeopolis.game.phase11.ui.setPref('reducedMotion',false)")
                assert page.evaluate("()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!Codeopolis.CityPayoff.reducedMotion()")
            no_charge(page,paid);resume(page);R14.wait_city(page)
            R14.observe_placement(page);site=check_dry_paid_preview(page,paid,mode,args.out)
            R14.observe_placement(page);observe_inventory_payoff(page);observe_exact_impact(page)
            points=R14.aimed_map_points(page)
            site=next(p for p in points if (p['x'],p['y'])==(site['x'],site['y']))
            tap_build(page,site);expect(page.locator('.p1-placement-hud')).to_be_hidden()
            exact=page.evaluate('()=>window.__exactPlacementImpact')
            assert exact['press'] and exact['press']['impact'] and exact['actual'],exact
            assert all(exact['press']['impact'][k]==v for k,v in exact['actual'].items()),exact
            expect(page.locator('[data-placement-impact]')).to_be_hidden()
            print('Exact press site estimate equals model of genuinely placed plot at commit boundary',page.viewport_size,mode,exact,flush=True)
            trace=page.evaluate('()=>window.__r14Placement')
            assert any(e['trusted'] and e['canvas'] and e['type']=='touch' for e in trace['dom']),trace
            assert [(e['id'],e['x'],e['y']) for e in trace['receipts'] if e['kind']=='placement:confirmed']==[('solar',site['x'],site['y'])],trace
            new=snapshot(page);assert new['resources']==paid['resources'] and new['owned']==paid['owned'] and len(new['placed'])==len(paid['placed'])+1
            assert any(p['id']=='solar' and p['x']==site['x'] and p['y']==site['y'] for p in new['placed'])
            check_inventory_payoff(page,site,args.out,mode)
            complete_paid_farm(page,paid,site,args.out,mode)
            check_selected_plot_name(page,site,mode,args.out)
            assert snapshot(page)['placed']==new['placed']
            check_dry_move_impact(page,site,mode,args.out)
    for width,height,mode in [(320,390,'reduce'),(390,500,'normal')]:
        with browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,
                                 storage_state=saved,reduced_motion='reduce' if mode=='reduce' else 'no-preference',
                                 service_workers='block') as crew:
            page=crew.new_page();page.goto(args.url,wait_until='domcontentloaded');R14.wait_city(page);close_manager(page)
            if mode=='normal':
                page.wait_for_function("()=>!!Codeopolis.game?.phase11?.ui")
                page.evaluate("()=>Codeopolis.game.phase11.ui.setPref('reducedMotion',false)")
            no_charge(page,paid);check_crew_queue(page,paid,args.out,mode)
    for width,height,mode in [(320,390,'reduce'),(390,500,'normal')]:
        with browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,
                                 storage_state=saved,reduced_motion='reduce' if mode=='reduce' else 'no-preference',
                                 service_workers='block') as recent:
            page=recent.new_page();page.goto(args.url,wait_until='domcontentloaded');R14.wait_city(page);close_manager(page)
            if mode=='normal':
                page.wait_for_function("()=>!!Codeopolis.game?.phase11?.ui")
                page.evaluate("()=>Codeopolis.game.phase11.ui.setPref('reducedMotion',false)")
            check_offscreen_completion_journal(page,paid,args.out,mode)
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
