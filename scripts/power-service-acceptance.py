#!/usr/bin/env python3
"""Actual earned Wind Farm, optional powered road guidance and real connection."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse,importlib.util,re
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
def load(name):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(name+'.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
svc=load('city-services-acceptance');farm=load('nonstarter-placement-acceptance')
def power(page):
    return page.evaluate("""()=>{const w=Codeopolis.game.world,o=Codeopolis.CityPowerGuide.overview(w),s=w.cityServiceSummary();return {nominal:s.powerSupply,demand:s.powerDemand,consumers:o.consumers.map(b=>({x:b.x,y:b.y,id:b.id,name:b.name,placedAt:b.placedAt,powered:b.powerConnected})),generators:o.generators.map(b=>({x:b.x,y:b.y,id:b.id})),roads:w.roadTiles()}}""")
def route(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
        if getattr(args,'hold_story',False):
            # Delay only the actual narrative evaluation, not the initialization of dependent modules.
            # The real earned story condition still runs on the player's genuinely solved problems.
            def defer_story(route):
                response=route.fetch()
                source=response.text()
                def deferred(body):
                    assert body.count('evaluate(){')==1
                    return body.replace('evaluate(){','evaluate(){if(!window.__codeopolisTestStoryReleased)return;',1)
                if 'codeopolis-runtime.js' in route.request.url:
                    pattern=r'(/\* @codeopolis-source src/story/narrative\.js \*/)(.*?)(?=/\* @codeopolis-source |\Z)'
                    source,count=re.subn(pattern,lambda m:m.group(1)+deferred(m.group(2)),source,flags=re.S)
                    assert count==1,'exact narrative source not found in bundle'
                else:
                    source=deferred(source)
                route.fulfill(response=response,body=source)
            ctx.route('**/src/story/narrative.js*',defer_story)
            ctx.route('**/codeopolis-runtime.js*',defer_story)
        page=ctx.new_page();svc.move.build_actual_park(page,args.url)
        panel=svc.open_services(page);card=panel.locator('[data-service-power]')
        initial=power(page);assert initial['nominal']>=initial['demand'] and initial['consumers'] and not initial['generators'],initial
        expect(card).to_contain_text('No generator is placed')
        expect(card).to_contain_text('Powered road connection 0/')
        before=svc.model(page);card.get_by_role('button',name='Review Wind Farm',exact=True).tap()
        catalog=page.locator('#p1BuildingCatalog');expect(catalog).to_be_visible()
        expect(catalog.locator('[data-review-card="solar"]')).to_contain_text('Wind Farm')
        expect(catalog.locator('[data-review-card="solar"]')).to_contain_text('Research')
        assert svc.wallet(svc.model(page))==svc.wallet(before),'review must not spend or place'
        catalog.get_by_role('button',name=re.compile('Close')).first.tap()
        print('390×500 nominal capacity versus zero distributed power; exact Wind Farm review no spend:',initial,flush=True)
        paid=farm.buy_ready_farm(page);farm.R14.wait_city(page)
        hud=page.locator('.p1-placement-hud');points=farm.R14.aimed_map_points(page);assert points
        desired=initial['consumers'][0];site=min(points,key=lambda p:abs(p['x']-desired['x'])+abs(p['y']-desired['y']))
        tap_build(page,site);expect(hud).to_be_hidden()
        page.wait_for_function("()=>Codeopolis.CityPowerGuide.overview(Codeopolis.game.world).generators.some(b=>b.id==='solar')",timeout=45000)
        # Commissioned supply, not just a placed future generator, is the
        # positive visual condition. Wait for the actual builder receipt.
        page.wait_for_function("p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);return t?.buildingId==='solar'&&!w.constructionJobAt(p.x,p.y)&&w.constructionProgress(t)>=1}",arg=site,timeout=45000)
        panel=svc.open_services(page);card=panel.locator('[data-service-power]')
        expect(card).to_contain_text('Connect the existing Wind Farm')
        expect(card.get_by_role('button',name='Review Wind Farm')).to_have_count(0)
        b=card.get_by_role('button',name='Locate & plan powered connection',exact=True)
        expect(b).to_be_visible();before=svc.model(page);b.tap()
        expect(panel).to_be_hidden();road=page.locator('.p1-road-hud');expect(road).to_be_visible()
        assert svc.wallet(svc.model(page))==svc.wallet(before),'planning must not edit or spend'
        target=page.evaluate("()=>Codeopolis.phaserCity.roads.powerLot")
        assert target['id'] in ('park','house'),target
        def learning_boundary():
            return page.evaluate("""()=>({solved:state.solved,drafts:state.attempts,owned:state.buildings,history:state.codingRewards.history,
              current:state.current,placed:Codeopolis.game.world.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y,at:b.tile.placedAt,level:Codeopolis.game.world.buildingLevel(b.x,b.y)})).sort((a,b)=>a.y-b.y||a.x-b.x)})""")
        canonical_learning=learning_boundary()
        def light_absent():
            page.wait_for_function("""p=>{const s=Codeopolis.phaserCity.roads.scene,r=s.buildingRefs.get(p.x+','+p.y);
              return r&&(!r.powerLight?.active)&&!s.children.getByName('neighborhood-power:'+p.x+','+p.y)}""",arg=target,timeout=15000)
        def light_present(night=None,visible=False):
            proof=page.wait_for_function("""([p,night,visible])=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.roads.scene,
              r=s.buildingRefs.get(p.x+','+p.y),g=r?.powerLight,l=r?.powerLightPlan,cam=s.cameras.main,canvas=s.game.canvas,rect=canvas.getBoundingClientRect(),t=w.tile(p.x,p.y),
              st=w.buildingServiceStatus(p.x,p.y),i=w.infrastructureStatus(p.x,p.y);
              if(!g?.active||!l||night!==null&&night!==l.night||!s.children.exists(g)||!st?.powerConnected)return null;
              const box=cam.worldView,points=l.pixels.filter(q=>q.alpha>.5).map(q=>{
                const x=rect.left+(q.x+q.w/2-box.x)/box.width*rect.width,y=rect.top+(q.y+q.h/2-box.y)/box.height*rect.height;
                return {x,y,owned:document.elementFromPoint(x,y)===canvas};
              });
              if(visible&&(!cam.renderList.includes(g)||!points.some(q=>q.owned)))return null;
              return {plot:l.plot,frame:l.frame,night:l.night,alpha:l.alpha,static:!s.tweens.isTweening(g),input:!!g.input,
                visible:g.visible,painted:cam.renderList.includes(g),commands:g.commandBuffer?.length||0,above:g.depth>r.image.depth,points,
                actual:{id:t.buildingId,at:t.placedAt,road:st.roadConnected,power:st.powerConnected,ratio:i.powerRatio,component:i.component},
                sources:s.snapshot.buildings.filter(b=>b.progress>=1&&!b.construction&&b.service?.powerSupply>0&&b.infrastructure?.component===i.component&&b.operation?.status!=='outage').map(b=>[b.id,b.x,b.y])};
            }""",arg=[target,night,visible],timeout=20000).json_value()
            assert proof['plot']=={k:target[k] for k in ('id','x','y','placedAt')},proof
            assert proof['actual']['at']==target['placedAt'] and proof['actual']['road'] and proof['actual']['power'] and proof['actual']['ratio']>=.999,proof
            assert any(b[0]=='solar' for b in proof['sources']) and proof['static'] and not proof['input'] and proof['above'] and proof['visible'] and proof['commands']>0,proof
            if visible:assert proof['painted'] and any(pt['owned'] for pt in proof['points']),proof
            return proof
        def locate_lit_plot():
            farm.close_manager(page)
            panel=farm.open_directory(page)
            farm.directory_touch(page,panel.get_by_role('button',name=f'Locate {target["name"]} at plot {target["x"]}, {target["y"]}',exact=True))
            farm.close_manager(page)
        def lighting_clock(phase):
            # Clock-only fixture on independently earned test city. No
            # resources, roads, plot identity, mastery or reward mutation.
            receipt=page.evaluate("""phase=>{const C=Codeopolis,g=C.game,w=g.world,read=()=>JSON.stringify({
               money:state.money,resources:C.ConceptResources.balances(state),roads:w.roadTiles(),solved:state.solved,drafts:state.attempts,
               owned:state.buildings,history:state.codingRewards.history});
               const before=read();w.world.dayPhase=phase;return {before,after:read()}}""",phase)
            assert receipt['before']==receipt['after'],receipt
        def pixel_proof():
            # Real final draw counterfactual on Canvas when available; for
            # WebGL, require the actual submitted, noninteractive graphics
            # layer and real scroll-projected visible pixels above.
            return page.evaluate("""async p=>{const C=Codeopolis,s=C.phaserCity.roads.scene,canvas=s.game.canvas,cam=s.cameras.main,ctx=canvas.getContext('2d');
              if(!ctx)return {renderer:s.game.renderer.type,canvas:false};
              const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))),get=()=>s.buildingRefs.get(p.x+','+p.y);
              for(let retry=0;retry<4;retry++){
                await frame();const r=get(),g=r?.powerLight,plan=r?.powerLightPlan;if(!g?.active||!plan||!cam.renderList.includes(g))continue;
                const v=cam.worldView,px=x=>(x-v.x)*canvas.width/v.width,py=y=>(y-v.y)*canvas.height/v.height,
                  x=Math.max(0,Math.floor(px(Math.min(...plan.pixels.map(q=>q.x))))),y=Math.max(0,Math.floor(py(Math.min(...plan.pixels.map(q=>q.y))))),
                  right=Math.min(canvas.width,Math.ceil(px(Math.max(...plan.pixels.map(q=>q.x+q.w))))),bottom=Math.min(canvas.height,Math.ceil(py(Math.max(...plan.pixels.map(q=>q.y+q.h))))),
                  w=right-x,h=bottom-y;
                if(w<=0||h<=0)throw Error('Exact powered art outside visible canvas');
                const read=()=>ctx.getImageData(x,y,w,h).data,shown=read();let hidden,hiddenList;
                try{g.setVisible(false);await frame();hidden=read();hiddenList=cam.renderList.includes(g)}
                finally{if(g.active)g.setVisible(true)}
                await frame();if(g!==get()?.powerLight||!g.active)continue;
                const restored=read();let changed=0;
                for(let i=0;i<shown.length;i+=4){let diff=0,rest=0;
                  for(let k=0;k<3;k++){diff+=Math.abs(shown[i+k]-hidden[i+k]);rest+=Math.abs(shown[i+k]-restored[i+k])}
                  if(diff>24&&rest<4)changed++;
                }
                return {canvas:true,changed,hiddenList,restored:cam.renderList.includes(g)};
              }
              return {canvas:true,invalidated:true};
            }""",target)
        light_absent()
        guide=page.locator('.p1-first-road-guide');locate=road.locator('.p1-road-locate')
        plan=page.evaluate("()=>Codeopolis.phaserCity.roads.powerPlan")
        assert plan['kind']=='connect' and plan['generator']['id']=='solar',plan
        if getattr(args,'hold_story',False):
            assert page.evaluate("()=>!!Codeopolis.game.phase8 && state.solved.length>=3 && !Codeopolis.game.phase8.narrative.data.feed.some(b=>b.title==='Maya checks in')")
            # Real story initialization evaluates the genuinely solved problems.
            page.evaluate("()=>{window.__codeopolisTestStoryReleased=true;Codeopolis.game.phase8.narrative.evaluate()}")
            page.wait_for_function("()=>Codeopolis.game.phase8?.narrative.data.feed.some(b=>b.title==='Maya checks in')")
            # The naturally earned note survives; automatic story UI must not block Road actions.
            expect(page.locator('#storyOverlay')).not_to_have_class(re.compile(r'\bshow\b'))
            assert page.evaluate("()=>Codeopolis.phaserCity.roads.active()")
        # A visible destination cue must never indicate a different tile on
        # the first frame of an actual phone resize. Observe the real geometry
        # and input transform after the game's resize handlers, without editing.
        page.evaluate('''()=>{const C=Codeopolis,r=C.phaserCity.roads,s=r.scene;
          const issues=window.__powerResizeGuideIssues=[];
          const audit=()=>{if(r.guide.hidden)return;const b=r.guide.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,
            pt=s.cameras.main.getWorldPoint(s.scale.transformX(x+scrollX),s.scale.transformY(y+scrollY)),tile=s.fromWorld(pt.x,pt.y),
            expected={x:Number(r.guide.dataset.x),y:Number(r.guide.dataset.y)};
            if(tile.x!==expected.x||tile.y!==expected.y||document.elementFromPoint(x,y)!==s.game.canvas)
              issues.push({expected,tile,viewport:[innerWidth,innerHeight],owner:document.elementFromPoint(x,y)?.tagName});
          };
          s.scale.on('resize',audit);window.addEventListener('resize',audit);window.visualViewport?.addEventListener('resize',audit);
        }''')
        page.evaluate('''()=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),r=C.phaserCity.roads,canvas=s.game.canvas,trace=window.__powerGuideTrace=[];
          const snap=(kind,p)=>{const g=r.guide.getBoundingClientRect(),cam=s.cameras.main,rect=canvas.getBoundingClientRect(),b=s.scale.canvasBounds,d=s.scale.displayScale;
            const x=g.x+g.width/2,y=g.y+g.height/2,hit=document.elementFromPoint(x,y);
            const wp=cam.getWorldPoint(s.scale.transformX(x+scrollX),s.scale.transformY(y+scrollY)),mapped=s.fromWorld(wp.x,wp.y);
            const item={kind,mapped,t:performance.now(),viewport:[innerWidth,innerHeight],guide:[r.guide.hidden,r.guide.dataset.x,r.guide.dataset.y,g.x,g.y,g.width,g.height],owner:hit?.outerHTML.slice(0,200),rect:rect.toJSON(),scale:[b.left,b.top,b.width,b.height,d.x,d.y],cam:[cam.scrollX,cam.scrollY,cam.zoom,cam.width,cam.height],plan:r.powerPlan?.steps?.[0],pointer:p?{x:p.x,y:p.y,tile:r.pointerTile(p)}:null};
            if(kind!=='frame'||JSON.stringify(item.guide)!==JSON.stringify(trace.at(-1)?.guide)||JSON.stringify(item.cam)!==JSON.stringify(trace.at(-1)?.cam)||JSON.stringify(item.scale)!==JSON.stringify(trace.at(-1)?.scale)||JSON.stringify(item.mapped)!==JSON.stringify(trace.at(-1)?.mapped)){trace.push(item);if(trace.length>120)trace.shift()}
          };
          const loop=()=>{snap('frame');requestAnimationFrame(loop)};requestAnimationFrame(loop);
          window.addEventListener('resize',()=>snap('window-resize'));s.scale.on('resize',()=>snap('phaser-resize'));
          for(const name of ['pointerdown','pointerup']) {document.addEventListener(name,e=>{snap(name+'-dom');trace.at(-1).actual=[e.clientX,e.clientY,e.target?.tagName,e.isTrusted]},true);s.input.on(name,p=>{snap(name+'-phaser',p);trace.at(-1).input={down:r.down,stroke:r.stroke,pinch:!!s.pinch,active:r.active(),event:p.event?.type,isDown:p.isDown,id:p.id}})}
          for(const name of ['touchstart','touchend','touchcancel'])document.addEventListener(name,e=>{snap(name);const t=e.changedTouches[0];trace.at(-1).actual=[t.clientX,t.clientY,e.target?.tagName,e.isTrusted]}, {capture:true,passive:true});
          C.events.on('road:planned',e=>{snap('road');trace.at(-1).road=e});C.events.on('world:road-changed',e=>{snap('world-road');trace.at(-1).road=e});
        }''')
        # Browser set_viewport_size can return before its resize events reach the page.
        # Sample a current, canvas-owned, correctly projected guide atomically for the
        # requested viewport. The original resize audit remains an independent assertion.
        sample_guide = """([width,height,allowLocate])=>{
          const r=Codeopolis.phaserCity.roads,s=r.scene,cam=s.cameras.main,canvas=s.game.canvas;
          const rect=canvas.getBoundingClientRect(),bounds=s.scale.canvasBounds;
          if(innerWidth!==width||innerHeight!==height||r.guideSettleFrames||
            Math.abs(bounds.width-rect.width)>1||Math.abs(bounds.height-rect.height)>1||
            cam.width!==s.scale.width||cam.height!==s.scale.height)return null;
          const e=r.guide,plan=r.powerPlan?.steps?.[0];
          if(!e.hidden&&plan){
            const box=e.getBoundingClientRect(),px=box.x+box.width/2,py=box.y+box.height/2;
            const pt=cam.getWorldPoint(s.scale.transformX(px+scrollX),s.scale.transformY(py+scrollY)),q=s.fromWorld(pt.x,pt.y);
            if(document.elementFromPoint(px,py)===canvas&&q.x===plan.x&&q.y===plan.y&&
              q.x===Number(e.dataset.x)&&q.y===Number(e.dataset.y))return {kind:'guide',x:q.x,y:q.y,px,py,box:box.toJSON()};
          }
          if(allowLocate&&r.locate&&!r.locate.hidden&&r.locate.getClientRects().length){
            const b=r.locate.getBoundingClientRect(),px=b.x+b.width/2,py=b.y+b.height/2;
            if(document.elementFromPoint(px,py)?.closest('button')===r.locate)return {kind:'locate',px,py};
          }
          return null;
        }"""
        def ready_guide():
            v=page.viewport_size
            sample=page.wait_for_function(sample_guide,arg=[v['width'],v['height'],True],timeout=10000).json_value()
            if sample['kind']=='locate':
                page.touchscreen.tap(sample['px'],sample['py'])
                sample=page.wait_for_function(sample_guide,arg=[v['width'],v['height'],False],timeout=10000).json_value()
            return sample
        for i in range(100):
            current=page.evaluate("()=>Codeopolis.phaserCity.roads.powerPlan")
            if current['kind']=='connected':break
            if i==1:page.set_viewport_size({'width':320,'height':390})
            hint=ready_guide();step=[hint['x'],hint['y']]
            box=hint['box'];tap_road(page,hint['px'],hint['py'],True)
            try:
                page.wait_for_function("p=>Codeopolis.game.world.tile(...p)?.road===true",arg=step,timeout=10000)
            except Exception:
                print('Actual guide input failure:',i,step,box,power(page),flush=True)
                print('Actual guide event trace:',page.evaluate('()=>window.__powerGuideTrace.slice(-45)'),flush=True)
                print('Actual guide resize audit:',page.evaluate('()=>window.__powerResizeGuideIssues'),flush=True)
                raise
        else:raise AssertionError('never connected target')
        resize_issues=page.evaluate('()=>window.__powerResizeGuideIssues')
        assert not resize_issues,('A visible guide mapped to the wrong tile during resize',resize_issues)
        expect(road).to_contain_text(target['name']+' powered')
        def connected():return page.evaluate("p=>Codeopolis.game.world.infrastructureStatus(p.x,p.y).powerConnected",target)
        assert connected()
        actual_lit=light_present()
        page.get_by_role('button',name=re.compile('Undo')).filter(visible=True).first.tap()
        assert not connected(),'Undo must remove actual power connection'
        light_absent()
        expect(road).not_to_contain_text(target['name']+' powered')
        hint=ready_guide();tap_road(page,hint['px'],hint['py'],True)
        expect(road).to_contain_text(target['name']+' powered');road.get_by_role('button',name='Done').tap()
        if not getattr(args,'hold_story',False):
            page.set_viewport_size({'width':390,'height':500});page.emulate_media(reduced_motion='no-preference')
            # Use the normal preference setter and verify the actual effective
            # motion policy (OS emulation alone won't clear saved Comfort).
            page.evaluate("()=>Codeopolis.game.phase11.ui.setPref('reducedMotion',false)")
            assert page.evaluate("()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!Codeopolis.CityPayoff.reducedMotion()")
            locate_lit_plot();lighting_clock(.5);day=light_present(False,True)
            if args.out: page.screenshot(path=str(args.out/'powered-neighborhood-day-390.png'))
            lighting_clock(0);night=light_present(True,True)
            assert night['alpha']>day['alpha'],(day,night)
            picture=pixel_proof()
            assert picture['canvas'] and picture.get('changed',0)>=3 and not picture['hiddenList'] and picture['restored'],picture
            if args.out: page.screenshot(path=str(args.out/'powered-neighborhood-night-390.png'))
            page.evaluate("()=>Codeopolis.game.phase11.ui.setPref('reducedMotion',true)")
        page.set_viewport_size({'width':320,'height':390});page.emulate_media(reduced_motion='reduce');farm.cold(page)
        assert connected()
        if not getattr(args,'hold_story',False):
            assert page.evaluate("()=>Codeopolis.game.state.quality.reducedMotion===true&&Codeopolis.CityPayoff.reducedMotion()")
            locate_lit_plot();lighting_clock(0);cold_lit=light_present(True,True)
            cold_picture=pixel_proof()
            assert cold_picture['canvas'] and cold_picture.get('changed',0)>=3 and not cold_picture['hiddenList'] and cold_picture['restored'],cold_picture
            assert cold_lit['plot']==actual_lit['plot'],(cold_lit,actual_lit)
            assert learning_boundary()==canonical_learning,'Light presentation/real road connection must not alter learning ownership/draft or building identity'
            if args.out: page.screenshot(path=str(args.out/'powered-neighborhood-night-comfort-320.png'))
            print('Actual commissioned powered neighborhood art, trusted guided connect/Undo/reconnect, 390x500 day/night and 320x390 cold Comfort, exact Canvas/layer proof:',day,night,picture,cold_lit,cold_picture,flush=True)
        panel=svc.open_services(page)
        expect(panel.locator('[data-service-power]')).to_contain_text('Connected generators supply')
        assert power(page)['generators'][0]['id']=='solar'
        if getattr(args,'hold_story',False):
            assert page.evaluate("()=>Codeopolis.game.phase8.narrative.data.feed.filter(b=>b.title==='Maya checks in').length===1")
            panel.get_by_role('button',name='Close services').tap()
            page.locator('#codeopolisMoreButton').tap()
            page.locator('#codeopolisMoreList ion-item').filter(has_text='Team notes').tap(timeout=10000)
            feed=page.locator('#storyOverlayCard')
            expect(feed.get_by_role('heading',name='Team notes')).to_be_visible()
            note=feed.get_by_role('button',name=re.compile('Maya checks in'))
            expect(note).to_be_visible();note.tap()
            expect(feed.get_by_role('heading',name='Maya checks in')).to_be_visible()
            feed.locator('[data-story-close]').tap()
            expect(page.locator('#storyOverlay')).not_to_have_class(re.compile(r'\bshow\b'))
            assert connected()
            print('Genuine delayed mentor note preserved cold, explicit More → Team notes opens it, power connection unchanged: OK',flush=True)
        print('Actual paid Wind Farm, no auto edit, guided manual powered road, Undo/reconnect and 320×390 cold save: OK',flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--url',required=True);p.add_argument('--chromium-path');p.add_argument('--hold-story',action='store_true');p.add_argument('--out',type=Path);args=p.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium_path,args=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        route(b,args);b.close()
