#!/usr/bin/env python3
"""Actual earned city: readable service needs and voluntary exact road plan."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)

def capture(page,out,name):
    if out: page.screenshot(path=str(out/name),timeout=10000)
def model(page):
    return page.evaluate("""()=>{const {world:w,state:s}=Codeopolis.game;return {summary:w.cityServiceSummary(),roads:w.roadTiles(),owned:s.buildings,money:s.money,resources:Codeopolis.ConceptResources.balances(s),placed:w.placedBuildings().map(b=>({x:b.x,y:b.y,id:b.id,placedAt:b.tile.placedAt})),tool:w.world.tool,selected:w.world.selected}}""")
def wallet(x):return {k:x[k] for k in ('owned','money','resources','roads','placed')}
def open_services(page):
    manager=page.locator('#p1BuildingManager')
    if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
    fab=page.locator('#p1ServicesFab')
    if not fab.is_visible():page.locator('.hud-dock-more').tap()
    expect(fab).to_be_visible(timeout=10000)
    if page.evaluate('innerWidth < 900'):fab.tap()
    else:fab.click()
    panel=page.locator('#p1ServicesPanel');expect(panel).to_be_visible()
    return panel
def semantics(panel,s):
    # Population is a live simulation. Compare each actual visible number and
    # deficit to the canonical model in one browser evaluation, not a frozen
    # earlier sample followed by separate assertions across population ticks.
    result=panel.page.wait_for_function('''()=>{const s=Codeopolis.game.world.cityServiceSummary(),p=document.querySelector('#p1ServicesPanel');
      if(!p||p.classList.contains('hidden'))return false;
      const rows=[['power','Demand',s.powerDemand,'Supply',s.powerSupply],
        ['workforce','Workers needed',s.workerDemand,'Workers available',s.workers],
        ['housing','Residents',s.population,'Capacity',s.housingCapacity]];
      return rows.every(([key,d,n,c,m])=>{const el=p.querySelector('[data-service-card="'+key+'"]'),diff=Math.round(m-n);
        return !!el?.getClientRects().length&&el.textContent.includes(d+' '+Math.round(n))&&el.textContent.includes(c+' '+Math.round(m))&&
          el.querySelector('.p1-service-difference')?.textContent===Math.abs(diff)+' '+(diff<0?'short':'available')})&&
        p.textContent.includes('Road access '+(s.roadRequiredTotal-s.disconnected)+'/'+s.roadRequiredTotal);
    }''',timeout=10000)
    assert result.json_value()
    # Numeric prediction uses the same simulation as the residents and is
    # checked atomically during real ticks, not guessed from housing alone.
    migration=panel.page.wait_for_function("""()=>{const C=Codeopolis,g=C.game,w=g.world,s=w.cityServiceSummary(),m=C.PopulationSimulation?.summary(g.state,w),el=document.querySelector('[data-service-migration]');
      if(!m||!el)return false;
      const direction=m.netMigration>0?'Moving in':m.netMigration<0?'Moving out':'At target';
      return el.textContent.includes('Residents '+m.population)&&el.textContent.includes('Target '+m.targetPopulation)&&el.textContent.includes(direction)&&
        el.textContent.includes('Building housing '+m.housingCapacity)&&el.textContent.includes('Jobs '+m.jobs)&&
        el.textContent.includes('Roads '+Math.round(m.roadCoverage*100)+'%')&&el.textContent.includes('Power '+Math.round(m.powerCoverage*100)+'%')&&
        el.textContent.includes('Minimum workforce '+s.workforceFloor)&&
        (s.workforceFloorContribution===0||el.textContent.includes(s.workforceFloorContribution+' from the minimum'));
    }""",timeout=10000)
    assert migration.json_value()
def migration_visible(panel,out,label):
    card=panel.locator('[data-service-migration]')
    heading=card.get_by_role('heading',name='Population & migration')
    # The live population update must not detach the player's scroll
    # destination. Hold its real DOM identity over a natural simulation tick;
    # if residents are still moving, require actual changed displayed copy.
    live=heading.element_handle()
    before=panel.page.evaluate("""()=>{const g=Codeopolis.game,m=Codeopolis.PopulationSimulation.summary(g.state,g.world);
      return {tick:g.state.populationSimulation.lastAt,pressure:m.netMigration,
        text:document.querySelector('[data-service-migration]').textContent};}""")
    panel.page.wait_for_function("""v=>{const g=Codeopolis.game,el=document.querySelector('[data-service-migration]');
      return g.state.populationSimulation.lastAt>v.tick&&el&&(!v.pressure||el.textContent!==v.text)}""",arg=before,timeout=12000)
    assert live.evaluate("h=>h.isConnected&&h===document.querySelector('[data-service-migration] h3')"),'Natural population update detached the migration scroll destination'
    semantics(panel,model(panel.page)['summary'])
    heading.scroll_into_view_if_needed()
    expect(heading).to_be_in_viewport()
    expect(panel.get_by_role('button',name='Close services')).to_be_in_viewport(ratio=1)
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),'Migration card must not require horizontal scrolling'
    capture(panel.page,out,label)
    panel.evaluate('e=>e.scrollTop=0')
    print(label,'stable migration heading through natural tick; actual migration text',card.inner_text(),flush=True)

def need_visibility(page):
    return page.evaluate("""()=>{const b=document.querySelector('.citizen-needs'),host=document.querySelector('#phaserCityHost'),header=b?.closest('ion-header'),
      selectors=['.hud-dock-open','.p1-road-hud.show','#p1BuildingManager:not(.hidden)','#p1BuildingCatalog:not(.hidden)','#p1ServicesPanel:not(.hidden)','#p1ConstructionPanel:not(.hidden)','.city-buildings-panel:not([hidden])','.p2-supplies-panel:not([hidden])','.r9ep.show','.r13-campaign-panel.show','.p1-overlay-panel:not(.hidden)'],
      inspect=n=>{const r=n.getBoundingClientRect(),cs=getComputedStyle(n);return {cls:n.className?.toString(),display:cs.display,visibility:cs.visibility,rect:[r.x,r.y,r.width,r.height]}};
      return {view:header?.parentElement?.dataset.view,tool:Codeopolis.game.world.world.tool,host:host?.className,
        active:selectors.flatMap(s=>[...host.querySelectorAll(s)].map(n=>({selector:s,...inspect(n)}))),
        headerCue:!!header?.querySelector('.city-completion-cue--header'),button:b&&{...inspect(b),hidden:b.hidden,ready:b.dataset.ready,kind:b.dataset.needKind,aria:b.getAttribute('aria-label')}};}""")

def close_services_to_primary(page,panel,out):
    # Services was opened from the real expanded More dock. Close restores
    # that same tray, rather than dismissing two layers at once. The resident
    # button deliberately yields to More; close the tray explicitly.
    panel.get_by_role('button',name='Close services').tap();expect(panel).to_be_hidden()
    dock=page.locator('.hud-dock-open');expect(dock).to_be_visible()
    need=page.locator('.citizen-needs');expect(need).to_be_hidden()
    pre=need_visibility(page)
    assert pre['tool']['mode']=='inspect' and any(a['selector']=='.hud-dock-open' for a in pre['active']) and pre['button']['display']=='none',pre
    less=dock.get_by_role('button',name='✕ Less',exact=True)
    expect(less).to_be_visible();less.scroll_into_view_if_needed()
    # Match the established actual Move-route readiness check: do not tap
    # during layout/scroll settlement. Retain all nine points, and capture the
    # real receiver/stack and clipping geometry so a persistent obstruction
    # cannot disappear into a generic timeout.
    sample="""()=>{const b=document.querySelector('.hud-dock-open>.hud-dock-more'),d=b?.parentElement;
      if(!b)return null;const r=b.getBoundingClientRect();
      const describe=e=>{if(!e)return null;const q=e.getBoundingClientRect(),cs=getComputedStyle(e);
        return {tag:e.tagName,id:e.id,cls:String(e.className),rect:[q.x,q.y,q.width,q.height],
          z:cs.zIndex,position:cs.position,visibility:cs.visibility,pointer:cs.pointerEvents,overflow:cs.overflow}};
      const points=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>{const px=r.x+r.width*x,py=r.y+r.height*y,
        stack=document.elementsFromPoint(px,py);return {x:px,y:py,own:b.contains(stack[0]),
          owner:describe(stack[0]),stack:stack.slice(0,5).map(describe)}}));
      return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:points.every(a=>a.own),points,
        dock:describe(d),scroll:[d.scrollTop,d.scrollHeight,d.clientHeight],button:describe(b),
        host:describe(d.closest('#phaserCityHost')),tab:describe(document.querySelector('ion-tab-bar')),
        viewport:[innerWidth,innerHeight,visualViewport?.width,visualViewport?.height]};}"""
    if page.viewport_size['width']==320:
        # Recreate exactly the two former inherited flex-item elevations at
        # real scroll positions. Prove the old hit theft and fixed footer in
        # the same DOM, then restore all styles and the original scroll.
        layering=page.evaluate("""()=>{const b=document.querySelector('.hud-dock-open>.hud-dock-more'),d=b.parentElement,
          rows=[d.querySelector('.r9ef'),d.querySelector('#cityBuildingsFab')],old=[75,72],
          saved=rows.map(e=>[e.style.getPropertyValue('z-index'),e.style.getPropertyPriority('z-index')]),top=d.scrollTop;
          const points=e=>{const r=e.getBoundingClientRect();return [.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>{
            const owner=document.elementFromPoint(r.x+r.width*x,r.y+r.height*y);
            return {own:e.contains(owner),id:owner?.id,cls:String(owner?.className||'')};}))};
          const computed=rows.map(e=>getComputedStyle(e).zIndex),result={computed,oldHits:[],currentMisses:[],reachable:[false,false],scrollTop:top};
          try{
            const max=d.scrollHeight-d.clientHeight;
            const positions=[...new Set([top,0,max,...Array.from({length:Math.ceil(max/8)},(_,i)=>i*8)])];
            for(const y of positions){
              d.scrollTop=y;
              const fixed=points(b);if(!fixed.every(p=>p.own))result.currentMisses.push({y:d.scrollTop,owners:fixed});
              for(let i=0;i<rows.length;i++){
                const r=rows[i].getBoundingClientRect();
                if(Math.min(r.width,r.height)>=44&&points(rows[i]).every(p=>p.own))result.reachable[i]=true;
                rows[i].style.setProperty('z-index',String(old[i]),'important');
              }
              const legacy=points(b);
              if(legacy.some(p=>!p.own&&(p.id==='cityBuildingsFab'||p.cls.includes('r9ef'))))
                result.oldHits.push({y:d.scrollTop,owners:legacy});
              for(let i=0;i<rows.length;i++){
                if(saved[i][0])rows[i].style.setProperty('z-index',...saved[i]);else rows[i].style.removeProperty('z-index');
              }
            }
          }finally{
            rows.forEach((e,i)=>{if(saved[i][0])e.style.setProperty('z-index',...saved[i]);else e.style.removeProperty('z-index')});
            d.scrollTop=top;
          }
          result.restored=rows.map(e=>getComputedStyle(e).zIndex);
          return result;
        }""")
        print('Exact legacy flex-row elevation RED / current sticky footer GREEN',layering,flush=True)
        assert layering['computed']==['auto','auto'] and layering['restored']==['auto','auto'],layering
        assert layering['oldHits'] and not layering['currentMisses'] and all(layering['reachable']),layering
    initial=page.evaluate(sample)
    print('Initial expanded Less exact owners',page.viewport_size,initial,flush=True)
    if not initial['owned']:capture(page,out,'less-unowned-initial-'+str(page.viewport_size['width'])+'.png')
    # Require stable physical ownership and geometry across consecutive RAFs
    # instead of arbitrary sleeping, changing CSS, or force-tapping a blocker.
    try:
        hit=page.wait_for_function("""()=>{const b=document.querySelector('.hud-dock-open>.hud-dock-more');
          if(!b)return false;const r=b.getBoundingClientRect(),p=[r.x,r.y,r.width,r.height];
          const owned=[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))));
          if(!owned||Math.min(r.width,r.height)<44){window.__lessReady=null;return false}
          const prev=window.__lessReady;window.__lessReady={b,p};
          return prev?.b===b&&p.every((v,i)=>Math.abs(prev.p[i]-v)<.25)&&{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height};
        }""",timeout=8000).json_value()
    except Exception:
        print('Persistent expanded Less exact owners',page.viewport_size,page.evaluate(sample),need_visibility(page),flush=True)
        capture(page,out,'less-unowned-persistent-'+str(page.viewport_size['width'])+'.png')
        raise
    final=page.evaluate(sample)
    assert final['owned'] and min(final['w'],final['h'])>=44 and abs(hit['x']-final['x'])<.25 and abs(hit['y']-final['y'])<.25,(initial,final,pre)
    less.evaluate("""b=>{window.__needLess=[];for(const type of ['pointerdown','pointerup','click'])
      b.addEventListener(type,e=>window.__needLess.push({event:type,trusted:e.isTrusted,label:b.textContent}),{once:true,capture:true})}""")
    page.touchscreen.tap(final['x'],final['y']);expect(dock).to_have_count(0)
    assert page.evaluate("""()=>{const d=document.querySelector('.hud-dock'),rows=[d?.querySelector('.r9ef'),d?.querySelector('#cityBuildingsFab')];
      return rows.every(e=>e?.isConnected&&getComputedStyle(e).display==='none')&&!d.classList.contains('hud-dock-open');}""")
    events=page.evaluate('()=>window.__needLess')
    assert [x['event'] for x in events]==['pointerdown','pointerup','click'] and all(x['trusted'] and x['label']=='✕ Less' for x in events[:2]),events
    print('Settled expanded Less all nine owners/native trace',final,events,flush=True)
    print('Actual Services close leaves More; native Less reveals primary City request',page.viewport_size,pre,need_visibility(page),flush=True)

def primary_need(page,kind,output,label):
    # The real City title lane is the existing non-map surface. No new dock
    # row, no camera shift, no interception of Home/More, exact owned tap.
    need=page.locator('.citizen-needs')
    try:
        expect(need).to_be_visible(timeout=15000)
        expect(need).to_have_attribute('data-need-kind',kind)
    except AssertionError:
        print('Primary need visibility failure',page.viewport_size,need_visibility(page),flush=True)
        capture(page,output,'need-visibility-failure-'+str(page.viewport_size['width'])+'.png')
        raise
    # Real Ionic toolbar host declares z-index:10. Recreate only the former
    # z-index:3 on this exact live button, proving the old toolbar hit theft,
    # then restore the production style before the actual trusted press.
    # This changes neither geometry nor any gameplay state.
    layering=need.evaluate("""b=>{const toolbar=b.closest('ion-header').querySelector('ion-toolbar'),
      r=b.getBoundingClientRect(),old=b.style.zIndex,samples=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>[r.x+r.width*x,r.y+r.height*y])),
      owners=()=>samples.map(([x,y])=>{const hit=document.elementFromPoint(x,y);return {own:b.contains(hit),toolbar:toolbar.contains(hit),tag:hit?.tagName,cls:hit?.className?.toString()}});
      const z=getComputedStyle(b).zIndex,toolbarZ=getComputedStyle(toolbar).zIndex;
      let previous;
      try{b.style.zIndex='3';previous=owners()}finally{b.style.zIndex=old}
      const now=owners(),after=b.getBoundingClientRect();
      return {z,toolbarZ,previous,now,unchanged:[r.x,r.y,r.width,r.height].every((v,i)=>v===[after.x,after.y,after.width,after.height][i])};}""")
    capture(page,output,label)
    assert int(layering['toolbarZ'])==10 and int(layering['z'])>10 and layering['unchanged'],layering
    assert any(not x['own'] and x['toolbar'] for x in layering['previous']),layering
    assert all(x['own'] for x in layering['now']),layering
    print('Exact same-lane Ionic old layer RED / current layer GREEN:',page.viewport_size,layering,flush=True)
    caption_layout=need.evaluate("""b=>{const c=b.querySelector('[data-citizen-count]'),old=c.textContent;
      const metrics=()=>({content:c.textContent,width:c.scrollWidth,client:c.clientWidth});
      const current=metrics();let previous;
      try{c.textContent='City · '+old;previous=metrics()}finally{c.textContent=old}
      return {current,previous,restored:metrics()};}""")
    print('Actual caption lane compact vs former longer title',page.viewport_size,caption_layout,flush=True)
    assert caption_layout['current']==caption_layout['restored'] and caption_layout['current']['width']<=caption_layout['current']['client']+1,caption_layout
    evidence=need.evaluate("""b=>{const C=Codeopolis,g=C.game,w=g.world,m=C.PopulationSimulation.summary(g.state,w),r=b.getBoundingClientRect(),
      h=b.closest('ion-header'),hr=h.getBoundingClientRect(),home=h.querySelector('[data-codeopolis-home]'),more=h.querySelector('#codeopolisMoreButton'),
      a=home.getBoundingClientRect(),z=more.getBoundingClientRect(),q=C.CitizenNeeds.snapshot(g.state,w),
      own=(el,box)=>el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),
      text=b.querySelector('[data-citizen-reason]'),count=b.querySelector('[data-citizen-count]');
      return {q,x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
        title:h.querySelector('#codeopolisIonicTitle').textContent,aria:b.getAttribute('aria-label'),count:count.textContent,reason:text.textContent,
        readable:[text,count].every(el=>el.scrollWidth<=el.clientWidth+1),lineWidths:[text,count].map(el=>[el.scrollWidth,el.clientWidth]),
        owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)))),
        inLane:r.left>=a.right+5&&r.right<=z.left-5&&r.top>=hr.top&&r.bottom<=hr.bottom+1,
        homeOwn:own(home,a),moreOwn:own(more,z),actual:[m.population,m.happiness,m.jobs,m.housingCapacity],
        canvasTop:C.phaserCity.game.canvas.getBoundingClientRect().top,headerBottom:hr.bottom};}""")
    assert evidence['q']['kind']==kind and evidence['title']=='City',evidence
    assert evidence['owned'] and evidence['readable'] and evidence['inLane'] and evidence['homeOwn'] and evidence['moreOwn'] and min(evidence['w'],evidence['h'])>=44,evidence
    q=evidence['q'];assert evidence['actual']==[q['population'],q['happiness'],q['jobs'],q['capacity']],evidence
    assert str(q['population']) in evidence['count'] and str(q['happiness'])+'%' in evidence['count'] and q['reason'] in evidence['aria'],evidence
    assert evidence['canvasTop']>=evidence['headerBottom']-1,evidence
    capture(page,output,label)
    # Observe exact capture/bubble boundary; passive income is not an action.
    need.evaluate("""b=>{const C=Codeopolis,w=C.game.world,g=C.game,cam=C.phaserCity.roads.scene.cameras.main;
      const snap=()=>({money:g.state.money,resources:C.ConceptResources.balances(g.state),owned:g.state.buildings,roads:w.roadTiles(),placed:w.placedBuildings().map(p=>[p.id,p.x,p.y,p.tile.placedAt]),current:g.state.current,attempts:g.state.attempts,assembly:g.state.assemblyEditorSources,solved:g.state.solved,mastery:g.state.mastery,camera:[cam.scrollX,cam.scrollY,cam.zoom]});
      window.__needTouch=null;b.addEventListener('pointerdown',e=>{window.__needTouch={trusted:e.isTrusted,type:e.pointerType,q:C.CitizenNeeds.snapshot(g.state,w)};},{once:true,capture:true});
      b.addEventListener('click',()=>{const before=window.__needTouch;before.after=snap()},{once:true});
      b.addEventListener('click',()=>{if(window.__needTouch)window.__needTouch.before=snap()},{once:true,capture:true});}""")
    page.touchscreen.tap(evidence['x'],evidence['y'])
    if kind=='road':
        hud=page.locator('.p1-road-hud');expect(hud).to_be_visible();expect(need).to_be_hidden()
        assert page.evaluate("()=>Codeopolis.phaserCity.roads.guideLot")['placedAt']==q['target']['placedAt']
        assert page.evaluate("()=>Codeopolis.game.world.world.selected")=={'x':q['target']['x'],'y':q['target']['y']}
    elif kind=='power' and q.get('buildId')=='solar':
        catalog=page.locator('#p1BuildingCatalog');expect(catalog).to_be_visible()
        expect(catalog.locator('[data-review-card="solar"]')).to_contain_text('Wind Farm');expect(need).to_be_hidden()
    trace=page.wait_for_function('()=>window.__needTouch?.after&&window.__needTouch').json_value()
    assert trace['trusted'] and trace['type']=='touch' and trace['q']['kind']==kind and trace['before']==trace['after'],trace
    if kind=='road':hud.get_by_role('button',name='Done').tap()
    elif kind=='power' and q.get('buildId')=='solar':catalog.get_by_role('button',name=re.compile('Close')).first.tap()
    expect(need).to_be_visible()
    print(label,'primary citizen request physical owned touch, real exact action, stable title/camera/wallet/drafts',evidence,flush=True)

def exact_plot_service(page,site,out,label):
    manager=page.locator('#p1BuildingManager')
    if not manager.is_visible():
        page.get_by_role('button',name='Find my last job',exact=True).tap(timeout=15000)
    expect(manager).to_be_visible()
    details=manager.get_by_role('button',name='Details',exact=True)
    if details.is_visible():details.tap()
    panel=manager.locator('[data-plot-service]')
    expect(panel).to_be_visible()
    expect(panel).to_contain_text(f'Tile {site["x"]}, {site["y"]}')
    expect(panel).to_contain_text('No road access')
    expect(panel).to_contain_text('No powered road')
    assert page.evaluate("""p=>{const w=Codeopolis.game.world,st=w.buildingServiceStatus(p.x,p.y);
      return !st.roadConnected&&!st.powerConnected&&st.city.powerRatio>=.999&&w.world.selected.x===p.x&&w.world.selected.y===p.y}""",site)
    # Reused static map marker (no DOM hit target or Comfort animation).
    marker=page.wait_for_function("""p=>{const s=Codeopolis.phaserCity.roads.scene;
      const b=s.children.getByName('plot-service:'+p.x+','+p.y);
      return b?.active&&b.text.includes('POWER')?{text:b.text,alpha:b.alpha,tween:s.tweens.isTweening(b)}:null}""",arg=site,timeout=10000).json_value()
    assert marker['alpha']==1 and not marker['tween'],marker
    btn=panel.get_by_role('button',name='Plan road for this plot',exact=True)
    btn.scroll_into_view_if_needed();expect(btn).to_be_in_viewport(ratio=1)
    points=btn.evaluate("""b=>{const r=b.getBoundingClientRect();return {height:r.height,owned:[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
    assert points['height']>=44 and all(points['owned']),points
    capture(page,out,label)
    before=model(page)
    camera=page.evaluate("""()=>{const c=Codeopolis.phaserCity.roads.scene.cameras.main;return [c.scrollX,c.scrollY,c.zoom]}""")
    btn.tap();hud=page.locator('.p1-road-hud');expect(hud).to_be_visible()
    expect(manager).to_be_hidden()
    now=model(page)
    assert now['selected']=={'x':site['x'],'y':site['y']} and now['tool']['mode']=='road',now
    assert wallet(now)==wallet(before),(before,now)
    assert page.evaluate("""()=>{const c=Codeopolis.phaserCity.roads.scene.cameras.main;return [c.scrollX,c.scrollY,c.zoom]}""")==camera,'Inspector road plan must not automatically reframe'
    guide=page.evaluate("""()=>Codeopolis.phaserCity.roads.guideLot""")
    assert guide['x']==site['x'] and guide['y']==site['y'] and guide['id']=='park',guide
    hud.get_by_role('button',name='Done').tap()
    print(label,'actual exact disconnected and unpowered earned plot, 9 owned points, voluntary road planner no pan or ledger change',flush=True)

def power_map(page,site,out,label):
    panel=open_services(page)
    control=panel.locator('[data-service-power-map]')
    expect(control).to_contain_text('red: no powered road')
    btn=control.get_by_role('button',name='Show power map',exact=True)
    btn.scroll_into_view_if_needed();expect(btn).to_be_in_viewport(ratio=1)
    points=btn.evaluate("""b=>{const r=b.getBoundingClientRect();return {height:r.height,owned:[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
    assert points['height']>=44 and all(points['owned']),points
    # Capture real click boundary rather than confusing passive income with a debit.
    page.evaluate("""()=>{const p=Codeopolis.phaserCity.planning,old=p.setMode;const snapshot=()=>{const g=Codeopolis.game,w=g.world,c=Codeopolis.phaserCity.roads.scene.cameras.main;return JSON.stringify([g.state.money,g.state.buildings,Codeopolis.ConceptResources.balances(g.state),w.roadTiles(),w.placedBuildings().map(b=>[b.x,b.y,b.id,b.tile.placedAt]),w.world.selected,w.world.tool,c.scrollX,c.scrollY,c.zoom])};p.setMode=function(...args){const before=snapshot();try{return old.apply(this,args)}finally{window.__powerMapBoundary={before,after:snapshot()};p.setMode=old}}}""")
    btn.tap();expect(panel).to_be_hidden()
    proof=page.wait_for_function("""lot=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.roads.scene,st=w.buildingServiceStatus(lot.x,lot.y),group=s.planningOverlayGroup;
      const cell=s.children.getByName('planning:power:'+lot.x+','+lot.y+':bad');
      return C.phaserCity.planning.mode==='power'&&st.city.powerRatio>=.999&&!st.powerConnected&&cell?.active&&group?.contains(cell)?{name:cell.name,fill:cell.fillColor,depth:cell.depth,alpha:cell.fillAlpha}:null;}""",arg=site,timeout=15000).json_value()
    assert proof['fill']==0xe65f6e and proof['alpha']>0,proof
    boundary=page.evaluate('()=>window.__powerMapBoundary');assert boundary['before']==boundary['after'],boundary
    capture(page,out,label)
    panel=open_services(page)
    close=panel.get_by_role('button',name='Close power map',exact=True);close.scroll_into_view_if_needed()
    expect(close).to_have_attribute('aria-pressed','true');expect(close).to_be_in_viewport(ratio=1);close.tap()
    expect(panel).to_be_hidden();page.wait_for_function("()=>Codeopolis.phaserCity.planning.mode==='none'&&!Codeopolis.phaserCity.roads.scene.planningOverlayGroup")
    print(label,'actual local unpowered Park red with adequate nominal capacity; owned 44px touch, no synchronous camera/model/ledger change, explicit clear',proof,flush=True)

def repair_route(browser,args,storage,site,width,height):
    # Independent cloned profile from the genuine earned Park and neighborhood
    # solves, not the owner's save. Advance actual model maintenance cycles to
    # expose the feature deterministically; debit real upkeep, never grant credit.
    with browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce',storage_state=storage) as ctx:
        p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');move.starter.R14.wait_city(p)
        p.wait_for_function('()=>!!Codeopolis.BuildingOperations&&!!Codeopolis.WorldOriginMissions&&!!Codeopolis.game.world.buildingOperationStatus',timeout=30000)
        wear=p.evaluate("""lot=>{const C=Codeopolis,g=C.game,w=g.world,O=C.BuildingOperations,t=w.tile(lot.x,lot.y),before=g.state.money,old=w.buildingOperationStatus(lot.x,lot.y);let n=0;
          while(!w.buildingOperationStatus(lot.x,lot.y).needsAttention&&n<20){O.cycle(g.state,w,1);n++};const now=w.buildingOperationStatus(lot.x,lot.y);return {at:t.placedAt,old,now,n,before,after:g.state.money}}""",site)
        assert wear['now']['operating'] and wear['now']['needsAttention'] and wear['now']['health']<=wear['old']['health'] and wear['after']<=wear['before'],wear
        print('Actual commissioned maintenance cycle fixture (not a play/reward):',width,height,wear,flush=True)
        manager=p.locator('#p1BuildingManager');shell=p.locator('#codeopolisIonicShell');editor=p.locator('#challengeTab #editor');reward=p.locator('#rewardOverlay')
        def open_plot():
            if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
            p.get_by_role('button',name='Find my last job',exact=True).tap(timeout=15000)
            expect(manager).to_be_visible()
            details=manager.get_by_role('button',name='Details',exact=True)
            if details.is_visible():details.tap()
            btn=manager.locator('[data-plot-repair-action]');expect(btn).to_be_visible(timeout=15000);btn.scroll_into_view_if_needed()
            hit=btn.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
            assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
            return btn,hit
        def tap_native_tab(name,view):
            # A hydrated Ionic tab's role is on its shadow anchor, while the
            # visible icon is slotted light DOM. Playwright's anchor hit test
            # rejects that icon although a real touch bubbles to the tab host.
            expect(shell.get_by_role('tab',name=name,exact=True)).to_be_visible()
            host=shell.locator(f'ion-tab-button[data-tab="{view}"]')
            expect(host).to_be_in_viewport(ratio=1)
            hit=host.evaluate("""b=>{const icon=b.querySelector('ion-icon'),r=icon.getBoundingClientRect(),h=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,owner=document.elementFromPoint(x,y);return {x,y,owned:!!owner&&b.contains(owner),owner:owner?.tagName,height:h.height,width:h.width}}""")
            assert hit['owned'] and hit['height']>=44,hit
            host.evaluate("""b=>{window.__repairTabTouch=null;b.addEventListener('pointerdown',e=>{window.__repairTabTouch={trusted:e.isTrusted,type:e.pointerType,host:e.composedPath().includes(b),view:b.dataset.tab}},{once:true,capture:true})}""")
            p.touchscreen.tap(hit['x'],hit['y'])
            expect(shell).to_have_attribute('data-view',view)
            actual=p.evaluate('()=>window.__repairTabTouch')
            assert actual=={'trusted':True,'type':'touch','host':True,'view':view},(hit,actual)
            print('Actual visible Ionic tab icon, owned physical touch:',name,hit,actual,flush=True)
        def current():
            return p.evaluate("""lot=>{const C=Codeopolis,g=C.game,w=g.world,s=g.state,t=w.tile(lot.x,lot.y),o=s.buildingOperations;
              return {at:t.placedAt,id:t.buildingId,level:w.buildingLevel(lot.x,lot.y),op:w.buildingOperationStatus(lot.x,lot.y),pending:o.pendingRepair,history:o.history,
              active:s.worldOriginMissions?.active||null,current:s.current,solved:[...s.solved],passes:s.codingRewards?.solves||0,owned:[...s.buildings],resources:C.ConceptResources.balances(s),attempt:s.attempts[s.current],board:CodeopolisPhonePractice.load(localStorage,CodeopolisPhonePractice.get(s.current),'mission')};}""",site)
        def inspect_attention(expected_repair):
            if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
            fab=p.locator('#cityBuildingsFab')
            p.wait_for_function("""()=>{const C=Codeopolis,w=C.game.world,rows=C.CityBuildingsUI.filter(C.CityBuildingsUI.model(w),'attention');
              return document.querySelector('#cityBuildingsFab')?.dataset.attentionCount===String(rows.length);}""",timeout=15000)
            def touch(control,selector):
                control.scroll_into_view_if_needed()
                hit=control.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
                assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
                p.evaluate("""q=>{window.__attentionRepairTouch=null;document.addEventListener('pointerdown',e=>{const b=e.target.closest(q);if(b)window.__attentionRepairTouch={trusted:e.isTrusted,type:e.pointerType,at:b.dataset.placedAt||null};},{once:true,capture:true})}""",selector)
                p.touchscreen.tap(hit['x'],hit['y'])
                actual=p.evaluate('()=>window.__attentionRepairTouch')
                assert actual and actual['trusted'] and actual['type']=='touch',(hit,actual)
                return actual
            if not fab.is_visible():p.locator('.hud-dock-more').tap()
            before=current()
            p.evaluate("""()=>{const C=Codeopolis,g=C.game,d=C.phaserCity.buildingsDirectory,read=()=>JSON.stringify([g.state.money,C.ConceptResources.balances(g.state),g.state.buildings,g.state.solved,g.state.attempts,g.state.assemblyEditorSources,g.state.current,g.state.codingRewards.history]);
              window.__repairDirectoryLedger=[];for(const k of ['open','locate']){const old=d[k];d[k]=function(...args){const before=read();try{return old.apply(this,args)}finally{window.__repairDirectoryLedger.push({k,before,after:read()});d[k]=old}}}}""")
            touch(fab,'#cityBuildingsFab')
            panel=p.locator('#cityBuildingsPanel');expect(panel).to_be_visible()
            count=int(fab.get_attribute('data-attention-count'))
            assert not expected_repair or count>0,count
            expect(panel.get_by_label('Filter buildings')).to_have_value('attention' if count else 'all')
            if not expected_repair:panel.get_by_label('Filter buildings').select_option('all')
            row=panel.get_by_role('button',name=f'Locate Recovery Park at plot {site["x"]}, {site["y"]}',exact=True)
            expect(row).to_have_attribute('data-placed-at',str(wear['at']))
            kinds=row.get_attribute('data-attention-kinds').split()
            assert ('repair' in kinds)==expected_repair,(kinds,expected_repair)
            if expected_repair:expect(row).to_contain_text('condition')
            capture(p,args.out,f'directory-repair-attention-{width}-{expected_repair}.png')
            native=touch(row,'.city-buildings-row');assert native['at']==str(wear['at']),native
            expect(panel).to_be_hidden();expect(manager).to_be_visible()
            assert p.evaluate('()=>Codeopolis.phaserCity.manager.selected().tile.placedAt')==wear['at']
            trace=p.evaluate('()=>window.__repairDirectoryLedger')
            assert [r['k'] for r in trace]==['open','locate'] and all(r['before']==r['after'] for r in trace),trace
            after=current()
            for k in ('at','id','level','current','solved','passes','owned','resources','attempt','board','pending','history'):assert before[k]==after[k],(k,before,after)
            print('Exact earned Park maintenance through actual map directory, repair state and unchanged action boundary:',width,height,expected_repair,kinds,native,flush=True)
            manager.get_by_role('button',name='Close',exact=True).tap()
        inspect_attention(True)
        btn,hit=open_plot();offer=p.evaluate("lot=>Codeopolis.BuildingOperations.repairOffer(Codeopolis.game.state,Codeopolis.game.world,lot.x,lot.y)",site);assert offer['challenge'] and offer['placedAt']==wear['at'],offer
        challenge=offer['challenge'];cid=challenge['id'];title=challenge['title'];solution=p.evaluate("id=>referenceSolution(CHALLENGES.find(c=>c.id===id))",cid);assert solution,challenge
        before=current();p.evaluate("""()=>{window.__repairTouch=null;document.addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-plot-repair-action]'))window.__repairTouch={trusted:e.isTrusted,type:e.pointerType};},{once:true,capture:true})}""")
        p.touchscreen.tap(hit['x'],hit['y']);expect(shell).to_have_attribute('data-view','challenge');expect(p.locator('#challengeTab').get_by_role('heading',name=title,exact=True)).to_be_visible()
        assert p.evaluate('()=>window.__repairTouch')=={'trusted':True,'type':'touch'}
        context=p.locator('#worldMissionContext');expect(context).to_contain_text('Other road, power and supply needs may remain')
        active=current();assert active['pending']['placedAt']==wear['at'] and active['active']['repairId']==active['pending']['repairId'] and active['current']==cid
        assert active['passes']==before['passes'] and active['solved']==before['solved'] and active['owned']==before['owned'] and active['resources']==before['resources']
        # Explicit ordinary selection of even this same problem retires the
        # repair intent without deleting either draft.
        typed=challenge['starter']+'\n    # preserve my ordinary draft\n';editor.fill(typed);editor.blur()
        p.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
        board=p.locator('[data-phone-practice]');expect(board.get_by_role('heading',name=title,exact=True)).to_be_visible()
        board.locator('[data-pp-tile]').first.tap();board.get_by_role('button',name='Add to end',exact=True).tap()
        piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece');board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(typed)
        saved=current();assert saved['board']['order']==[piece];tap_native_tab('Learn','learning')
        # The repair ranking and Learn's ordinary adaptive ranking are
        # independent. Choose a real playlist containing this exact eligible
        # challenge instead of assuming the default mix puts it first.
        playlist=p.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
        ordinary=playlist.get_by_role('button',name=re.compile('^(?:Practice: )?'+re.escape(title)+'$'))
        if not ordinary.is_visible():
            choice=p.evaluate("""id=>Object.entries(PRACTICE_PLAYLISTS).find(([key,mix])=>playlistChallenges(key).slice(0,mix.visibleLimit??10).some(c=>c.id===id))?.[0]||null""",cid)
            assert choice,'Actual eligible repair problem must be reachable as ordinary Learn practice: '+cid
            playlist.get_by_role('combobox').select_option(value=choice)
        expect(ordinary).to_be_visible(timeout=15000);ordinary.tap()
        expect(shell).to_have_attribute('data-view','challenge')
        expect(editor).to_have_value(typed);expect(context).to_be_hidden()
        cancelled=current();assert cancelled['pending'] is None and cancelled['active'] is None and cancelled['board']==saved['board'] and cancelled['op']['health']<100 and cancelled['passes']==saved['passes']
        tap_native_tab('City','city');move.starter.R14.wait_city(p);btn,hit=open_plot();p.touchscreen.tap(hit['x'],hit['y'])
        expect(editor).to_have_value(typed);expect(context).to_be_visible();again=current();assert again['pending']['repairId']!=active['pending']['repairId'] and again['current']==cid
        # Actual visible tests reject starter/pass first; no healing or reward.
        submit=p.locator('#challengeTab').get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'));expect(submit).to_be_enabled(timeout=60000);submit.tap()
        expect(p.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed',timeout=25000)
        failure=current();assert failure['pending']['repairId']==again['pending']['repairId'] and failure['op']['health']<100 and failure['passes']==before['passes'] and failure['history']==before['history']
        solved=solution+'\n# retain this exact accepted Python draft\n';editor.fill(solved);editor.blur()
        p.reload(wait_until='domcontentloaded');p.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000);p.locator('#mobileStartup').wait_for(state='hidden',timeout=35000)
        p.wait_for_function('()=>!!Codeopolis.BuildingOperations&&!!Codeopolis.game.world.buildingOperationStatus',timeout=60000);move.starter.R14.switch_view(p,'challenge');expect(editor).to_have_value(solved);expect(context).to_contain_text(title)
        resumed=current();assert resumed['pending']['repairId']==again['pending']['repairId'] and resumed['board']==saved['board'] and resumed['at']==wear['at']
        p.evaluate("""()=>{const C=Codeopolis;window.__actualRepair=[];C.events.on('building:repaired',r=>window.__actualRepair.push({r,op:C.game.world.buildingOperationStatus(r.x,r.y),passes:C.game.state.codingRewards.solves}));}""")
        expect(submit).to_be_enabled(timeout=60000);submit.tap();expect(reward.locator('[data-repair-receipt]')).to_contain_text('100%',timeout=35000)
        expect(reward.locator('[data-repair-receipt]')).to_contain_text('Other road, power and supply needs may remain')
        result=current();events=p.evaluate('()=>window.__actualRepair');assert len(events)==1 and events[0]['op']['health']==100 and events[0]['r']['placedAt']==wear['at'],events
        assert result['pending'] is None and result['active'] is None and len(result['history'])==len(before['history'])+1 and result['passes']==before['passes']+1 and result['board']==saved['board'] and result['attempt']==solved and result['at']==wear['at']
        capture(p,args.out,f'repair-receipt-{width}.png');reward.get_by_role('button',name='Review repaired plot',exact=True).tap();expect(shell).to_have_attribute('data-view','city');expect(manager).to_be_visible()
        assert p.evaluate("lot=>{const w=Codeopolis.game.world;return w.world.selected.x===lot.x&&w.world.selected.y===lot.y&&w.tile(lot.x,lot.y).placedAt===lot.at}",{**site,'at':wear['at']})
        p.reload(wait_until='domcontentloaded');move.starter.R14.wait_city(p);cold=current();assert cold['history']==result['history'] and cold['passes']==result['passes'] and cold['at']==result['at'] and cold['board']==result['board'] and cold['attempt']==solved
        inspect_attention(False)
        print(f'{width}×{height} actual earned commissioned Park, real upkeep condition fixture, trusted named repair, ordinary same-problem cancellation, wrong-judge rejection, same-origin reload, one actual judged repair/return and cold ledger: OK',flush=True)

def route(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce') as ctx:
        p=ctx.new_page();site=move.build_actual_park(p,args.url)
        exact_plot_service(p,site,args.out,'plot-services-390.png')
        power_map(p,site,args.out,'local-power-map-390.png')
        p.set_viewport_size({'width':320,'height':390});move.starter.R14.wait_city(p)
        exact_plot_service(p,site,args.out,'plot-services-320.png')
        power_map(p,site,args.out,'local-power-map-320.png')
        p.set_viewport_size({'width':390,'height':500});move.starter.R14.wait_city(p)
        need=p.locator('.citizen-needs');expect(need).to_be_visible(timeout=15000)
        p.locator('.hud-dock-more').tap();expect(need).to_be_hidden()
        clear=p.get_by_role('button',name='Clear map controls',exact=True)
        expect(clear).to_be_visible();clear.tap();expect(need).to_be_hidden()
        p.get_by_role('button',name='Show controls',exact=True).tap();expect(need).to_be_visible()
        # The earned Binary Search return can just have started the bonus
        # Housing Block. On faster CI it is still genuinely constructing;
        # on a slower run it is already commissioned. Never seed/fast-
        # forward it or mistake the modeled capacity for completion.
        house=p.evaluate("""()=>{const w=Codeopolis.game.world,site=w.placedBuildings().find(b=>b.id==='house');
          if(!site)return null;const t=w.tile(site.x,site.y),j=w.constructionJobAt(site.x,site.y);
          return {id:site.id,x:site.x,y:site.y,placedAt:t.placedAt,status:t.constructionStatus,pending:!!j,job:j};}""")
        assert house and house['placedAt'],house
        if house['pending']:
            waiting=p.wait_for_function("""()=>{const C=Codeopolis,w=C.game.world,q=C.CitizenNeeds.snapshot(C.game.state,w),b=document.querySelector('.citizen-needs');
              if(!q||q.kind!=='road'||b?.dataset.needKind!=='road'||!b.getAttribute('aria-label')?.includes(q.reason))return null;
              return {target:q.target,reason:q.reason};}""",timeout=15000).json_value()
            # The first House may legitimately complete while waiting for a paint.
            # In that case the exact completed House supersedes the Park.
            assert waiting['target']['id'] in ('park','house'),waiting
            if waiting['target']['id']=='park':assert 'Your home is under construction' in waiting['reason'],waiting
            print('Actual earned construction timing, actionable finished plot during wait',house,waiting,flush=True)
        p.wait_for_function("""lot=>{const w=Codeopolis.game.world,t=w.tile(lot.x,lot.y);
          const complete=t?.constructionStatus==='complete'||(!lot.pending&&!t?.constructionStatus&&!Number(t?.constructionMs));
          return t?.buildingId===lot.id&&t.placedAt===lot.placedAt&&complete&&!w.constructionJobAt(lot.x,lot.y);}""",arg=house,timeout=60000)
        p.wait_for_function("""lot=>{const C=Codeopolis,q=C.CitizenNeeds.snapshot(C.game.state,C.game.world);return q?.kind==='road'&&q.target?.id===lot.id&&q.target.placedAt===lot.placedAt;}""",arg=house,timeout=15000)
        print('Actual same earned Housing Block commissioned, now exact priority road',house,flush=True)
        primary_need(p,'road',args.out,'citizen-needs-road-390.png')
        panel=open_services(p);before=model(p);print('Actual earned service state',before,flush=True)
        capture(p,args.out,'services-initial.png')
        semantics(panel,before['summary']);migration_visible(panel,args.out,'migration-390.png')
        assert before['summary']['disconnected']>0,before
        housing=panel.get_by_role('button',name='Review Housing Block',exact=True)
        if before['summary']['housingRatio']<.999:
            expect(housing).to_be_visible();housing.scroll_into_view_if_needed()
            quote_before=model(p);housing.tap()
            catalog=p.locator('#p1BuildingCatalog');expect(catalog).to_be_visible()
            expect(catalog.locator('[data-review-card]')).to_contain_text('Housing Block')
            expect(catalog.locator('[data-review-card]')).to_contain_text('Build')
            assert wallet(model(p))==wallet(quote_before)
            catalog.get_by_role('button',name=re.compile('Close')).first.tap()
            panel=open_services(p);semantics(panel,model(p)['summary'])
            print('Housing pressure opens canonical Housing Block quote, no purchase: OK',flush=True)
        before=model(p)
        # use actual named lot from model; no state injection
        lot=before['summary']['disconnectedBuildings'][0]
        row=panel.locator(f'[data-service-lot="{lot["x"]},{lot["y"]}"]')
        expect(row).to_contain_text(lot['name']);expect(row).to_contain_text(f'Tile {lot["x"]}, {lot["y"]}')
        btn=row.get_by_role('button',name='Locate & plan road',exact=True)
        expect(btn).to_be_visible();expect(btn).to_be_in_viewport(ratio=1)
        rect=btn.bounding_box();assert rect['height']>=44
        assert btn.evaluate('b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
        old_button=btn.element_handle()
        tick=p.evaluate('()=>Codeopolis.game.state.populationSimulation.lastAt')
        p.wait_for_function('t=>Codeopolis.game.state.populationSimulation.lastAt>t',arg=tick,timeout=12000)
        assert old_button.evaluate('b=>b.isConnected'), 'Natural population tick replaced an unchanged disconnected-lot action'
        semantics(panel,model(p)['summary'])
        before=model(p)
        btn.tap()
        expect(panel).to_be_hidden()
        hud=p.locator('.p1-road-hud');expect(hud).to_be_visible();expect(hud).to_contain_text(lot['name'])
        after=model(p);assert wallet(after)==wallet(before),(before,after)
        assert after['tool']['mode']=='road' and after['selected']=={'x':lot['x'],'y':lot['y']},after
        guide=p.locator('.p1-first-road-guide')
        locate=hud.locator('.p1-road-locate')
        if guide.is_hidden() and locate.is_visible():locate.tap()
        expect(guide).to_be_visible(timeout=10000)
        gx,gy=[int(guide.get_attribute('data-'+k)) for k in ('x','y')]
        box=guide.bounding_box();tap_road(p,box['x']+box['width']/2,box['y']+box['height']/2,True)
        expect(hud).to_contain_text(lot['name']+' connected')
        connected=model(p)
        assert any(r['x']==gx and r['y']==gy for r in connected['roads'])
        assert not any(x['x']==lot['x'] and x['y']==lot['y'] for x in connected['summary']['disconnectedBuildings'])
        # same visible tile erases, then Undo restores real connection
        tap_road(p,box['x']+box['width']/2,box['y']+box['height']/2,False)
        expect(guide).to_be_visible(timeout=10000)
        assert any(x['x']==lot['x'] and x['y']==lot['y'] for x in model(p)['summary']['disconnectedBuildings'])
        p.get_by_role('button',name=re.compile('Undo')).filter(visible=True).first.tap()
        expect(hud).to_contain_text(lot['name']+' connected')
        hud.get_by_role('button',name='Done').tap()
        p.reload(wait_until='domcontentloaded');move.starter.R14.wait_city(p)
        panel=open_services(p);cold=model(p);semantics(panel,cold['summary'])
        assert not any(x['x']==lot['x'] and x['y']==lot['y'] for x in cold['summary']['disconnectedBuildings'])
        print('390×500 actual service demand/capacity and named road target, no auto edit, connect erase Undo reload: OK',flush=True)
        # short phone: second actual disconnected lot where present; compact controls and keyboard
        p.set_viewport_size({'width':320,'height':390});move.starter.R14.wait_city(p)
        semantics(panel,model(p)['summary'])
        capture(p,args.out,'services-320.png');migration_visible(panel,args.out,'migration-320.png')
        close_services_to_primary(p,panel,args.out)
        primary_need(p,'road',args.out,'citizen-needs-road-320.png')
        panel=open_services(p)
        short_before=model(p);assert short_before['summary']['disconnectedBuildings'],short_before
        next_lot=short_before['summary']['disconnectedBuildings'][0]
        target=panel.locator(f'[data-service-lot="{next_lot["x"]},{next_lot["y"]}"] button[data-service-plan]')
        expect(target).to_be_in_viewport(ratio=1)
        target.focus();p.keyboard.press('Enter')
        expect(panel).to_be_hidden();expect(hud).to_be_visible()
        short_plan=model(p);assert short_plan['tool']['mode']=='road' and short_plan['selected']=={'x':next_lot['x'],'y':next_lot['y']}
        assert wallet(short_before)==wallet(short_plan)
        if guide.is_hidden() and locate.is_visible():locate.tap()
        expect(guide).to_be_visible(timeout=10000)
        qx,qy=[int(guide.get_attribute('data-'+k)) for k in ('x','y')]
        pos=guide.bounding_box();tap_road(p,pos['x']+pos['width']/2,pos['y']+pos['height']/2,True)
        expect(hud).to_contain_text(next_lot['name']+' connected')
        assert any(r['x']==qx and r['y']==qy for r in model(p)['roads'])
        tap_road(p,pos['x']+pos['width']/2,pos['y']+pos['height']/2,False)
        expect(guide).to_be_visible(timeout=10000)
        assert any(x['x']==next_lot['x'] and x['y']==next_lot['y'] for x in model(p)['summary']['disconnectedBuildings'])
        p.get_by_role('button',name=re.compile('Undo')).filter(visible=True).first.tap()
        expect(hud).to_contain_text(next_lot['name']+' connected')
        hud.get_by_role('button',name='Done').tap()
        p.reload(wait_until='domcontentloaded');move.starter.R14.wait_city(p)
        panel=open_services(p);semantics(panel,model(p)['summary'])
        assert not model(p)['summary']['disconnectedBuildings']
        close_services_to_primary(p,panel,args.out)
        primary_need(p,'power',args.out,'citizen-needs-power-320.png')
        p.get_by_role('button',name='Find my last job',exact=True).tap(timeout=15000)
        manager=p.locator('#p1BuildingManager')
        expect(manager).to_be_visible()
        details=manager.get_by_role('button',name='Details',exact=True)
        if details.is_visible():details.tap()
        local=manager.locator('[data-plot-service]')
        expect(local).to_contain_text('Road connected')
        expect(local).to_contain_text('No powered road')
        expect(local.locator('[data-plot-service-action="generator"]')).to_have_count(1)
        expect(local.locator('[data-plot-service-action="road"]')).to_have_count(0)
        assert p.evaluate('''()=>{const g=Codeopolis.game,w=g.world,p=w.world.selected,s=w.buildingServiceStatus(p.x,p.y);
          return s.roadConnected&&!s.powerConnected&&w.tile(p.x,p.y).buildingId==='park'}''')
        capture(p,args.out,'plot-services-cold-connected-320.png')
        manager.get_by_role('button',name='Close',exact=True).tap()
        panel=open_services(p);semantics(panel,model(p)['summary'])
        print('320×390 actual service panel, keyboard road action, connect erase Undo reload: OK',flush=True)
        storage=ctx.storage_state()
    with browser.new_context(viewport={'width':1280,'height':800},service_workers='block',reduced_motion='reduce',storage_state=storage) as desktop:
        p=desktop.new_page();p.goto(args.url,wait_until='domcontentloaded');move.starter.R14.wait_city(p)
        panel=open_services(p);semantics(panel,model(p)['summary']);capture(p,args.out,'services-desktop.png');migration_visible(panel,args.out,'migration-desktop.png')
        print('1280×800 desktop actual city service summary: OK',flush=True)
    for width,height in [(320,390),(390,500)]:repair_route(browser,args,storage,site,width,height)

def housing_route(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce') as ctx:
        p=ctx.new_page();move.build_actual_park(p,args.url)
        manager=p.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
        def state():
            return p.evaluate("""()=>{const C=Codeopolis,w=C.game.world,s=C.game.state,q=w.cityServiceSummary(),proto=Object.getPrototypeOf(w),profiles=w.placedBuildings().map(b=>{
              const v=w.serviceProfile(b.x,b.y),t=w.tile(b.x,b.y);return {id:b.id,x:b.x,y:b.y,placedAt:t.placedAt,level:t.level||1,
                rawCapacity:w.buildingDef(b.id)?.populationCapacity||null,capacity:v.housingCapacity,construction:w.constructionJobAt(b.x,b.y)?.status??null,supply:v.supply?.state??null,supplyMultiplier:v.supplyMultiplier??null,
                operation:v.operation?.status??null,operationMultiplier:v.operation?.efficiency??null,zoning:v.zoningMultiplier??null,crisis:v.crisisMultiplier??null};});
              return {population:s.population,capacity:q.housingCapacity,shortage:Math.max(0,Math.round(q.population-q.housingCapacity)),floor:12+productionRates().popBonus,
                placed:profiles.map(b=>({id:b.id,x:b.x,y:b.y,placedAt:b.placedAt,level:b.level})),profiles,owned:[...s.buildings],resources:C.ConceptResources.balances(s),
                cycle:s.citySupplyChain?.cycle??null,ready:{population:!!s.populationSimulation?.installed,infra:!!proto.__r5Infrastructure,
                  operations:!!proto.__r7OperationsInstalled,zoning:!!proto.__r8DistrictZoningInstalled,supply:!!proto.__r9SupplyChainInstalled,crisis:!!proto.__r11Crises}};}""")
        def ready():
            # Population is loaded independently of the later R9 supply
            # wrapper and R11 crisis wrapper. A partial service profile is
            # not comparable to a fully hydrated cold profile; wait for the
            # real installed prototype and actual per-lot modifiers, never
            # an arbitrary delay or synthetic capacity/state assignment.
            partial=state()
            p.wait_for_function("""()=>{const C=Codeopolis,w=C.game.world,s=C.game.state,proto=Object.getPrototypeOf(w);
              return s.populationSimulation?.installed&&proto.__r5Infrastructure&&proto.__r7OperationsInstalled&&proto.__r8DistrictZoningInstalled&&
                proto.__r9SupplyChainInstalled&&proto.__r11Crises&&w.placedBuildings().every(b=>{
                  const q=w.serviceProfile(b.x,b.y);return q&&q.operation&&q.zoning&&q.supply&&Number.isFinite(q.supplyMultiplier)&&Number.isFinite(q.crisisMultiplier);
                });}""",timeout=30000)
            hydrated=state()
            # The actual green prior run exposed another legitimate
            # boundary: an existing just-earned House may still be under
            # construction (capacity 25, neutral supply multiplier 1).
            # Its completion changes disconnected supply to .5 (13).
            # Compare commissioned lots on BOTH sides of the inventory
            # purchase/cold boundary, never an active→completed transition.
            p.wait_for_function("""lots=>{const w=Codeopolis.game.world;return lots.every(b=>{
              const t=w.tile(b.x,b.y),v=w.serviceProfile(b.x,b.y);
              return t?.buildingId===b.id&&t.placedAt===b.placedAt&&!w.constructionJobAt(b.x,b.y)&&v?.supply?.state!=='construction';
            });}""",arg=hydrated['placed'],timeout=50000)
            complete=state()
            assert all(complete['ready'].values()) and complete['capacity']==20+sum(x['capacity'] for x in complete['profiles']),complete
            assert complete['placed']==hydrated['placed'] and complete['owned']==hydrated['owned'] and complete['resources']==hydrated['resources'],(hydrated,complete)
            assert all(x['construction'] is None and x['supply']!='construction' for x in complete['profiles']),complete
            print('Housing authoritative service-model hydration and actual commissioning (no model writes)',{'partial':partial,'hydrated':hydrated,'commissioned':complete},flush=True)
            return complete
        before=ready()
        print('Actual earned city before Housing quote',before,flush=True)
        p.get_by_role('button',name=re.compile('^🏗️ Build$')).tap()
        catalog=p.locator('#p1BuildingCatalog')
        card=catalog.locator('article:has([data-build-id="house"])')
        expect(card.locator('[data-housing-preview]')).to_contain_text('Buying alone does not create residents')
        expect(card.locator('[data-housing-preview]')).to_contain_text('shortage')
        capture(p,args.out,'housing-quote.png')
        assert state()['resources']==before['resources'] and state()['placed']==before['placed']
        card.locator('[data-build-id="house"]').tap()
        hud=p.locator('.p1-placement-hud');expect(hud).to_contain_text('Place Housing Block')
        paid=state();assert paid['owned'].count('house')==before['owned'].count('house')+1 and paid['placed']==before['placed']
        assert paid['capacity']==before['capacity'] and paid['population']<=before['population']+2,(before,paid)
        assert paid['resources']['materials']==before['resources']['materials']-3 and paid['resources']['trade']==before['resources']['trade']-2
        hud.get_by_role('button',name='Cancel',exact=True).tap()
        p.reload(wait_until='domcontentloaded');move.starter.R14.wait_city(p)
        cold=ready();print('Paid but unplaced home after cold',cold,flush=True)
        assert cold['population']<=before['population']+2,('Owned inventory inflated residents after reload',before,cold)
        assert cold['capacity']==before['capacity'] and cold['placed']==before['placed'] and cold['resources']==paid['resources'] and cold['owned']==paid['owned'],(before,paid,cold)
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
        p.get_by_role('button',name=re.compile('^🏗️ Build$')).tap()
        action=catalog.locator('[data-build-id="house"]')
        expect(action).to_contain_text('Place owned');action.tap();expect(hud).to_contain_text('Place Housing Block')
        points=move.starter.R14.aimed_map_points(p)
        assert points,'No legal visible lot'
        point=points[0]
        quote=p.evaluate("lot=>Codeopolis.MultiResourceEconomy.previewHousing(Codeopolis.game.world,lot).build",{'x':point['x'],'y':point['y']})
        assert quote['paid'] and quote['x']==point['x'] and quote['y']==point['y'] and quote['delta']>0,quote
        tap_build(p,point);expect(hud).to_be_hidden()
        p.wait_for_function("lot=>!Codeopolis.game.world.constructionJobAt(lot.x,lot.y)",arg=point,timeout=50000)
        after=state();print('Real completed Housing Block / projected current-condition capacity',after,quote,flush=True)
        assert after['resources']==paid['resources'] and len(after['placed'])==len(before['placed'])+1
        # Supply/maintenance can tick during construction. Compare using the
        # same resident count and actual service profile; no future population
        # guarantee. Before/after must improve capacity, not fake new residents.
        assert after['capacity']>before['capacity'] and after['population']<=before['population']+2
        p.reload(wait_until='domcontentloaded');move.starter.R14.wait_city(p)
        settled=ready();assert settled['placed']==after['placed'] and settled['resources']==after['resources'] and settled['population']<=before['population']+2,(before,after,settled)
        panel=open_services(p);semantics(panel,model(p)['summary']);capture(p,args.out,'housing-cold-390.png')
        p.set_viewport_size({'width':320,'height':390});move.starter.R14.wait_city(p);semantics(panel,model(p)['summary']);capture(p,args.out,'housing-cold-320.png')
        print('Real paid/unplaced, constructed and cold house: no legacy inventory resident jump, actual higher capacity and same resource debit; phone services agree: OK',flush=True)

if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--url',required=True);a.add_argument('--chromium-path');a.add_argument('--canvas-runtime',action='store_true');a.add_argument('--out',type=Path);args=a.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium_path,args=['--no-sandbox']+(['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
        route(browser,args);housing_route(browser,args);browser.close()
