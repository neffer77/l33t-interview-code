#!/usr/bin/env python3
"""Prove that the actual City renderer uses each landmark’s dedicated art.

The fixture owns one late-game kit; this is not a test of earning the unlock.
The player still places it with a real phone tap and inspects a footprint cell.
"""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import importlib.util
import json
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import expect, sync_playwright

SPEC = importlib.util.spec_from_file_location("city_checks", Path(__file__).with_name("r14-browser-acceptance.py"))
CITY = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CITY)
LANDMARKS = {
    "knowledge-exchange": ("Knowledge Exchange", "building-hash", "exchange"),
    "routing-nexus": ("Autonomous Routing Nexus", "building-graphs", "nexus"),
    "optimization-institute": ("Optimization Institute", "building-dp", "institute"),
    "resilience-center": ("Resilience Command Center", "building-core", "resilience"),
}
DEDICATED_TIER_II = {"knowledge-exchange", "routing-nexus", "optimization-institute", "resilience-center"}
DEDICATED_TIER_III = {"knowledge-exchange", "routing-nexus", "optimization-institute", "resilience-center"}


def wait_for_map_frame(page):
    # Selecting a building can reframe City even after its initial view is ready.
    page.evaluate("() => { window.__landmarkFrame = { key: null, stable: 0 }; }")
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const cam=s.cameras.main, view=cam.worldView, box=s.game.canvas.getBoundingClientRect();
      if(!s.sys.isActive() || cam.panEffect.isRunning || !view.width || !box.width)return false;
      const state=window.__landmarkFrame;
      const key=[view.x,view.y,view.width,view.height,cam.scrollX,cam.scrollY,cam.zoom,box.x,box.y,box.width,box.height].join(',');
      state.stable=key===state.key?state.stable+1:0;
      state.key=key;
      return state.stable>=6;
    }""", timeout=8000)


def choose_target(page, landmark_id, anchor=False):
    return page.evaluate("""({id,anchor}) => {
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const camera=s.cameras.main, canvas=s.game.canvas, box=canvas.getBoundingClientRect(), W=camera.worldView;
      const project=p=>({px:box.left+(p.x-W.x)/W.width*box.width,py:box.top+(p.y-W.y)/W.height*box.height});
      const hit=(p,x,y)=>{
        if(document.elementFromPoint(p.px,p.py)!==canvas)return false;
        const input=s.scale.gameSize, point=camera.getWorldPoint(
          (p.px-box.left)*input.width/box.width,(p.py-box.top)*input.height/box.height);
        const tile=s.fromWorld(point.x,point.y);
        return tile.x===x&&tile.y===y;
      };
      if(anchor){
        const b=w.placedBuildings().find(x=>x.id===id);
        const child=project(s.toWorld(b.x+1,b.y+1)),target=document.elementFromPoint(child.px,child.py);
        const input=s.scale.gameSize,point=camera.getWorldPoint(
          (child.px-box.left)*input.width/box.width,(child.py-box.top)*input.height/box.height);
        const tile=s.fromWorld(point.x,point.y);
        return {...child,x:b.x+1,y:b.y+1,visible:hit(child,b.x+1,b.y+1),
          receiver:target===canvas?'city canvas':{tag:target?.tagName,id:target?.id,className:String(target?.className||'')},
          inverseTile:{x:tile.x,y:tile.y},canvasRect:box.toJSON(),view:{x:W.x,y:W.y,w:W.width,h:W.height},
          scale:{w:input.width,h:input.height}};
      }
      const choices=[];
      for(let y=0;y<w.world.height;y++)for(let x=0;x<w.world.width;x++){
        if(!w.canPlaceBuilding(id,x,y).ok)continue;
        const p=project(s.toWorld(x,y));
        if(hit(p,x,y))choices.push({...p,x,y,dist:Math.hypot(p.px-innerWidth/2,p.py-innerHeight/2)});
      }
      return choices.sort((a,b)=>a.dist-b.dist)[0];
    }""", {"id": landmark_id, "anchor": anchor})


def snapshot(page, landmark_id):
    return page.evaluate("""id => {
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const row=w.placedBuildings().find(x=>x.id===id);
      if(!row)return null;
      const ref=s.buildingRefs.get(row.x+','+row.y);
      if(!ref)return null;
      const p=s.iso.footprintCenter(row,row.x,row.y,s.layout);
      return {frame:ref.image.frame.name, texture:ref.image.texture.key, stage:ref.stage,
        level:ref.level, footprint:row.footprint, count:w.placedBuildings().filter(x=>x.id===id).length,
        route:C.R14PlayerAcceptance.currentView(), pos:[row.x,row.y], shown:ref.image.visible,
        cells:[[0,0],[1,0],[0,1],[1,1]].map(([dx,dy])=>w.anchorFor(row.x+dx,row.y+dy)),
        anchorError:Math.abs(ref.image.x-p.x)+Math.abs(ref.image.y-p.y-32)
          +Math.abs((1-ref.image.originY)*ref.image.frame.height-8),
        annex:!!ref.annex,pips:ref.pips?.length||0};
    }""", landmark_id)


def crop(page, landmark_id, out):
    box = page.evaluate("""id => {
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const b=w.placedBuildings().find(x=>x.id===id),cam=s.cameras.main;
      const view=cam.worldView, c=s.game.canvas.getBoundingClientRect();
      const plot=s.iso.footprintCenter(b,b.x,b.y,s.layout);
      const x=c.left+(plot.x-view.x)/view.width*c.width, y=c.top+(plot.y-view.y)/view.height*c.height;
      const left=Math.max(8,x-112), top=Math.max(c.top+6,y-118);
      return {x:left,y:top,width:Math.min(innerWidth-8,x+112)-left,height:Math.min(innerHeight-62,y+48)-top};
    }""", landmark_id)
    assert box["width"] >= 170 and box["height"] >= 115, box
    out.parent.mkdir(parents=True, exist_ok=True)
    page.screenshot(clip=box, path=str(out))


def focus_landmark(page, landmark_id, inspect_child=False):
    # Art screenshots need the silhouette framed above its footprint. Child-cell
    # inspection after reload instead frames the *same exact* occupied cell in
    # the center of the map: on a short phone the art composition can put it
    # under the bottom controls. This only changes test camera staging, not
    # the actual trusted touch, target identity, world state or art assertions.
    page.evaluate("""({id,inspectChild}) => {
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const b=w.placedBuildings().find(x=>x.id===id);
      const p=inspectChild?s.toWorld(b.x+1,b.y+1):s.iso.footprintCenter(b,b.x,b.y,s.layout);
      w.world.selected=null;
      C.phaserCity.manager.close();
      s.refresh();
      s.cameras.main.setZoom(1.15).centerOn(p.x,p.y-(inspectChild?0:30));
    }""", {"id":landmark_id,"inspectChild":inspect_child})
    page.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")


def owned_center(button):
    hit = button.evaluate("""button => {
      const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const target=document.elementFromPoint(x,y);
      return {x,y,w:r.width,h:r.height,owned:button.contains(target),
        hit:target?.id||target?.className||target?.tagName};
    }""")
    assert hit["owned"] and min(hit["w"], hit["h"]) >= 44, (button.inner_text(), hit)
    return hit


def exact_child_with_controls(page, landmark_id, force=False, prove_restore=False):
    # The critical-crisis alert legitimately occupies a dock slot. When the
    # art-oriented frame puts the exact occupied child under a dock button,
    # use the game's existing player-visible More → Clear map controls.
    # No camera rewrite, changed tile, offset click or hidden-DOM action.
    child=choose_target(page,landmark_id,anchor=True)
    exact={'x':child['x'],'y':child['y']}
    assert child['inverseTile']==exact,child
    if not child['visible'] or force:
        if not child['visible']:
            dock=page.evaluate("""p=>!!document.elementFromPoint(p.px,p.py)?.closest('.hud-dock')""",child)
            assert dock,child
        prior_art=snapshot(page,landmark_id)
        world_state=lambda:page.evaluate("""()=>{const w=Codeopolis.game.world,c=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
          return {selected:w.world.selected,tool:w.world.tool,camera:[c.scrollX,c.scrollY,c.zoom],
            placed:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt,w.buildingLevel(b.x,b.y)]).sort()};}""")
        prior_world=world_state()
        more=page.locator('.hud-dock-more')
        restore=page.get_by_role('button',name='Show controls',exact=True)
        def clear_controls():
            if more.get_attribute('aria-expanded')!='true':more.tap()
            clear=page.get_by_role('button',name='Clear map controls',exact=True)
            expect(clear).to_be_visible();clear.scroll_into_view_if_needed()
            hit=owned_center(clear)
            page.touchscreen.tap(hit['x'],hit['y'])
            expect(page.locator('.hud-dock')).not_to_be_visible()
            expect(restore).to_be_visible()
        clear_controls()
        if prove_restore:
            hit=owned_center(restore);page.touchscreen.tap(hit['x'],hit['y'])
            expect(more).to_be_visible();expect(restore).not_to_be_visible()
            clear_controls()
        wait_for_map_frame(page)
        revised=choose_target(page,landmark_id,anchor=True)
        assert {'x':revised['x'],'y':revised['y']}==revised['inverseTile']==exact,revised
        assert revised['visible'] and revised['receiver']=='city canvas',revised
        assert snapshot(page,landmark_id)==prior_art and world_state()==prior_world,(prior_world,world_state())
        print('Exact child-cell dock access with genuine Clear controls; no camera/plot mutation:',json.dumps({'before':child,'after':revised},sort_keys=True),flush=True)
        child=revised
    assert child['visible'] and child['receiver']=='city canvas',child
    return child


def install_tier_probe(page, landmark_id, level):
    # Passive capture only. Leave the physical tap and immediate viewport
    # resize sequence untouched. No renderer refresh, model write or retry.
    page.evaluate("""({id,level})=>{
      const C=Codeopolis,w=C.game.world,b=w.placedBuildings().find(b=>b.id===id),key=b.x+','+b.y,records=[],touches=[],receipts=[],spends=[],stops=[];
      const exact={id,x:b.x,y:b.y,placedAt:w.tile(b.x,b.y).placedAt};
      let armed=true,pressed=null,frameCount=0,frameScheduled=false;
      const cityTotals=()=>{const {housingCapacity,population,workers,workerDemand,workforceFloorContribution}=w.cityServiceSummary();
        return {housingCapacity,population,workers,workerDemand,workforceFloorContribution:Number(workforceFloorContribution)||0};};
      const read=()=>{
        const p=C.phaserCity,g=p?.game,s=g?.scene?.getScene?.('CodeopolisCity'),cam=s?.cameras?.main,loop=g?.loop,
          row=w.tile(exact.x,exact.y),cached=s?.snapshot?.buildings?.find(v=>v.x===exact.x&&v.y===exact.y),ref=s?.buildingRefs?.get(key),im=ref?.image,
          saved=JSON.parse(localStorage.getItem('codeopolis-save')||'{}'),saveTile=saved.world?.tiles?.[key],manager=document.querySelector('#p1BuildingManager'),button=manager?.querySelector('.p1-upgrade');
        return {otherPlots:w.placedBuildings().filter(v=>v.x!==exact.x||v.y!==exact.y).map(v=>[v.id,v.x,v.y,v.tile.placedAt,w.buildingLevel(v.x,v.y)]).sort(),
          model:{id:row?.buildingId??null,placedAt:row?.placedAt??null,level:w.buildingLevel(exact.x,exact.y),raw:row?.level??null},
          saved:{id:saveTile?.buildingId??null,placedAt:saveTile?.placedAt??null,level:saveTile?.level??(saveTile?.buildingId?1:null)},
          snapshot:cached?{id:cached.id,level:cached.level,placedAt:cached.placedAt,progress:cached.progress}:null,
          ref:ref?{id:ref.id,level:ref.level??null,stage:ref.stage??null,assetKey:ref.assetKey??null,progress:ref.progress,
            image:im?{frame:im.frame?.name??null,texture:im.texture?.key??null,active:im.active,visible:im.visible,
              attached:!!s.children?.exists(im),rendered:!!cam?.renderList?.includes(im)}:null}:null,
          keys:[...s?.buildingRefs?.keys()||[]],scene:{active:s?.sys?.isActive?.(),sleeping:s?.scene?.isSleeping?.(),paused:s?.scene?.isPaused?.(),status:s?.sys?.settings?.status,
            published:p?.active,loopRunning:loop?.running,loopSleeping:loop?.sleeping,frame:loop?.frame,assetTick:s?.__r3AssetTick,
            sameWorld:s?.world===w,sameState:s?.adapter?.state===C.game.state,
            camera:cam?[cam.scrollX,cam.scrollY,cam.zoom,cam.width,cam.height]:null,
            canvas:g?.canvas?[g.canvas.width,g.canvas.height]:null},
          selection:w.world.selected,tool:w.world.tool?.mode,view:document.querySelector('#codeopolisIonicShell')?.dataset.view,viewport:[innerWidth,innerHeight],
          manager:{title:manager?.querySelector('.p1-manager-title')?.textContent,level:manager?.querySelector('.p1-level-row b')?.textContent,
            preview:manager?.querySelector('.p1-upgrade-preview')?.textContent,owner:button?.dataset.plotActionOwner,enabled:button?!button.disabled:null,open:manager?!manager.classList.contains('hidden'):null},
          funds:{money:C.game.state.money,balances:C.ConceptResources.balances(C.game.state)}};
      };
      const track=(tag,extra={})=>{if(armed&&records.length<45)records.push({tag,t:performance.now(),...extra,state:read()});};
      const sample=()=>{if(!armed||frameScheduled||frameCount>=8)return;frameScheduled=true;
        requestAnimationFrame(()=>{frameScheduled=false;if(!armed)return;track('frame-'+(++frameCount));sample()});};
      function control(e){return e.target?.closest?.('#p1BuildingManager .p1-upgrade')}
      function pointer(e){
        const button=control(e);
        if(e.type==='pointerdown'){if(!button)return;pressed=button;}
        else if(!pressed&&!button)return;
        const next={type:e.type,trusted:e.isTrusted,pointerType:e.pointerType??null,id:e.pointerId??null,
          same:button===pressed,connected:!!pressed?.isConnected,target:e.target?.className??null};
        touches.push(next);track('pointer-'+e.type,next);
      }
      function captureClick(e){
        if(!pressed&&!control(e))return;
        const next={type:'click',trusted:e.isTrusted,pointerType:e.pointerType??null,same:control(e)===pressed,connected:!!pressed?.isConnected};
        touches.push(next);
        const actualBefore=cityTotals(),bytes=JSON.stringify(C.game.state),offer=C.MultiResourceEconomy.previewUpgrade(w,exact.x,exact.y);
        track('click-before-handler',{...next,cityForecast:offer?.cityImpact,actualBefore,forecastReadOnly:bytes===JSON.stringify(C.game.state)});
      }
      function finishClick(e){if(!pressed&&!control(e))return;track('click-after-handler');sample()}
      function resized(){track('resize');sample()}
      const listen=(target,event,listener,capture=false)=>{target.addEventListener(event,listener,capture);stops.push(()=>target.removeEventListener(event,listener,capture))};
      for(const event of ['pointerdown','pointerup','pointercancel'])listen(document,event,pointer,true);
      listen(document,'click',captureClick,true);listen(document,'click',finishClick);listen(window,'resize',resized,true);
      stops.push(C.events.on('world:building-upgraded',r=>{receipts.push(structuredClone(r));track('upgrade-event',{receipt:r,cityAfter:cityTotals()})}));
      stops.push(C.events.on('economy:spent',r=>{if(r.source?.startsWith('upgrade:')){spends.push(structuredClone(r));track('spent-event',{receipt:r})}}));
      stops.push(C.events.on('world:selected',selection=>track('selection-event',{selection})));
      stops.push(C.events.on('city-crisis:triggered',r=>track('crisis-event',{origin:r.crisis?.origin,id:r.crisis?.id})));
      window.__tierVisibilityProbe={exact,level,records,touches,receipts,spends,read,
        stop(){armed=false;for(const stop of stops)stop()}};
      track('armed');
    }""", {"id":landmark_id,"level":level})


def read_tier_probe(page):
    return page.evaluate("""()=>{const p=window.__tierVisibilityProbe;if(!p)return null;
      return {exact:p.exact,level:p.level,records:p.records,touches:p.touches,receipts:p.receipts,spends:p.spends,now:p.read()};}""")


def report_tier_probe(page, landmark_id, level, runtime_errors, failed=False, out=None):
    proof=read_tier_probe(page)
    if failed:
        print('LANDMARK TIER VISIBILITY FAILURE:',json.dumps(proof,sort_keys=True),flush=True)
        print('LANDMARK RUNTIME CONSOLE:',json.dumps(runtime_errors,sort_keys=True),flush=True)
        if out:page.screenshot(path=str(out/f'{LANDMARKS[landmark_id][2]}-tier-{level+1}-diagnostic-failed.png'))
    else:
        # Preserve both the current live/save/ref split and exact real touch/
        # receipts as a bounded comparative record for every successful run.
        print('LANDMARK TIER VISIBILITY:',json.dumps(proof,sort_keys=True),flush=True)
    page.evaluate("()=>window.__tierVisibilityProbe?.stop()")
    return proof


def verify_upgrade_preview(page, manager, out, landmark_id, level=1, runtime_errors=None):
    name, _, evidence = LANDMARKS[landmark_id]
    preview = manager.get_by_role("group", name="Upgrade appearance", exact=True)
    expect(preview).to_be_visible(timeout=3500)
    expect(preview).to_contain_text(f"Now · Level {level}")
    expect(preview).to_contain_text(f"Next · Level {level + 1}")
    quote = manager.locator(".p1-upgrade-quote")
    expect(quote).to_be_visible()
    assert quote.evaluate("""panel => {
      const {world,state}=Codeopolis.game, {x,y}=world.world.selected;
      const a=world.anchorFor(x,y), econ=Codeopolis.MultiResourceEconomy;
      const q=econ.previewUpgrade(world,a.x,a.y);
      const city=q.cityImpact,expected=econ.formatUpgradeCityImpact(q),impact=panel.querySelector('[data-upgrade-city-impact]');
      const valid=city&&city.before.population===city.after.population&&city.before.workers===city.after.workers
        && (expected?(impact?.textContent===expected.text&&impact.getAttribute('aria-label')===expected.detail):!impact);
      return valid&&panel.textContent.includes('Cost: '+econ.format(q.cost))
        && ['population','energy','happiness','moneyRate','researchRate']
          .filter(k=>q.current[k]!==q.next[k])
          .every(k=>panel.querySelector('[data-upgrade-effects]').textContent.includes(q.current[k]+' → '+q.next[k]));
    }"""), "quote shows live benefit and exact payment"
    frames = preview.locator("canvas")
    expect(frames).to_have_count(2)
    assert frames.evaluate_all("""(canvases, {landmarkId, level}) => {
      const scene = Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      return canvases.every((canvas,index) => {
        const id = 'bld-' + landmarkId + '-' + (index+level);
        const frame = scene.textures.getFrame('city',id), ref=document.createElement('canvas');
        ref.width=frame.cutWidth; ref.height=frame.cutHeight;
        const ctx=ref.getContext('2d');
        ctx.drawImage(frame.source.image,frame.cutX,frame.cutY,ref.width,ref.height,0,0,ref.width,ref.height);
        const expected=ctx.getImageData(0,0,ref.width,ref.height).data;
        const actual=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        return canvas.getAttribute('aria-hidden')==='true' && canvas.width===ref.width && canvas.height===ref.height
          && expected.every((value,i)=>value===actual[i]);
      });
    }""", {"landmarkId": landmark_id, "level": level}), "both previews must be the actual atlas sprites, in the right order"
    for width,height in ((390,500),(320,390)):
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        expect(preview).to_be_visible()
        close = manager.get_by_role("button", name="Close", exact=True)
        upgrade = manager.locator(".p1-upgrade")
        if out:
            name_for_preview = f"{evidence}-preview" if level == 1 else f"{evidence}-tier-three-preview"
            page.screenshot(path=str(out / f"{name_for_preview}-{width}x{height}.png"))
        capacity=quote.locator('[data-upgrade-city-impact]')
        if capacity.count():
            expect(capacity).to_be_visible()
            layout=capacity.evaluate("""e=>{const q=e.closest('.p1-upgrade-quote').getBoundingClientRect(),m=e.closest('#p1BuildingManager').getBoundingClientRect();
              return {text:e.textContent,fit:[...e.getClientRects()].every(r=>r.left>=Math.max(0,q.left)-1&&r.right<=Math.min(innerWidth,q.right)+1&&r.top>=Math.max(0,m.top)-1&&r.bottom<=Math.min(innerHeight,m.bottom)+1),
                label:e.getAttribute('aria-label')};}""")
            assert layout['fit'] and layout['text'].startswith('City forecast: ') and 'not an automatic gain' in layout['label'],layout
        for button in (close, upgrade, manager.locator(".p1-move")):
            owned_center(button)
        assert preview.evaluate("""p => {
            const {left,right,top,bottom}=p.getBoundingClientRect();
            return left>=0 && right<=innerWidth && top>=0 && bottom<=innerHeight
              && [...p.querySelectorAll("canvas")].every(c=>c.clientWidth>=64&&c.clientHeight>=52)
              && p.closest("#p1BuildingManager").scrollWidth===p.closest("#p1BuildingManager").clientWidth;
        }"""), (width,height)
    # Keep the same short viewport raw physical touch and immediate resize.
    hit = owned_center(manager.locator(".p1-upgrade"))
    install_tier_probe(page,landmark_id,level)
    try:
        page.touchscreen.tap(hit["x"],hit["y"])
        page.set_viewport_size({"width":390,"height":500})
        if level == 1 and landmark_id in DEDICATED_TIER_III:
            expect(preview).to_contain_text("Next · Level 3")
        else:
            expect(preview).to_have_count(0)
            if level == 2:
                expect(manager.locator(".p1-upgrade-quote")).to_contain_text("Maximum tier reached")
                expect(manager.locator(".p1-upgrade")).to_be_disabled()
                expect(manager.locator(".p1-upgrade-quote .p2-upgrade-cost")).to_have_count(0)
        # The preview alone is not proof a single paid transition happened.
        # Require the actual live/save identity, trusted pointer and transaction.
        proof=read_tier_probe(page)
        touches=proof['touches']
        assert [t['type'] for t in touches]==['pointerdown','pointerup','click'] and all(t['trusted'] and t['same'] and t['connected'] for t in touches),proof
        assert all(t['pointerType']=='touch' for t in touches[:2]),proof
        assert len(proof['receipts'])==len(proof['spends'])==1,proof
        receipt=proof['receipts'][0]
        assert all(receipt[k]==proof['exact'][k] for k in ('id','x','y','placedAt')) and receipt['fromLevel']==level and receipt['level']==level+1,proof
        assert proof['spends'][0]['cost']==receipt['economyCost'] and proof['spends'][0]['source']==f'upgrade:{landmark_id}:L{level+1}',proof
        assert proof['records'][0]['state']['otherPlots']==proof['now']['otherPlots'],proof
        click_record=next(r for r in proof['records'] if r['tag']=='click-before-handler')
        city_record=next(r for r in proof['records'] if r['tag']=='upgrade-event')
        assert click_record['forecastReadOnly'] and click_record['cityForecast']['before']==click_record['actualBefore'],click_record
        assert click_record['cityForecast']['after']==city_record['cityAfter'],(click_record,city_record)
        assert click_record['actualBefore']['population']==city_record['cityAfter']['population'],(click_record,city_record)
        print('Actual paid City service forecast before/after',click_record['cityForecast'],city_record['cityAfter'],flush=True)
        before=click_record['state']
        spent=proof['spends'][0]
        assert before['model']['level']==level and before['model']['placedAt']==proof['exact']['placedAt'],proof
        assert abs(before['funds']['money']-spent['money']-spent['cost']['money'])<1e-7,proof
        assert all(before['funds']['balances'][k]-spent['balances'][k]==spent['cost']['resources'].get(k,0) for k in before['funds']['balances']),proof
        for k in ('model','saved'):
            assert proof['now'][k]['level']==level+1 and proof['now'][k]['id']==landmark_id and proof['now'][k]['placedAt']==proof['exact']['placedAt'],proof
        print('LANDMARK POST-RESIZE MODEL:',json.dumps(proof['now'],sort_keys=True),flush=True)
    except Exception:
        report_tier_probe(page,landmark_id,level,runtime_errors or [],True,out);raise
    print(f"{name} upgrade preview: exact Level {level} and {level + 1} atlas pixels at "
          "390×500 and 320×390, Upgrade, Move and Close reachable", flush=True)


def verify_crisis_does_not_retarget(page, landmark_id, event):
    # The existing artwork fixture has a real placed landmark and neighboring
    # House but seeded late-game inventory. Trigger the same production
    # domain function the pressure scanner calls, not a fabricated crisis state.
    page.wait_for_function("()=>!!Codeopolis.CityCrisisSystem?.trigger&&!!Codeopolis.phaserCity?.crises",timeout=30000)
    manager=page.locator("#p1BuildingManager")
    expect(manager.locator(".p1-manager-title")).to_contain_text(LANDMARKS[landmark_id][0])
    result=page.evaluate("""p=>{
      const C=Codeopolis,w=C.game.world,s=C.game.state,sys=C.CityCrisisSystem,m=C.phaserCity.manager;
      const existing=sys.ensure(s).active,origin=sys.affectedBuildings(s,w,'transit_gridlock')[0];
      const receipt=()=>({selected:{...w.world.selected},owner:m.selected()?.tile?.buildingId,at:m.selected()?.tile?.placedAt,
        heading:m.el.querySelector('.p1-manager-title')?.textContent,open:m.isOpen()});
      const before=receipt(),events=[],stop=C.events.on('city-crisis:triggered',e=>events.push(e.crisis.id));
      const crisis=existing?null:sys.trigger(s,w,'transit_gridlock',90);
      stop();
      return {existing:existing?.id||null,origin,crisis,events,before,after:receipt(),exactAt:w.tile(p.x,p.y)?.placedAt};
    }""",event)
    assert result['existing'] is None and result['crisis'] and result['origin']['id']=='house',result
    assert result['crisis']['origin']['x']==result['origin']['x'] and result['crisis']['origin']['y']==result['origin']['y'],result
    assert result['events']==[result['crisis']['id']],result
    assert result['before']==result['after'] and result['after']['owner']==landmark_id and result['after']['at']==result['exactAt'],result
    expect(page.locator('.r11-crisis-fab')).to_be_visible()
    print('Deterministic actual crisis origin alerts without retargeting the selected landmark:',json.dumps(result,sort_keys=True),flush=True)


def tap_child_after_stale_press(page, manager, landmark_id, child):
    # A genuine native touch must reach both the browser canvas and Phaser's
    # scene before we release it. The previous failure only observed an old
    # title (which also exists in hidden inspector DOM), with no input record.
    # Never select the plot or synthesize Phaser input here.
    expect(manager).not_to_be_visible()
    device=page.context.new_cdp_session(page)
    setup=page.evaluate("""p=>{
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),m=C.phaserCity.manager,c=s.game.canvas;
      const anchor=w.anchorFor(p.x,p.y),tile=w.tile(anchor.x,anchor.y);
      const capture=()=>({selection:w.world.selected,manager:m.selected()?.tile?.buildingId||null,open:m.isOpen(),
        heading:m.el.querySelector('.p1-manager-title')?.textContent,tool:w.world.tool?.mode,
        scene:s.sys.isActive(),input:s.input.enabled,drag:s.drag?{id:s.drag.id,moved:s.drag.moved}:null,
        pinch:!!s.pinch,pointers:s.input.manager.pointers.map(v=>({id:v.id,down:v.isDown,x:v.x,y:v.y})),
        box:c.getBoundingClientRect().toJSON(),bounds:{left:s.scale.canvasBounds.left,top:s.scale.canvasBounds.top,width:s.scale.canvasBounds.width,height:s.scale.canvasBounds.height},
        scroll:[s.cameras.main.scrollX,s.cameras.main.scrollY,s.cameras.main.zoom],
        owner:document.elementFromPoint(p.px,p.py)===c?'canvas':document.elementFromPoint(p.px,p.py)?.className});
      const identity=()=>({plots:w.placedBuildings().map(v=>[v.id,v.x,v.y,v.tile.placedAt,w.buildingLevel(v.x,v.y)]).sort(),
        owned:[...C.game.state.buildings],solves:C.game.state.codingRewards?.solves||0});
      const q={dom:[],phaser:[],selected:[],spends:[],receipts:[],stops:[],capture,identity,anchor,placedAt:tile?.placedAt};window.__staleChild=q;
      for(const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click']){
        const fn=e=>{const t=e.changedTouches?.[0]||e;q.dom.push({type,trusted:e.isTrusted,canvas:e.target===c,
          x:t.clientX,y:t.clientY,hit:document.elementFromPoint(t.clientX,t.clientY)===c})};
        document.addEventListener(type,fn,true);q.stops.push(()=>document.removeEventListener(type,fn,true));
      }
      for(const type of ['pointerdown','pointerup','pointerupoutside']){
        const fn=(v,over)=>{const pt=v.positionToCamera(s.cameras.main);
          q.phaser.push({type,id:v.id,trusted:v.event?.isTrusted,event:v.event?.type,position:[v.x,v.y],
            tile:s.fromWorld(pt.x,pt.y),over:over?.length||0,drag:s.drag?{id:s.drag.id,moved:s.drag.moved}:null})};
        s.input.on(type,fn);q.stops.push(()=>s.input.off(type,fn));
      }
      q.stops.push(C.events.on('world:selected',v=>q.selected.push(v?{...v}:null)));
      q.stops.push(C.events.on('economy:spent',v=>{if(v.source?.startsWith('upgrade:'))q.spends.push(structuredClone(v))}));
      q.stops.push(C.events.on('world:building-upgraded',v=>q.receipts.push(structuredClone(v))));
      return {anchor,placedAt:q.placedAt,id:tile?.buildingId,before:capture(),identity:identity()};
    }""",child)
    exact={'x':child['x'],'y':child['y']}
    assert setup['id']==landmark_id and setup['before']['selection'] is None and not setup['before']['open'] and setup['before']['owner']=='canvas',setup
    assert not setup['before']['pinch'] and not any(p['down'] for p in setup['before']['pointers']),setup
    ended=False
    started=False
    proof=lambda:page.evaluate("""()=>{const q=window.__staleChild;return {dom:q.dom,phaser:q.phaser,selected:q.selected,spends:q.spends,receipts:q.receipts,identity:q.identity(),live:q.capture(),anchor:q.anchor,placedAt:q.placedAt}}""")
    try:
        if page.viewport_size['width']==320:
            # Separate genuine cancelled contact: Phaser's InputPlugin
            # dispatches touchcancel through its up path. It must not
            # select the hovered plot or leave a ghost contact.
            device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':child['px'],'y':child['py']}]})
            started=True
            page.wait_for_function("()=>window.__staleChild.phaser.some(e=>e.type==='pointerdown')",timeout=5000)
            initial=proof()
            assert any(e['type']=='pointerdown' and e['trusted'] and e['tile']==exact and e['drag'] for e in initial['phaser']),initial
            device.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});ended=True
            page.wait_for_function("""()=>{const q=window.__staleChild,live=q.capture();
              return q.dom.some(e=>e.type==='touchcancel'&&e.trusted)&&q.dom.some(e=>e.type==='pointercancel'&&e.trusted)
                &&!live.pinch&&!live.drag&&!live.pointers.some(p=>p.down)}""",timeout=5000)
            cancelled=proof()
            assert not cancelled['selected'] and cancelled['live']['selection'] is None and not cancelled['live']['open'],cancelled
            assert not cancelled['spends'] and not cancelled['receipts'] and cancelled['identity']==setup['identity'],cancelled
            assert cancelled['live']['scroll']==setup['before']['scroll'] and cancelled['live']['owner']=='canvas',cancelled
            print('Actual native cancelled child touch: no selection/debit/ghost contact:',json.dumps(cancelled,sort_keys=True),flush=True)
            # Retire diagnostic records only, never product pointer/model
            # state. The next touch is a fresh genuine native gesture.
            page.evaluate("()=>{const q=window.__staleChild;for(const key of ['dom','phaser','selected','spends','receipts'])q[key].length=0}")
            ended=False;started=False
        device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':child['px'],'y':child['py']}]})
        started=True
        page.wait_for_function("()=>window.__staleChild.dom.some(e=>e.type==='pointerdown')&&window.__staleChild.phaser.some(e=>e.type==='pointerdown')",timeout=5000)
        down=proof()
        native=[e for e in down['dom'] if e['type']=='pointerdown']
        phaser=[e for e in down['phaser'] if e['type']=='pointerdown']
        assert len(native)==1 and native[0]['trusted'] and native[0]['canvas'] and native[0]['hit'],down
        assert len(phaser)==1 and phaser[0]['trusted'] and phaser[0]['tile']==exact and phaser[0]['drag']=={'id':phaser[0]['id'],'moved':False},down
        assert not down['selected'] and down['live']['selection'] is None and not down['live']['pinch'],down
        assert [p['id'] for p in down['live']['pointers'] if p['down']]==[phaser[0]['id']],down
        device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});ended=True
        page.wait_for_function("()=>window.__staleChild.dom.some(e=>e.type==='pointerup')&&window.__staleChild.phaser.some(e=>e.type==='pointerup')",timeout=5000)
        expect(manager).to_be_visible(timeout=5000)
        expect(manager.locator('.p1-manager-title')).to_contain_text(LANDMARKS[landmark_id][0])
        after=proof()
        assert len([e for e in after['dom'] if e['type']=='pointerup' and e['trusted']])==1,after
        assert any(e['type']=='pointerup' and e['trusted'] and e['tile']==exact for e in after['phaser']),after
        assert exact in after['selected'] and after['live']['manager']==landmark_id and after['live']['open'],after
        assert not after['spends'] and not after['receipts'] and after['identity']==setup['identity'],(setup,after)
        assert not after['live']['pinch'] and not any(p['down'] for p in after['live']['pointers']),after
        actual=page.evaluate("()=>{const m=Codeopolis.phaserCity.manager,b=m.selected();return {x:b?.x,y:b?.y,at:b?.tile?.placedAt}}")
        assert actual=={**setup['anchor'],'at':setup['placedAt']},(setup,after,actual)
        print('Actual native child re-entry after stale quote:',json.dumps({'before':setup,'after':after},sort_keys=True),flush=True)
    except Exception:
        print('LANDMARK CHILD TOUCH FAILURE:',json.dumps({'before':setup,'after':proof()},sort_keys=True),flush=True)
        raise
    finally:
        if started and not ended:device.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
        device.detach()
        page.evaluate("()=>window.__staleChild?.stops.forEach(f=>f())")


def verify_stale_upgrade_press(page, manager, landmark_id):
    # Deliberate, isolated selection-race injection only. A real held native
    # touch starts on the exact rendered quote. For the first size change
    # only the model's selected coord (same DOM); for the second dispatch
    # the normal world selection event (new DOM under the old pointer).
    # No plot tier, inventory, funds, paid receipt or reward is injected.
    for width,height,rerender in ((390,500,False),(320,390,True)):
        page.set_viewport_size({'width':width,'height':height})
        page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        upgrade=manager.locator('.p1-upgrade')
        expect(upgrade).to_be_enabled()
        hit=upgrade.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
          owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
        assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
        setup=page.evaluate("""id=>{
          const C=Codeopolis,w=C.game.world,s=C.game.state,m=C.phaserCity.manager,b=m.el.querySelector('.p1-upgrade'),expected=b.plotActionOwner,
            scene=C.phaserCity.game.scene.getScene('CodeopolisCity');
          const mapContacts=()=>scene.input.manager.pointers.filter(p=>p.id!==0&&(p.active||p.isDown)).map(p=>({id:p.id,identifier:p.identifier,target:p.target?.tagName||null}));
          const other=w.placedBuildings().find(v=>v.id==='house'&&v.id!==id&&w.constructionProgress(v.tile)>=1&&w.buildingLevel(v.x,v.y)<3);
          const levels=()=>w.placedBuildings().map(v=>[v.id,v.x,v.y,v.tile.placedAt,w.buildingLevel(v.x,v.y)]).sort();
          const funds=()=>({money:s.money,balances:C.ConceptResources.balances(s),owned:[...s.buildings],solves:s.codingRewards?.solves||0});
          const p={expected,other:other?{x:other.x,y:other.y,id:other.id}:null,levels:levels(),owned:[...s.buildings],before:funds(),events:[],spends:[],receipts:[],levelsNow:levels,mapContacts,mapDown:[],nativeStarts:[]};
          const stops=[],on=(event,fn,capture)=>{document.addEventListener(event,fn,capture);stops.push(()=>document.removeEventListener(event,fn,capture))};
          const control=e=>e.target?.closest?.('#p1BuildingManager .p1-upgrade');
          on('touchstart',e=>{if(control(e)===b)p.nativeStarts.push({trusted:e.isTrusted,target:control(e)===b,touches:e.touches.length})},true);
          const mapDown=v=>p.mapDown.push({id:v.id,event:v.event?.type,target:v.event?.target?.tagName,identifier:v.identifier});
          scene.input.on('pointerdown',mapDown);stops.push(()=>scene.input.off('pointerdown',mapDown));
          on('pointerdown',e=>{if(control(e)===b)p.events.push({type:e.type,trusted:e.isTrusted,pointerType:e.pointerType,same:true,owner:b.plotActionOwner})},true);
          for(const t of ['pointerup','pointercancel'])on(t,e=>p.events.push({type:t,trusted:e.isTrusted,same:control(e)===b}),true);
          on('click',e=>{if(control(e)){p.events.push({type:'click-before',trusted:e.isTrusted,same:control(e)===b,connected:b.isConnected,owner:control(e).plotActionOwner});p.clickBefore=funds()}},true);
          on('click',e=>{if(control(e)||p.clickBefore)p.clickAfter=funds()},false);
          stops.push(C.events.on('world:building-upgraded',r=>p.receipts.push(structuredClone(r))));
          stops.push(C.events.on('economy:spent',r=>{if(r.source?.startsWith('upgrade:'))p.spends.push(structuredClone(r))}));
          p.stop=()=>stops.forEach(f=>f());window.__staleLandmarkAction=p;return {expected,other:p.other,levels:p.levels,contacts:mapContacts()};
        }""",landmark_id)
        assert setup['expected']['id']==landmark_id and setup['expected']['level']==1 and setup['other'] and not setup['contacts'],setup
        device=page.context.new_cdp_session(page)
        ended=False
        try:
            device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':hit['x'],'y':hit['y']}]})
            page.wait_for_function("()=>window.__staleLandmarkAction.events.some(e=>e.type==='pointerdown'&&e.trusted)&&window.__staleLandmarkAction.nativeStarts.length===1&&!!Codeopolis.phaserCity.manager._plotPress")
            changed=page.evaluate("""rerender=>{
              const C=Codeopolis,w=C.game.world,m=C.phaserCity.manager,p=window.__staleLandmarkAction,old=m._plotPress.button;
              const contacts=p.mapContacts(),nativeStarts=p.nativeStarts,mapDown=p.mapDown.slice();
              if(rerender)w.select(p.other.x,p.other.y);
              else w.world.selected={x:p.other.x,y:p.other.y};
              return {selected:m.selected()?.tile?.buildingId,connected:old.isConnected,invalid:m._plotPress?.invalid,
                heading:m.el.querySelector('.p1-manager-title')?.textContent,contacts,nativeStarts,mapDown};
            }""",rerender)
            assert changed['selected']=='house' and changed['connected']==(not rerender),changed
            assert changed['nativeStarts']==[{'trusted':True,'target':True,'touches':1}] and not changed['contacts'] and not changed['mapDown'],changed
            if rerender:assert changed['invalid'] and 'Housing Block' in changed['heading'],changed
            else:assert not changed['invalid'] and LANDMARKS[landmark_id][0] in changed['heading'],changed
            device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});ended=True
            if not rerender:
                page.wait_for_function("()=>!!window.__staleLandmarkAction.clickAfter",timeout=10000)
            else:
                page.wait_for_function("()=>window.__staleLandmarkAction.events.some(e=>e.type==='pointerup'||e.type==='pointercancel')",timeout=10000)
                page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            proof=page.evaluate("""()=>{
              const p=window.__staleLandmarkAction,s=Codeopolis.game.state;
              return {events:p.events,spends:p.spends,receipts:p.receipts,levels:p.levels,now:p.levelsNow(),owned:p.owned,
                ownedNow:[...s.buildings],before:p.clickBefore||null,after:p.clickAfter||null,contacts:p.mapContacts(),mapDown:p.mapDown,nativeStarts:p.nativeStarts};
            }""")
            assert len(proof['events'])>=2 and proof['events'][0]['type']=='pointerdown' and proof['events'][0]['trusted'] and proof['events'][0]['pointerType']=='touch',proof
            assert not proof['spends'] and not proof['receipts'] and proof['levels']==proof['now'] and proof['owned']==proof['ownedNow'],proof
            assert not proof['contacts'] and not proof['mapDown'] and proof['nativeStarts']==[{'trusted':True,'target':True,'touches':1}],proof
            if not rerender:
                clicks=[e for e in proof['events'] if e['type']=='click-before']
                assert len(clicks)==1 and clicks[0]['trusted'] and clicks[0]['same'] and clicks[0]['connected'] and clicks[0]['owner']==setup['expected'],proof
                assert proof['before']==proof['after'],proof
            print(f'{width}x{height} genuine stale plot touch: no other tier or upgrade debit; rerender={rerender}',json.dumps(proof,sort_keys=True),flush=True)
        finally:
            if not ended:device.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
            device.detach()
            page.evaluate("()=>window.__staleLandmarkAction?.stop()")
        # Return via the existing artwork camera fixture and genuine map
        # selection, never by setting the target for the actual paid action.
        focus_landmark(page,landmark_id,inspect_child=True)
        wait_for_map_frame(page)
        child=exact_child_with_controls(page,landmark_id)
        tap_child_after_stale_press(page,manager,landmark_id,child)
        expect(page.get_by_role('button',name='Show controls',exact=True)).not_to_be_visible()
        expect(upgrade).to_be_enabled()
    # Existing verify_upgrade_preview performs the actual correct payment,
    # exact receipt/debit/renderer and immediate viewport resize after this.


def run(browser, args):
    landmark_id = args.landmark
    name, fallback, evidence = LANDMARKS[landmark_id]
    frame = f"bld-{landmark_id}-1"
    ctx = browser.new_context(viewport={"width": 390, "height": 500}, device_scale_factor=1,
                              has_touch=True, is_mobile=True, reduced_motion="reduce", service_workers="block")
    if args.phaser:
        ctx.route("https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js",
                  lambda r: r.fulfill(path=args.phaser, content_type="application/javascript"))
    page = ctx.new_page()
    errors, atlas_urls, runtime_errors = [], [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("pageerror", lambda e: runtime_errors.append({'type':'pageerror','message':str(e)}))
    page.on("console", lambda m: runtime_errors.append({'type':m.type,'message':m.text,'location':m.location})
            if m.type in ('warning','error') and len(runtime_errors)<250 else None)
    page.on("response", lambda r: atlas_urls.append((r.url, r.status))
            if urlparse(r.url).path.endswith(("/assets/city.png", "/assets/city.json")) else None)
    page.on("requestfailed", lambda r: errors.append(f"Atlas request failed: {r.url}")
            if urlparse(r.url).path.endswith(("/assets/city.png", "/assets/city.json")) else None)
    page.on("console", lambda m: errors.append(m.text)
            if m.type in ("warning", "error") and ("texture frame" in m.text.lower() or "atlas failed" in m.text.lower()) else None)
    page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
      localStorage.setItem('codeopolis-save', JSON.stringify({xp:100, quality:{onboardingDone:true}}));
    }""")
    sep = "&" if "?" in args.url else "?"
    page.goto(f"{args.url}{sep}r14qa=1", wait_until="domcontentloaded", timeout=60000)
    CITY.wait_city(page)
    spec = page.evaluate("""id => {
      const C=Codeopolis,w=C.game.world,s=C.game.state;
      s.buildings=[...new Set([...(s.buildings||[]),id])];
      s.money=100000;
      const resources=C.ConceptResources.ensure(s);
      for(const k of Object.keys(resources.balances))resources.balances[k]=10000;
      const d=C.BuildingRegistry.definition(w,id);
      if (!w.inventory().some(b=>b.id===id))return null;
      window.__landmarkPlacement=[];
      window.__landmarkConstruction=[];
      for(const event of ['placement:confirmed','placement:rejected'])
        C.events.on(event,e=>{if(e.id===id)window.__landmarkPlacement.push({...e,event});});
      C.events.on('world:construction-complete',e=>{if(e.id===id)window.__landmarkConstruction.push(e);});
      w.setTool('building',id);
      return {name:d.name,footprint:d.footprint};
    }""", landmark_id)
    assert spec == {"name": name, "footprint": {"w": 2, "h": 2}}, spec
    page.wait_for_function("() => Codeopolis.game.world.world.tool?.mode === 'building'")
    event = None
    for _ in range(3):
        wait_for_map_frame(page)
        target = choose_target(page, landmark_id)
        assert target, f"no uncovered map tile round-trips to a legal 2×2 plot: {CITY.diagnostics(page)}"
        index = page.evaluate("() => window.__landmarkPlacement.length")
        tap_build(page,target,allow_rejection=True)
        try:
            event = page.wait_for_function("i => window.__landmarkPlacement[i]", arg=index,
                                           polling=50, timeout=12000).json_value()
        except PlaywrightTimeoutError:
            print(f"No placement result for real tap at {target}", flush=True)
            raise
        if event["event"] == "placement:confirmed":
            assert (event["x"], event["y"]) == (target["x"], target["y"]), (target, event)
            break
        # Only a real rejection permits another tap; a late confirmation must never
        # fall through into a second action on the occupied or neighboring plot.
        print(f"Real map tap rejected: {target} -> {event}", flush=True)
    assert event and event["event"] == "placement:confirmed", (target, event)
    if landmark_id=='resilience-center' and not args.before:
        verify_crisis_does_not_retarget(page,landmark_id,event)
    # The real 2×2 build takes longer than the old fixed 28-second wait.
    # Wait for its actual completion receipt, then independently require the renderer to catch up.
    job = page.evaluate("p => Codeopolis.game.world.constructionJobAt(p.x,p.y)", event)
    assert job and job["id"] == landmark_id and job["status"] == "active", (target, job)
    # This existing renderer fixture uses seeded inventory, not an earned
    # coding reward. The actual 2×2 place tap still exercises real construction.
    page.wait_for_function("""p=>{const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),r=s.buildingRefs.get(p.x+','+p.y);
      return r?.constructionMark?.kind==='active'&&r.constructionMarker?.active}""",arg=event,timeout=5000)
    building_art=page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),
      r=s.buildingRefs.get(p.x+','+p.y),m=r.constructionMark,g=r.constructionMarker,corner=(x,y,i)=>s.tilePolygon(x,y)[i];
      return {points:m.points,expected:[corner(p.x,p.y,0),corner(p.x+1,p.y,1),corner(p.x+1,p.y+1,2),corner(p.x,p.y+1,3)],
        frame:r.image.frame.name,w:r.image.frame.width,alpha:r.image.alpha,marker:!!g&&s.children.exists(g)&&g.visible&&g.commandBuffer.length>0,
        tween:s.tweens.isTweening(g),dust:!!r.dust,
        propOverlap:[[0,0],[1,0],[0,1],[1,1]].some(([dx,dy])=>s.propTiles.has((p.x+dx)+','+(p.y+dy))),
        at:w.tile(p.x,p.y).placedAt};}""",event)
    assert building_art['points']==building_art['expected'] and building_art['frame'].startswith('build2-') and building_art['w']>=128,building_art
    assert building_art['marker'] and not building_art['tween'] and not building_art['dust'] and not building_art['propOverlap'] and building_art['alpha']==1,building_art
    assert building_art['at']==job['enqueuedAt'],building_art
    print('Actual 2×2 active atlas footprint geometry and no covered-cell scenery',building_art,flush=True)
    print(f"Real landmark construction at {job['key']}: {job['durationMs']} ms", flush=True)
    try:
        complete = page.wait_for_function("""p => window.__landmarkConstruction.find(
          e => e.id === p.id && e.x === p.x && e.y === p.y)
        """, arg=event, polling=100, timeout=job["durationMs"] + 8000).json_value()
        assert complete["durationMs"] == job["durationMs"], (complete, job)
        page.wait_for_function("""p => {
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const r=s.buildingRefs.get(p.x+','+p.y);return r?.stage === 'complete'&&!r.constructionMarker;
        }""", arg=event, timeout=8000)
    except PlaywrightTimeoutError:
        print(f"Landmark receipts {page.evaluate('() => window.__landmarkConstruction')}; "
              f"job {page.evaluate('p => Codeopolis.game.world.constructionJobAt(p.x,p.y)', event)}; "
              f"renderer {snapshot(page, landmark_id)}", flush=True)
        raise
    result = snapshot(page, landmark_id)
    print(f"Placed {landmark_id}: {result}", flush=True)
    assert result["route"] == "city" and result["shown"] and result["count"] == 1, result
    assert result["cells"] == [{"x": target["x"], "y": target["y"]}] * 4, result
    expected = fallback if args.before else frame
    assert result["frame"] == expected and result["texture"] == "city", (expected, result)
    if not args.before:
        assert result["anchorError"] < .05 and not result["annex"], result
        revisions = [parse_qs(urlparse(url).query).get("v", []) for url, status in atlas_urls if status == 200]
        assert len(revisions) == 2 and revisions[0] and revisions[0] == revisions[1], atlas_urls

    focus_landmark(page, landmark_id)
    page.locator(".city-payoff-complete").wait_for(state="detached", timeout=10000)
    if args.out:
        crop(page, landmark_id, args.out / f"{evidence}-{'before' if args.before else 'after'}.png")
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      return !s.cameras.main.panEffect.isRunning && s.sys.isActive();
    }""")
    wait_for_map_frame(page)
    child = exact_child_with_controls(page,landmark_id)
    page.evaluate("""() => {
      window.__landmarkSelected=[];
      Codeopolis.events.on('world:selected', row=>window.__landmarkSelected.push(row));
    }""")
    page.touchscreen.tap(child["px"], child["py"])
    manager = page.locator("#p1BuildingManager")
    try:
        expect(manager).to_be_visible(timeout=8000)
    except AssertionError:
        print(f"Inspect tap {child}; selected {page.evaluate('() => window.__landmarkSelected')}; map "
              f"{page.evaluate('() => Codeopolis.game.world.world.selected')}", flush=True)
        raise
    expect(manager.locator(".p1-manager-title")).to_contain_text(name)
    expect(page.get_by_role('button',name='Show controls',exact=True)).not_to_be_visible()
    expect(manager.locator(".p1-manager-note")).to_contain_text("2×2 footprint")
    if not args.before:
        op=manager.locator(".p1-plot-operation[data-plot-operation]")
        expect(op).to_have_attribute("data-operation-state","operating")
        expect(op).to_contain_text("Condition")
        expect(op).to_contain_text("upkeep/min")
    upgrade = manager.locator(".p1-upgrade")
    expect(upgrade).to_be_enabled()
    if landmark_id=='resilience-center' and not args.before:
        verify_stale_upgrade_press(page,manager,landmark_id)
    if landmark_id in DEDICATED_TIER_II and not args.before:
        page.evaluate("""({x,y,id}) => {
          const C=Codeopolis;
          window.__priceBeforeTierTwo = C.game.world.multiResourceUpgradeCost(x,y);
          window.__landmarkUpgradeReceipts=[];
          C.events.on('world:building-upgraded', e => {
            if(e.id===id) window.__landmarkUpgradeReceipts.push(e);
          });
        }""", {"x": result["pos"][0], "y": result["pos"][1], "id": landmark_id})
        verify_upgrade_preview(page, manager, args.out, landmark_id,runtime_errors=runtime_errors)
    else:
        if not args.before:
            expect(manager.get_by_role("group", name="Upgrade appearance", exact=True)).to_have_count(0)
        upgrade.tap()
    try:
        page.wait_for_function("""id => {
          const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
          const b=w.placedBuildings().find(x=>x.id===id),r=s.buildingRefs.get(b.x+','+b.y);
          return r?.level===2;
        }""", arg=landmark_id)
    except Exception:
        if landmark_id in DEDICATED_TIER_II and not args.before:
            report_tier_probe(page,landmark_id,1,runtime_errors,True,args.out)
        raise
    if landmark_id in DEDICATED_TIER_II and not args.before:
        report_tier_probe(page,landmark_id,1,runtime_errors)
    after = snapshot(page, landmark_id)
    if landmark_id in DEDICATED_TIER_II and not args.before:
        if args.out:
            page.wait_for_function("""() => !document.querySelector(
              '#p1ConstructionToast.show, .city-payoff-banner')""", timeout=10000)
            focus_landmark(page, landmark_id)
            wait_for_map_frame(page)
            crop(page, landmark_id, args.out / f"{evidence}-tier-two.png")
        verify_dedicated_upgrade(page, landmark_id, result, after, errors, args.out,runtime_errors)
        ctx.close()
        return
    assert after["frame"] == fallback and after["annex"] and after["pips"] == 1, after
    assert after["cells"] == result["cells"] and after["route"] == "city", after
    assert not errors, errors
    print(f"390×500 touch: {name} dedicated art path, occupied-cell inspect and existing Tier II fallback verified"
          if not args.before else f"390×500 touch: {name} actual Tier I fallback and upgrade verified", flush=True)
    ctx.close()


def verify_dedicated_upgrade(page, landmark_id, before, upgraded, errors, out,runtime_errors):
    name, fallback, evidence = LANDMARKS[landmark_id]

    def placed(row, level):
        assert row and row["level"] == level and row["stage"] == "complete", row
        assert row["route"] == "city" and row["shown"] and row["count"] == 1, row
        assert row["texture"] == "city", row
        assert row["pos"] == before["pos"] and row["cells"] == before["cells"], row
        assert row["footprint"] == {"w": 2, "h": 2}, row

    receipt = page.evaluate("() => window.__landmarkUpgradeReceipts")
    price = page.evaluate("() => window.__priceBeforeTierTwo")
    assert len(receipt) == 1 and receipt[0]["cost"] == price["money"] > 0, (receipt, price)
    assert receipt[0]["economyCost"] == price and receipt[0]["level"] == 2, (receipt, price)
    assert [receipt[0]["x"], receipt[0]["y"]] == before["pos"], receipt
    placed(upgraded, 2)
    assert upgraded["frame"] == f"bld-{landmark_id}-2", ("tier II must use dedicated art", upgraded)
    # Dedicated drawings carry their own rank. Remaining Tier III fallbacks
    # still keep their original annex and rank pips.
    assert upgraded["anchorError"] < .05 and not upgraded["annex"] and upgraded["pips"] == 0, upgraded
    page.reload(wait_until="domcontentloaded")
    CITY.wait_city(page)
    page.wait_for_function("""([x,y]) => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      return s?.buildingRefs.get(x+','+y)?.level===2;
    }""", arg=before["pos"], timeout=15000)
    placed(snapshot(page, landmark_id), 2)
    assert snapshot(page, landmark_id) == upgraded, "same Tier II art and anchor after reload"

    focus_landmark(page, landmark_id, inspect_child=True)
    wait_for_map_frame(page)
    child = exact_child_with_controls(page,landmark_id,force=landmark_id=='knowledge-exchange',prove_restore=True)
    assert [child["x"],child["y"]]==[before["pos"][0]+1,before["pos"][1]+1],child
    page.touchscreen.tap(child["px"], child["py"])
    manager = page.locator("#p1BuildingManager")
    expect(manager.locator(".p1-manager-title")).to_contain_text(name)
    expect(page.get_by_role('button',name='Show controls',exact=True)).not_to_be_visible()
    expect(manager.locator(".p1-level-pip.on")).to_have_count(2)
    further = manager.locator(".p1-upgrade")
    expect(further).to_be_enabled()
    dedicated = landmark_id in DEDICATED_TIER_III
    if dedicated:
        measure = """([x,y]) => {
          const C=Codeopolis,{world,state}=C.game;
          return {credits:state.money, balances:C.ConceptResources.balances(state),
                  price:world.multiResourceUpgradeCost(x,y)};
        }"""
        old = page.evaluate(measure, before["pos"])
        assert old["price"]["money"] > 0 and old["price"]["resources"], old
        page.evaluate("""id => {
          const C=Codeopolis, state=C.game.state;
          const funds=()=>({credits:state.money, balances:C.ConceptResources.balances(state)});
          window.__tierThreeReceipts=[];
          document.addEventListener('click', e => {
            if(e.target.closest('#p1BuildingManager .p1-upgrade')) window.__tierThreeBeforeTap=funds();
          }, true);
          C.events.on('world:building-upgraded', e => {
            if(e.id===id) window.__tierThreeReceipts.push({...e, funds:funds()});
          });
        }""", landmark_id)
        verify_upgrade_preview(page, manager, out, landmark_id, level=2,runtime_errors=runtime_errors)
    else:
        expect(manager.get_by_role("group", name="Upgrade appearance", exact=True)).to_have_count(0)
        further.tap()
    try:
        page.wait_for_function("""([x,y]) => {
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          return s?.buildingRefs.get(x+','+y)?.level===3;
        }""", arg=before["pos"], timeout=15000)
    except Exception:
        if dedicated:report_tier_probe(page,landmark_id,2,runtime_errors,True,out)
        raise
    if dedicated:report_tier_probe(page,landmark_id,2,runtime_errors)
    advanced = snapshot(page, landmark_id)
    placed(advanced, 3)
    expect(manager.get_by_role("group", name="Upgrade appearance", exact=True)).to_have_count(0)
    if not dedicated:
        assert advanced["frame"] == fallback and advanced["annex"] and advanced["pips"] == 2, advanced
        assert not errors, errors
        print(f"390×500 touch: {name} paid upgrade uses dedicated Tier II art on the same 2×2 plot and after reload; unchanged Tier III fallback verified", flush=True)
        return

    assert advanced["frame"] == f"bld-{landmark_id}-3" and not advanced["annex"] and advanced["pips"] == 0, advanced
    assert advanced["anchorError"] < .05, advanced
    expect(manager.locator(".p1-level-pip.on")).to_have_count(3)
    expect(further).to_be_disabled()
    paid = page.evaluate("() => window.__tierThreeReceipts")
    assert len(paid) == 1 and paid[0]["level"] == 3 and paid[0]["cost"] == old["price"]["money"], paid
    assert paid[0]["economyCost"] == old["price"] and [paid[0]["x"], paid[0]["y"]] == before["pos"], paid
    before_tap = page.evaluate("() => window.__tierThreeBeforeTap")
    now = paid[0]["funds"]
    assert before_tap["credits"] - now["credits"] == old["price"]["money"], (before_tap, now)
    assert all(before_tap["balances"][k] - now["balances"][k] == old["price"]["resources"].get(k, 0)
               for k in before_tap["balances"]), (before_tap, now)
    page.reload(wait_until="domcontentloaded")
    CITY.wait_city(page)
    page.wait_for_function("""([x,y]) => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      return s?.buildingRefs.get(x+','+y)?.level===3;
    }""", arg=before["pos"], timeout=15000)
    assert snapshot(page, landmark_id) == advanced, "same dedicated Tier III art, anchor and four cells after reload"
    focus_landmark(page, landmark_id)
    wait_for_map_frame(page)
    if out:
        crop(page, landmark_id, out / f"{evidence}-tier-three.png")
    assert not errors, errors
    print(f"390×500 touch: {name} paid Level II-to-III upgrade uses dedicated final art and same 2×2 anchor after reload: OK", flush=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--url", required=True)
    cli.add_argument("--out", type=Path)
    cli.add_argument("--browser")
    cli.add_argument("--phaser", type=Path)
    cli.add_argument("--before", action="store_true")
    cli.add_argument("--landmark", choices=LANDMARKS, default="knowledge-exchange")
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.browser, args=[
            "--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        ])
        run(browser, args)
        browser.close()
