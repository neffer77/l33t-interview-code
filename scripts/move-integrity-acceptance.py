#!/usr/bin/env python3
"""Actual paid Park + judged neighborhood jobs, then move/cancel/reload/undo."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import importlib.util
from pathlib import Path
import re
from playwright.sync_api import expect, sync_playwright, TimeoutError as PlaywrightTimeout

spec=importlib.util.spec_from_file_location('starter',Path(__file__).with_name('code-to-city-probe.py'))
starter=importlib.util.module_from_spec(spec)
spec.loader.exec_module(starter)

def capture(page,out,name):
    if not out:return
    try:page.screenshot(path=str(out/name),timeout=8000)
    except PlaywrightTimeout:print('Optional screenshot timed out:',name,flush=True)

def status(page,site):
    return page.evaluate("""({x,y})=>{
      const {world:w,state:s}=Codeopolis.game,t=w.tile(x,y);
      return {id:t?.buildingId,placedAt:t?.placedAt,level:t?.level||1,spec:t?.specialization,
        receipt:s.r4Construction.neighborhoodCompletion,owned:s.buildings,resources:Codeopolis.ConceptResources.balances(s),
        construction:w.constructionJobAt(x,y),intent:w.ensureEditState().relocation,
        placed:w.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt}))};
    }""",site)

def move_checks(page,site,out,*,resumed=False):
    manager=page.locator('#p1BuildingManager')
    hud=page.locator('.p1-placement-hud')
    cancel=hud.get_by_role('button',name='Cancel',exact=True)
    def touch_cancel(mouse=False):
        expect(cancel).to_be_visible()
        hit=cancel.evaluate("""b=>{const r=b.getBoundingClientRect(),host=b.closest('.phaser-city-host'),
          hitPoints=[.1,.5,.9].flatMap(x=>[.15,.5,.85].map(y=>{
            const px=r.left+r.width*x,py=r.top+r.height*y,el=document.elementFromPoint(px,py);
            return {x:px,y:py,owned:b.contains(el),interceptor:el?.outerHTML?.slice(0,180)||null};
          }));
          const rect=el=>{const b=el?.getBoundingClientRect();return b?{x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom}:null};
          return {height:r.height,clear:hitPoints.every(p=>p.owned),hitPoints,button:rect(b),host:rect(host),
            tab:rect(document.querySelector('#codeopolisIonicShell ion-tab-bar')),view:{width:innerWidth,height:innerHeight},
            moveClass:host?.classList.contains('p1-moving-building'),clippedBottom:b.closest('.p1-placement-hud')?.style.getPropertyValue('--city-move-clipped-bottom')};}""")
        if not hit['clear']:capture(page,out,'move-cancel-intercept.png')
        assert hit['clear'] and hit['height']>=44,hit
        if mouse: cancel.click()
        else: cancel.tap()
        expect(hud).to_be_hidden()
    def close_manager():
        if manager.is_visible():
            manager.get_by_role('button',name='Close',exact=True).tap()
        expect(manager).to_have_class(re.compile(r'\bhidden\b'),timeout=4000)
        expect(manager).not_to_be_visible()
    def dock_state():
        return page.evaluate("""()=>{const h=document.querySelector('#phaserCityHost'),d=h?.querySelector('.hud-dock'),w=Codeopolis.game.world;
          const box=b=>{if(!b)return null;const r=b.getBoundingClientRect(),css=getComputedStyle(b);
            return {rect:[r.x,r.y,r.width,r.height],display:css.display,visibility:css.visibility,hidden:b.hidden,
              owned:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}};
          return {host:h?.className,dock:d?.className,mode:w.world.tool.mode,receipt:Codeopolis.ManualConstructionLoop.lastNeighborhoodPlot(w.state,w),
            more:box(d?.querySelector('.hud-dock-more')),clear:box(d?.querySelector('.hud-map-clear-control')),
            restore:box(h?.querySelector('.hud-map-restore')),find:box(d?.querySelector('.r4-last-job-fab')||h?.querySelector('.r4-last-job-fab')),
            manager:document.querySelector('#p1BuildingManager')?.className,
            trace:window.__moveDockTrace||[]};}""")

    def inspect():
        close_manager()
        try:
            page.get_by_role('button',name='Find my last job',exact=True).tap(timeout=15000)
        except Exception:
            print('Find last job actual UI state:',dock_state(),flush=True)
            raise
        expect(manager).to_be_visible()
        expect(manager).to_contain_text('Park route signs checked')
    def start_move():
        inspect()
        details=manager.get_by_role('button',name='Details',exact=True)
        if details.is_visible():details.tap()
        manager.get_by_role('button',name=re.compile('Move')).tap()
        expect(hud).to_contain_text('Move Recovery Park')
    def same(actual,base):
        for k in ('id','placedAt','level','spec','owned','resources'):
            assert actual.get(k)==base.get(k),(k,actual,base)
        assert actual['construction'] is None,actual
    def cold():
        page.reload(wait_until='domcontentloaded')
        def startup_state():
            return page.evaluate("""()=>{const root=document.documentElement,s=document.querySelector('#codeopolisIonicShell'),o=document.querySelector('#mobileStartup');
              return {phase:root.dataset.mobileStartup||null,overlayDisplay:o?getComputedStyle(o).display:null,
                contentHydrated:!!s?.querySelector('ion-content.hydrated'),tabsHydrated:!!s?.querySelector('ion-tab-bar.hydrated'),
                phaser:!!window.Codeopolis?.phaserCity?.game};}""")
        before=startup_state()
        starter.R14.wait_city(page)
        after=startup_state()
        assert after['overlayDisplay']=='none',(before,after)
        if page.viewport_size['width']<900:
            assert after['phase'] is None and after['contentHydrated'] and after['tabsHydrated'],(before,after)
        print('Cold move actual startup owner released:',{'before':before,'after':after},flush=True)
    # The original route has earned Level 3 via real judged neighborhood jobs.
    initial=status(page,site)
    assert initial['level']==3 and initial['receipt']['depotChecked'] and initial['receipt']['shelvesChecked'],initial
    print("Specialize earned Park: original",initial,flush=True)
    close_manager()
    # A generated House still has real placement provenance, but later
    # earned jobs/receipts invalidate older unsafe placement Undo. Capture
    # the actual pushed placement before history pruning, then independently
    # compare it with the current authoritative job ledger.
    latest=page.evaluate("""()=>{const w=Codeopolis.game.world,e=w.ensureEditState(),s=w.state;
      return {labels:e.undo.map(s=>s.label),notice:e.notice||null,placed:window.__movePlacementHistory||[],
        earned:{buildings:s.buildings,solved:s.solved,solves:s.codingRewards.solves,
          neighborhood:s.r4Construction.neighborhoodCompletion,campaign:s.interviewCityCampaign?.lastCompleted||null}};}""")
    if resumed:
        # Local diagnostic-only reopened profile has no live edit history.
        assert latest['labels']==[] and latest['notice'] is None,latest
        starter.assert_contextual_undo(page,None,'No edits')
    else:
        houses=[b for b in initial['placed'] if b['id']=='house']
        assert len(houses)==1 and houses[0]['placedAt']>initial['placedAt'],initial
        house=houses[0]
        entries=[entry for entry in latest['placed'] if entry['label']=='Place Housing Block']
        assert len(entries)==1,latest
        entry=entries[0]
        assert entry['placement']['placedAt']==house['placedAt'] and (entry['placement']['x'],entry['placement']['y'])==(house['x'],house['y']),latest
        previous_park=entry['before'].get(f"{site['x']},{site['y']}",{})
        previous_house=entry['before'].get(f"{house['x']},{house['y']}",{})
        assert previous_park.get('buildingId')=='park' and previous_park.get('placedAt')==initial['placedAt'],entry
        assert not previous_house.get('buildingId'),entry
        assert latest['earned']['solves']>entry['earned']['solves'] or latest['earned']['neighborhood']!=entry['earned']['neighborhood'],latest
        assert all(id in latest['earned']['solved'] for id in ['valid-parens','max-profit','binary-search']),latest
        reason='New city progress kept; earlier edit can no longer be undone safely.'
        assert latest['labels']==[] and latest['notice']==reason,latest
        starter.assert_contextual_undo(page,None,'Progress kept',unavailable_reason=reason)
        print('Actual House placement predates newer earned coding progress; old Undo protected:',latest,flush=True)
    print("Manager closed",flush=True)
    more=page.locator('.hud-dock-more')
    page.evaluate("""()=>{
      window.__moveDockTrace=[];
      for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
        const b=e.target.closest?.('button');if(!b||window.__moveDockTrace.length>=80)return;
        const r=b.getBoundingClientRect();window.__moveDockTrace.push({type,trusted:e.isTrusted,
          label:b.getAttribute('aria-label')||b.textContent.trim().slice(0,60),cls:b.className,
          x:e.clientX,y:e.clientY,rect:[r.x,r.y,r.width,r.height]});},true);
    }""")
    if more.is_visible() and more.get_attribute('aria-expanded')!='true':
        more.tap()
    expect(more).to_have_attribute('aria-expanded','true')
    print('More opened',flush=True)
    spec_button=page.locator('.p1f-spec-fab')
    expect(spec_button).to_be_visible()
    # The expanded dock is a scrolling tray: the sticky Less footer must
    # win overlapping rows. Scroll the actual Specialize button into the
    # visible region above it instead of waiting forever on a clipped center
    # (or restoring its former elevated z-index, which stole Less touches).
    inspect_spec="""()=>{const b=document.querySelector('.p1f-spec-fab'),d=b?.closest('.hud-dock'),f=d?.querySelector('.hud-dock-more');
      if(!b||!d||!f)return null;
      const r=b.getBoundingClientRect(),dr=d.getBoundingClientRect(),fr=f.getBoundingClientRect();
      const points=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>{const px=r.x+r.width*x,py=r.y+r.height*y,o=document.elementFromPoint(px,py);
        return {x:px,y:py,own:b.contains(o),owner:o?.outerHTML.slice(0,180)}}));
      return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:points.every(p=>p.own),points,
        rect:[r.x,r.y,r.width,r.height],dock:[dr.x,dr.y,dr.width,dr.height],footer:[fr.x,fr.y,fr.width,fr.height],
        scroll:[d.scrollTop,d.scrollHeight,d.clientHeight],z:getComputedStyle(b).zIndex,footerZ:getComputedStyle(f).zIndex,
        safe:r.top>=dr.top&&r.bottom<=Math.min(fr.top,dr.bottom)};}"""
    before_spec=page.evaluate(inspect_spec)
    print('Specialization before real dock scroll',before_spec,flush=True)
    spec_button.evaluate("""b=>{const d=b.closest('.hud-dock'),f=d.querySelector('.hud-dock-more'),
      r=b.getBoundingClientRect(),dr=d.getBoundingClientRect(),fr=f.getBoundingClientRect();
      const safeCenter=(dr.top+Math.min(dr.bottom,fr.top))/2;
      d.scrollTop+=r.top+r.height/2-safeCenter;}""")
    try:
        page.wait_for_function("""()=>{const b=document.querySelector('.p1f-spec-fab'),d=b?.closest('.hud-dock'),f=d?.querySelector('.hud-dock-more');
          if(!b||!d||!f)return false;const r=b.getBoundingClientRect(),dr=d.getBoundingClientRect(),fr=f.getBoundingClientRect();
          return Math.min(r.width,r.height)>=44&&r.top>=dr.top&&r.bottom<=Math.min(fr.top,dr.bottom)&&
            [.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))));
        }""",timeout=10000)
    except Exception:
        print('Specialization after dock scroll blocked',page.evaluate(inspect_spec),flush=True)
        capture(page,out,'specialization-hit-blocked.png')
        raise
    box=page.evaluate(inspect_spec)
    print('Specialization after real dock scroll',box,flush=True)
    assert box['owned'] and box['safe'] and min(box['w'],box['h'])>=44,box
    before_touch=page.evaluate('()=>window.__moveDockTrace.length')
    page.touchscreen.tap(box['x'],box['y'])
    spec_trace=page.evaluate('n=>window.__moveDockTrace.slice(n)',before_touch)
    assert [e['type'] for e in spec_trace]==['pointerdown','pointerup','click'] and all(e['trusted'] and 'p1f-spec-fab' in e['cls'] for e in spec_trace),spec_trace
    print('Specialize opened',flush=True)
    spec_panel=page.locator('.p1f-spec-panel')
    spec_panel.get_by_role('button',name=re.compile('Community Campus')).tap(timeout=8000)
    print('Campus selected',flush=True)
    spec_panel.get_by_role('button',name='Close',exact=True).tap(timeout=8000)
    expect(spec_panel).not_to_be_visible()
    close_manager()
    print('Actual dock after closing specialization and manager:',dock_state(),flush=True)
    expect(more).to_be_visible()
    expect(more).to_have_attribute('aria-expanded','true')
    if more.get_attribute('aria-expanded')=='true':
        more.scroll_into_view_if_needed()
        # Expanded Less is now an exclusive footer, not a wrapping point
        # beside Clear map controls. Verify actual geometry and native
        # path from pointerdown to click rather than relying on a locator tap.
        hit=page.wait_for_function("""()=>{
          const b=document.querySelector('.hud-dock-more'),d=b?.parentElement;
          if(!b||!d?.classList.contains('hud-dock-open'))return null;
          const r=b.getBoundingClientRect(),dr=d.getBoundingClientRect();
          const owned=[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))));
          return owned?{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,dockWidth:dr.width,
            position:getComputedStyle(b).position,flexBasis:getComputedStyle(b).flexBasis}:null;
        }""",timeout=8000).json_value()
        assert hit['h']>=44 and hit['w']>=hit['dockWidth']-18 and hit['position']=='sticky' and hit['flexBasis']=='100%',hit
        before_trace=page.evaluate('()=>window.__moveDockTrace.length')
        page.touchscreen.tap(hit['x'],hit['y'])
        expect(more).to_have_attribute('aria-expanded','false')
        events=page.evaluate('n=>window.__moveDockTrace.slice(n)',before_trace)
        print('Expanded Less physical footer and native touch trace:',hit,events,flush=True)
        assert [e['type'] for e in events]==['pointerdown','pointerup','click'] and all(e['trusted'] and 'hud-dock-more' in e['cls'] for e in events),events
    proof=dock_state()
    print('Exact dock before original Find my last job:',proof,flush=True)
    assert 'hud-map-clear' not in proof['host'] and proof['mode']=='inspect' and proof['receipt']['placedAt']==initial['placedAt'],proof
    expect(page.get_by_role('button',name='Show controls',exact=True)).not_to_be_visible()
    base=status(page,site)
    assert base['spec']=='community',base
    print('Begin Move',flush=True)
    start_move()
    print('Move opened',flush=True)
    # The original building must remain on the map during preview; normal touch
    # Cancel must be unobstructed on the same phone where the original bug occurred.
    assert status(page,site)['placed']==base['placed']
    capture(page,out,'move-390.png')
    cold()
    expect(hud).to_contain_text('Move Recovery Park')
    same(status(page,site),base)
    assert hud.evaluate("""el=>{
      const h=el.closest('.phaser-city-host'),dock=h.querySelector('.hud-dock');
      return h.classList.contains('p1-moving-building')&&(!dock||getComputedStyle(dock).visibility==='hidden');
    }"""),'cold move must own City controls'
    touch_cancel()
    same(status(page,site),base)
    close_manager();starter.assert_contextual_undo(page,None,'No edits')
    inspect()
    print('390×500 real Park: cold move remains cancellable; original level, specialization, receipts, wallet and ownership retained: OK',flush=True)
    page.set_viewport_size({'width':320,'height':390})
    starter.R14.wait_city(page)
    start_move()
    capture(page,out,'move-320.png')
    touch_cancel()
    same(status(page,site),base)
    close_manager();undo_rect=starter.assert_contextual_undo(page,None,'No edits')
    start_move()
    targets=[p for p in starter.R14.aimed_map_points(page,True) if 0<=p['x']<100 and 0<=p['y']<100]
    assert targets,'No visible invalid relocation target'
    q=targets[0];page.touchscreen.tap(q['px'],q['py']);expect(hud).to_be_visible()
    same(status(page,site),base)
    valid=[p for p in starter.R14.aimed_map_points(page) if (p['x'],p['y'])!=(site['x'],site['y'])]
    assert valid,'No visible valid relocation target'
    target=valid[0]
    page.touchscreen.tap(target['px'],target['py'])
    expect(hud).to_be_hidden()
    moved=status(page,target);same(moved,base)
    assert moved['receipt']['x']==target['x'] and moved['receipt']['y']==target['y']
    assert not any(b['id']=='park' and b['x']==site['x'] and b['y']==site['y'] for b in moved['placed'])
    inspect()
    capture(page,out,'moved-320.png')
    close_manager()
    starter.assert_contextual_undo(page,'Move Recovery Park','Move Park',previous=undo_rect)
    page.locator('#p1UndoFab').tap()
    same(status(page,site),base)
    close_manager();starter.assert_contextual_undo(page,None,'No edits',previous=undo_rect)
    inspect()
    print('320×390 real Park: Cancel, invalid tile, commit exact instance and same-session Undo retain all progress: OK',flush=True)
    # Reopen the genuinely played save at desktop size. No game state injected.
    url=page.url
    desktop=page.context.browser.new_context(viewport={'width':1280,'height':800},is_mobile=False,has_touch=True,
        reduced_motion='reduce',service_workers='block',storage_state=page.context.storage_state())
    page=desktop.new_page()
    manager=page.locator('#p1BuildingManager')
    hud=page.locator('.p1-placement-hud')
    cancel=hud.get_by_role('button',name='Cancel',exact=True)
    page.goto(url,wait_until='domcontentloaded');starter.R14.wait_city(page)
    close_manager();starter.assert_contextual_undo(page,None,'No edits')
    start_move()
    cold()
    expect(hud).to_contain_text('Move Recovery Park')
    capture(page,out,'move-desktop.png')
    touch_cancel(mouse=True)
    same(status(page,site),base)
    start_move()
    # Retain trusted DOM and Phaser input evidence before cold reload destroys
    # the old scene. Do not wait for an automatic camera jump or retry a move.
    starter.R14.observe_placement(page)
    valid=[p for p in starter.R14.aimed_map_points(page) if (p['x'],p['y'])!=(site['x'],site['y'])]
    assert valid
    dest=valid[0];before_click=starter.R14.placement_geometry(page)
    print('Desktop move aimed',dest,before_click,flush=True)
    page.mouse.click(dest['px'],dest['py'])
    try:
        expect(hud).to_be_hidden()
        after_click=starter.R14.placement_geometry(page)
        print('Desktop move trusted input',dest,after_click,flush=True)
        # Assert the accepted receipt actually identifies the aimed tile, prior
        # to cold reload, in addition to the original saved-instance assertion.
        trace=after_click['trace']
        mouse=next((row for row in trace['dom'] if row['trusted'] and row['canvas'] and row['type']=='mouse'),None)
        assert mouse,trace
        press=next((row for row in trace['phaser'] if row['tool']['mode']=='building'),None)
        assert press and all(abs(a-b)<1.5 for a,b in zip(mouse['liveInput'],press['input'])),trace
        assert (press['tile']['x'],press['tile']['y'])==(dest['x'],dest['y']),trace
        confirmed=[r for r in trace['receipts'] if r['kind']=='placement:confirmed']
        assert len(confirmed)==1 and (confirmed[0]['x'],confirmed[0]['y'])==(dest['x'],dest['y']), (dest,trace)
        same(status(page,dest),base)
        cold()
        same(status(page,dest),base)
    except AssertionError:
        print('Desktop move destination diagnostics',dest,before_click,starter.R14.placement_geometry(page),flush=True)
        raise
    inspect()
    assert status(page,dest)['receipt']['x']==dest['x'] and status(page,dest)['receipt']['y']==dest['y']
    capture(page,out,'moved-desktop-cold.png')
    print('1280×800 desktop Chromium mouse: reload+Cancel and relocation+reload preserve exact Level 3 Park and all receipts: OK',flush=True)
    desktop.close()

def build_actual_park(page,url,*,through_shelf=True):
    page.goto(url,wait_until='domcontentloaded')
    shell=page.locator('#codeopolisIonicShell')
    try:
        expect(shell).to_be_visible(timeout=30000)
        expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
    except AssertionError:
        print('Mobile shell startup diagnostics',starter.R14.diagnostics(page),flush=True)
        raise
    welcome=page.get_by_role('button',name='Start building',exact=True)
    if welcome.is_visible():
        try:welcome.tap(timeout=6000)
        except PlaywrightTimeout:expect(welcome).not_to_be_visible(timeout=5000)
    starter.R14.wait_city(page)
    # Record actual Undo arguments before UI subscribers can prune stale
    # history. No fake placement, earned result, or world edit is injected.
    page.evaluate("""()=>{
      const w=Codeopolis.game.world,orig=w.pushUndo;window.__movePlacementHistory=[];
      w.pushUndo=function(s){if(s?.placement)window.__movePlacementHistory.push({
        label:s.label,placement:structuredClone(s.placement),before:structuredClone(s.world.tiles),earned:JSON.parse(s.earned)});
        return orig.call(this,s)};
    }""")
    # The native shadow anchor's slotted icon is a real hit target of the outer
    # Ionic tab. Target the host as the existing mobile startup test does.
    expect(shell.get_by_role('tab',name='Code',exact=True)).to_be_visible()
    expect(shell).to_have_attribute('data-view','city')
    shell.locator('ion-tab-button[data-tab="challenge"]').tap(timeout=12000)
    expect(shell).to_have_attribute('data-view','challenge')
    editor=page.locator('#challengeTab #editor')
    submit=page.locator('#challengeTab').get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
    reward=page.locator('#rewardOverlay')
    editor.fill(starter.SOLUTION)
    expect(submit).to_be_enabled(timeout=60000);submit.tap()
    reward.get_by_role('button',name=re.compile('^Choose your first building')).tap(timeout=30000)
    catalog=page.locator('#p1BuildingCatalog')
    catalog.locator('[data-build-id="park"]').tap()
    hud=page.locator('.p1-placement-hud')
    expect(hud).to_contain_text('Tap an empty tile to place Recovery Park')
    starter.R14.wait_city(page)
    points=starter.R14.aimed_map_points(page);assert points
    site=points[0];tap_build(page,site)
    expect(hud).to_be_hidden()
    page.wait_for_function("({x,y})=>Codeopolis.game.world.tile(x,y)?.buildingId==='park'&&!Codeopolis.game.world.constructionJobAt(x,y)",arg=site,timeout=45000)
    page.locator('.r4-start-panel').get_by_role('button',name='Start next coding job',exact=True).tap()
    def solve_and_return(code,challenge_id):
        expect(editor).to_be_visible(timeout=20000)
        # Observe the actual draft/model at input, possible DOM replacements
        # and the trusted Submit click. Never refill or synthesize a pass.
        page.evaluate("""({id,expected})=>{
          window.__neighborhoodJudgeProbe?.stop?.();
          const rows=[],ids=new WeakMap();let n=0;
          const current=()=>document.querySelector('#challengeTab #editor');
          function capture(kind,el=current()){
            if(el&&!ids.has(el))ids.set(el,++n);
            if(rows.length<80)rows.push({kind,node:el?ids.get(el):null,connected:!!el?.isConnected,
              mission:state.current,expectedMission:state.current===id,editorMatches:el?.value===expected,
              draftMatches:state.attempts?.[id]===expected,editorLength:el?.value?.length??null,
              draftLength:state.attempts?.[id]?.length??null,active:document.activeElement===el});
          }
          const onInput=e=>{if(e.target?.id==='editor'){capture('input-capture',e.target);queueMicrotask(()=>capture('input-after',e.target));}};
          const onClick=e=>{if(e.target.closest?.('#challengeTab .code-action-row button'))capture('submit-capture');};
          let last=current();
          const observer=new MutationObserver(()=>{if(current()!==last){last=current();capture('editor-replaced')}});
          observer.observe(document.querySelector('#challengeTab'),{childList:true,subtree:true});
          document.addEventListener('input',onInput,true);document.addEventListener('click',onClick,true);
          window.__neighborhoodJudgeProbe={rows,capture,stop(){observer.disconnect();
            document.removeEventListener('input',onInput,true);document.removeEventListener('click',onClick,true)}};
          capture('start');
        }""",{'id':challenge_id,'expected':code})
        try:
            page.wait_for_function('id=>state.current===id',arg=challenge_id,timeout=15000)
            editor.fill(code)
            expect(submit).to_be_enabled(timeout=45000)
            expect(editor).to_have_value(code)
            page.evaluate("()=>window.__neighborhoodJudgeProbe.capture('before-submit')")
            assert page.evaluate("({id,code})=>state.attempts[id]===code",{'id':challenge_id,'code':code}), 'Typed mission draft must match actual editor'
            submit.tap()
            reward.get_by_role('button',name='Back to your block →',exact=True).tap(timeout=25000)
        except (PlaywrightTimeout,AssertionError):
            print('Real neighborhood judge/return failed, trace:',page.evaluate('()=>window.__neighborhoodJudgeProbe.rows'),flush=True)
            print('Real neighborhood judge/return failed:',page.locator('body').inner_text()[:9000],flush=True)
            raise
        finally:
            page.evaluate('()=>window.__neighborhoodJudgeProbe?.stop?.()')
        expect(shell).to_have_attribute('data-view','city')
        expect(page.locator('#p1BuildingManager')).to_contain_text('Park route signs checked')
    solve_and_return(starter.SECOND_SOLUTION,'valid-parens')
    manager=page.locator('#p1BuildingManager')
    expect(manager).to_contain_text('Park route signs checked')
    if not through_shelf:return site
    manager.get_by_role('button',name=re.compile('^Start: Best Time to Buy and Sell Stock')).tap()
    solve_and_return("""def max_profit(prices):
    low, best = float("inf"), 0
    for n in prices:
        best = max(best, n-low)
        low = min(low,n)
    return best
""",'max-profit')
    manager.get_by_role('button',name='Start: Supply shelf lookup',exact=True).tap()
    solve_and_return(starter.SHELF_SOLUTION,'binary-search')
    expect(manager).to_contain_text('Supply shelf locations verified')
    assert status(page,site)['level']==3,status(page,site)
    print('Real Two Sum, paid Park, Valid Parentheses, Stock and Binary Search neighborhood jobs earned Level 3 and receipts: OK',flush=True)
    return site

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--url',required=True)
    cli.add_argument('--chromium-path')
    cli.add_argument('--canvas-runtime',action='store_true',help='Local diagnostic: use browser Canvas fallback when software WebGL is unavailable')
    cli.add_argument('--out',type=Path)
    cli.add_argument('--resume-earned',type=Path,help='Local diagnostic only: reuse a save earned through this exact test')
    cli.add_argument('--local-earned-profile',type=Path,help='Optional local-only test profile output, not part of CI artifacts')
    args=cli.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.chromium_path,args=['--no-sandbox']+(['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
        ctx=b.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block',storage_state=args.resume_earned)
        page=ctx.new_page()
        try:
            if args.resume_earned:
                page.goto(args.url,wait_until='domcontentloaded');starter.R14.wait_city(page)
                site=page.evaluate('()=>Codeopolis.game.state.r4Construction.neighborhoodCompletion')
                assert status(page,site)['level']==3 and site['shelvesChecked']
            else:
                site=build_actual_park(page,args.url)
                if args.local_earned_profile:ctx.storage_state(path=str(args.local_earned_profile))
            move_checks(page,site,args.out,resumed=bool(args.resume_earned))
        except Exception:
            import traceback
            traceback.print_exc()
            if args.out:
                try:page.screenshot(path=str(args.out/'last-state.png'),timeout=5000)
                except Exception:pass
            raise
        finally:
            ctx.close()
        b.close()
