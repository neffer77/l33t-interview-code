#!/usr/bin/env python3
"""Cold start must not paint legacy Chrome on the actual mobile site."""
import argparse
import base64
from pathlib import Path
import re
from urllib.parse import urlsplit
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright

STARTUP = '#mobileStartup'
LEGACY = 'main.app > .top'
SHELL = '#codeopolisIonicShell'
def code_entry(url):return url+('&' if '?' in url else '?')+'start=code'

PHASER = re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$')

def wait_for_held_renderer(page, renderer, label):
    # The shell/welcome may be ready while sequential City dependencies are
    # still being fetched. Wait for the actual intercepted Phaser request,
    # not an elapsed delay. Keep it held until the original UI assertions pass.
    for _ in range(100):
        if renderer:
            break
        page.wait_for_timeout(100)
    assert len(renderer)==1, (
        f'{label}: expected exactly one held Phaser request; observed {len(renderer)}. '
        f'Recent scripts: {page.evaluate("Array.from(document.scripts).map(s=>s.src).filter(Boolean).slice(-8)")}'
    )

def tap_tab(shell, name, view):
    expect(shell.get_by_role('tab', name=name, exact=True)).to_be_visible()
    # The visible slotted icon and label both belong to the outer native tab.
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=8000)


def slow_launch(browser, url, output):
    with browser.new_context(viewport={'width': 390, 'height': 650}, is_mobile=True,
                             has_touch=True, service_workers='block') as context:
        p = context.new_page()
        # Hold the two startup phases independently; no code or save is injected.
        held = {}
        def pause(route):
            key = 'game' if '/codeopolis-runtime.js' in route.request.url else 'ionic'
            held[key] = route
        startup_requests = re.compile(r'/(?:codeopolis-runtime\.js|ionic\.esm\.js)(?:\?|$)')
        p.route(startup_requests, pause)
        # Fast City boot retires the old welcome. Hold its renderer so the
        # slow first-visit route has the same timing on public and local.
        renderer = []
        p.route(PHASER, lambda route: renderer.append(route), times=1)
        p.goto(code_entry(url), wait_until='commit')
        p.wait_for_function("document.querySelector('#cityCanvas') !== null")
        for _ in range(40):
            if 'game' in held:
                break
            p.wait_for_timeout(100)
        assert 'game' in held, 'expected the packaged browser runtime request'
        legacy = p.locator(LEGACY)
        expect(legacy, 'Legacy branding must not paint while the game bundle is held').not_to_be_visible()
        expect(p.locator(STARTUP)).to_contain_text('Opening Codeopolis')
        if output:
            cdp = context.new_cdp_session(p)
            shot = cdp.send('Page.captureScreenshot', {'format': 'png'})
            (output / 'mobile-startup-pending.png').write_bytes(base64.b64decode(shot['data']))
            cdp.detach()
        held.pop('game').continue_()
        for _ in range(120):
            if 'ionic' in held:
                break
            p.wait_for_timeout(100)
        assert 'ionic' in held, 'expected the Ionic module request'
        expect(p.locator(STARTUP)).to_be_visible()
        expect(legacy).not_to_be_visible()
        held.pop('ionic').continue_()
        shell = p.locator(SHELL)
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=25000)
        expect(p.locator(STARTUP)).not_to_be_visible(timeout=25000)
        expect(legacy).not_to_be_visible()
        expect(shell.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
        # Fresh players must finish the real welcome before touching the tabs.
        welcome = p.locator('#qualityOnboarding')
        start = welcome.get_by_role('button', name='Start building', exact=True)
        expect(start).to_be_visible(timeout=25000)
        start.tap()
        expect(welcome).not_to_be_visible()
        wait_for_held_renderer(p,renderer,'First mobile visit')
        renderer.pop().continue_()
        print('Mobile startup 390x650: first-run welcome accepted real touch: OK', flush=True)
        editor = shell.locator('#editor')
        draft = 'def two_sum(nums, target):\n    # My mobile draft\n    pass'
        editor.fill(draft)
        editor.blur()
        tap_tab(shell, 'Learn', 'learning')
        expect(shell).to_have_attribute('data-view', 'learning')
        tap_tab(shell, 'City', 'city')
        expect(shell).to_have_attribute('data-view', 'city')
        expect(shell.locator('#phaserCityHost canvas')).to_be_visible(timeout=25000)
        tap_tab(shell, 'Code', 'challenge')
        expect(editor).to_have_value(draft)
        p.unroute(startup_requests, pause)
        p.reload(wait_until='commit')
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=25000)
        expect(p.locator(STARTUP)).not_to_be_visible(timeout=25000)
        expect(editor).to_have_value(draft)
        expect(welcome).not_to_be_visible()
        if output:
            p.screenshot(path=str(output / 'mobile-startup-ready.png'), timeout=12000)
        print('Mobile startup 390x650: no legacy flash during held game/Ionic loads; live Code, Learn, City map and saved editor draft: OK', flush=True)

def short_welcome(browser, url, output, width, height, keyboard=False):
    with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=True,
                             has_touch=True, service_workers='block', reduced_motion='reduce') as context:
        p = context.new_page()
        renderer = []
        p.route(PHASER, lambda route: renderer.append(route), times=1)
        p.goto(code_entry(url), wait_until='commit')
        shell = p.locator(SHELL)
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=35000)
        expect(p.locator(STARTUP)).not_to_be_visible(timeout=35000)
        expect(p.locator(LEGACY)).not_to_be_visible()
        welcome = p.locator('#qualityOnboarding')
        start = welcome.get_by_role('button', name='Start building', exact=True)
        expect(start).to_be_visible(timeout=15000)
        p.wait_for_function('document.fonts.status === "loaded"')
        wait_for_held_renderer(p,renderer,'Short welcome before City loads')
        hit = start.evaluate('''button => {
          const r = button.getBoundingClientRect(), v = visualViewport;
          return {inside: r.height >= 44 && r.top >= v.offsetTop &&
                    r.bottom <= v.offsetTop + v.height && r.left >= v.offsetLeft &&
                    r.right <= v.offsetLeft + v.width,
                  owned: button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
                  x: r.x+r.width/2, y: r.y+r.height/2, top: r.top, bottom: r.bottom};
        }''')
        assert hit['inside'] and hit['owned'], f'Start building is not directly touchable: {width}x{height} {hit}'
        if output:
            # The Phaser request is deliberately held. Playwright screenshot's
            # additional internal font-ready wait can stall on this incomplete
            # navigation despite the visible welcome and document.fonts.status
            # having passed. Capture the already-rendered surface as slow_launch
            # does, retaining the font check, exact hit check and real screenshot.
            p.wait_for_function('document.fonts.status === "loaded"')
            assert len(renderer) == 1, 'City renderer must still be held for the welcome evidence'
            cdp = context.new_cdp_session(p)
            try:
                shot = cdp.send('Page.captureScreenshot', {'format': 'png'})
            finally:
                cdp.detach()
            png = base64.b64decode(shot['data'])
            assert png[:8] == b'\x89PNG\r\n\x1a\n' and len(png) > 1000
            assert (int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')) == (width, height)
            (output / f'mobile-welcome-{width}x{height}.png').write_bytes(png)
            print(f'Short mobile welcome {width}x{height}: actual screenshot before held City loads: OK', flush=True)
        if keyboard:
            start.focus()
            expect(start).to_be_focused()
            p.keyboard.press('Enter')
        else:
            p.touchscreen.tap(hit['x'], hit['y'])
        expect(welcome).not_to_be_visible()
        assert len(renderer) == 1, 'welcome must finish before City loads'
        expect(shell).to_have_attribute('data-view', 'challenge')
        expect(p.locator(LEGACY)).not_to_be_visible()
        editor = shell.locator('#editor')
        draft = 'def two_sum(nums, target):\n    # Short welcome draft\n    pass'
        editor.fill(draft)
        editor.blur()
        tap_tab(shell, 'Learn', 'learning')
        expect(shell).to_have_attribute('data-view', 'learning')
        tap_tab(shell, 'Code', 'challenge')
        expect(editor).to_have_value(draft)
        renderer.pop().continue_()
        p.reload(wait_until='commit')
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=35000)
        expect(editor).to_have_value(draft)
        expect(welcome).not_to_be_visible()
        expect(p.locator(LEGACY)).not_to_be_visible()
        print(f'Short mobile welcome {width}x{height}: actual {"keyboard" if keyboard else "touch"} before City loads, Code draft and reload: OK', flush=True)


def assert_city_footer(page):
    page.wait_for_function("""() => {
      const panel=document.querySelector('.r4-start-panel[data-first-supplies-step]'),
        footer=document.querySelector('#codeopolisIonicShell > ion-footer'),
        tabs=[...document.querySelectorAll('#codeopolisIonicTabs > ion-tab-button')];
      if(!panel||!footer||tabs.length!==6)return false;
      const r=panel.getBoundingClientRect(),f=footer.getBoundingClientRect();
      const hit=el=>{const q=el?.getBoundingClientRect();
        return q?.width>=38&&q.height>=38&&q.top>=0&&q.bottom<=innerHeight+1&&
          el.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2));};
      return r.width>0&&r.height>0&&r.bottom<=f.top-4&&
        tabs.map(t=>t.dataset.tab||'more').join(',')==='city,challenge,learning,mock,stats,more'&&
        tabs[0].selected&&tabs.every(hit)&&hit(panel.querySelector('[data-r4-earn]'));
    }""", timeout=12000)


def header_shortcut(page, shell, dest):
    control=shell.locator('[data-codeopolis-home]')
    label='City' if dest=='city' else 'Code'
    icon='home-outline' if dest=='city' else 'code-slash-outline'
    expect(control).to_have_attribute('data-destination',dest)
    expect(control.locator('.codeopolis-home-label')).to_have_text(label)
    expect(control.locator('ion-icon')).to_have_attribute('name',icon)
    accessible_name='Return to city' if dest=='city' else 'Return to coding challenge'
    expect(control).to_have_attribute('aria-label',accessible_name)
    expect(shell.get_by_role('button',name=accessible_name,exact=True)).to_be_visible()
    assert control.evaluate("el=>el.tagName==='BUTTON'"),'actual button owns the accessible name'
    expect(control).to_be_visible()
    hit=control.evaluate("""el=>{
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,w:r.width,h:r.height,owned:el.contains(document.elementFromPoint(x,y)),
        inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};
    }""")
    assert hit['w']>=44 and hit['h']>=44 and hit['owned'] and hit['inside'],hit
    page.touchscreen.tap(hit['x'],hit['y'])
    expect(shell).to_have_attribute('data-view',dest)

def assert_world_label_layer(page, shell, tap_venue=False):
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),layer=s?.systemVenueLayer;
      if(!layer?.active||!layer.visible||!s.children.exists(layer)||!s.p6CityMarker?.active||s.systemVenueAnchors?.size!==5)return false;
      const terrainMax=s.iso.depth(s.snapshot.width-1,s.snapshot.height-1,99);
      return layer.depth>terrainMax&&s.p6CityMarker.depth>terrainMax&&
        !s.p6CityAura&&layer.list.filter(o=>o.type==='Text'&&o.visible&&!o.input?.enabled).length===5;
    }""",timeout=15000)
    geometry=page.evaluate("""()=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),w=C.game.world,cam=s.cameras.main,canvas=s.game.canvas,r=canvas.getBoundingClientRect();
      const labels=[...s.systemVenueAnchors.values()].map(a=>{const p=s.toWorld(a.x,a.y),b=a.label.getBounds(),t=w.tile(a.x,a.y);
        return {id:a.id,x:a.x,y:a.y,inside:w.inside(a.x,a.y),outside:a.outside,clear:!t?.road&&!t?.buildingId&&!t?.occupiedBy,
          exact:a.label.x===p.x&&a.label.y===p.y,box:{x:b.x,y:b.y,width:b.width,height:b.height},alpha:a.label.alpha,tween:s.tweens.isTweening(a.label),
          font:parseFloat(a.label.style.fontSize)*a.label.scaleX*cam.zoom*r.width/cam.width};});
      return {labels,layerSize:s.systemVenueLayer.list.length,sceneOwned:s.children.exists(s.systemVenueLayer)};}""")
    assert len(geometry['labels'])==geometry['layerSize']==5 and geometry['sceneOwned'],geometry
    for label in geometry['labels']:
        assert label['exact'] and label['inside']!=label['outside'] and label['clear'] and label['alpha']==1 and not label['tween'],geometry
        assert 11<=label['font']<=15,geometry
    for i,label in enumerate(geometry['labels']):
        a=label['box']
        for other in geometry['labels'][i+1:]:
            b=other['box']
            assert a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or a['y']+a['height']<=b['y'] or b['y']+b['height']<=a['y'],geometry
    print(f"Actual {page.viewport_size} five foreground wayfinding signs: exact ISO empty-tile anchors, 11–15px text, nonoverlap, static/no input",geometry,flush=True)
    if not tap_venue:return
    # Invert the real DOM-to-camera input mapping and select a visible
    # visible venue label, not an overlapping HUD. A normal map tap must remain a map tap.
    point=page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),canvas=s.game.canvas,
        r=canvas.getBoundingClientRect(),cam=s.cameras.main,scale=s.scale;
      const map=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
      const origin=map(r.left,r.top),right=map(r.right,r.top),down=map(r.left,r.bottom);
      const ax=right.x-origin.x,ay=right.y-origin.y,bx=down.x-origin.x,by=down.y-origin.y,det=ax*by-bx*ay;
      if(!det)return false;
      for(const t of s.systemVenueLayer.list){
        if(t.type!=='Text')continue;
        const view=t.text.includes('Interview Academy')?'mock':t.text.includes('Great Works Monument')?'stats':null;
        if(!view)continue;
        const dx=t.x-origin.x,dy=t.y-origin.y,x=Math.round(r.left+(dx*by-dy*bx)/det*r.width),y=Math.round(r.top+(ax*dy-ay*dx)/det*r.height);
        if(x<r.left+8||x>r.right-8||y<r.top+8||y>r.bottom-8||document.elementFromPoint(x,y)!==canvas)continue;
        const q=s.fromWorld(map(x,y).x,map(x,y).y),w=s.world,tile=w.tile(q.x,q.y);
        if(!w.inside(q.x,q.y)||tile?.buildingId||tile?.occupiedBy||tile?.road)continue;
        return {x,y,view,label:t.text,tile:{x:q.x,y:q.y}};
      }
      return false;
    }""",timeout=10000).json_value()
    # The isometric sign now lies on genuine empty ground. A tap selects
    # it like any map tile but must not prematurely open locked Build and
    # hide the first supply job. Keep the actual starter/ledger boundary.
    ledger="""()=>{const C=Codeopolis,s=C.game.state,w=C.game.world,c=C.phaserCity.roads.scene.cameras.main;
      return {stage:s.r4Construction.stage,pending:!!s.r4Construction.pendingMission,supplies:!!s.r4Construction.starterSuppliesIssued,
        current:s.current,attempts:structuredClone(s.attempts||{}),solved:[...s.solved],history:s.history.length,xp:s.xp,solves:s.codingRewards?.solves||0,
        resources:C.ConceptResources.balances(s),buildings:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt]),
        roads:w.roadTiles(),camera:[c.scrollX,c.scrollY,c.zoom]};}"""
    before=page.evaluate(ledger)
    assert before['stage']=='earn' and not before['pending'] and not before['supplies'] and not before['buildings'],before
    page.evaluate("""()=>{window.__wayfindingSpend=[];const C=Codeopolis;
      for(const kind of ['learning:resources-spent','economy:spent','coding:rewarded'])C.events.on(kind,e=>window.__wayfindingSpend.push(kind));}""")
    def starter_action():
        expect(page.locator('#p1BuildingCatalog')).to_be_hidden()
        expect(page.locator('#p1BuildingManager')).to_be_hidden()
        earn=page.get_by_role('button',name='Earn supplies for your first building',exact=True)
        expect(earn).to_have_count(1)
        expect(earn).to_be_visible(timeout=10000)
        result=earn.evaluate("""b=>{const r=b.getBoundingClientRect();return {height:r.height,
          owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)))),
          inside:r.top>=0&&r.bottom<=innerHeight};}""")
        assert result['height']>=44 and result['owned'] and result['inside'],result
        observed=page.evaluate(ledger)
        assert observed==before,('Map sign or explicit tab navigation changed first-run resources, camera or progress',before,observed)
        assert page.evaluate('()=>window.__wayfindingSpend')==[]
        assert_city_footer(page)
    page.touchscreen.tap(point['x'],point['y'])
    expect(shell).to_have_attribute('data-view','city')
    expect(page.locator('#codeopolisIonicMore')).not_to_be_visible()
    page.wait_for_function("p=>{const w=Codeopolis.game.world;return w.world.selected?.x===p.x&&w.world.selected?.y===p.y}",arg=point['tile'])
    starter_action()
    # The dedicated navigation tab remains the explicit way to leave City.
    tap_tab(shell,'Interview' if point['view']=='mock' else 'Progress',point['view'])
    expect(shell).to_have_attribute('data-view',point['view'],timeout=15000)
    tap_tab(shell,'City','city')
    expect(shell).to_have_attribute('data-view','city')
    starter_action()
    print(f"Readable venue foreground: actual {point['label']} selected exact empty tile {point['tile']}; no locked Build/ledger edit, starter CTA stays reachable after actual explicit tab and City return: OK",flush=True)


def assert_supplies_guide(page, earned=False, keyboard=False):
    """Actual map controls, wallet/mission untouched, no extra solve or payout."""
    shell=page.locator('#codeopolisIonicShell')
    expect(shell).to_have_attribute('data-view','city')
    open_button=page.get_by_role('button',name='Supplies',exact=True)
    panel=page.locator('#p2SuppliesPanel')
    close=panel.get_by_role('button',name='Close',exact=True)
    manager=page.locator('#p1BuildingManager')
    if manager.is_visible():
        manager.get_by_role('button',name='Close',exact=True).tap(timeout=12000)
        expect(manager).not_to_be_visible()
    more=page.locator('.hud-dock-more')
    def reveal_supplies():
        if not open_button.is_visible():
            expect(more).to_be_visible(timeout=15000)
            more.tap()
            expect(more).to_have_attribute('aria-expanded','true')
        expect(open_button).to_be_visible(timeout=15000)
        open_button.scroll_into_view_if_needed()
    observe="""()=>({wallet:structuredClone(state.learningResources?.balances||{}),
       capacity:structuredClone(state.learningResources?.capacity||{}),
       current:state.current,draft:state.attempts?.[state.current],solved:state.solved.slice(),
       grant:state.codingRewards?.solves||0,active:state.interviewCityCampaign?.active?.challengeId??null,
       plots:Codeopolis.game.world.placedBuildings().map(b=>[b.x,b.y,b.tile?.buildingId||b.id]),
       selected:structuredClone(Codeopolis.game.world.world.selected)})"""
    before=page.evaluate(observe)
    if earned:assert before['solved'] and any(before['wallet'].values()),before
    if earned and page.viewport_size['width']<900:
        # Actual map-first compact wallet: at 320px one named resource is
        # visible; 390px also fits the secondary. No horizontal scroll,
        # no guessed coins or earned balance, and a real 44px guide action.
        quick=page.locator('#p2ResourceHud .p2-compact-open')
        expect(quick).to_be_visible(timeout=15000)
        inspect_wallet='''()=>{
          const h=document.querySelector('#p2ResourceHud'),compact=h.querySelector('.p2-resource-compact'),quick=compact.querySelector('button'),r=h.getBoundingClientRect(),
            cells=[...compact.querySelectorAll('[data-compact-supply]')].filter(n=>n.getClientRects().length);
          const state=Codeopolis.game.state,w=state.learningResources,ids=Object.keys(Codeopolis.ConceptResources.RESOURCE_DEFS),defs=Codeopolis.ConceptResources.RESOURCE_DEFS;
          const recent=w.history.slice().reverse().find(x=>ids.includes(x.id)&&x.amount>0);
          const first=recent?.id||ids.find(x=>w.balances[x]>0)||ids[0],second=ids.find(x=>x!==first&&w.balances[x]>0)||ids.find(x=>x!==first);
          const expected=[first,second].slice(0,innerWidth<370?1:2).map(id=>({id,name:defs[id].name,balance:Math.floor(w.balances[id])}));
          const actual=cells.map(n=>({id:n.dataset.compactResource,name:n.querySelector('span').textContent,balance:Number(n.querySelector('strong').textContent)}));
          const num=compact.querySelector('[data-compact-coins]'),q=quick.getBoundingClientRect();
          const owner=[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>quick.contains(document.elementFromPoint(q.x+q.width*x,q.y+q.height*y))));
          const all=[num,...cells.flatMap(c=>[c.querySelector('span'),c.querySelector('strong')])];
          return {coins:Number(num.textContent),expectedCoins:Math.floor(state.money),actual,expected,
            visible:all.every(n=>{const a=n.getBoundingClientRect();return a.width>0&&a.height>0&&a.left>=r.left&&a.right<=r.right&&a.top>=r.top&&a.bottom<=r.bottom&&n.scrollWidth<=n.clientWidth+1}),
            font:all.every(n=>parseFloat(getComputedStyle(n).fontSize)>=12),noScroll:h.scrollWidth<=h.clientWidth+1,
            button:{x:q.x+q.width/2,y:q.y+q.height/2,w:q.width,h:q.height,owner}};
        }'''
        page.wait_for_function('''()=>Number(document.querySelector('[data-compact-coins]')?.textContent)===Math.floor(Codeopolis.game.state.money)''',timeout=6000)
        proof=page.evaluate(inspect_wallet)
        assert proof['coins']==proof['expectedCoins'] and proof['actual']==proof['expected'] and proof['visible'] and proof['font'] and proof['noScroll'],proof
        assert proof['button']['owner'] and min(proof['button']['w'],proof['button']['h'])>=44,proof
        # Same model read must not destroy an interactive button or its text
        # nodes. This is the actual live renderer, not a stubbed balance.
        assert page.evaluate('''()=>{
          const u=Codeopolis.phaserCity.resources,el=u.compact,b=el.querySelector('button'),n=el.querySelector('[data-compact-coins]').firstChild;
          const monitor=new MutationObserver(()=>{});monitor.observe(el,{subtree:true,childList:true,characterData:true,attributes:true});
          u.syncWallet();u.syncWallet();const changes=monitor.takeRecords();monitor.disconnect();
          return b===el.querySelector('button')&&n===el.querySelector('[data-compact-coins]').firstChild&&changes.length===0;
        }'''),'Unchanged compact wallet must retain nodes with zero DOM writes'
        page.evaluate('''()=>{window.__walletTouch=null;document.addEventListener('pointerdown',e=>{
          if(e.target.closest('.p2-compact-open'))window.__walletTouch={trusted:e.isTrusted,type:e.pointerType};
        },{once:true,capture:true})}''')
        page.touchscreen.tap(proof['button']['x'],proof['button']['y'])
        assert page.evaluate('()=>window.__walletTouch')=={'trusted':True,'type':'touch'}
        expect(panel).to_be_visible();expect(close).to_be_focused()
        assert page.evaluate('''()=>document.querySelector('[data-supplies-coins]').textContent===Math.floor(Codeopolis.game.state.money)+' Coins' ''')
        expect(panel.locator('[data-supply-row]')).to_have_count(6)
        target=close.evaluate('''b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height,owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}''')
        assert target['owned'] and min(target['w'],target['h'])>=44,target
        close.tap();expect(panel).to_be_hidden();expect(quick).to_be_focused()
        assert page.evaluate(observe)==before,'The direct map wallet must not change earned supplies, current job or plot'
        print('Actual earned city compact wallet, true named stock/Coins and stable no-scroll direct guide',page.viewport_size,proof,flush=True)
    hit="""b=>{const r=b.getBoundingClientRect(),owner=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {width:r.width,height:r.height,owned:b.contains(owner),owner:owner?.outerHTML.slice(0,220),rect:r.toJSON()}}"""
    reveal_supplies()
    target=open_button.evaluate(hit);assert target['width']>=44 and target['height']>=44 and target['owned'],target
    if keyboard:open_button.focus();page.keyboard.press('Enter')
    else:open_button.tap()
    expect(panel).to_be_visible()
    expect(close).to_be_focused()
    expect(panel).to_contain_text('Research points')
    expect(panel.locator('[data-supplies-coins]')).to_contain_text('Coins')
    expect(panel).to_contain_text('separate from spendable Research supplies')
    expect(panel).to_contain_text('Different eligible jobs')
    rows=panel.locator('[data-supply-row]')
    expect(rows).to_have_count(6)
    actual=rows.evaluate_all("""els=>Object.fromEntries(els.map(row=>[row.dataset.supplyRow,
      [Number(row.querySelector('[data-supply-balance]').dataset.supplyBalance),Number(row.querySelector('[data-supply-capacity]').dataset.supplyCapacity)]]))""")
    assert actual=={k:[before['wallet'][k],before['capacity'][k]] for k in before['wallet']},(actual,before)
    rows.last.scroll_into_view_if_needed()
    expect(rows.last.get_by_role('heading',name=re.compile('Stability'))).to_be_in_viewport()
    assert panel.evaluate("""el=>{const r=el.getBoundingClientRect(),foot=document.querySelector('#codeopolisIonicShell > ion-footer').getBoundingClientRect();return r.top>=0&&r.bottom<=foot.top+1&&r.left>=0&&r.right<=innerWidth&&el.scrollWidth<=el.clientWidth}"""),'guide must stay inside real map'
    target=close.evaluate(hit);assert target['height']>=44 and target['owned'],target
    if keyboard:page.keyboard.press('Escape')
    else:close.tap()
    expect(panel).to_be_hidden()
    expect(open_button).to_be_focused()
    assert page.evaluate(observe)==before,'opening/closing Supplies cannot change wallet/draft/plots'
    if earned and panel.locator('[data-supplies-jobs]').count():
        reveal_supplies()
        open_button.tap()
        action=panel.get_by_role('button',name='Find City jobs',exact=True)
        expect(action).to_be_visible()
        target=action.evaluate(hit);assert target['height']>=44 and target['owned'],target
        action.tap()
        real=page.locator('.r13-campaign-panel.show')
        expect(real).to_be_visible()
        expect(panel).to_be_hidden()
        assert page.evaluate(observe)==before,'view jobs only, do not automatically start one'
        real.locator('[data-close]').tap()
        expect(real).not_to_be_visible()
    if more.is_visible() and more.get_attribute('aria-expanded')=='true':more.tap()
    print(f'City supplies guide {page.viewport_size}: six actual balances/capacities, separate points, real {"keyboard" if keyboard else "touch"}, no reward or changed draft/plot: OK',flush=True)


def city_preview(browser, url, width, height, keyboard=False, delay_bootstrap=False, default_home=False):
    with browser.new_context(viewport={'width':width,'height':height}, is_mobile=True,
                             has_touch=True, service_workers='block', reduced_motion='reduce') as context:
        p=context.new_page()
        preview=url if default_home else url+('&' if '?' in url else '?')+'source=preview&start=city'
        # A fast renderer may retire the old welcome. Hold it as in the other
        # startup tests to prove the opt-in view even on a truly cold visit.
        renderer=[]
        p.route(PHASER,lambda route:renderer.append(route),times=1)
        upstream=[]
        if delay_bootstrap:
            p.route(re.compile(r'/planning-overlay-ui\.js(?:\?.*)?$'),lambda route:upstream.append(route),times=1)
        p.goto(preview,wait_until='commit')
        shell=p.locator(SHELL)
        expect(shell).to_have_attribute('data-view','city',timeout=28000)
        expect(p.locator(STARTUP)).not_to_be_visible(timeout=25000)
        expect(p.locator(LEGACY)).not_to_be_visible()
        welcome=p.locator('#qualityOnboarding')
        start=welcome.get_by_role('button',name='Start building',exact=True)
        expect(start).to_be_visible(timeout=18000)
        if keyboard:
            start.focus()
            p.keyboard.press('Enter')
        else:
            start.tap()
        expect(welcome).not_to_be_visible()
        expect(shell).to_have_attribute('data-view','city')
        if delay_bootstrap:
            for _ in range(100):
                if upstream:break
                p.wait_for_timeout(100)
            assert len(upstream)==1 and not renderer, 'Actual upstream dependency must be held before Phaser request'
            upstream.pop().continue_()
        wait_for_held_renderer(p,renderer,'Opt-in City preview')
        if delay_bootstrap:print('Delayed upstream dependency: actual Phaser intercept arrived after welcome; still held',flush=True)
        loading=shell.locator('[data-city-preview-loading]')
        expect(loading, 'City preview should explain why the map is not visible yet').to_be_visible()
        expect(loading.get_by_role('status')).to_have_text('Loading your city map…')
        expect(loading.get_by_role('status')).to_be_in_viewport()
        assert not shell.locator('#phaserCityHost canvas').count()
        renderer.pop().continue_()
        earn=p.get_by_role('button',name='Earn supplies for your first building',exact=True)
        expect(earn).to_be_visible(timeout=25000)
        expect(loading).not_to_be_visible()
        art=p.locator('.r4-start-panel .r4-goal-art')
        expect(art).to_be_visible(timeout=10000)
        frames=art.locator('canvas[data-goal-frame]')
        expect(frames).to_have_count(2)
        assert frames.evaluate_all("""(canvases) => {
          const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          return canvases.every((canvas,i)=>{
            const key=['bld-house-1','bld-park-1'][i],frame=scene.textures.getFrame('city',key);
            const ref=document.createElement('canvas');ref.width=frame.cutWidth;ref.height=frame.cutHeight;
            const ctx=ref.getContext('2d');ctx.drawImage(frame.source.image,frame.cutX,frame.cutY,ref.width,ref.height,0,0,ref.width,ref.height);
            const pixels=ctx.getImageData(0,0,ref.width,ref.height).data;
            const actual=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
            return canvas.dataset.goalFrame===key&&canvas.width===ref.width&&canvas.height===ref.height&&pixels.every((v,j)=>v===actual[j]);
          });
        }"""), 'first goal must use real distinct Tier I atlas pixels'
        assert art.evaluate("""el=>{const r=el.getBoundingClientRect(),panel=el.closest('.r4-start-panel'),b=panel.querySelector('[data-r4-earn]').getBoundingClientRect(),p=panel.getBoundingClientRect();
          return el.getAttribute('aria-hidden')==='true'&&getComputedStyle(el).pointerEvents==='none'&&r.width>=60&&r.height>=30&&r.top>=p.top&&r.right<=p.right&&r.bottom<=b.top&&p.left>=0&&p.right<=innerWidth&&r.bottom<=innerHeight&&panel.scrollWidth<=panel.clientWidth;}
        """), 'Decorative preview must not push or intercept the first real action'
        p.wait_for_function("""() => {
          const b=[...document.querySelectorAll('button')].find(b=>b.textContent==='Earn supplies for your first building');
          const r=b?.getBoundingClientRect();
          return r?.height>=44 && r.top>=0 && r.bottom<=innerHeight &&
            b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }""")
        assert_city_footer(p)
        if default_home:
            assert_world_label_layer(p,shell,tap_venue=height>=800)
        if height<=500:
            # Preserve the intentional first-run empty-map presentation:
            # Supplies becomes reachable after a real placed building, not
            # another competing pre-solve action on the tiny map.
            expect(p.get_by_role('button',name='Supplies',exact=True)).not_to_be_visible()
            expect(p.locator('#p2SuppliesPanel')).not_to_be_visible()
            assert_city_footer(p)
        if keyboard:
            earn.focus()
            p.keyboard.press('Enter')
        else:
            earn.tap()
        expect(shell).to_have_attribute('data-view','challenge')
        editor=shell.locator('#editor')
        draft='def two_sum(nums, target):\n    # From City preview\n    pass'
        editor.fill(draft)
        editor.blur()
        if default_home and not keyboard and height<=500:
            progress=lambda:p.evaluate("()=>({solved:state.solved.slice(),history:state.history.length,judged:state.codingRewards?.solves||0})")
            before=progress()
            header_shortcut(p,shell,'city')
            expect(shell.locator('#phaserCityHost canvas')).to_be_visible(timeout=30000)
            assert_city_footer(p)
            header_shortcut(p,shell,'challenge')
            expect(editor).to_have_value(draft)
            tap_tab(shell,'Learn','learning')
            expect(shell).to_have_attribute('data-view','learning')
            header_shortcut(p,shell,'city')
            assert_city_footer(p)
            header_shortcut(p,shell,'challenge')
            expect(editor).to_have_value(draft)
            assert progress()==before
            print(f'Map-first header {width}x{height}: actual City/Code and Learn→City touch, draft and zero new judged progress: OK',flush=True)
        assert 'start=city' not in p.url
        if not default_home:assert 'source=preview' in p.url
        p.reload(wait_until='commit')
        expect(shell).to_have_attribute('data-view','challenge',timeout=30000)
        expect(editor).to_have_value(draft)
        expect(welcome).not_to_be_visible()
        expect(p.locator(LEGACY)).not_to_be_visible()
        if default_home and not keyboard and height<=500:
            expect(shell.locator('[data-codeopolis-home]')).to_have_attribute('data-destination','city')
            expect(shell.locator('[data-codeopolis-home] .codeopolis-home-label')).to_have_text('City')
        if not keyboard:
            code_url=(url+('&' if '?' in url else '?')+'start=code') if default_home else preview+'&start=code'
            p.goto(code_url,wait_until='commit')
            expect(shell).to_have_attribute('data-view','challenge',timeout=25000)
            expect(editor).to_have_value(draft)
            expect(loading).not_to_be_visible()
            if default_home:
                # The explicit Code link selects Code, not a permanent forced
                # tab. Deliberately selecting City must win on the next load.
                tap_tab(shell,'City','city')
                expect(shell).to_have_attribute('data-view','city')
                assert 'start=code' not in p.url
                p.reload(wait_until='commit')
                expect(shell).to_have_attribute('data-view','city',timeout=30000)
                expect(shell.locator('#phaserCityHost canvas')).to_be_visible(timeout=30000)
                expect(art).to_be_visible(timeout=16000)
                expect(frames).to_have_count(2)
                assert_city_footer(p)
                tap_tab(shell,'Code','challenge')
                expect(editor).to_have_value(draft)
        mode='Default City home' if default_home else 'Opt-in City preview'
        print(f'{mode} {width}x{height}: first map action, {"keyboard" if keyboard else "touch"}, normal Code and draft after reload: OK',flush=True)


def city_preview_failed_renderer(browser, url, default_home=False):
    with browser.new_context(viewport={'width':390,'height':500}, is_mobile=True,
                             has_touch=True, service_workers='block') as context:
        p=context.new_page()
        preview=url if default_home else url+('&' if '?' in url else '?')+'start=city'
        renderer=[]
        p.route(PHASER,lambda route:renderer.append(route),times=1)
        p.goto(preview,wait_until='commit')
        shell=p.locator(SHELL)
        expect(shell).to_have_attribute('data-view','city',timeout=28000)
        p.locator('#qualityOnboarding').get_by_role('button',name='Start building',exact=True).tap(timeout=25000)
        card=shell.locator('[data-city-preview-loading]')
        expect(card.get_by_role('status')).to_have_text('Loading your city map…')
        wait_for_held_renderer(p,renderer,'City renderer failure preview')
        retry_errors=[]
        def fail_retry(route):
            retry_errors.append(route.request.url)
            route.abort()
        p.route(PHASER,fail_retry,times=1)
        renderer.pop().abort()
        expect(card.get_by_role('status')).to_have_text('City couldn’t open.',timeout=25000)
        reload_button=card.get_by_role('button',name='Reload City',exact=True)
        expect(reload_button).to_be_in_viewport()
        assert len(retry_errors)==1, 'Both renderer attempts must fail before Reload City'
        p.unroute(PHASER,fail_retry)
        reload_button.tap()
        expect(p.get_by_role('button',name='Earn supplies for your first building',exact=True)).to_be_visible(timeout=30000)
        expect(card).not_to_be_visible()
        mode='Default City home' if default_home else 'Opt-in City'
        print(f'{mode} loading 390x500: renderer failure offers Reload City; reload reaches live supplies action: OK',flush=True)


def delayed_scene_atlas(browser,url):
    """Delay the genuine map atlas beyond the old five-second scene deadline."""
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,
                             has_touch=True,service_workers='block',reduced_motion='reduce') as context:
        p=context.new_page()
        held=[]
        renderer=[]
        # Use the same proven first-run welcome lifecycle as city_preview.
        # Fast renderer initialization may retire the welcome before a tap.
        # Hold Phaser itself until real onboarding is accepted; *then* hold
        # the map atlas during actual scene preload for the timing assertion.
        p.route(PHASER,lambda route:renderer.append(route),times=1)
        p.route(re.compile(r'/assets/city\.png(?:\?.*)?$'),lambda route:held.append(route),times=1)
        p.goto(url,wait_until='commit')
        shell=p.locator(SHELL)
        expect(shell).to_have_attribute('data-view','city',timeout=28000)
        p.locator('#qualityOnboarding').get_by_role('button',name='Start building',exact=True).tap(timeout=25000)
        card=shell.locator('[data-city-preview-loading]')
        expect(card.get_by_role('status')).to_have_text('Loading your city map…')
        wait_for_held_renderer(p,renderer,'Slow City atlas after actual welcome')
        renderer.pop().continue_()
        # The atlas is requested by Phaser's actual preload, not a script
        # before scene creation. Hold this one response for longer than the
        # historical 5000ms scene budget; never replace or synthesize art.
        for _ in range(150):
            if held:break
            p.wait_for_timeout(100)
        assert len(held)==1,'expected real City atlas preload request'
        p.wait_for_timeout(6500)
        expect(card.get_by_role('status')).to_have_text('Loading your city map…')
        expect(p.locator('#phaserCityHost')).to_have_count(1)
        expect(p.locator(LEGACY)).not_to_be_visible()
        assert p.evaluate("""()=>!Codeopolis.phaserCity &&
          !Codeopolis.R1ProductionAudit?.runtime?.fallbackReason""")
        held.pop().continue_()
        expect(shell.locator('#phaserCityHost canvas')).to_be_visible(timeout=25000)
        earn=p.get_by_role('button',name='Earn supplies for your first building',exact=True)
        expect(earn).to_be_visible(timeout=25000)
        expect(card).not_to_be_visible()
        expect(p.locator('#phaserCityHost')).to_have_count(1)
        assert p.evaluate("""()=>!!Codeopolis.phaserCity?.game && !Codeopolis.R1ProductionAudit?.runtime?.fallbackReason""")
        earn.scroll_into_view_if_needed()
        assert earn.evaluate("""el=>{const r=el.getBoundingClientRect();return r.height>=44&&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
        earn.tap()
        expect(shell).to_have_attribute('data-view','challenge')
        expect(shell.get_by_role('heading',name='Two Sum',exact=True)).to_be_visible()
        editor=shell.locator('#editor')
        draft='def two_sum(nums, target):\n    # after slow map\n    pass'
        editor.fill(draft);editor.blur()
        tap_tab(shell,'City','city')
        expect(shell.locator('#phaserCityHost canvas')).to_be_visible()
        assert p.locator('#phaserCityHost').count()==1
        tap_tab(shell,'Code','challenge')
        expect(editor).to_have_value(draft)
        p.reload(wait_until='commit')
        expect(shell).to_have_attribute('data-view','challenge',timeout=30000)
        expect(editor).to_have_value(draft)
        expect(p.locator('#qualityOnboarding')).not_to_be_visible()
        expect(p.locator(LEGACY)).not_to_be_visible()
        print('Slow real City atlas >5s: single host, no legacy/fallback, first job touch and cold draft intact: OK',flush=True)


def assert_transient_renderer_ready(page, timeout=25000):
    # Phaser inserts its canvas while pendingRenderer is still loading.
    # Wait for actual publication, not a visible canvas or arbitrary sleep.
    snapshot = """()=>({
      game: !!window.Codeopolis?.phaserCity?.game,
      fallback: window.Codeopolis?.R1ProductionAudit?.runtime?.fallbackReason || null,
      modules: document.querySelectorAll('script[type="module"][data-codeopolis-ionic]').length,
      hosts: document.querySelectorAll('#phaserCityHost').length
    })"""
    initial=page.evaluate(snapshot)
    assert initial['fallback'] is None and initial['modules']==1 and initial['hosts']==1,(
        f'Renderer entry invariants failed before publication; initial={initial}')
    try:
        page.wait_for_function("""()=>!!window.Codeopolis?.phaserCity?.game ||
          !!window.Codeopolis?.R1ProductionAudit?.runtime?.fallbackReason""",timeout=timeout)
    except PlaywrightTimeoutError as error:
        raise AssertionError(f'Renderer publication timed out; initial={initial}, final={page.evaluate(snapshot)}') from error
    ready=page.evaluate(snapshot)
    assert ready=={'game':True,'fallback':None,'modules':1,'hosts':1},(
        f'Renderer readiness invariants failed; initial={initial}, final={ready}')
    print(f'Renderer publication: initial={initial}, final={ready}',flush=True)


def renderer_readiness_regression(browser):
    # Isolate the acceptance assertion, not a replacement for the genuine
    # startup route: the browser publishes a canvas before the game handle.
    with browser.new_context() as context:
        page=context.new_page()
        page.set_content('<div id="phaserCityHost"><canvas></canvas></div>'
                         '<script type="module" data-codeopolis-ionic></script>')
        page.evaluate("""()=>{window.Codeopolis={R1ProductionAudit:{runtime:{}}};
          setTimeout(()=>{Codeopolis.phaserCity={game:{}}},1000)}""")
        assert page.locator('#phaserCityHost canvas').count()==1
        assert not page.evaluate('()=>!!Codeopolis.phaserCity?.game')
        assert_transient_renderer_ready(page,timeout=3000)
        assert page.evaluate('()=>!!Codeopolis.phaserCity?.game')
        for bad in ('fallback','duplicate','missing'):
            page.set_content('<div id="phaserCityHost"><canvas></canvas></div>'
                             '<script type="module" data-codeopolis-ionic></script>')
            page.evaluate("""bad=>{window.Codeopolis={R1ProductionAudit:{runtime:{}},phaserCity:{game:{}}};
              if(bad==='fallback')Codeopolis.R1ProductionAudit.runtime.fallbackReason='test failure';
              if(bad==='duplicate'){const s=document.createElement('script');s.type='module';s.dataset.codeopolisIonic='true';document.head.append(s)}
              if(bad==='missing')delete Codeopolis.phaserCity}""",bad)
            try:
                assert_transient_renderer_ready(page,timeout=100)
            except AssertionError:
                pass
            else:
                raise AssertionError('Strict readiness accepted '+bad)
        print('Renderer readiness gate: delayed publication passes; fallback, duplicate module and missing game fail: OK',flush=True)


def transient_entry_errors(browser, url):
    # A single actual network entry failure is different from a slow scene.
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,
                             has_touch=True,service_workers='block') as context:
        p=context.new_page()
        attempts={'ionic':0,'phaser':0}
        engine_urls=[]
        p.on('request',lambda req: engine_urls.append(req.url) if re.search(r'/ionic\.esm\.js|/phaser\.min\.js|/ionicons\.esm\.js',req.url) else None)
        def transient(route):
            key='ionic' if '/ionic.esm.js' in route.request.url else 'phaser'
            attempts[key]+=1
            if attempts[key]==1:
                route.abort()
            else:
                route.continue_()
        p.route(re.compile(r'/(?:ionic\.esm\.js|phaser\.min\.js)(?:\?|$)'),transient)
        p.goto(url,wait_until='commit')
        shell=p.locator(SHELL)
        expect(shell).to_be_visible(timeout=30000)
        expect(shell).to_have_attribute('data-view','city',timeout=30000)
        expect(shell.locator('#phaserCityHost canvas')).to_be_visible(timeout=30000)
        assert attempts=={'ionic':2,'phaser':2},attempts
        origin=urlsplit(url)
        assert len(engine_urls)==4 and all((urlsplit(u).scheme,urlsplit(u).netloc)==(origin.scheme,origin.netloc) for u in engine_urls),engine_urls
        assert all('/vendor/' in u for u in engine_urls),engine_urls
        assert_transient_renderer_ready(p)
        welcome=p.get_by_role('button',name='Start building',exact=True)
        earn=p.get_by_role('button',name='Earn supplies for your first building',exact=True)
        p.wait_for_function("""()=>Array.from(document.querySelectorAll('button')).some(b=>
          ['Start building','Earn supplies for your first building'].includes(b.textContent.trim()) &&
          b.getBoundingClientRect().height>0 && getComputedStyle(b).visibility!=='hidden')""",timeout=25000)
        if welcome.is_visible():welcome.tap()
        expect(earn).to_be_visible(timeout=25000)
        earn.tap()
        expect(shell).to_have_attribute('data-view','challenge')
        expect(shell.get_by_role('heading',name='Two Sum',exact=True)).to_be_visible()
        draft='def two_sum(nums, target):\n    # recovered runtime\n    pass'
        editor=shell.locator('#editor')
        editor.fill(draft);editor.blur()
        expect(p.locator(LEGACY)).not_to_be_visible()
        expect(p.locator(STARTUP)).not_to_be_visible()
        tap_tab(shell,'City','city')
        expect(shell.locator('#phaserCityHost canvas')).to_be_visible()
        tap_tab(shell,'Code','challenge')
        expect(editor).to_have_value(draft)
        print('Transient Ionic and Phaser entry failures: exactly one same-provider retry each, hydrated City, first job and draft: OK',flush=True)


def failed_load(browser, url):
    with browser.new_context(viewport={'width': 390, 'height': 500}, is_mobile=True,
                             has_touch=True, service_workers='block') as context:
        p = context.new_page()
        ionic = re.compile(r'/ionic\.esm\.js(?:\?|$)')
        def abort(route):
            route.abort()
        p.route(ionic, abort)
        p.goto(url, wait_until='domcontentloaded')
        retry = p.get_by_role('button', name='Reload Codeopolis', exact=True)
        expect(retry).to_be_visible(timeout=22000)
        expect(p.locator('html')).to_have_attribute('data-mobile-startup','failed',timeout=10000)
        expect(p.locator('#mobileStartupStatus')).to_contain_text("Couldn't load the mobile interface.")
        expect(p.locator(LEGACY)).not_to_be_visible()
        # A fast City renderer can mount its body-level portal before Ionic.
        # Prove the real portal exists, but cannot cover the startup retry.
        starter=p.locator('body > .r4-start-panel')
        expect(starter).to_be_attached(timeout=25000)
        expect(starter).not_to_be_visible()
        assert retry.evaluate("""button => {
            const r=button.getBoundingClientRect();
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return hit===button || button.contains(hit);
        }"""), 'Startup retry must own its real touch target'
        p.unroute(ionic, abort)
        retry.tap()
        expect(p.locator(SHELL)).to_have_attribute('data-view','city',timeout=30000)
        welcome=p.get_by_role('button',name='Start building',exact=True)
        if welcome.is_visible():welcome.tap()
        expect(p.get_by_role('button',name='Earn supplies for your first building',exact=True)).to_be_visible(timeout=30000)
        expect(p.locator(STARTUP)).not_to_be_visible()
        print('Mobile startup 390x500: failed Ionic gives a reload action, never legacy; reload reaches the game: OK', flush=True)

def desktop(browser, url):
    with browser.new_context(viewport={'width': 1100, 'height': 720}, service_workers='block') as context:
        p = context.new_page()
        held = {}
        p.route(re.compile(r'/codeopolis-runtime\.js(?:\?|$)'), lambda route: held.update(game=route))
        p.goto(url, wait_until='commit')
        expect(p.locator(LEGACY)).to_be_visible()
        expect(p.locator(STARTUP)).not_to_be_visible()
        if 'game' in held:
            held['game'].abort()
        print('Desktop startup 1100x720: regular desktop remains visible, no mobile loader: OK', flush=True)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--executable')
    parser.add_argument('--short-welcome-only', action='store_true')
    parser.add_argument('--city-preview-only', action='store_true')
    parser.add_argument('--city-home-only', action='store_true')
    parser.add_argument('--readiness-gate-only', action='store_true')
    parser.add_argument('--delay-preview-bootstrap', action='store_true')
    args = parser.parse_args()
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        if args.readiness_gate_only:
            renderer_readiness_regression(browser)
            raise SystemExit
        if args.city_home_only:
            renderer_readiness_regression(browser)
            city_preview(browser,args.url,320,390,default_home=True)
            city_preview(browser,args.url,390,500,default_home=True)
            city_preview(browser,args.url,390,844,default_home=True)
            city_preview(browser,args.url,740,390,keyboard=True,default_home=True)
            city_preview_failed_renderer(browser,args.url,default_home=True)
            delayed_scene_atlas(browser,args.url)
            transient_entry_errors(browser,args.url)
            raise SystemExit
        if args.delay_preview_bootstrap:
            city_preview(browser, args.url, 320, 390, delay_bootstrap=True)
            raise SystemExit
        if args.city_preview_only:
            city_preview(browser, args.url, 320, 390)
            city_preview(browser, args.url, 740, 390, keyboard=True)
            city_preview_failed_renderer(browser, args.url)
            city_preview(browser, args.url, 320, 390, delay_bootstrap=True)
            raise SystemExit
        short_welcome(browser, args.url, args.out, 320, 390)
        short_welcome(browser, args.url, args.out, 740, 320)
        short_welcome(browser, args.url, None, 320, 390, keyboard=True)
        if not args.short_welcome_only:
            renderer_readiness_regression(browser)
            slow_launch(browser, args.url, args.out)
            failed_load(browser, args.url)
            desktop(browser, args.url)
            city_preview(browser, args.url, 320, 390)
            city_preview(browser, args.url, 740, 390, keyboard=True)
            city_preview_failed_renderer(browser, args.url)
            city_preview(browser, args.url, 320, 390, delay_bootstrap=True)
            city_preview(browser,args.url,320,390,default_home=True)
            city_preview(browser,args.url,390,500,default_home=True)
            city_preview(browser,args.url,390,844,default_home=True)
            city_preview(browser,args.url,740,390,keyboard=True,default_home=True)
            city_preview_failed_renderer(browser,args.url,default_home=True)
            delayed_scene_atlas(browser,args.url)
            transient_entry_errors(browser,args.url)
