#!/usr/bin/env python3
"""Use real City/Campaign buttons, real Python judging and the original paid plot."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import importlib.util
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright, TimeoutError as PlaywrightTimeout

spec = importlib.util.spec_from_file_location('city_probe', Path(__file__).with_name('code-to-city-probe.py'))
CITY = importlib.util.module_from_spec(spec)
spec.loader.exec_module(CITY)
ORIGINAL = CITY.SOLUTION + '# Hold the Two Sum draft\n'
WRONG = 'def is_valid(s):\n    return False  # Hold the stack draft\n'
VALID = CITY.SECOND_SOLUTION + '# Hold my corrected stack draft\n'
CAMPAIGN = re.compile(r'^(🎯 City jobs|↪ Resume job)$')
CHALLENGE = re.compile(r'^(Submit mission|Re-submit)$')


def check(page, _placed, editor, out, bonus_route=False):
    shell = page.locator('#codeopolisIonicShell')
    def tab(view):
        shell.locator('ion-tab-button[data-tab="'+view+'"]').tap(timeout=12000)

    def open_campaign():
        panel = page.locator('.r13-campaign-panel.show')
        if not panel.is_visible():
            page.get_by_role('button', name=CAMPAIGN).filter(visible=True).tap(timeout=12000)
        expect(panel).to_be_visible(timeout=9000)
        return panel

    def score():
        return page.evaluate("""()=>({solved:[...state.solved], grants:state.codingRewards?.solves||0,
            history:state.interviewCityCampaign?.history?.length||0,
            draft:state.attempts['two-sum'], picked:Codeopolis.game.world.world.selected,
            active:state.interviewCityCampaign?.active?.challengeId??null,
            world:state.worldOriginMissions?.active?.challengeId??null,
            returned:state.interviewCityCampaign?.lastCompleted?.origin??null})""")

    def utilities(plot):
        return page.evaluate("""p=>{
          const w=Codeopolis.game.world,status=w.buildingServiceStatus(p.x,p.y);
          return {road:status.roadConnected,power:status.powerConnected,
            roads:w.roadTiles().map(t=>[t.x,t.y])};
        }""",plot)

    house = CITY.snapshot(page)['structures'][0]
    assert house['id'] == 'house', house
    disconnected = utilities(house)
    assert disconnected == {'road':False,'power':False,'roads':[]}, disconnected
    tab('challenge')
    editor.fill(ORIGINAL)
    editor.blur()
    tab('learning')
    playlist = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
    playlist.get_by_role('combobox').select_option(label='Foundations Mix')
    playlist.get_by_role('button', name='Practice: Valid Parentheses', exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    editor.fill(WRONG)
    editor.blur()
    # Keep an unrelated currently visible draft; Campaign should switch to the available
    # stack challenge without taking the unrelated draft or creating a neighborhood job.
    tab('learning')
    playlist.get_by_role('button', name='Two Sum', exact=True).tap()
    expect(editor).to_have_value(ORIGINAL)
    tab('city')
    print('Campaign fixture: paid Housing Block and both independent drafts',flush=True)
    baseline = score()
    assert baseline['solved'] == ['two-sum'] and not baseline['active'] and not baseline['world'], baseline

    navigations = []
    page.on('framenavigated', lambda frame: navigations.append(frame.url) if frame == page.main_frame else None)
    expect(page.locator('.r13-campaign-fab')).to_have_text('🎯 City jobs')
    starter=page.locator('.r4-start-panel[data-starter-building="house"]')
    expect(starter).to_be_visible()
    panel = open_campaign()
    done_button=panel.get_by_role('button',name='Done',exact=True)
    expect(done_button).to_be_focused()
    expect(panel.get_by_role('heading',name=re.compile('City jobs'))).to_be_visible()
    expect(panel.locator('.r13-mission').first.locator('.r13-suggested')).to_have_text('Suggested')
    mission = panel.locator('.r13-mission').filter(has_text='Power Housing Block')
    readiness=panel.locator('.r13-readiness')
    expect(readiness.locator('summary')).to_contain_text('Interview campaign')
    assert not readiness.evaluate('el=>el.open'), 'Readiness details should not monopolize the City jobs view'
    # Real City, already earned and paid for. Check the first action at both
    # phone heights before actually tapping it at the shorter size.
    for width,height in [(390,500),(320,390)]:
        page.set_viewport_size({'width':width,'height':height})
        expect(mission).to_be_visible()
        expect(starter).not_to_be_visible()
        action=mission.get_by_role('button',name='Start mission',exact=True)
        geometry=action.evaluate("""b=>{
          const panel=b.closest('.r13-campaign-panel'),host=panel.parentElement;
          const prev=b, r=b.getBoundingClientRect(),section=panel.querySelector('.r13-readiness');
          Codeopolis.phaserCity.campaign.render();
          const same=prev.isConnected, p=panel.getBoundingClientRect(), h=host.getBoundingClientRect();
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          const close=panel.querySelector('[data-close]'), cr=close.getBoundingClientRect();
          const bounds=x=>({x:x.x,y:x.y,width:x.width,height:x.height,bottom:x.bottom});
          return {same, height:r.height,inside:r.top>=p.top&&r.bottom<=p.bottom,
            ownsHit:b.contains(hit),panelInHost:p.top>=h.top&&p.bottom<=h.bottom,
            closeOwnsHit:cr.height>=44&&close.contains(document.elementFromPoint(cr.x+cr.width/2,cr.y+cr.height/2)),beforeReadiness:!!(b.compareDocumentPosition(section)&Node.DOCUMENT_POSITION_FOLLOWING),
            button:bounds(r),panel:bounds(p),host:bounds(h),scrollTop:panel.scrollTop,
            hit:hit?{tag:hit.tagName,cls:String(hit.className),text:hit.textContent.trim().slice(0,80),z:getComputedStyle(hit).zIndex}:null,
            rowOrder:[...panel.querySelectorAll('.r13-mission b')].map(x=>x.textContent)};
        }""")
        print(f'City jobs geometry {width}x{height}: {geometry}',flush=True)
        assert geometry['same'] and geometry['height']>=44 and geometry['inside'] and geometry['ownsHit'] and geometry['beforeReadiness'] and geometry['panelInHost'] and geometry['closeOwnsHit'], geometry
        typography=mission.evaluate("""el=>({title:parseFloat(getComputedStyle(el.querySelector('b')).fontSize),
            reason:parseFloat(getComputedStyle(el.querySelector('small')).fontSize),
            badge:parseFloat(getComputedStyle(el.querySelector('.r13-badges span')).fontSize)})""")
        assert typography['title']>=14 and typography['reason']>=12 and typography['badge']>=11,typography
        assert panel.evaluate("""el=>matchMedia('(prefers-reduced-motion: reduce)').matches ? getComputedStyle(el).animationName==='none' : true""")
        if out:
            out.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(out/f'city-jobs-{width}-{height}.png'))
        body=panel.locator('[data-campaign-body]')
        readiness.locator('summary').scroll_into_view_if_needed()
        close_hit=done_button.evaluate("""el=>{
          const r=el.getBoundingClientRect(),p=el.closest('.r13-campaign-panel'),b=p.querySelector('[data-campaign-body]');
          return {inside:r.top>=p.getBoundingClientRect().top&&r.bottom<=p.getBoundingClientRect().bottom,
            hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
            scroll:b.scrollTop,overflow:b.scrollHeight-b.clientHeight,h:r.height,w:r.width};
        }""")
        assert close_hit['inside'] and close_hit['hit'] and min(close_hit['h'],close_hit['w'])>=44,close_hit
        if close_hit['overflow']>2: assert close_hit['scroll']>0,close_hit
        assert score()==baseline,'reading the list must not start a job or change progress'
        if width==390:
            done_button.focus();page.keyboard.press('Escape')
            expect(panel).not_to_be_visible()
            expect(page.locator('.r13-campaign-fab')).to_be_focused()
            page.emulate_media(reduced_motion='no-preference')
            panel=open_campaign()
            expect(done_button).to_be_focused()
            assert panel.evaluate("""el=>getComputedStyle(el).animationName==='r13JobsEnter'&&getComputedStyle(el).animationDuration==='0.14s'""")
            assert done_button.evaluate("""el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
            page.emulate_media(reduced_motion='reduce')
            assert panel.evaluate("el=>getComputedStyle(el).animationName==='none'")
        else:
            body.evaluate('el=>el.scrollTop=0')
        print(f'City jobs sheet {width}x{height}: readable hierarchy, fixed Done after scroll, focus and no reward: OK',flush=True)
    panel.get_by_role('button',name='Done',exact=True).tap(timeout=12000)
    expect(starter).to_be_visible()
    expect(starter.get_by_role('button',name='Connect your house')).to_be_visible()
    panel=open_campaign()
    expect(starter).not_to_be_visible()
    mission.get_by_role('button', name='Start mission', exact=True).tap(timeout=12000)
    page.set_viewport_size({'width':390,'height':500})
    print('City jobs 390×500 and 320×390: first actual mission reachable, readiness secondary, unchanged render retains button and real tap launches: OK',flush=True)
    expect(shell).to_have_attribute('data-view', 'challenge', timeout=18000)
    expect(editor).to_have_value(WRONG, timeout=12000)
    print('Campaign picked the unlocked job and kept its draft',flush=True)
    assert not navigations, navigations
    banner = page.locator('#worldMissionContext')
    expect(banner).to_contain_text('Power Housing Block')
    expect(banner).to_contain_text('Valid Parentheses')
    expect(banner).to_contain_text('Passing Python earns Campaign progress. Roads and power still need to be connected on the map.')
    expect(banner).not_to_contain_text('trigger visible city growth')
    started = score()
    assert started['active'] == started['world'] == 'valid-parens' and started['draft'] == ORIGINAL, started
    assert started['solved'] == baseline['solved'] and started['grants'] == baseline['grants'] and started['history'] == baseline['history'], started
    assert started['picked']['x'] == house['x'] and started['picked']['y'] == house['y'], started

    submit = page.locator('#challengeTab').get_by_role('button', name=CHALLENGE)
    expect(submit).to_be_enabled(timeout=25000)
    submit.tap()
    expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=20000)
    rejected = score()
    assert rejected['active'] == 'valid-parens' and rejected['grants'] == baseline['grants'], rejected
    print('Campaign judge rejected the wrong answer without a grant',flush=True)
    editor.fill(VALID)
    submit.tap()
    page.wait_for_function("()=>state.solved.includes('valid-parens') && !!state.interviewCityCampaign?.lastCompleted", timeout=25000)
    expect(shell).to_have_attribute('data-view', 'challenge', timeout=12000)
    print('Campaign correct Python left the destination choice to the player',flush=True)
    reward = page.locator('#rewardOverlay.show')
    primary = reward.get_by_role('button',name='Show original plot',exact=True)
    expect(reward).to_contain_text('Power Housing Block')
    expect(reward).to_contain_text('No powered road connection yet.')
    expect(primary).to_be_focused(timeout=8000)
    expect(page.locator('.r13-campaign-panel')).not_to_be_visible()
    assert primary.evaluate("""b=>{
      const r=b.getBoundingClientRect();
      return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), 'The foreground Campaign action must own a reachable 44px target'
    expect(reward.get_by_role('button',name=re.compile('See it in your city'))).to_have_count(0)
    expect(reward.get_by_role('button',name='Next mission',exact=True)).to_have_count(0)
    assert utilities(house) == disconnected, 'a judged Python pass must not change roads or power'
    final = score()
    assert final['grants'] == baseline['grants'] + 1 and final['history'] == baseline['history'] + 1, final
    assert not final['active'] and not final['world'] and final['draft'] == ORIGINAL, final
    for k in ('id','x','y'):
        assert final['returned'][k] == house[k], (final,house)
    grows = [b for b in CITY.snapshot(page)['structures'] if b['id']=='park']
    if grows:
        expect(reward).to_contain_text('Bonus Recovery Park')
        expect(reward.get_by_role('button',name='Inspect bonus Recovery Park',exact=True)).to_be_visible()
    if bonus_route:
        assert len(grows)==1, 'fresh Campaign route must really award the separate park'
        bonus=grows[0]
        reward.get_by_role('button',name='Inspect bonus Recovery Park',exact=True).tap()
        expect(reward).not_to_be_visible()
        expect(shell).to_have_attribute('data-view','city')
        expect(page.locator('#p1BuildingManager .p1-manager-title')).to_contain_text('Recovery Park')
        assert all(score()['picked'][k]==bonus[k] for k in ('x','y'))
        assert score()['grants']==final['grants'] and score()['history']==final['history']
        assert utilities(house)==disconnected and score()['returned']==final['returned']
        print('Campaign bonus 390x500: explicit secondary action opens the different real Park, no extra reward or change to original House: OK',flush=True)
        return
    primary.tap()
    expect(reward).not_to_be_visible()
    expect(shell).to_have_attribute('data-view','city',timeout=18000)
    expect(page.locator('#p1BuildingManager .p1-manager-title')).to_contain_text('Housing Block')
    assert all(score()['picked'][k]==house[k] for k in ('x','y')), score()
    assert score()['grants']==final['grants'] and score()['history']==final['history']
    assert not navigations, navigations
    print('Campaign foreground 390x500: one focused original-plot action, no close workaround, no extra reward or connection: OK',flush=True)
    utility_receipt = page.locator('.r13-campaign-panel.show [data-campaign-receipt]')
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=25000)
    tab('city')
    panel = open_campaign()
    expect(utility_receipt).to_contain_text('Python passed · Power Housing Block',timeout=12000)
    expect(utility_receipt).to_contain_text('No powered road connection yet.')
    target = utility_receipt.get_by_role('button',name='Show original plot',exact=True)
    assert target.evaluate('b=>Math.min(b.clientWidth,b.clientHeight)')>=44
    # Only displace the selection for the assertion; the return and the road
    # are both real UI actions, with no injected road or solve.
    page.evaluate("p=>{const w=Codeopolis.game.world; const n=w.neighbors(p.x,p.y)[0]; w.select(n.x,n.y)}",house)
    target.press('Enter')
    expect(panel).not_to_be_visible()
    assert all(score()['picked'][k]==house[k] for k in ('x','y'))
    assert utilities(house)==disconnected and score()['grants']==final['grants']
    close_plot=page.locator('#p1BuildingManager').get_by_role('button',name='Close',exact=True)
    if close_plot.is_visible(): close_plot.tap()
    page.locator('#p1RoadFab').tap()
    hud=page.locator('.p1-road-hud.show')
    expect(hud).to_be_visible()
    road=page.wait_for_function("""p=>{
      const w=Codeopolis.game.world,s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const canvas=s.game.canvas, r=canvas.getBoundingClientRect(), cam=s.cameras.main,scale=s.scale;
      const map=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
      const a=map(r.left,r.top),b=map(r.right,r.top),c=map(r.left,r.bottom);
      const ax=b.x-a.x,ay=b.y-a.y,bx=c.x-a.x,by=c.y-a.y,det=ax*by-bx*ay;
      if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
      for(const {x,y} of w.neighbors(p.x,p.y)){
        const t=w.tile(x,y);
        if(!w.inside(x,y)||t?.road||t?.buildingId||t?.occupiedBy||t?.terrain==='water')continue;
        const v=s.toWorld(x,y), dx=v.x-a.x,dy=v.y-a.y;
        const px=Math.round(r.left+(dx*by-dy*bx)/det*r.width),
          py=Math.round(r.top+(ax*dy-ay*dx)/det*r.height),wPt=map(px,py);
        const tile=s.fromWorld(wPt.x,wPt.y);
        if(tile.x===x&&tile.y===y&&document.elementFromPoint(px,py)===canvas)return {x,y,px,py};
      }
      return null;
    }""",arg=house,timeout=12000).json_value()
    camera = page.evaluate("()=>{const c=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;return [c.scrollX,c.scrollY,c.zoom]}")
    road_cue = """p=>{
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const labels=s.children.list.filter(o=>o.name==='road-access-cue');
      if(labels.length!==1)return false;
      const label=labels[0],v=s.toWorld(p.x,p.y);
      return label.text==='Road connected'&&label.x===v.x&&label.y<v.y&&label.alpha===1&&!s.tweens.isTweening(label);
    }"""
    tap_road(page,road['px'],road['py'])
    page.wait_for_function('p=>Codeopolis.game.world.buildingServiceStatus(p.x,p.y).roadConnected',arg=house)
    page.wait_for_function(road_cue,arg=house,timeout=1100)
    assert page.evaluate("()=>{const c=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;return [c.scrollX,c.scrollY,c.zoom]}")==camera
    print('Road connection feedback 390x500: exact House, static reduced motion, no camera shift: OK',flush=True)
    hud.get_by_role('button',name='Done',exact=True).tap()
    assert utilities(house)=={'road':True,'power':False,'roads':[[road['x'],road['y']]]}
    assert score()['grants']==final['grants'] and score()['history']==final['history']
    # Genuine earned House, actual paid placement and trusted road. An
    # Economy row must match its real current shortage/job eligibility.
    economy_fab=page.locator('.r9ef')
    if not economy_fab.is_visible():page.locator('.hud-dock-more').filter(visible=True).tap()
    expect(economy_fab).to_be_visible();economy_fab.tap()
    economy=page.get_by_role('region',name='City economy & supply chains')
    expect(economy).to_be_visible()
    actual_house=page.evaluate('''p=>{
      const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),origin={id:t.buildingId,x:p.x,y:p.y,placedAt:t.placedAt};
      return {origin,status:w.buildingSupplyStatus(p.x,p.y),offer:C.InterviewCityCampaign.plotSupplyOffer(state,w,origin)};
    }''',house)
    house_key=':'.join(str(actual_house['origin'][k]) for k in ('id','x','y','placedAt'))
    house_action=economy.locator(f'[data-r9-earn="{house_key}"]')
    candidate=(actual_house.get('offer') or {}).get('challenge')
    if actual_house['status']['state']=='shortage':
        label=page.evaluate('''p=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').shortageLabels?.find(r=>r.origin.x===p.x&&r.origin.y===p.y)?.label?.text||null''',house)
        assert label and all(str(n) in label for n in actual_house['status']['missing'].values()),(actual_house,label)
    if candidate:
        expect(house_action).to_have_attribute('data-r9-challenge',candidate['id'])
    else:expect(house_action).to_have_count(0)
    expect(economy.get_by_role('button',name='Done',exact=True)).to_be_visible()
    economy.get_by_role('button',name='Done',exact=True).tap()
    expect(economy).not_to_be_visible()
    assert score()['grants']==final['grants'] and score()['history']==final['history'] and not score()['active']
    assert utilities(house)=={'road':True,'power':False,'roads':[[road['x'],road['y']]]}
    print('Genuinely earned connected House Economy availability:',actual_house,flush=True)
    open_campaign()
    expect(utility_receipt).to_contain_text('No powered road connection yet.')
    expect(utility_receipt).not_to_contain_text('Connected to powered roads.')
    expect(utility_receipt).to_contain_text('Wind Farm is locked')
    review = utility_receipt.get_by_role('button',name='Review Wind Farm',exact=True)
    review.scroll_into_view_if_needed()
    assert review.evaluate('b=>Math.min(b.clientWidth,b.clientHeight)')>=44
    assert review.evaluate("""b=>{const r=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }"""), 'the Campaign next step must own its physical tap'
    before_review = page.evaluate("()=>({money:state.money, inventory:[...state.buildings], camera:[Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main.scrollX,Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main.scrollY]})")
    review.tap()
    catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
    wind=catalog.locator('[data-review-card="solar"]')
    expect(wind).to_contain_text('Wind Farm')
    expect(wind.locator('[data-build-id="solar"]')).to_be_disabled()
    expect(wind.locator('.p1-building-title')).to_be_focused()
    assert page.evaluate("()=>({money:state.money, inventory:[...state.buildings], camera:[Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main.scrollX,Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main.scrollY]})")==before_review
    assert utilities(house)=={'road':True,'power':False,'roads':[[road['x'],road['y']]]}
    assert score()['grants']==final['grants'] and score()['history']==final['history']
    tech_button=wind.get_by_role('button',name='Review Wind Farm research',exact=True)
    expect(tech_button).to_be_visible()
    expect(wind.locator('.p1-building-reason')).to_contain_text('Materials')
    tech_button.scroll_into_view_if_needed()
    assert tech_button.evaluate('b=>Math.min(b.clientWidth,b.clientHeight)')>=44
    opening_research=page.evaluate('()=>({research:state.research,tech:[...state.tech]})')
    tech_button.tap()
    expect(shell).to_have_attribute('data-view','research')
    tech_panel=page.locator('#researchTab')
    array=tech_panel.locator('[data-legacy-tech="arrays"]')
    grid=tech_panel.locator('[data-legacy-tech="energy"]')
    expect(array.get_by_role('heading')).to_be_focused()
    expect(grid).to_contain_text('Requires Array Engineering')
    assert page.evaluate('()=>({research:state.research,tech:[...state.tech]})')==opening_research
    # Set only Research balance in this engineering fixture. Tech purchases,
    # selection, coding rewards, and map actions must use the real UI.
    page.evaluate('()=>{state.research=41; renderResearch()}')
    array.get_by_role('button',name='Research',exact=True).tap()
    expect(grid.get_by_role('heading')).to_be_focused()
    expect(grid.get_by_role('button',name='119 more Research needed',exact=True)).to_be_disabled()
    assert page.evaluate('()=>({research:state.research,tech:[...state.tech]})')=={'research':1,'tech':opening_research['tech']+['arrays']}
    page.evaluate('()=>{state.research=120;renderResearch()}')
    grid.get_by_role('button',name='Research',exact=True).tap()
    expect(grid.get_by_role('button',name='Researched',exact=True)).to_be_disabled()
    assert page.evaluate('()=>({research:state.research,tech:[...state.tech]})')=={'research':0,'tech':opening_research['tech']+['arrays','energy']}
    back=tech_panel.get_by_role('button',name='Back to Wind Farm',exact=True)
    back.scroll_into_view_if_needed()
    assert back.evaluate('b=>{const r=b.getBoundingClientRect(); return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'), 'Back to Wind Farm must own a visible 44px tap'
    back.tap()
    expect(shell).to_have_attribute('data-view','city')
    expect(wind.locator('.p1-building-title')).to_be_focused()
    expect(wind.locator('.p1-building-reason')).to_contain_text('Materials')
    expect(wind.locator('[data-build-id="solar"]')).to_be_disabled()
    expect(wind.get_by_role('button',name='Review Wind Farm research',exact=True)).to_have_count(0)
    assert utilities(house)=={'road':True,'power':False,'roads':[[road['x'],road['y']]]}
    assert score()['grants']==final['grants'] and score()['history']==final['history']
    assert all(score()['returned'][k]==house[k] for k in ('id','x','y'))
    print('Wind Farm research 390x500: actual Array then Grid, explicit research only, remaining Materials and original plot preserved: OK',flush=True)
    catalog.get_by_role('button',name='Close building catalog',exact=True).tap()
    print('Campaign power guidance 390x500: real locked Wind Farm, focused catalog, no purchase, road or camera change: OK',flush=True)
    print('Campaign utility 390x500: Python credit stays separate, exact original plot after reload, one real road tap connects road but not power: OK',flush=True)
    tab('challenge')
    expect(editor).to_have_value(VALID)
    assert score()['grants'] == final['grants'] and score()['history'] == final['history']
    if out:
        out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(out/'campaign-390-500.png'))
    print('Campaign selects actual unlocked Code 390x500: exact draft, no reload or award at launch, real wrong/correct Python, original plot receipt, one grant after reload: OK',flush=True)
    # Stock is now actually unlocked by the judged stack prerequisite.
    tab('learning')
    playlist.get_by_role('combobox').select_option(label='Foundations Mix')
    stock = 'def max_profit(prices):\n    pass  # Independent stock draft\n'
    playlist.get_by_role('button',name='Best Time to Buy and Sell Stock',exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def max_profit\('))
    editor.fill(stock)
    editor.blur()
    tab('city')
    campaign_before=score()
    open_campaign().locator('.r13-mission').filter(has_text='Power Housing Block').get_by_role('button',name='Start mission',exact=True).tap()
    expect(shell).to_have_attribute('data-view','challenge')
    expect(editor).to_have_value(stock)
    expect(banner).to_contain_text('Best Time to Buy and Sell Stock')
    stock_job=score()
    assert stock_job['active']==stock_job['world']=='max-profit' and stock_job['grants']==campaign_before['grants'],stock_job
    print('Campaign then opens unlocked Stock with its own draft and no launch reward: OK',flush=True)
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=25000)
    if shell.get_attribute('data-view')!='city':
        tab('city')
    page.wait_for_function("()=>!!Codeopolis.phaserCity?.game?.scene.getScene('CodeopolisCity')?.iso",timeout=16000)
    assert utilities(house)=={'road':True,'power':False,'roads':[[road['x'],road['y']]]}
    assert not page.evaluate("()=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').children.list.some(o=>o.name==='road-access-cue')")
    assert score()['grants']==final['grants'] and score()['history']==final['history']
    print('Road connection reload: exact saved road, no replay or extra Python reward: OK',flush=True)

    if not bonus_route:
        # Engineering fixture meets only the Wind Farm resource requirements. Research was bought
        # above, and the Wind Farm and both road actions use the normal UI.
        page.evaluate('''()=>{
          const w=Codeopolis.game.world, C=Codeopolis;
          const {def,economyCost}=C.BuildingRegistry.status(w,state,'solar');
          state.money=Math.max(state.money,economyCost.money+30);
          const {balances,earned}=C.ConceptResources.ensure(state);
          for(const m of C.ResourceGatedBuildings.status(state,w,def).missing){
            if(m.type==='earned')earned[m.id]=m.target;
          }
          for(const [id,n] of Object.entries(economyCost.resources))balances[id]=Math.max(balances[id]||0,n);
        }''')
        open_campaign()
        review=utility_receipt.get_by_role('button',name='Review Wind Farm',exact=True)
        review.tap(timeout=12000)
        farm_buy=wind.locator('[data-build-id="solar"]')
        expect(farm_buy).to_be_enabled()
        farm_buy.tap()
        # In the normal catalog acquire arms placement; inspect the candidate
        # positions, then use trusted screen taps for placement and road edits.
        place=page.wait_for_function('''r=>{
          const w=Codeopolis.game.world,s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          if(w.world.tool?.buildingId!=='solar')return null;
          const canvas=s.game.canvas,b=canvas.getBoundingClientRect(),cam=s.cameras.main,scale=s.scale;
          const point=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
          const a=point(b.left,b.top),d=point(b.right,b.top),e=point(b.left,b.bottom);
          const ax=d.x-a.x,ay=d.y-a.y,bx=e.x-a.x,by=e.y-a.y,det=ax*by-bx*ay;
          function hit(t){
            const v=s.toWorld(t.x,t.y),dx=v.x-a.x,dy=v.y-a.y;
            const px=Math.round(b.left+(dx*by-dy*bx)/det*b.width),
              py=Math.round(b.top+(ax*dy-ay*dx)/det*b.height),q=point(px,py);
            const m=s.fromWorld(q.x,q.y);
            return m.x===t.x&&m.y===t.y&&document.elementFromPoint(px,py)===canvas?{x:t.x,y:t.y,px,py}:null;
          }
          function land(t){const v=w.tile(t.x,t.y);return w.inside(t.x,t.y)&&!v?.road&&!v?.buildingId&&!v?.occupiedBy&&v?.terrain!=='water'}
          for(const bridge of w.neighbors(r.x,r.y).filter(land)){
            if(!hit(bridge))continue;
            for(const farm of w.neighbors(bridge.x,bridge.y).filter(land)){
              if(Math.abs(farm.x-r.x)+Math.abs(farm.y-r.y)!==2||!w.canPlaceBuilding('solar',farm.x,farm.y).ok)continue;
              const f=hit(farm);if(f)return {farm:f,bridge};
            }
          }return null;
        }''',arg=road,timeout=12000).json_value()
        tap_build(page,place['farm'])
        page.wait_for_function("p=>Codeopolis.game.world.tile(p.x,p.y)?.buildingId==='solar'",arg=place['farm'])
        page.wait_for_function("()=>!Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main.panEffect?.isRunning")
        assert utilities(house)=={'road':True,'power':False,'roads':[[road['x'],road['y']]]}
        no_cue="()=>!Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').children.list.some(o=>o.name==='power-access-cue')"
        assert page.evaluate(no_cue), 'a placed but unconnected farm must not claim power'
        if close_plot.is_visible(): close_plot.tap()
        page.locator('#p1RoadFab').tap()
        expect(hud).to_be_visible()
        bridge_point=page.wait_for_function('''t=>{
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),canvas=s.game.canvas,
            r=canvas.getBoundingClientRect(),cam=s.cameras.main,scale=s.scale;
          const point=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
          const a=point(r.left,r.top),b=point(r.right,r.top),c=point(r.left,r.bottom),v=s.toWorld(t.x,t.y);
          const ax=b.x-a.x,ay=b.y-a.y,bx=c.x-a.x,by=c.y-a.y,det=ax*by-bx*ay,dx=v.x-a.x,dy=v.y-a.y;
          const x=Math.round(r.left+(dx*by-dy*bx)/det*r.width),y=Math.round(r.top+(ax*dy-ay*dx)/det*r.height);
          const q=point(x,y),m=s.fromWorld(q.x,q.y);
          return m.x===t.x&&m.y===t.y&&document.elementFromPoint(x,y)===canvas?{x,y}:null;
        }''',arg=place['bridge'],timeout=12000).json_value()
        camera_fn="()=>{const c=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;return [c.scrollX,c.scrollY,c.zoom]}"
        camera=page.evaluate(camera_fn)
        tap_road(page,bridge_point['x'],bridge_point['y'])
        page.wait_for_function('''p=>{
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const labels=s.children.list.filter(o=>o.name==='power-access-cue'),v=s.toWorld(p.x,p.y);
          return labels.length===1&&labels[0].text==='Power connected'&&labels[0].x===v.x&&labels[0].y<v.y
            &&labels[0].alpha===1&&!s.tweens.isTweening(labels[0]);
        }''',arg=house,timeout=2400)
        assert utilities(house)['power'] is True
        assert page.evaluate(camera_fn)==camera
        assert score()['grants']==final['grants'] and score()['history']==final['history']
        tap_road(page,bridge_point['x'],bridge_point['y'])
        assert not utilities(house)['power'] and page.evaluate(no_cue)
        tap_road(page,bridge_point['x'],bridge_point['y'])
        assert utilities(house)['power'] and page.evaluate(no_cue)
        hud.get_by_role('button',name='Done',exact=True).tap()
        page.reload(wait_until='domcontentloaded')
        expect(shell).to_be_visible(timeout=25000)
        if shell.get_attribute('data-view')!='city': tab('city')
        page.wait_for_function("()=>!!Codeopolis.phaserCity?.game?.scene.getScene('CodeopolisCity')?.iso",timeout=16000)
        assert utilities(house)['power'] and page.evaluate(no_cue)
        assert score()['grants']==final['grants'] and score()['history']==final['history']
        assert all(score()['returned'][k]==house[k] for k in ('id','x','y'))
        print('Campaign power connection 390x500: bought and placed real Wind Farm, exact House cue on manual join, no camera, credit or reload replay: OK',flush=True)


def check_wind_training(page, _card, editor, out, ready=False):
    shell = page.locator('#codeopolisIonicShell')
    def tab(label):
        page.evaluate('window.scrollTo(0, 0)')
        shell.locator(f'ion-tab-button[data-tab="{label}"]').tap(timeout=12000)
    catalog = page.locator('#p1BuildingCatalog:not(.hidden)')
    wind = catalog.locator('article:has([data-build-id="solar"])')
    challenge = page.locator('#challengeTab')
    meter = wind.get_by_role('region', name='Wind Farm Materials progress', exact=True)
    tab_city = lambda: page.evaluate("() => Codeopolis.ionicShell.go('city')")  # Fixture navigation; the farm action itself uses a real tap.
    farm_name = 'Best Time to Buy and Sell Stock'
    viewport=f"{page.viewport_size['width']}x{page.viewport_size['height']}"

    def view_farm(locked=True):
        page.locator('#p1BuildFab').tap()
        expect(wind).to_contain_text('Materials', timeout=12000)
        action=wind.locator('[data-build-id="solar"]')
        if locked: expect(action).to_be_disabled()
        else: expect(action).to_be_enabled()

    view_farm()
    expect(meter).to_have_count(0)
    wallet=wind.locator('[data-wind-wallet]')
    first_quote=page.evaluate("""()=>{
      const cost=Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'solar').economyCost.resources.materials;
      return {cost,balance:state.learningResources.balances.materials};
    }""")
    expect(wallet).to_have_text(f"Materials to spend: {first_quote['balance']} / {first_quote['cost']} · Need {first_quote['cost']-first_quote['balance']} more Materials to build")
    expect(wind).to_contain_text('Finish Valid Parentheses to open '+farm_name)
    expect(wind.locator('[data-train-build-id="solar"]')).to_have_count(0)
    expect(wind.get_by_role('button',name='Review Wind Farm research',exact=True)).to_be_visible()
    if ready:
        # Fund the existing Research balance only; buy both real prerequisites
        # through the UI. Leave Materials, the judge and placement untouched.
        wind.get_by_role('button',name='Review Wind Farm research',exact=True).tap()
        panel=page.locator('#researchTab')
        expect(shell).to_have_attribute('data-view','research')
        page.evaluate('()=>{state.research=160; renderResearch()}')
        for tech in ('arrays','energy'):
            row=panel.locator(f'[data-legacy-tech="{tech}"]')
            row.get_by_role('button',name='Research',exact=True).tap()
            expect(row.get_by_role('button',name='Researched',exact=True)).to_be_disabled()
        panel.get_by_role('button',name='Back to Wind Farm',exact=True).tap()
        expect(wind.locator('[data-build-id="solar"]')).to_be_disabled()

    catalog.get_by_role('button',name='Close building catalog').tap()
    tab('learning')
    playlist = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
    playlist.get_by_role('combobox').select_option(label='Foundations Mix')
    playlist.get_by_role('button',name='Practice: Valid Parentheses',exact=True).tap()
    editor.fill(VALID)
    editor.blur()
    challenge.get_by_role('button',name=CHALLENGE).tap()
    page.wait_for_function("()=>state.solved.includes('valid-parens')",timeout=25000)
    close = page.locator('#rewardOverlay.show .reward-close')
    expect(close).to_be_visible(timeout=8000)
    close.tap()
    challenge.get_by_role('button',name='Next Mission',exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def max_profit\('))
    draft='def max_profit(prices):\n    pass  # Saved Wind Farm draft\n'
    editor.fill(draft)
    editor.blur()
    before = lambda: page.evaluate("""()=>({solved:[...state.solved], ledger:state.codingRewards?.solves||0,
      balances:Codeopolis.ConceptResources.balances(state), earned:Codeopolis.ConceptResources.ensure(state).earned,
      tech:[...state.tech], houses:state.buildings.filter(id=>id==='house').length,
      farms:state.buildings.filter(id=>id==='solar').length,
      drafts:{...state.attempts}, history:state.history.length})""")
    awards=lambda:page.evaluate("()=>[...state.learningResources.history]")
    original = before()
    original_awards=awards()
    # A regular bonus inspector may be logically open behind Code, with the
    # renderer's geometry absent. Do not cache 0px through the next City mount.
    hidden_fit=page.evaluate("""()=>{
      const p=document.getElementById('p1BuildingManager'),h=p?.parentElement?.getBoundingClientRect();
      return {open:!!p&&!p.classList.contains('hidden'),ordinary:!!p&&!p.classList.contains('p1-plot-peek'),
        hostWidth:h?.width,hostHeight:h?.height,preview:p?.style.getPropertyValue('--p1-preview-height')};
    }""")
    if hidden_fit['open'] and hidden_fit['ordinary'] and not hidden_fit['hostHeight']:
        assert hidden_fit['preview']!='0px',('hidden host must not cache zero inspector height',hidden_fit)
    print('Earlier inspector fit before City mount:',hidden_fit,flush=True)
    tab_city()
    # Setup is an ordinary trip to Build, not the explicit post-solve return
    # under test; close the previously inspected Park before opening Build.
    earlier_manager=page.locator('#p1BuildingManager')
    if earlier_manager.is_visible():
        # An ordinary bonus Park may still be under construction. Its
        # inspector must fit even without upgrade art or a completed job.
        close_target=earlier_manager.get_by_role('button',name='Close',exact=True)
        geometry=earlier_manager.evaluate("""panel=>{
          if(panel.classList.contains('hidden'))return {dismissed:true};
          const b=panel.querySelector('.p1-manager-close'),r=b.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return {width:r.width,height:r.height,top:r.top,bottom:r.bottom,
            owned:b.contains(h),panel:panel.className}
        }""")
        # The payoff itself may close the previous sheet between is_visible()
        # and the geometry read. Only skip when it is actually hidden.
        if geometry.get('dismissed'):
            expect(earlier_manager).to_be_hidden(timeout=3000)
        else:
            assert geometry['width']>=44 and geometry['height']>=44 and geometry['owned'], (
                'An ordinary earlier inspector Close must be reachable, including while constructing', geometry)
            print('Earlier ordinary inspector Close is reachable:',geometry,flush=True)
            try:
                close_target.tap(timeout=3000)
            except PlaywrightTimeout:
                expect(earlier_manager).to_be_hidden(timeout=3000)
    view_farm()
    page.wait_for_function("""()=>{const w=Codeopolis.game.world;
      return w.placedBuildings().some(b=>b.id==='park'&&!w.constructionJobAt(b.x,b.y))
    }""",timeout=45000)
    initial_park=page.evaluate("""()=>Codeopolis.game.world.placedBuildings().filter(b=>b.id==='park')
      .map(b=>({x:b.x,y:b.y,placedAt:b.tile.placedAt,level:b.tile.level||1}))""")
    action = wind.get_by_role('button',name='Practice for Materials: '+farm_name,exact=True)
    expect(action).to_be_visible()
    expect(wind).to_contain_text('No specific problem is required.')
    expect(wind.get_by_role('button',name='Another Materials job:',exact=False)).to_have_count(0)
    expect(wind.get_by_role('button',name='Review Wind Farm research',exact=True)).to_have_count(0 if ready else 1)
    action.scroll_into_view_if_needed()
    assert action.evaluate("""b=>{const r=b.getBoundingClientRect();
      return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }"""), 'named job must have an unobstructed 44px target'
    nav=[]
    page.on('framenavigated',lambda f:nav.append(f.url) if f==page.main_frame else None)
    action.tap()
    expect(shell).to_have_attribute('data-view','challenge')
    expect(editor).to_have_value(draft)
    expect(catalog).to_have_count(0)
    assert not nav and before()==original, (nav,before(),original)
    assert page.evaluate("()=>state.learningCity.active.challengeId==='max-profit' && state.learningCity.active.buildingId==='solar'")
    if out:
        out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(out/'wind-farm-training-390x500.png'))
    submit=challenge.get_by_role('button',name=CHALLENGE)
    editor.fill("def max_profit(prices):\n    return -1\n")
    submit.tap()
    expect(challenge.locator('#feedback')).to_contain_text('Visible tests failed',timeout=20000)
    assert page.evaluate("()=>state.learningCity.active?.buildingId==='solar'&&!state.learningCity.pending")
    assert before()['ledger']==original['ledger'], 'a failed judge cannot earn Materials'
    correct="""def max_profit(prices):
    low = float('inf')
    best = 0
    for price in prices:
        low = min(low, price)
        best = max(best, price - low)
    return best
"""
    editor.fill(correct)
    challenge.get_by_role('button',name=re.compile('Run tests')).tap()
    expect(challenge.locator('#feedback')).to_contain_text('Visible tests passed',timeout=20000)
    assert before()['ledger']==original['ledger'] and before()['balances']==original['balances']
    submit.tap()
    page.wait_for_function("()=>state.solved.includes('max-profit') && state.learningCity.pending?.buildingId==='solar'",timeout=25000)
    expect(shell).to_have_attribute('data-view','challenge')
    expect(catalog).to_have_count(0)
    receipt=page.locator('#rewardOverlay.show')
    expect(receipt).to_be_visible(timeout=12000)
    if ready:
        expect(receipt).to_contain_text('Wind Farm unlocked')
        expect(receipt).to_contain_text('ready to place')
        expect(receipt).not_to_contain_text('Wind Farm Materials goal met')
    else:
        expect(receipt).to_contain_text('Wind Farm Materials goal met')
        expect(receipt).to_contain_text('Requires Grid Engineering')
        expect(receipt).to_contain_text('Start with Array Engineering')
        expect(receipt).not_to_contain_text('Wind Farm unlocked')
        expect(receipt).not_to_contain_text('ready to place')
    back=receipt.get_by_role('button',name='Review Wind Farm',exact=True)
    back.scroll_into_view_if_needed()
    assert back.evaluate("""b=>{const r=b.getBoundingClientRect();
      return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), 'explicit project return must be a real short-phone touch target'
    manager=page.locator('#p1BuildingManager')
    structures=lambda:page.evaluate("""()=>Codeopolis.game.world.placedBuildings().map(b=>({
      id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt,level:b.tile.level||1}))""")
    # The judged solve may upgrade a different building while Code is active.
    # Its earned result must remain, but the explicit catalog return owns the
    # next interaction, not the automatic selection's inspector.
    earned_structures=structures()
    selected=page.evaluate("()=>Codeopolis.game.world.world.selected")
    bonus=page.evaluate("()=>state.simCityGrowth?.history?.at(-1)")
    print('Actual catalog return bonus:',bonus,'structures:',earned_structures,flush=True)
    assert bonus['kind']=='upgrade' and bonus['id']=='park', bonus
    initial=next(b for b in initial_park if (b['x'],b['y'])==(bonus['x'],bonus['y']))
    upgraded=next(b for b in earned_structures if (b['x'],b['y'])==(bonus['x'],bonus['y']))
    assert upgraded['placedAt']==initial['placedAt'] and upgraded['level']==initial['level']+1
    back.tap()
    expect(receipt).to_have_count(0)
    expect(shell).to_have_attribute('data-view','city')
    expect(catalog.locator('[data-review-card="solar"]')).to_be_visible()
    if out:
        out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(out/'wind-explicit-return.png'))
    expect(manager).to_be_hidden(timeout=3000)
    assert structures()==earned_structures, 'an explicit review must not alter the earned bonus or original plots'
    assert page.evaluate("()=>Codeopolis.game.world.world.selected")==selected, 'closing the inspector must not erase the map selection'
    expect(wallet).to_have_text('Enough Materials to build')
    expect(wind.locator('[data-train-build-id="solar"]')).to_have_count(0)
    actual_build=wind.locator('[data-build-id="solar"]')
    if ready: expect(actual_build).to_be_enabled()
    else: expect(actual_build).to_be_disabled()
    assert page.evaluate("()=>Boolean(state.learningCity.buildReady?.buildingId==='solar')")==ready
    result = before()
    assert result['ledger']==original['ledger']+1 and result['farms']==0 and result['tech']==original['tech'],result
    expect(wind.get_by_role('button',name='Review Wind Farm research',exact=True)).to_have_count(0 if ready else 1)
    reward = page.evaluate("()=>state.codingRewards.history.at(-1)")
    awarded=awards()[len(original_awards):]
    earned_delta=result['earned']['materials']-original['earned'].get('materials',0)
    # The solve can also complete a separate milestone. Attribute only the
    # coding entry to the farm job, not every Material earned in this turn.
    assert reward['resourceId']=='materials' and reward['granted']>0, reward
    coding_awards=[entry for entry in awarded if entry['id']=='materials' and entry['concept']=='One Pass']
    assert [entry['amount'] for entry in coding_awards]==[reward['granted']], (reward,awarded)
    print(f"Wind Farm ledger: specific job {reward['granted']} Materials, total Materials earned changed by {earned_delta}",flush=True)

    def assert_meter(last_grant):
        current=before()
        price=page.evaluate('''()=>{
          const {resourceGate,economyCost}=Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'solar');
          return {target:resourceGate.gate.minEarned, cost:economyCost.resources.materials};
        }''')
        earned=current['earned']['materials']
        expect(meter).to_contain_text(f"Materials earned toward unlock: {earned} / {price['target']}")
        expect(meter).to_contain_text(f'Last farm job: +{last_grant} Materials')
        expect(meter).to_contain_text(f"Materials to spend: {current['balances']['materials']} · Build cost: {price['cost']} Materials")
        track=meter.get_by_role('progressbar',name='Materials earned toward Wind Farm',exact=True)
        expect(track).to_have_attribute('max',str(price['target']))
        expect(track).to_have_attribute('value',str(min(earned,price['target'])))
        expect(wind.locator('.p1-building-title')).to_be_focused()
        expect(meter).to_be_in_viewport()
        expect(catalog.locator('#p3LearningFeedback.show')).to_have_count(0)
        assert current['farms']==0 and current['tech']==original['tech']
        research=wind.get_by_role('button',name='Review Wind Farm research',exact=True)
        if ready:
            expect(research).to_have_count(0)
            return
        research.scroll_into_view_if_needed()
        assert research.evaluate('''b=>{const r=b.getBoundingClientRect();
            return r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }'''), 'short-phone Research remains an honest, reachable next step'

    assert_meter(reward['granted'])
    if not ready:
        # Actual Research navigation (not just an elementFromPoint assertion).
        # Keep the same genuine project and bonus after a read-only round trip.
        research=wind.get_by_role('button',name='Review Wind Farm research',exact=True)
        research_balance=page.evaluate("()=>state.research")
        if page.viewport_size['height']<=500:
            research.focus();research.press('Enter')
        else:
            research.tap()
        panel=page.locator('#researchTab')
        expect(shell).to_have_attribute('data-view','research')
        expect(panel.get_by_role('heading',name='Research for Wind Farm')).to_be_visible()
        expect(panel.locator('[data-legacy-tech="arrays"]')).to_be_visible()
        panel.get_by_role('button',name='Back to Wind Farm',exact=True).tap()
        expect(shell).to_have_attribute('data-view','city')
        expect(catalog.locator('[data-review-card="solar"]')).to_be_visible()
        expect(manager).to_be_hidden()
        assert structures()==earned_structures and before()==result
        assert page.evaluate("()=>state.research")==research_balance
        assert_meter(reward['granted'])
        print(f"Explicit Wind Farm Research return {page.viewport_size}: true hit target, actual read-only Research and Back, exact upgraded Park retained: OK",flush=True)
    saved_receipt=page.evaluate("()=>JSON.stringify(state.learningCity.pending.windMaterials)")
    training_count=page.evaluate("()=>state.learningCity.history.length")
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=20000)
    if shell.get_attribute('data-view')!='city': tab('city')
    expect(page.locator('#p1BuildFab')).to_be_visible(timeout=20000)
    view_farm(locked=not ready)
    expect(catalog.locator('[data-review-card="solar"]')).to_be_visible()
    assert before()==result, (before(),result)
    assert structures()==earned_structures
    expect(manager).to_be_hidden()
    assert_meter(reward['granted'])
    print(f"Wind Farm resource job {viewport} ({'ready' if ready else 'Research locked'}): wallet gap, no example/wrong payout, explicit same blueprint return and no auto-spend: OK",flush=True)
    print(f"Wind Farm goal receipt {viewport} ({'ready' if ready else 'Research locked'}): genuine Stock judge, correct reward and Build button, no auto-spending, reload retained receipt: OK",flush=True)
    if ready:
        # The actual learned-and-funded blueprint must not bypass the new
        # placement decision. Buy the exact priced card, cancel twice and
        # cold reopen the owned item before placing on a player-selected lot.
        def touch_control(button):
            button.scroll_into_view_if_needed()
            hit=button.evaluate("""b=>{const r=b.getBoundingClientRect();return {
              x:r.x+r.width/2,y:r.y+r.height/2,ok:Math.min(r.width,r.height)>=44&&
              [.1,.5,.9].every(a=>[.1,.5,.9].every(c=>b.contains(document.elementFromPoint(r.left+r.width*a,r.top+r.height*c))))}}""")
            assert hit['ok'],hit
            page.touchscreen.tap(hit['x'],hit['y'])
        def goal_state():
            return page.evaluate("()=>state.learningCity.buildReady")
        def paid_boundary():
            return page.evaluate("""()=>({owned:[...state.buildings],resources:Codeopolis.ConceptResources.balances(state),
              solved:[...state.solved],xp:state.xp,solves:state.codingRewards.solves,history:state.codingRewards.history,
              tech:[...state.tech],drafts:{...state.attempts},placed:Codeopolis.game.world.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y,placedAt:b.tile.placedAt}))})""")
        def trace():
            page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,e=window.__learnedPlacement={spends:[],placed:[],goals:[],dom:[],purchase:[]};
              const econ=C.MultiResourceEconomy,original=econ.purchaseBuilding;
              econ.purchaseBuilding=function(world,state,id){
                const before={money:state.money,resources:C.ConceptResources.balances(state)};
                try{return original.apply(this,arguments)}
                finally{e.purchase.push({id,before,after:{money:state.money,resources:C.ConceptResources.balances(state)}})}
              };
              C.events.on('economy:spent',r=>{if(r.source==='building:solar')e.spends.push(r)});
              C.events.on('placement:confirmed',r=>e.placed.push(r));
              C.events.on('learning-city:goal-built',r=>e.goals.push(r));
              document.addEventListener('pointerdown',r=>{if(r.target===C.phaserCity.game.canvas||r.target.closest?.('[data-build-id="solar"],[data-placement-cancel]'))
                e.dom.push({trusted:r.isTrusted,type:r.pointerType,canvas:r.target===C.phaserCity.game.canvas,button:r.target.closest?.('button')?.textContent});},true);
            }""")
        def events():return page.evaluate('()=>window.__learnedPlacement')
        hud=page.locator('.p1-placement-hud')
        page.set_viewport_size({'width':390,'height':500});CITY.R14.wait_city(page)
        expect(wind.get_by_text('Goal ready',exact=True)).to_be_visible()
        goal=goal_state();assert goal['buildingId']=='solar' and goal['site'] is None,goal
        cost=page.evaluate("()=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'solar').economyCost")
        before_purchase=paid_boundary();trace()
        touch_control(actual_build)
        expect(hud).to_contain_text('Place Wind Farm')
        assert goal_state()==goal and structures()==earned_structures,'Blueprint purchase must not auto-place or retire the goal'
        paid=paid_boundary()
        assert paid['owned'].count('solar')==before_purchase['owned'].count('solar')+1 and paid['placed']==before_purchase['placed']
        assert all(paid['resources'][k]==before_purchase['resources'][k]-v for k,v in cost['resources'].items()),(paid,before_purchase,cost)
        assert len(events()['spends'])==len(events()['purchase'])==1 and events()['spends'][0]['cost']==cost,events()
        purchase=events()['purchase'][0]
        assert purchase['after']['money']==purchase['before']['money']-cost['money'],purchase
        assert events()['placed']==events()['goals']==[]
        touch_control(hud.get_by_role('button',name='Cancel',exact=True));expect(hud).to_be_hidden()
        assert paid_boundary()==paid and goal_state()==goal
        # A real short-phone cold reopen preserves the goal and paid item.
        page.set_viewport_size({'width':320,'height':390})
        page.reload(wait_until='domcontentloaded');CITY.R14.wait_city(page)
        assert paid_boundary()==paid and goal_state()==goal
        trace();view_farm(locked=False)
        expect(wind.get_by_text('Paid goal · Place',exact=True)).to_be_visible()
        expect(wind.locator('[data-catalog-cost]')).to_have_text('Already paid · No second payment')
        touch_control(actual_build);expect(hud).to_contain_text('Place Wind Farm')
        assert paid_boundary()==paid and goal_state()==goal
        touch_control(hud.get_by_role('button',name='Cancel',exact=True));expect(hud).to_be_hidden()
        assert paid_boundary()==paid and goal_state()==goal and events()['spends']==[]
        view_farm(locked=False);touch_control(actual_build)
        expect(hud).to_contain_text('Place Wind Farm')
        CITY.R14.wait_city(page)
        aims=CITY.R14.aimed_map_points(page);assert aims
        site=aims[0];tap_build(page,site)
        expect(hud).to_be_hidden()
        actual=paid_boundary()
        assert len(actual['placed'])==len(paid['placed'])+1 and all(p in actual['placed'] for p in paid['placed']),(actual,paid)
        for key in ('owned','resources','solved','xp','solves','history','tech','drafts'):assert actual[key]==paid[key],(key,actual,paid)
        assert goal_state() is None and len(events()['goals'])==len(events()['placed'])==1,events()
        placed=events()['placed'][0];goal_receipt=events()['goals'][0]
        assert placed['fromInventory'] and [placed['x'],placed['y']]==[site['x'],site['y']] and placed['id']=='solar',placed
        assert goal_receipt['buildingId']=='solar' and goal_receipt['site']=={'x':site['x'],'y':site['y']} and goal_receipt['placedAt']==placed['placedAt'],goal_receipt
        assert events()['spends']==events()['purchase']==[] and any(d['trusted'] and d['type']=='touch' and d['canvas'] for d in events()['dom']),events()
        page.reload(wait_until='domcontentloaded');CITY.R14.wait_city(page)
        assert paid_boundary()==actual and goal_state() is None
        expect(hud).to_be_hidden()
        expect(page.locator('.city-placement-cue')).to_have_count(0)
        print('Learned Wind Farm actual ready goal: 390x500 exact price once and cancel, 320x390 cold owned resume/cancel/selected trusted plot, one identical goal receipt, no extra debit/reward and durable clear',goal_receipt,flush=True)
        return
    catalog.get_by_role('button',name='Close building catalog').tap()
    tab('challenge')
    expect(editor).to_have_value(correct)
    pre_replay_awards=awards()
    expect(submit).to_be_enabled(timeout=25000)
    submit.tap()
    page.wait_for_function("prior=>state.codingRewards.solves===prior+1",arg=result['ledger'],timeout=25000)
    page.wait_for_function("()=>!state.learningCity.active")
    assert page.evaluate("()=>JSON.stringify(state.learningCity.pending.windMaterials)")==saved_receipt
    assert page.evaluate("()=>state.learningCity.history.length")==training_count
    replay = before()
    replay_awards=awards()[len(pre_replay_awards):]
    replay_entry=page.evaluate("()=>state.codingRewards.history.at(-1)")
    credited=[entry['amount'] for entry in replay_awards if entry['id']=='materials' and entry['concept']=='One Pass']
    assert credited==([replay_entry['granted']] if replay_entry['granted'] else []), (replay_entry,replay_awards)
    if close.is_visible(): close.tap()
    tab('city')
    view_farm()
    expect(meter).to_contain_text(f"Last farm job: +{reward['granted']} Materials")
    print(f'Wind Farm Materials meter {viewport}: actual award and separate threshold/wallet/research, real judge, focused exact card after reload, no duplicate training receipt on replay: OK',flush=True)
    print(f'Wind Farm named Materials job {viewport}: truthful locked prerequisite, exact draft and no launch reward, one real Stock pass, return to Wind Farm without buying Research or a farm: OK',flush=True)

def check_supply(page, _placed, editor, out):
    shell = page.locator('#codeopolisIonicShell')
    plot = CITY.snapshot(page)['structures'][0]
    assert plot['id'] == 'house', plot
    panel = page.locator('.r13-campaign-panel.show')
    receipt = panel.locator('[data-campaign-receipt]')
    def open_campaign():
        if not panel.is_visible():
            page.get_by_role('button', name=CAMPAIGN).filter(visible=True).tap(timeout=12000)
        expect(panel).to_be_visible()
    def road():
        return page.evaluate('p=>Codeopolis.game.world.buildingServiceStatus(p.x,p.y).roadConnected', plot)
    def reward_count():
        return page.evaluate("()=>state.codingRewards.solves")
    def touch_target(button):
        button.scroll_into_view_if_needed()
        assert button.evaluate("""b=>{const r=b.getBoundingClientRect();
            return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }"""), 'physical action must own a reachable 44px target'
    before = reward_count()
    assert not road()
    # This callback follows the genuine paid first placement immediately.
    # Household supplies are a real consumer recipe, not an operating
    # shortage until the actual builder finishes. Keep the real campaign
    # panel open through commissioning and prove the exact same residence
    # becomes eligible, rather than assuming placement == completion.
    page.wait_for_function("()=>!!Codeopolis.game?.world?.buildingSupplyStatus&&!!Codeopolis.InterviewCityCampaign",timeout=30000)
    initial = page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),j=w.constructionJobAt(p.x,p.y),st=w.buildingSupplyStatus(p.x,p.y);
      window.__residenceCommission=[];C.events.on('world:construction-complete',e=>{if(e.x===p.x&&e.y===p.y)window.__residenceCommission.push(e)});
      return {id:t.buildingId,at:t.placedAt,job:j,status:st.state,consumer:st.recipe?.consumer,owned:[...state.buildings],solves:state.codingRewards.solves};}""",plot)
    assert initial['id']=='house' and initial['consumer'] is True and initial['solves']==before,initial
    open_campaign()
    job = panel.locator('.r13-mission').filter(has_text='Earn supplies for Housing Block')
    pending=page.evaluate("""p=>{const w=Codeopolis.game.world,r=w.buildingSupplyStatus(p.x,p.y),j=w.constructionJobAt(p.x,p.y);
      return {job:j,state:r.state,offers:[...document.querySelectorAll('.r13-campaign-panel.show .r13-mission')].filter(n=>n.textContent.includes('Earn supplies for Housing Block')).length};}""",plot)
    if pending['job']:
        assert pending['state']=='construction' and pending['offers']==0,pending
    page.wait_for_function("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);return t?.buildingId==='house'&&t.placedAt===p.at&&!w.constructionJobAt(p.x,p.y)&&w.buildingSupplyStatus(p.x,p.y).state==='disconnected'}""",arg={**plot,'at':initial['at']},timeout=30000)
    commissioned=page.evaluate("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);return {at:t.placedAt,status:t.constructionStatus,events:window.__residenceCommission,owned:[...state.buildings],solves:state.codingRewards.solves}}""",plot)
    if initial['job']:
        assert commissioned['status']=='complete' and len(commissioned['events'])==1 and commissioned['events'][0]['placedAt']==initial['at'],(initial,commissioned)
    assert commissioned['at']==initial['at'] and commissioned['owned']==initial['owned'] and commissioned['solves']==before and not road(),commissioned
    print('Actual paid residence commissioning: no premature supply job, same identity and normal disconnected residence after genuine completion',initial,pending,commissioned,flush=True)
    expect(job).to_contain_text('Housing Block is a residence with no road connection.', timeout=4000)
    coding = job.get_by_role('button', name='Start supply practice', exact=True)
    preview=job.locator('[data-campaign-preview]')
    expect(preview).to_contain_text('Suggested problem: Valid Parentheses')
    expected=coding.get_attribute('data-campaign-challenge')
    assert expected=='valid-parens'
    resource_preview=job.locator('[data-campaign-resource]')
    expect(resource_preview).to_contain_text('Reward type: Trade')
    expect(resource_preview).to_contain_text('amount varies')
    assert resource_preview.get_attribute('data-campaign-resource')=='trade'
    assert reward_count()==before and not road(),'reading the suggested problem must not pay or connect the road'
    touch_target(coding)
    coding.tap()
    expect(shell).to_have_attribute('data-view','challenge')
    assert page.evaluate('()=>state.current')==expected,'started coding mission must match the advertised eligible problem'
    banner = page.locator('#worldMissionContext')
    expect(banner).to_contain_text('Valid Parentheses')
    expect(banner).to_contain_text('Passing Python earns Campaign progress and the usual coding rewards.')
    expect(banner).not_to_contain_text('visible city growth')
    submit = page.locator('#challengeTab').get_by_role('button', name=CHALLENGE)
    expect(submit).to_be_enabled(timeout=60000)
    editor.fill(WRONG)
    submit.tap()
    expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=30000)
    assert reward_count() == before and not road()
    editor.fill(VALID)
    submit.tap()
    reward = page.locator('#rewardOverlay.show')
    expect(reward).to_contain_text('CAMPAIGN · PYTHON PASSED', timeout=45000)
    expect(reward).to_contain_text('No road connection yet.')
    original = reward.get_by_role('button',name='Show original plot',exact=True)
    expect(original).to_be_focused()
    touch_target(original)
    expect(reward.get_by_role('button',name='Inspect bonus Recovery Park')).to_be_visible()
    assert not road() and reward_count() == before + 1
    assert page.evaluate('()=>state.codingRewards.history.at(-1).resourceId')=='trade', 'actual reward type must match the advertised category'
    grant=page.evaluate('()=>state.codingRewards.history.at(-1).granted')
    assert grant>0, 'fresh real supply solve should grant resources'
    actual_receipt=f'+{grant} Trade earned'
    original.tap()
    expect(shell).to_have_attribute('data-view','city')
    expect(page.locator('#p1BuildingManager .p1-manager-title')).to_contain_text('Housing Block')
    close = page.locator('#p1BuildingManager').get_by_role('button',name='Close',exact=True)
    if close.is_visible(): close.tap()
    open_campaign()
    expect(receipt).to_contain_text('Python passed · Earn supplies for Housing Block')
    expect(receipt).to_contain_text(actual_receipt)
    expect(job).to_have_count(0)
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=25000)
    if shell.get_attribute('data-view')!='city':
        shell.locator('ion-tab-button[data-tab="city"]').tap(timeout=15000)
    open_campaign()
    expect(receipt).to_contain_text('No road connection yet.')
    expect(receipt).to_contain_text(actual_receipt)
    assert reward_count()==before+1
    expect(job).to_have_count(0)
    roads = receipt.get_by_role('button',name='Open Roads',exact=True)
    touch_target(roads)
    roads.tap()
    expect(panel).not_to_be_visible()
    hud = page.locator('.p1-road-hud.show')
    expect(hud).to_be_visible()
    expect(hud.locator('button').first).to_be_focused()
    assert not road()
    guide = page.locator('.p1-first-road-guide')
    locate = hud.get_by_role('button',name='Show my house',exact=True)
    # Short screens may need the existing explicit locator instead of the initial
    # camera position. Either route uses the same outlined tile and real touch.
    expect(guide.filter(visible=True).or_(locate.filter(visible=True)).first).to_be_visible(timeout=12000)
    if locate.is_visible():
        touch_target(locate)
        locate.tap()
    target = page.wait_for_function("""() => {
      const e=document.querySelector('.p1-first-road-guide:not([hidden])');
      const s=Codeopolis.phaserCity.roads.scene;
      if(!e)return null;
      const r=e.getBoundingClientRect(),px=r.x+r.width/2,py=r.y+r.height/2;
      if(document.elementFromPoint(px,py)!==s.game.canvas)return null;
      const p=s.cameras.main.getWorldPoint(s.scale.transformX(px+scrollX),s.scale.transformY(py+scrollY));
      const tile=s.fromWorld(p.x,p.y),x=Number(e.dataset.x),y=Number(e.dataset.y);
      return tile.x===x&&tile.y===y?{x,y,px,py}:null;
    }""",timeout=12000).json_value()
    assert abs(plot['x']-target['x'])+abs(plot['y']-target['y'])==1, target
    tap_road(page,target['px'],target['py'],True)
    page.wait_for_function('p=>Codeopolis.game.world.buildingServiceStatus(p.x,p.y).roadConnected',arg=plot)
    hud.get_by_role('button',name='Done',exact=True).tap()
    open_campaign()
    expect(receipt).to_contain_text('Road connected.')
    expect(receipt).to_contain_text('No powered road connection yet.')
    assert reward_count() == before + 1
    if out:
        out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(out/'campaign-supply-390-500.png'))
    print('Campaign supply 390x500: real Python credit and bonus separate from original road, no duplicate card or credit, reload and focused real road action: OK',flush=True)
    check_recurrent_supply(page, editor, out)


def check_recurrent_supply(page, editor, out):
    # Isolated browser fixture: unlock the two intended Materials problems and
    # place a connected market after the preceding genuinely earned route.
    # Do not count the fixture's gates or building as player progression.
    shell=page.locator('#codeopolisIonicShell')
    panel=page.locator('.r13-campaign-panel.show')
    panel.get_by_role('button',name='Done',exact=True).tap()
    fixture=page.evaluate("""()=>{
      const C=Codeopolis,w=C.game.world;
      // Isolate this fixture from the previous earned route's bonus
      // construction and crisis scheduling. These are not the subject of this
      // test; the actual market rewards and production cycles still run.
      const removed=[];
      for(const b of w.placedBuildings())if(b.id!=='camp'){
        const job=w.constructionJobAt?.(b.x,b.y);
        const result=job?w.cancelConstruction(b.x,b.y):w.unplaceBuilding(b.x,b.y);
        removed.push({id:b.id,...result});
      }
      const crisis=C.CityCrisisSystem.ensure(state);
      crisis.active=null;crisis.pressureStreak={};crisis.lastResolvedAt=Date.now();
      state.buildings=['market'];
      state.eraLevel=Math.max(2,state.eraLevel);state.ageProgression=Object.assign({},state.ageProgression,{level:Math.max(2,state.ageProgression?.level||1)});
      state.tech=[...new Set([...state.tech,'maps','arrays'])];
      const fresh=new Set(['max-profit','longest-substring']);
      state.solved=CHALLENGES.filter(c=>!fresh.has(c.id)).map(c=>c.id);
      let target=null;
      for(let y=1;y<w.world.height&&!target;y++)for(let x=1;x<w.world.width&&!target;x++){
        const v=w.canPlaceBuilding('market',x,y),adj=w.tile(x-1,y);
        if(v.ok&&!adj?.buildingId&&!adj?.occupiedBy)target={x,y};
      }
      if(!target)return {error:'no valid market fixture plot'};
      const placed=w.placeBuilding('market',target.x,target.y,{construction:false});
      const road=w.setRoad(target.x-1,target.y,true);
      const materials=C.ConceptResources.balances(state).materials;
      if(materials)C.ConceptResources.spend(state,{materials},'test:initial-stock');
      C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.();
      C.phaserCity?.campaign?.render?.();
      w.select(-1,-1); // No selected tile: the actual Economy touch must locate the market.
      const market=w.buildingSupplyStatus(target.x,target.y);
      const needs=C.InterviewCityCampaign.snapshot(state,w).needs;
      const matching=needs.find(n=>n.kind==='supply'&&n.origin?.x===target.x&&n.origin?.y===target.y);
      return {target,placed,road,market,removed,structures:w.placedBuildings().map(b=>({id:b.id,x:b.x,y:b.y})),
        crisis:C.CityCrisisSystem.summary(state,w).active,needs,matching,
        preview:C.InterviewCityCampaign.previewChallenge(state,w,matching)?.id||null,
        eligible:CHALLENGES.filter(c=>fresh.has(c.id)&&unlocked(c)).map(c=>c.id)};
    }""")
    assert fixture.get('placed',{}).get('ok') and fixture.get('road',{}).get('ok'),fixture
    assert fixture['market']['state']=='shortage' and fixture['market']['missing']=={'materials':2},fixture
    assert set(fixture['eligible'])=={'max-profit','longest-substring'},fixture
    assert all(row.get('ok') for row in fixture['removed']),fixture
    assert [row['id'] for row in fixture['structures'] if row['id']!='camp']==['market'],fixture
    assert fixture['crisis'] is None and fixture['matching'] and fixture['preview'] in fixture['eligible'],fixture
    target=fixture['target']
    def open_jobs():
        if not panel.is_visible():
            page.get_by_role('button',name=CAMPAIGN).filter(visible=True).tap(timeout=12000)
        expect(panel).to_be_visible()
    job=panel.locator('.r13-mission[data-campaign-supply]').filter(has_text='Earn supplies for '+fixture['market']['name'])
    def start_job():
        button=job.get_by_role('button',name='Start supply practice',exact=True)
        print('Recurrent supply fixture: ',page.evaluate("""()=>({needs:Codeopolis.InterviewCityCampaign.snapshot(state,Codeopolis.game.world).needs,active:state.interviewCityCampaign.active,crisis:Codeopolis.CityCrisisSystem.summary(state,Codeopolis.game.world).active,panel:document.querySelector('.r13-campaign-panel')?.innerText})"""),flush=True)
        expect(job).to_have_count(1)
        expect(job.locator('[data-campaign-resource]')).to_contain_text('Reward type: Materials')
        button.scroll_into_view_if_needed()
        assert button.evaluate("""b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
        chosen=button.get_attribute('data-campaign-challenge')
        button.tap()
        expect(shell).to_have_attribute('data-view','challenge')
        assert page.evaluate('()=>state.current')==chosen
        return chosen
    solutions={
        'max-profit':'def max_profit(prices):\n    low = float("inf")\n    best = 0\n    for p in prices:\n        low = min(low, p)\n        best = max(best, p - low)\n    return best',
        'longest-substring':'def length_of_longest_substring(s):\n    left = 0\n    seen = set()\n    best = 0\n    for ch in s:\n        while ch in seen:\n            seen.remove(s[left])\n            left += 1\n        seen.add(ch)\n        best = max(best, len(seen))\n    return best',
    }
    def solves():
        return page.evaluate('()=>state.codingRewards.solves')
    baseline=solves()
    economy=page.get_by_role('region',name='City economy & supply chains')
    map_cue=page.locator('.r9-map-shortage:not([hidden])')
    market_key=page.evaluate('p=>["market",p.x,p.y,Codeopolis.game.world.tile(p.x,p.y).placedAt].join(":")',target)
    def map_state():
        return page.evaluate('''()=>{const C=Codeopolis,w=C.game.world,cam=C.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
          return {camera:[cam.scrollX,cam.scrollY,cam.zoom],selected:w.world.selected,solved:[...state.solved],resources:C.ConceptResources.balances(state),
            owned:[...state.buildings],active:state.interviewCityCampaign.active||null,history:state.interviewCityCampaign.history.length}}''')
    # Explicitly frame this isolated seeded market for geometry only, before
    # the trusted physical action. The action itself must not pan or select.
    for width,height in [(390,500),(320,390)]:
        page.set_viewport_size({'width':width,'height':height})
        page.evaluate('''p=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),v=s.toWorld(p.x,p.y);
          s.cameras.main.centerOn(v.x,v.y-40);s.persistCamera()}''',target)
        expect(map_cue).to_be_visible(timeout=10000)
        expect(map_cue).to_have_attribute('data-plot',market_key)
        expect(map_cue).to_have_text('Needs 2 Materials')
        # The viewport/camera change now has to reach the standing control
        # without a forced scene.refresh(). A real pinch and pan exercise the
        # gesture ownership path before reviewing the same exact market.
        if width==390:
            original=map_state()
            device=page.context.new_cdp_session(page)
            try:
                fingers=page.evaluate("""()=>{
                  const c=Codeopolis.phaserCity.game.canvas,r=c.getBoundingClientRect(),cam=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
                  for(let y=Math.max(0,r.top)+10;y<Math.min(innerHeight,r.bottom)-10;y+=8)
                    for(let x=Math.max(0,r.left)+36;x<Math.min(innerWidth,r.right)-36;x+=8)
                      if([-34,-20,20,34].every(dx=>document.elementFromPoint(x+dx,y)===c)){
                        const a=cam.zoom>2.1?34:20,b=a===34?20:34;
                        return {start:[{x:x-a,y,id:0},{x:x+a,y,id:1}],end:[{x:x-b,y,id:0},{x:x+b,y,id:1}]};
                      }return null;}
                """)
                assert fingers,'No actual two-finger canvas space for shortage map'
                page.evaluate("""()=>{window.__shortageGestures=[];const c=Codeopolis.phaserCity.game.canvas;
                  for(const type of ['pointerdown','pointermove','pointerup'])c.addEventListener(type,e=>window.__shortageGestures.push({type,trusted:e.isTrusted}),{passive:true})}""")
                device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':fingers['start']})
                expect(map_cue).not_to_be_visible()
                device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':fingers['end']})
                device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                page.wait_for_function('z=>Codeopolis.phaserCity.game.scene.getScene("CodeopolisCity").cameras.main.zoom!==z',arg=original['camera'][2])
                zoomed=map_state()['camera']
                moved=False
                for dx,dy in [(48,0),(-48,0),(0,48),(0,-48)]:
                    points=page.evaluate("""([dx,dy])=>{const c=Codeopolis.phaserCity.game.canvas,r=c.getBoundingClientRect();
                      for(let y=Math.max(0,r.top)+12;y<Math.min(innerHeight,r.bottom)-12;y+=8)
                        for(let x=Math.max(0,r.left)+12;x<Math.min(innerWidth,r.right)-12;x+=8)
                          if([0,.25,.5,.75,1].every(t=>document.elementFromPoint(x+dx*t,y+dy*t)===c))return [{x,y},{x:x+dx,y:y+dy}];
                      return null;}""",[dx,dy])
                    if not points:continue
                    device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[points[0]]})
                    expect(map_cue).not_to_be_visible()
                    device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[points[1]]})
                    device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                    if map_state()['camera']!=zoomed:moved=True;break
                assert moved,'Native canvas pan must change camera after pinch'
                assert {'pointerdown','pointermove','pointerup'}.issubset({e['type'] for e in page.evaluate('()=>window.__shortageGestures') if e['trusted']})
                assert {k:v for k,v in map_state().items() if k!='camera'}=={k:v for k,v in original.items() if k!='camera'}
            finally:
                device.detach()
            # Restore only the explicit fixture camera, not the map, UI or
            # economy. The live invalidation must recompute the target.
            page.evaluate('''camera=>{const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),c=s.cameras.main;
              c.setZoom(camera[2]);c.scrollX=camera[0];c.scrollY=camera[1];s.persistCamera()}''',original['camera'])
            expect(map_cue).to_be_visible(timeout=10000)
            expect(map_cue).to_have_attribute('data-plot',market_key)
            expect(map_cue).to_have_text('Needs 2 Materials')
            print('Actual trusted map shortage pinch and pan invalidates target, no world/ledger mutation; exact cue reappears',flush=True)
        geometry=map_cue.evaluate('''b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
          clear:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}}''')
        assert geometry['clear'] and min(geometry['w'],geometry['h'])>=44,geometry
        # DOM ownership alone misses occupied Phaser targets. Independently
        # project actual building sprite bounds and road/curb envelopes.
        covered=map_cue.evaluate("""b=>{const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main,
          c=s.game.canvas.getBoundingClientRect(),r=b.getBoundingClientRect(),wx=cam.scrollX+cam.width/2,wy=cam.scrollY+cam.height/2;
          const px=x=>c.left+((x-wx)*cam.zoom+cam.width/2)*c.width/cam.width,
            py=y=>c.top+((y-wy)*cam.zoom+cam.height/2)*c.height/cam.height;
          const overlap=(x,y,w,h)=>r.right>px(x)&&r.left<px(x+w)&&r.bottom>py(y)&&r.top<py(y+h);
          const covered=[];
          for(const [key,ref] of s.buildingRefs){const a=ref.image.getBounds();if(overlap(a.x,a.y,a.width,a.height))covered.push('building:'+key)}
          for(const road of s.snapshot.roads){const p=s.toWorld(road.x,road.y);if(overlap(p.x-32,p.y-30,72,46))covered.push('road:'+road.x+','+road.y)}
          return covered}""")
        assert not covered,('Map shortage covers occupied art',covered,geometry)
        before=map_state()
        page.evaluate("""()=>{window.__shortageTap=null;document.addEventListener('click',e=>{const b=e.target.closest?.('.r9-map-shortage');
          window.__shortageTap={trusted:e.isTrusted,key:b?.dataset.plot||null}},{once:true,capture:true})}""")
        if out:page.screenshot(path=str(out/f'map-shortage-{width}-{height}.png'))
        page.touchscreen.tap(geometry['x'],geometry['y'])
        expect(economy).to_be_visible()
        expect(map_cue).to_have_count(0)
        assert page.evaluate('()=>window.__shortageTap')=={'trusted':True,'key':market_key}
        assert map_state()==before and solves()==baseline,(before,map_state())
        row=economy.locator(f'[data-r9-review][data-r9-plot="{market_key}"]')
        expect(row.locator('strong')).to_be_focused()
        expect(row).to_contain_text('Needs 2 Materials')
        action=row.locator('[data-r9-earn]')
        expect(action).to_have_attribute('data-r9-challenge',fixture['preview'])
        action.scroll_into_view_if_needed()
        assert action.evaluate('b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
        economy.get_by_role('button',name='Done',exact=True).tap()
        expect(economy).not_to_be_visible()
        assert map_state()==before
        print('Map shortage cue isolated exact market: trusted review, no camera/selection/job/credit',width,height,geometry,flush=True)
    # Enter and leave the actual road tool without painting; the map cue must
    # not take ownership of a road gesture or launch an operating job.
    road_before=page.evaluate("()=>Codeopolis.game.world.roadTiles().map(t=>[t.x,t.y])")
    page.locator('#p1RoadFab').tap()
    expect(page.locator('.p1-road-hud.show')).to_be_visible()
    expect(map_cue).not_to_be_visible()
    page.locator('.p1-road-hud.show').get_by_role('button',name='Done',exact=True).tap()
    assert page.evaluate("()=>Codeopolis.game.world.roadTiles().map(t=>[t.x,t.y])")==road_before
    assert solves()==baseline
    page.set_viewport_size({'width':390,'height':500})
    page.evaluate('''p=>{const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),v=s.toWorld(p.x,p.y);
      s.cameras.main.centerOn(v.x,v.y-40);s.persistCamera()}''',target)
    expect(map_cue).to_be_visible(timeout=10000)
    expect(map_cue).to_have_attribute('data-plot',market_key)
    economy_fab=page.locator('.r9ef')
    expect(economy_fab).to_be_attached()
    if not economy_fab.is_visible():
        page.locator('.hud-dock-more').filter(visible=True).tap()
    expect(economy_fab).to_be_visible()
    economy_fab.tap()
    economy=page.get_by_role('region',name='City economy & supply chains')
    expect(economy).to_be_visible()
    market_row=economy.locator('.r9row').filter(has_text=fixture['market']['name'])
    expect(market_row).to_contain_text('Needs 2 Materials')
    expect(market_row).to_contain_text('Inputs: 2 Materials')
    inspect=market_row.get_by_role('button',name='Inspect '+fixture['market']['name'],exact=True)
    inspect.scroll_into_view_if_needed()
    done=economy.get_by_role('button',name='Done',exact=True)
    for control in [inspect,done]:
        assert control.evaluate("""b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
    assert page.evaluate('()=>Codeopolis.game.world.world.selected') is None and solves()==baseline
    inspect.tap()
    expect(economy).not_to_be_visible()
    assert page.evaluate('()=>Codeopolis.game.world.world.selected')==target and solves()==baseline
    print('Economy 390x500 (isolated fixture): named shortages, fixed Done, exact 44px Inspect and no credit or automatic job: OK',flush=True)
    inspector=page.locator('#p1BuildingManager:not(.hidden)')
    supply_card=inspector.get_by_role('region',name='Operating supplies')
    expect(supply_card).to_contain_text('Needs: 2 Materials')
    expect(supply_card).to_contain_text('Suggested problem:')
    supply_button=supply_card.get_by_role('button',name='Earn Materials',exact=True)
    supply_button.scroll_into_view_if_needed()
    assert supply_button.evaluate("""b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
    first=supply_button.get_attribute('data-supply-job')
    assert first in solutions and solves()==baseline
    # Keep the original actual Inspector proof, then test direct Economy
    # launch/resume at both compact phone sizes with this isolated market.
    original_draft=page.evaluate('id=>state.attempts[id]||null',first)
    origin_before=page.evaluate('p=>({id:"market",x:p.x,y:p.y,placedAt:Codeopolis.game.world.tile(p.x,p.y).placedAt})',target)
    close_inspector=inspector.get_by_role('button',name='Close',exact=True)
    close_inspector.tap()
    opened=None
    for width,height in [(390,500),(320,390)]:
        page.set_viewport_size({'width':width,'height':height})
        if not economy_fab.is_visible():page.locator('.hud-dock-more').filter(visible=True).tap()
        expect(economy_fab).to_be_visible();economy_fab.tap()
        expect(economy).to_be_visible()
        direct=market_row.locator('[data-r9-earn]')
        expect(direct).to_have_attribute('data-r9-challenge',first)
        expect(market_row.locator('.r9job')).to_contain_text('earns Materials')
        expect(direct).to_have_text('Earn Materials' if opened is None else 'Resume Materials job')
        direct.scroll_into_view_if_needed()
        geometry=direct.evaluate('''b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
          clear:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}}''')
        assert geometry['clear'] and min(geometry['w'],geometry['h'])>=44,geometry
        assert done.evaluate('b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
        before_direct=page.evaluate('''()=>({history:state.interviewCityCampaign?.history?.length||0,solved:[...state.solved],
          resources:Codeopolis.ConceptResources.balances(state),owned:[...state.buildings]})''')
        page.evaluate("""()=>{window.__economyEarnTouch=null;document.addEventListener('click',e=>{const b=e.target.closest?.('[data-r9-earn]');
          window.__economyEarnTouch={trusted:e.isTrusted,key:b?.dataset.r9Challenge||null}},{once:true,capture:true})}""")
        if out:page.screenshot(path=str(out/f'economy-direct-supply-{width}-{height}.png'))
        page.touchscreen.tap(geometry['x'],geometry['y'])
        expect(shell).to_have_attribute('data-view','challenge')
        expect(economy).not_to_be_visible()
        assert page.evaluate('()=>window.__economyEarnTouch')=={'trusted':True,'key':first}
        active=page.evaluate('()=>state.interviewCityCampaign.active')
        assert active['challengeId']==first and all(active['origin'][k]==origin_before[k] for k in origin_before),active
        if opened is None:opened=active
        else:assert active['startedAt']==opened['startedAt'],(active,opened)
        assert solves()==baseline
        after_direct=page.evaluate('''()=>({history:state.interviewCityCampaign?.history?.length||0,solved:[...state.solved],
          resources:Codeopolis.ConceptResources.balances(state),owned:[...state.buildings]})''')
        assert after_direct==before_direct,(before_direct,after_direct)
        assert page.evaluate('id=>state.attempts[id]||null',first)==original_draft
        shell.locator('ion-tab-button[data-tab="city"]').tap()
        expect(shell).to_have_attribute('data-view','city')
        if close_inspector.is_visible():close_inspector.tap()
        expect(map_cue).to_have_count(0)
        print('Economy direct exact matching supply launch/resume, isolated fixture',width,height,active['origin'],geometry,flush=True)
    page.set_viewport_size({'width':390,'height':500})
    if not economy_fab.is_visible():page.locator('.hud-dock-more').filter(visible=True).tap()
    economy_fab.tap();expect(economy).to_be_visible()
    inspect.tap();expect(inspector).to_be_visible()
    expect(supply_button).to_have_attribute('data-supply-job',first)
    supply_button.tap()
    expect(shell).to_have_attribute('data-view','challenge')
    assert page.evaluate('()=>state.current')==first and solves()==baseline
    assert page.evaluate('p=>state.interviewCityCampaign.active.origin.x===p.x&&state.interviewCityCampaign.active.origin.y===p.y',target)
    print('Campaign market inspector 390x500 (isolated fixture): actual missing Materials and 44px direct matching job; no credit or plot retarget on launch: OK',flush=True)
    editor.fill(solutions[first])
    submit=page.locator('#challengeTab').get_by_role('button',name=CHALLENGE)
    expect(submit).to_be_enabled(timeout=60000)
    submit.tap()
    reward=page.locator('#rewardOverlay.show')
    expect(reward).to_contain_text('CAMPAIGN · PYTHON PASSED',timeout=45000)
    assert solves()==baseline+1
    earned=page.evaluate('()=>state.interviewCityCampaign.lastCompleted')
    assert earned['challengeId']==first and earned['codingReward']['resourceId']=='materials' and earned['codingReward']['granted']>0,earned
    expect(reward.locator('[data-campaign-reward-credit]')).to_have_text(f"+{earned['codingReward']['granted']} Materials earned")
    expect(reward.locator('[data-campaign-reward-status]')).to_contain_text('Supplies available · ready for the next production cycle.')
    expect(reward.locator('[data-campaign-reward-status]')).to_contain_text('Recipe output: 3 Trade when it runs.')
    expect(reward.locator('[data-supply-outcome="ready"]')).to_be_visible()
    original=reward.get_by_role('button',name='Show original plot',exact=True)
    original.scroll_into_view_if_needed()
    assert original.evaluate("""b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
    original.tap()
    expect(shell).to_have_attribute('data-view','city')
    assert page.evaluate('()=>Codeopolis.game.world.world.selected')==target and solves()==baseline+1
    expect(map_cue).not_to_be_visible()
    close=page.locator('#p1BuildingManager').get_by_role('button',name='Close',exact=True)
    if close.is_visible(): close.tap()
    # A real accepted mission persists the supplied market; the old shortage
    # control and its observer state must not survive the cold renderer reload.
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=25000)
    if shell.get_attribute('data-view')!='city':
        shell.locator('ion-tab-button[data-tab="city"]').tap(timeout=15000)
    page.wait_for_function("""p=>{const C=Codeopolis,w=C.game?.world,s=C.phaserCity?.game?.scene?.getScene('CodeopolisCity');
      const supply=w?.buildingSupplyStatus?.(p.x,p.y);return s?.sys?.isActive?.()&&w?.tile(p.x,p.y)?.placedAt===p.placedAt&&supply?.state==='running'&&C.ConceptResources.balances(state).materials>=2}""",arg=origin_before,timeout=25000)
    assert solves()==baseline+1
    expect(map_cue).to_have_count(0)
    open_jobs()
    live_receipt=panel.locator('[data-campaign-receipt]')
    expect(live_receipt).to_have_attribute('data-supply-outcome','ready')
    expect(live_receipt).to_contain_text('Supplies available')
    panel.get_by_role('button',name='Done',exact=True).tap()
    # Execute actual supply-chain cycles, not a fabricated balance. The market
    # consumes Materials independently of whether its power service is connected.
    depletion=page.evaluate("""p=>{
      const C=Codeopolis,w=C.game.world,before=C.ConceptResources.balances(state).materials;
      // Isolate the market's real conversion. Any unrelated bonus structure
      // from the first accepted job is not part of this economy fixture.
      const removed=[];
      for(const b of w.placedBuildings())if(b.id!=='camp'&&(b.x!==p.x||b.y!==p.y)){
        const job=w.constructionJobAt?.(b.x,b.y);
        removed.push(job?w.cancelConstruction(b.x,b.y):w.unplaceBuilding(b.x,b.y));
      }
      // Keep the original inspector open as genuine production runs; the
      // receipt must update without claiming the recipe forecast as output.
      w.select(p.x,p.y);
      let cycles=0,marketProduced=0,marketRan=0,lastActual=null;
      while(C.ConceptResources.balances(state).materials>=2&&cycles<40){
        const cycle=C.CitySupplyRuntime.cycle(state,w);cycles++;
        const produced=cycle.rows.find(row=>row.x===p.x&&row.y===p.y&&row.id==='market');
        if(produced?.ran){marketRan++;marketProduced+=produced.produced?.trade||0;lastActual=produced.row;}
      }
      C.phaserCity?.campaign?.render?.();
      return {before,cycles,removed,marketRan,marketProduced,lastActual,receipt:C.CitySupplyRuntime.latestProduction(state,w,p.x,p.y),after:C.ConceptResources.balances(state).materials,status:w.buildingSupplyStatus(p.x,p.y).state};
    }""",target)
    assert all(row.get('ok') for row in depletion['removed']),depletion
    assert depletion['cycles']>0 and depletion['after']<2 and depletion['status']=='shortage',depletion
    assert depletion['marketRan']>0 and depletion['marketProduced']>0,depletion
    actual=depletion['lastActual']; receipt=depletion['receipt']
    assert receipt==actual,depletion
    production=inspector.get_by_role('region',name='Last production',exact=True)
    expected_output=(f"+{actual['outputs']['trade']} Trade" if actual['outputs'].get('trade') else 'No supplies stored (storage full)')
    # Same actual record and selected plot at each real short-phone viewport;
    # Close remains above scrollable content, with all 9 hit points owned.
    for width,height in [(390,500),(320,390)]:
        page.set_viewport_size({'width':width,'height':height})
        expect(production.locator('[data-production-output]')).to_have_text(expected_output)
        expect(production.locator('[data-production-input]')).to_have_text('Used 2 Materials')
        expect(production.locator('[data-production-cycle]')).to_have_text(f"Last production · Cycle {actual['cycle']}")
        production.scroll_into_view_if_needed()
        print('Actual production inspector geometry',width,height,production.evaluate("""p=>{
          const manager=p.closest('#p1BuildingManager'),details=p.closest('.p1-plot-details'),quote=manager.querySelector('.p1-upgrade-quote');
          const measure=e=>{if(!e)return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {top:r.top,bottom:r.bottom,height:r.height,
            clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,scrollTop:e.scrollTop,overflow:s.overflowY,flex:s.flex}};
          return {viewport:innerHeight,manager:measure(manager),details:measure(details),receipt:measure(p),
            quote:measure(quote),quoteInDetails:details.contains(quote),
            funding:measure(manager.querySelector('[data-upgrade-funding]')),actions:measure(manager.querySelector('.p1-manager-actions'))};
        }"""),flush=True)
        expect(production).to_be_in_viewport()
        assert close.evaluate("""b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44&&[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}""")
        assert solves()==baseline+1 and page.evaluate('()=>Codeopolis.game.world.world.selected')==target
        if out:page.screenshot(path=str(out/f'actual-market-output-{width}-{height}.png'))
    print('City production receipt 390x500 and 320x390: exact last actual capacity-limited Trade and consumed Materials, stable plot, no extra credit, Close owns all 9 points: OK',flush=True)
    close.tap()
    expect(inspector).not_to_be_visible()
    page.set_viewport_size({'width':390,'height':500})
    open_jobs()
    expect(panel.locator('[data-campaign-receipt]')).to_have_attribute('data-supply-outcome','shortage')
    expect(panel.locator('[data-campaign-receipt]')).to_contain_text('Still needed:')
    expect(panel.locator('[data-campaign-receipt]')).not_to_contain_text('Supplies available')
    print('City supply payoff 390x500: real Materials receipt, forecast ready, exact touch return, real Trade output, later shortage replaces readiness without extra credit: OK',flush=True)
    expect(job).to_contain_text('Try a fresh matching problem.')
    assert solves()==baseline+1
    expect(panel.locator('[data-campaign-receipt]')).to_contain_text('Materials earned')
    if out:page.screenshot(path=str(out/'campaign-recurrent-materials-390-500.png'))
    second=start_job()
    assert second in solutions and second!=first and solves()==baseline+1
    editor.fill(solutions[second])
    expect(submit).to_be_enabled(timeout=60000)
    submit.tap()
    expect(reward).to_contain_text('CAMPAIGN · PYTHON PASSED',timeout=45000)
    assert solves()==baseline+2
    paid=page.evaluate('()=>state.interviewCityCampaign.lastCompleted')
    assert paid['challengeId']==second and paid['codingReward']['resourceId']=='materials' and paid['codingReward']['granted']>0,paid
    print('Campaign recurrent supply 390x500 (seeded market/gates): two genuine distinct Materials Python submissions, production depletion between, exact follow-up preview and no browsing credit: OK',flush=True)
    # Second genuinely judged Materials payout finances another actual market
    # cycle. Return by the earned route, close the inspector and view its plot.
    reward.get_by_role('button',name='Show original plot',exact=True).tap()
    expect(shell).to_have_attribute('data-view','city')
    if close.is_visible():close.tap()
    expect(inspector).not_to_be_visible()
    page.evaluate("""p=>{
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      C.game.phase11.ui.setPref('reducedMotion',true);
      w.select(-1,-1);const pos=s.toWorld(p.x,p.y);s.cameras.main.centerOn(pos.x,pos.y-35);
      s.refresh();
    }""",target)
    cue_errors=[]
    def capture_cue_error(message):
        if message.type=='error':cue_errors.append(message.text[:500])
    page.on('console',capture_cue_error)
    cue=page.evaluate("""p=>{
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const cycle=C.CitySupplyRuntime.cycle(state,w),actual=cycle.rows.find(r=>r.x===p.x&&r.y===p.y&&r.id==='market')?.row;
      const k=`${p.x},${p.y}`,before=s.productionCues?.get(k),old=before?.label,timer=before?.timer;
      const beforeDecision=before?.lastDecision||s.productionCueDecision,beforeGate=C.SupplyChainVisuals.gateState(s);
      s.refresh();const after=s.productionCues?.get(k),label=after?.label;
      const afterDecision=after?.lastDecision||s.productionCueDecision,afterGate=C.SupplyChainVisuals.gateState(s);
      return {actual,beforeDecision,afterDecision,beforeGate,afterGate,installed:!!C.PhaserCityScene.prototype.__r9SupplyVisuals,
        text:label?.text,static:label?.alpha===1,nonInteractive:!label?.input,replaced:!!old&&old!==label,
        sameTimer:!!timer&&after?.timer===timer,count:s.productionCues?.size||0,comfort:C.CityPayoff.reducedMotion()};
    }""",target)
    if out:page.screenshot(path=str(out/'actual-map-production-cue-390-500.png'))
    page.remove_listener('console',capture_cue_error)
    print('City map actual cue diagnostics:',cue,'console_errors:',cue_errors,flush=True)
    assert cue.get('actual',{}).get('outputs',{}).get('trade',0)>0,cue
    for key in ('beforeDecision','afterDecision'):
        placement=cue[key]
        assert placement['code']=='visible' and placement['projection']['fullFit'] and all(p['owned'] for p in placement['projection']['points']),cue
        if placement['placement']!='badge':
            assert placement['placement'] in ('below','left','right') and (not placement['primaryProjection']['fullFit'] or not all(p['owned'] for p in placement['primaryProjection']['points'])),cue
    assert cue['text']==f"+{cue['actual']['outputs']['trade']} Trade" and cue['static'] and cue['nonInteractive'] and cue['replaced'] and cue['sameTimer'] and cue['count']<=3 and cue['comfort'],cue
    assert solves()==baseline+2
    page.wait_for_function("""p=>!Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').productionCues?.has(`${p.x},${p.y}`)""",arg=target,timeout=5000)
    print('City actual map production 390x500: genuine Trade, fully visible nine-point cue, safe nearby edge fallback, static Comfort, survives redraw with original timer then expires; no coding credit: OK',flush=True)


    check_upgrade_funding(page, editor, out, target)


def check_upgrade_funding(page, editor, out, target):
    # Reuse the connected Market from the actual production route. Set an
    # isolated wallet and eligible challenges; do not synthesize the award,
    # completed campaign receipt, upgrade, or any interaction.
    shell=page.locator('#codeopolisIonicShell')
    inspector=page.locator('#p1BuildingManager:not(.hidden)')
    quote=inspector.get_by_role('region',name='Building upgrade')
    reward=page.locator('#rewardOverlay.show')
    solutions={
        'contains-duplicate':'def contains_duplicate(nums):\n    return len(set(nums)) != len(nums)',
        'group-anagrams':'def group_anagrams(strs):\n    groups = {}\n    for word in strs:\n        groups.setdefault(tuple(sorted(word)), []).append(word)\n    return list(groups.values())',
    }
    def state_snapshot():
        return page.evaluate("""p=>{
          const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y);
          return {level:w.buildingLevel(p.x,p.y),placedAt:t.placedAt,selected:w.world.selected,
            cost:w.multiResourceUpgradeCost(p.x,p.y),wallet:C.ConceptResources.balances(state),
            money:state.money,solves:state.codingRewards.solves,receipt:state.interviewCityCampaign.lastCompleted,
            active:state.interviewCityCampaign.active,drafts:{two:state.attempts['two-sum'],array:state.attempts['max-profit']}};
        }""",target)
    def touch(control):
        control.scroll_into_view_if_needed()
        expect(control).to_be_in_viewport()
        hit=control.evaluate("""b=>{
          const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          const owned=b.contains(document.elementFromPoint(x,y));
          window.upgradeTouch=null;
          b.addEventListener('click',e=>window.upgradeTouch={trusted:e.isTrusted,owned:b.contains(e.target)},{once:true});
          return {x,y,owned,size:Math.min(r.width,r.height)};
        }""")
        assert hit['owned'] and hit['size']>=44,hit
        if control.get_attribute('data-upgrade-funding'):
            print('Funding quote owned scroll target:',control.evaluate("""b=>{
              const quote=b.closest('.p1-upgrade-quote'),details=b.closest('.p1-plot-details');
              const r=b.getBoundingClientRect(),d=details?.getBoundingClientRect();
              return {quoteInDetails:!!details&&details.contains(quote),button:{top:r.top,bottom:r.bottom,height:r.height},
                details:d?{top:d.top,bottom:d.bottom,height:d.height,scrollTop:details.scrollTop}:null};
            }"""),flush=True)
            assert control.evaluate("""b=>{const d=b.closest('.p1-plot-details')?.getBoundingClientRect(),r=b.getBoundingClientRect();return !!d&&r.top>=d.top-1&&r.bottom<=d.bottom+1}""")
        page.touchscreen.tap(hit['x'],hit['y'])
        assert page.evaluate('()=>window.upgradeTouch')=={'trusted':True,'owned':True}
    fixture=page.evaluate("""p=>{
      const C=Codeopolis,w=C.game.world;
      // Pause passive supply-chain conversions so wallet deltas are exactly
      // the accepted coding grant and the later explicit purchase.
      C.CitySupplyRuntime.setEnabled(state,false);
      const fresh=new Set(['contains-duplicate','group-anagrams']);
      state.solved=CHALLENGES.filter(c=>!fresh.has(c.id)).map(c=>c.id);
      C.CityCrisisSystem.ensure(state).active=null;
      C.CityCrisisSystem.ensure(state).lastResolvedAt=Date.now();
      const t=w.tile(p.x,p.y);
      const eligible=[...fresh].map(id=>CHALLENGES.find(c=>c.id===id)).filter(c=>c&&unlocked(c)
        &&C.ConceptResources.rewardFor({challenge:c}).resourceId==='trade').map(c=>c.id);
      return {level:w.buildingLevel(p.x,p.y),placedAt:t.placedAt,eligible};
    }""",target)
    assert fixture['level']==1 and set(fixture['eligible'])==set(solutions),fixture
    used=set();capacity_seen=0
    for width,height in [(320,390),(390,500)]:
        page.set_viewport_size({'width':width,'height':height})
        page.emulate_media(reduced_motion='reduce' if width==320 else 'no-preference')
        seeded=page.evaluate("""p=>{
          const C=Codeopolis,w=C.game.world,cost=w.multiResourceUpgradeCost(p.x,p.y);
          state.quality={...state.quality,reducedMotion:false};
          for(const [id,needed] of Object.entries(cost.resources)){
            const balance=C.ConceptResources.balances(state)[id],goal=needed-(id==='trade'?1:0);
            if(balance>goal)C.ConceptResources.spend(state,{[id]:balance-goal},'test:upgrade-wallet');
            if(balance<goal)C.ConceptResources.refund(state,{[id]:goal-balance});
          }
          state.money=Math.max(state.money,cost.money+100);
          w.select(p.x,p.y);persist(false);
          return {missing:C.MultiResourceEconomy.missing(state,cost),cost};
        }""",target)
        assert seeded['missing']=={'resources':{'trade':1}},seeded
        before=state_snapshot()
        expect(quote).to_be_visible(timeout=15000)
        expect(quote).to_contain_text('Missing:')
        expect(quote).to_contain_text('1 Trade')
        expect(inspector.locator('.p1-upgrade')).to_be_disabled()
        earn=quote.get_by_role('button',name='Earn missing supplies',exact=True)
        expect(earn).to_be_visible()
        chosen=earn.get_attribute('data-upgrade-funding')
        selection=page.evaluate("""({target,id})=>{
          const C=Codeopolis,w=C.game.world,t=w.tile(target.x,target.y);
          const c=CHALLENGES.find(c=>c.id===id),offer=C.InterviewCityCampaign.plotUpgradeOffer(state,w,{id:t.buildingId,...target,placedAt:t.placedAt});
          return {fresh:!state.solved.includes(id),unlocked:!!c&&unlocked(c),resource:c&&C.ConceptResources.rewardFor({challenge:c}).resourceId,
            expected:offer?.challenge?.id,need:offer?.need?.resource};
        }""",{'target':target,'id':chosen})
        assert chosen in solutions and chosen not in used and selection=={'fresh':True,'unlocked':True,'resource':'trade','expected':chosen,'need':'trade'},(chosen,selection)
        used.add(chosen)
        touch(earn)
        expect(shell).to_have_attribute('data-view','challenge')
        launched=state_snapshot()
        assert launched['active']['challengeId']==chosen and launched['active']['origin']['placedAt']==fixture['placedAt'],launched
        assert launched['wallet']==before['wallet'] and launched['level']==before['level'] and launched['solves']==before['solves'],launched
        assert launched['drafts']==before['drafts']
        editor.fill(solutions[chosen])
        submit=page.locator('#challengeTab').get_by_role('button',name=CHALLENGE)
        expect(submit).to_be_enabled(timeout=60000)
        submit.tap()
        expect(reward).to_contain_text('CAMPAIGN · PYTHON PASSED',timeout=45000)
        earned=state_snapshot()
        receipt=earned['receipt']
        assert receipt['challengeId']==chosen and receipt['need']['kind']=='upgrade' and receipt['need']['fromLevel']==before['level'],earned
        grant=receipt['codingReward']
        assert grant['resourceId']=='trade' and grant['granted']>0,grant
        assert earned['wallet']['trade']==before['wallet']['trade']+grant['granted'],earned
        assert earned['level']==before['level'] and earned['solves']==before['solves']+1,earned
        assert earned['cost']==before['cost'] and earned['drafts']==before['drafts'],earned
        expect(reward.locator('[data-campaign-reward-credit]')).to_have_text(f"+{grant['granted']} Trade earned")
        expect(reward.locator('[data-campaign-reward-status]')).to_contain_text('Nothing has been purchased')
        touch(reward.get_by_role('button',name='Review upgrade',exact=True))
        expect(shell).to_have_attribute('data-view','city')
        expect(quote).to_be_visible(timeout=15000)
        assert state_snapshot()['selected']==target
        expect(quote).not_to_contain_text('Missing:')
        expect(quote.get_by_role('button',name='Earn missing supplies',exact=True)).to_have_count(0)
        # Reload the genuine saved receipt and return with the actual City jobs
        # button, not by setting a selected plot on behalf of the player.
        page.reload(wait_until='domcontentloaded')
        expect(shell).to_be_visible(timeout=25000)
        if shell.get_attribute('data-view')!='city':
            shell.locator('ion-tab-button[data-tab="city"]').tap(timeout=15000)
        close=inspector.get_by_role('button',name='Close',exact=True)
        if close.is_visible():close.tap()
        page.get_by_role('button',name=CAMPAIGN).filter(visible=True).tap(timeout=12000)
        panel=page.locator('.r13-campaign-panel.show')
        saved=panel.locator('[data-campaign-receipt]')
        expect(saved).to_contain_text('Supplies available for Level '+str(before['level']+1))
        touch(saved.get_by_role('button',name='Review upgrade',exact=True))
        expect(quote).to_be_visible(timeout=15000)
        funded=state_snapshot()
        assert funded['selected']==target and funded['placedAt']==fixture['placedAt'] and funded['level']==before['level']
        assert funded['wallet']==earned['wallet'] and funded['solves']==earned['solves'] and funded['cost']==before['cost']
        # The actual funded quote after cold review must explain service cost
        # without confusing capacity with residents or charging for a preview.
        capacity=quote.evaluate("""(node,p)=>{const C=Codeopolis,w=C.game.world,model=C.MultiResourceEconomy.previewUpgrade(w,p.x,p.y);
          const formatted=C.MultiResourceEconomy.formatUpgradeCityImpact(model),el=node.querySelector('[data-upgrade-city-impact]');
          const fit=!el||[...el.getClientRects()].every(r=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight);
          return {model:model.cityImpact,formatted,text:el?.textContent||null,description:el?.getAttribute('aria-label')||null,fit};}""",target)
        assert capacity['model'] and capacity['model']['before']['population']==capacity['model']['after']['population'],capacity
        assert capacity['fit'],capacity
        if capacity['formatted']:
            assert capacity['text']==capacity['formatted']['text'] and capacity['description']==capacity['formatted']['detail'],capacity
            capacity_seen+=1
        else:assert capacity['text'] is None,capacity
        print('Earned funded upgrade actual City service forecast:',page.viewport_size,capacity,flush=True)
        # Only the real Upgrade click debits the actual quote.
        purchase=inspector.locator('.p1-upgrade')
        expect(purchase).to_be_enabled()
        cue=page.locator('.city-paid-upgrade-cue')
        expect(cue).to_have_count(0)
        art=page.evaluate("""p=>{const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),r=s.buildingRefs.get(p.x+','+p.y);
          return {level:r.level,key:r.assetKey,frame:r.image.frame.name};}""",target)
        assert art=={'level':before['level'],'key':f"bld-market-{before['level']}",'frame':f"bld-market-{before['level']}"},art
        if out:page.screenshot(path=str(out/f'upgrade-funded-{width}-{height}.png'))
        # City production does not stop simply because the supply-chain
        # conversions are paused. Simulate elapsed time, then run the real
        # existing passive production function. This tests the observed race:
        # unrelated coins arrive between the funded quote snapshot and click.
        passive=page.evaluate("""()=>{
          const C=Codeopolis,before=state.money,wallet=C.ConceptResources.balances(state),solves=state.codingRewards.solves;
          const rate=productionRates().moneyRate;
          if(!(rate>0))return {rate,before,after:state.money};
          const elapsed=Math.max(60000,Math.ceil(4/rate*60000));
          state.lastTick=Date.now()-elapsed;applyOfflineProduction();
          return {rate,elapsed,before,after:state.money,wallet,afterWallet:C.ConceptResources.balances(state),solves,afterSolves:state.codingRewards.solves};
        }""")
        assert passive['rate']>0 and passive['after']-passive['before']>2,passive
        assert passive['wallet']==funded['wallet']==passive['afterWallet'] and passive['solves']==passive['afterSolves']==funded['solves'],passive
        # Inspect the actual synchronous spend boundary, not the difference
        # between asynchronous UI snapshots. The wrapper only observes the
        # real resource debit; all original arguments, result and effects
        # pass through. The economy event is emitted after the coin debit and
        # before the subsequent tier/render events.
        page.evaluate("""()=>{
          const C=Codeopolis,R=C.ConceptResources,original=R.spend,w=C.game.world,upgrade=w.upgradeBuilding,hadOwn=Object.hasOwn(w,'upgradeBuilding');
          const totals=()=>{const {housingCapacity,population,workers,workerDemand,workforceFloorContribution}=w.cityServiceSummary();
            return {housingCapacity,population,workers,workerDemand,workforceFloorContribution:Number(workforceFloorContribution)||0};};
          const proof={resources:[],coins:[],upgrades:[],capacity:[]};
          const read=s=>({money:s.money,wallet:{...s.learningResources.balances},solves:s.codingRewards.solves});
          R.spend=function(s,cost,source){
            const observing=source?.startsWith('upgrade:');
            const row=observing?{source,cost:{...cost},before:read(s)}:null;
            const result=original.apply(this,arguments);
            if(row)proof.resources.push({...row,after:read(s),ok:result?.ok===true});
            return result;
          };
          w.upgradeBuilding=function(x,y,...rest){const before=totals(),bytes=JSON.stringify(state),q=C.MultiResourceEconomy.previewUpgrade(this,x,y);
            const unchanged=bytes===JSON.stringify(state),result=upgrade.call(this,x,y,...rest);
            proof.capacity.push({before,forecast:q?.cityImpact,after:totals(),unchanged});return result};
          const offSpent=C.events.on('economy:spent',e=>{
            if(e.source?.startsWith('upgrade:'))proof.coins.push({source:e.source,cost:e.cost,money:e.money,balances:e.balances});
          });
          const offUpgrade=C.events.on('world:building-upgraded',e=>{
            if(e.economyCost)proof.upgrades.push({x:e.x,y:e.y,level:e.level,cost:e.economyCost});
          });
          window.stopUpgradeProbe=()=>{R.spend=original;if(hadOwn)w.upgradeBuilding=upgrade;else delete w.upgradeBuilding;offSpent();offUpgrade();delete window.stopUpgradeProbe;return proof};
        }""")
        try:
            touch(purchase)
        finally:
            proof=page.evaluate('()=>window.stopUpgradeProbe()')
        expect(cue).to_be_visible(timeout=10000)
        expect(cue).to_have_text(f"✓ Level {before['level']} → {before['level']+1}")
        expect(cue).to_have_attribute('data-motion','static' if width==320 else 'subtle')
        payoff=cue.evaluate("""(n,p)=>{
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),r=s.buildingRefs.get(p.x+','+p.y);
          const box=n.getBoundingClientRect(),owned=e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};
          return {plot:[Number(n.dataset.x),Number(n.dataset.y)],placedAt:Number(n.dataset.placedAt),level:r.level,key:r.assetKey,frame:r.image.frame.name,
            placement:n.dataset.placement,fit:box.top>=0&&box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight,
            pointer:getComputedStyle(n).pointerEvents,closeOwned:owned(document.querySelector('.p1-manager-close')),moreOwned:owned(document.querySelector('#codeopolisMoreButton'))};
        }""",target)
        assert payoff['plot']==[target['x'],target['y']] and payoff['placedAt']==fixture['placedAt'],payoff
        assert payoff['level']==before['level']+1 and payoff['key']==payoff['frame']==f"bld-market-{before['level']+1}",payoff
        assert payoff['placement'] in ['plot','status','status-header'] and payoff['fit'] and payoff['pointer']=='none' and payoff['closeOwned'] and payoff['moreOwned'],payoff
        if out:page.screenshot(path=str(out/f'upgrade-payoff-{width}-{height}.png'))
        print('Actual paid upgrade visual:',payoff,flush=True)
        assert proof['upgrades']==[{**target,'level':before['level']+1,'cost':funded['cost']}],proof
        assert len(proof['resources'])==len(proof['coins'])==1,proof
        assert len(proof['capacity'])==1,proof
        cap=proof['capacity'][0]
        assert cap['unchanged'] and cap['forecast']['before']==cap['before'] and cap['forecast']['after']==cap['after'],cap
        assert cap['before']['population']==cap['after']['population'],cap
        resource_spend=proof['resources'][0];coin_spend=proof['coins'][0]
        source=f"upgrade:market:L{before['level']+1}"
        assert resource_spend['ok'] and resource_spend['source']==coin_spend['source']==source,proof
        assert resource_spend['cost']==funded['cost']['resources'] and coin_spend['cost']==funded['cost'],proof
        assert resource_spend['before']['wallet']==funded['wallet'],proof
        # JS and Python use the same binary64 subtraction. Compare exactly
        # the coin debit from the amount present after the resource call.
        assert coin_spend['money']==resource_spend['after']['money']-funded['cost']['money'],proof
        assert resource_spend['before']['solves']==resource_spend['after']['solves']==funded['solves'],proof
        expected_wallet={key:value-funded['cost']['resources'].get(key,0) for key,value in funded['wallet'].items()}
        assert resource_spend['after']['wallet']==coin_spend['balances']==expected_wallet,proof
        after=state_snapshot()
        assert after['level']==before['level']+1 and after['placedAt']==fixture['placedAt'],after
        assert after['solves']==funded['solves'] and after['wallet']==expected_wallet,after
        print('Exact upgrade spend boundary:',{'viewport':(width,height),'source':source,
            'passiveCoinAccrual':passive['after']-passive['before'],'fundedSnapshotMoney':funded['money'],
            'beforeCoinDebit':resource_spend['after']['money'],'actualCoinDebit':resource_spend['after']['money']-coin_spend['money'],
            'quotedCoinDebit':funded['cost']['money'],'afterUiMoney':after['money'],'wallet':expected_wallet},flush=True)
        if width==320:
            touch(inspector.get_by_role('button',name='Close',exact=True))
            expect(inspector).to_have_count(0)
        else:
            more=shell.locator('#codeopolisMoreButton')
            more.tap()
            expect(page.locator('#codeopolisIonicMore')).to_be_visible(timeout=5000)
            page.locator('#codeopolisIonicMore [data-close-more]').tap()
        print(f'Upgrade funding {width}x{height}: real {chosen} judge, exact original tier, actual +{grant["granted"]} Trade, reload and owned touch return, single explicit paid upgrade: OK',flush=True)
    assert capacity_seen>0,'At least one actual funded Market tier must show changed city service totals'
    expect(inspector.locator('.p1-upgrade')).to_be_disabled()
    expect(quote.locator('[data-upgrade-city-impact]')).to_have_count(0)
    expect(quote.get_by_role('button',name='Earn missing supplies',exact=True)).to_have_count(0)
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=25000)
    if shell.get_attribute('data-view')!='city':
        shell.locator('ion-tab-button[data-tab="city"]').tap(timeout=15000)
    page.wait_for_function("""p=>{const r=Codeopolis.phaserCity?.game?.scene?.getScene('CodeopolisCity')?.buildingRefs?.get(p.x+','+p.y);return r?.level===3&&r.assetKey==='bld-market-3'}""",arg=target,timeout=25000)
    expect(cue).to_have_count(0)
    assert state_snapshot()['level']==3 and state_snapshot()['placedAt']==fixture['placedAt']


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--url',required=True)
    ap.add_argument('--browser')
    ap.add_argument('--out',type=Path)
    ap.add_argument('--supply',action='store_true')
    ap.add_argument('--bonus-route',action='store_true')
    ap.add_argument('--wind-training',action='store_true')
    ap.add_argument('--wind-ready',action='store_true')
    ap.add_argument('--wind-viewport',type=int,nargs=2,default=(390,550))
    ap.add_argument('--wind-normal-motion',action='store_true')
    args=ap.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.browser,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        callback = (lambda page,card,editor:check_wind_training(page,card,editor,args.out,args.wind_ready)) if (args.wind_training or args.wind_ready) else (lambda page,card,editor:check(page,card,editor,args.out,args.bonus_route))
        if args.supply:
            callback = lambda page, card, editor:check_supply(page,card,editor,args.out)
        CITY.run(browser,args.url,None,None,'house',entry='code',reduced_motion='no-preference' if args.wind_normal_motion else 'reduce',viewport=tuple(args.wind_viewport) if (args.wind_training or args.wind_ready) else (390,500),after_first_placement=callback)
        browser.close()


if __name__=='__main__':
    main()
