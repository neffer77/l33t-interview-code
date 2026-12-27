#!/usr/bin/env python3
"""Earn a real city and exercise eligible exact catalog jobs, with and without a crisis."""
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
spec=importlib.util.spec_from_file_location('crisis',Path(__file__).with_name('crisis-response-acceptance.py'))
crisis=importlib.util.module_from_spec(spec);spec.loader.exec_module(crisis)
R14=crisis.R14
def snap(p):
    return p.evaluate("""()=>({current:state.current,drafts:{...state.attempts},active:state.learningCity?.active||null,
      pending:state.learningCity?.pending||null,worldJob:state.worldOriginMissions?.active||null,crisis:state.cityCrises?.active||null,
      owned:[...state.buildings],placed:Codeopolis.game.world.placedBuildings().map(b=>[b.id,b.x,b.y]),
      materials:state.learningResources.balances.materials,earned:state.learningResources.earned.materials,earnedResources:{...state.learningResources.earned},
      history:state.history.length,reward:state.codingRewards?.history?.at(-1)||null})""")
def press(p,b):
    if p.viewport_size['width']>=900:b.click(timeout=12000)
    else:b.tap(timeout=12000)
def tab(p,view):
    if p.viewport_size['width']>=900:R14.switch_view(p,view)
    else:
        shell=p.locator('#codeopolisIonicShell')
        press(p,shell.locator(f'ion-tab-button[data-tab="{view}"]'))
        expect(shell).to_have_attribute('data-view',view)
def open_catalog(p):
    manager=p.locator('#p1BuildingManager')
    if manager.is_visible():press(p,manager.get_by_role('button',name='Close',exact=True))
    p.wait_for_function("()=>!!Codeopolis.LearningCityLoop?.catalogTraining",timeout=30000)
    press(p,p.locator('#p1BuildFab'))
    catalog=p.locator('#p1BuildingCatalog:not(.hidden)')
    expect(catalog).to_be_visible()
    return catalog
def card_for(cat,id):
    card=cat.locator(f'article:has([data-build-id="{id}"])')
    expect(card).to_be_visible()
    return card
def select_job(p,card,id,choice=None):
    expect(card).not_to_contain_text('Meeting Rooms · Easy')
    choices=card.locator('[data-training-challenge]')
    expect(choices.first).to_be_visible(timeout=12000)
    action=choices.first if choice is None else card.locator(f'[data-training-challenge="{choice}"]')
    expect(action).to_be_visible()
    expected=action.get_attribute('data-training-challenge')
    name=action.inner_text().split(': ',1)[1]
    assert p.evaluate("id=>CHALLENGES.some(c=>c.id===id&&unlocked(c))",expected)
    before=snap(p)
    press(p,action)
    code=p.locator('#challengeTab')
    expect(code.get_by_role('heading',name=name,exact=True)).to_be_visible(timeout=25000)
    actual=snap(p)
    assert actual['current']==expected and actual['active']['buildingId']==id,(expected,actual['current'],actual['active'])
    assert actual['active']['challengeId']==expected and actual['drafts']==before['drafts']
    expect(p.locator('#worldMissionContext')).to_contain_text('City project · '+actual['active']['buildingName'])
    expect(p.locator('#worldMissionContext .world-mission-objective')).to_have_text(name)
    return name,expected,before
def actual_code(p,name,id,check_board=True):
    code=p.locator('#challengeTab')
    ed=code.locator('#editor')
    expect(ed).to_be_visible()
    draft=crisis.SOLUTIONS[name]+'\n# catalog training draft\n'
    ed.fill(draft);ed.blur()
    if check_board:
        press(p,code.get_by_role('button',name='Think first',exact=True))
        think=p.locator('[data-approach-practice]')
        expect(think.get_by_role('heading',name=name,exact=True)).to_be_visible()
        press(p,think.get_by_role('button',name='Write Python',exact=True))
        expect(ed).to_have_value(draft)
        press(p,code.locator('.pp-switch').get_by_role('button',name='Assemble',exact=True))
        board=p.locator('[data-phone-practice]')
        expect(board.get_by_role('heading',name=name,exact=True)).to_be_visible()
        tile=board.locator('[data-pp-tile]').first
        if tile.count():
            tile_id=tile.get_attribute('data-pp-tile')
            press(p,tile)
            add=board.get_by_role('button',name='Add to end',exact=True)
            if add.is_visible():press(p,add)
            expect(board.locator(f'[data-pp-piece="{tile_id}"]')).to_be_visible()
            press(p,board.get_by_role('button',name='Write Python',exact=True))
            expect(ed).to_have_value(draft)
            press(p,code.locator('.pp-switch').get_by_role('button',name='Assemble',exact=True))
            expect(board.locator(f'[data-pp-piece="{tile_id}"]')).to_be_visible()
        press(p,board.get_by_role('button',name='Write Python',exact=True))
        expect(ed).to_have_value(draft)
    p.reload(wait_until='domcontentloaded')
    expect(code.get_by_role('heading',name=name,exact=True)).to_be_visible(timeout=45000)
    expect(ed).to_have_value(draft)
    expect(p.locator('#worldMissionContext .world-mission-objective')).to_have_text(name,timeout=30000)
    assert snap(p)['active']['challengeId']==id
    run=code.get_by_role('button',name=re.compile('Run tests'))
    expect(run).to_be_enabled(timeout=60000);press(p,run)
    expect(code.locator('#feedback')).to_contain_text('Visible tests passed',timeout=25000)
    return draft
def complete(p,name,id,building,before,out,label,resource='materials',allow_bonus=None):
    code=p.locator('#challengeTab')
    submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
    if allow_bonus:
        p.evaluate("""()=>{window.__catalogGrowthSpends=[];Codeopolis.events.on('economy:spent',e=>{
          if(/^(building|upgrade):/.test(e.source||''))window.__catalogGrowthSpends.push(e);
        })}""")
    expect(submit).to_be_enabled(timeout=60000);press(p,submit)
    reward=p.locator('#rewardOverlay.show');expect(reward).to_be_visible(timeout=35000)
    expect(reward).to_contain_text(name)
    back=reward.get_by_role('button',name='Review '+building,exact=True)
    expect(back).to_be_visible()
    after=snap(p)
    assert after['pending']['building']['name']==building
    assert after['pending']['buildingId']==before['goal'] and after['pending']['challengeId']==id and after['pending']['returnPending']
    assert not after['pending']['unlocked']
    assert after['reward']['resourceId']==resource and after['reward']['granted']>0,after['reward']
    assert after['earnedResources'].get(resource,0)>=before['earnedResources'].get(resource,0)+after['reward']['granted'] and after['history']==before['history']+1
    if allow_bonus:
        # First independent bracket solve may earn the game's separate Park
        # milestone. It is not a purchase of the requested Market.
        assert all(b in after['placed'] for b in before['placed'])
        added=[b for b in after['placed'] if b not in before['placed']]
        assert all(b[0]==allow_bonus for b in added) and len(added)<=1
        assert after['owned'].count(before['goal'])==before['owned'].count(before['goal'])
        from collections import Counter
        delta=Counter(after['owned'])-Counter(before['owned'])
        assert set(delta)<=set([allow_bonus]) and sum(delta.values())<=1
        assert p.evaluate('()=>window.__catalogGrowthSpends')==[], 'free growth must not debit construction or upgrade'
        if added or delta:
            expect(reward).to_contain_text('Bonus Recovery Park')
            expect(reward).to_contain_text('Free bonus · construction started')
    else:assert before['owned']==after['owned'] and before['placed']==after['placed']
    if before['crisis']:assert after['crisis']['id']==before['crisis']['id'] and after['worldJob']['crisisId']==before['crisis']['id']
    if out:crisis.capture(p,out,label+'-receipt.png')
    structure_state=lambda:p.evaluate("""()=>Codeopolis.game.world.placedBuildings().map(b=>
      [b.id,b.x,b.y,b.tile.placedAt,b.tile.level||1])""")
    earned=structure_state()
    press(p,back)
    cat=p.locator('#p1BuildingCatalog:not(.hidden)')
    card=cat.locator(f'[data-review-card="{before["goal"]}"]')
    expect(card).to_be_visible(timeout=15000)
    expect(p.locator('#p1BuildingManager')).to_be_hidden()
    assert structure_state()==earned
    close=cat.get_by_role('button',name='Close building catalog')
    assert close.evaluate("""b=>{const r=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
    """),'the explicitly selected catalog owns its foreground controls'
    actual_gate=p.evaluate("id=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,id).locked",before['goal'])
    assert actual_gate
    expect(card.locator('.p1-building-reason')).to_contain_text(actual_gate)
    expect(card.locator('[data-build-id]')).to_be_disabled()
    assert snap(p)['owned']==after['owned'] and snap(p)['placed']==after['placed']
    if out:crisis.capture(p,out,label+'-return.png')
    print(label,'actual eligible',name,'granted',after['reward']['granted'],resource.title()+'; matching Python and saved return; remaining gate, no auto buy: OK',flush=True)

def prepare_crisis(p):
    result=snap(p)
    if len(result['placed'])<3:
        cat=open_catalog(p);press(p,cat.locator('[data-build-id="house"]'))
        hud=p.locator('.p1-placement-hud');expect(hud).to_contain_text('Place Housing Block')
        R14.wait_city(p);points=R14.aimed_map_points(p);assert points
        p.touchscreen.tap(points[0]['px'],points[0]['py']);expect(hud).to_be_hidden()
    fab=p.locator('.r11-crisis-fab');expect(fab).to_be_visible(timeout=135000)
    manager=p.locator('#p1BuildingManager')
    if manager.is_visible():press(p,manager.get_by_role('button',name='Close',exact=True))
    press(p,fab)
    panel=p.locator('.r11-crisis-panel');expect(panel).to_be_visible()
    text=panel.locator('[data-r11-job]').inner_text()
    title=next(t for t in crisis.SOLUTIONS if text.startswith('Coding job: '+t+'.'))
    press(p,panel.get_by_role('button',name='Resolve with coding',exact=True))
    code=p.locator('#challengeTab');ed=code.locator('#editor')
    expect(code.get_by_role('heading',name=title,exact=True)).to_be_visible()
    active=snap(p);assert active['worldJob']['source']=='crisis'
    regular=ed.input_value()
    draft=crisis.SOLUTIONS[title]+'\n# preserve this crisis response\n'
    ed.fill(draft);ed.blur()
    # Explicitly ordinary practice of the very same problem cannot silently
    # consume the saved city response or give a crisis banner.
    tab(p,'learning')
    # The shell's Learn view attribute precedes its first visible layout.
    # Wait for either actual ordinary-practice label, never commit to an
    # impossible fallback based on an immediate visibility count.
    learn=p.locator('#learningTab')
    ordinary=learn.get_by_role('button',name=title,exact=True).or_(
        learn.get_by_role('button',name='Practice: '+title,exact=True)).filter(visible=True).first
    expect(ordinary).to_be_visible(timeout=12000)
    press(p,ordinary)
    expect(code.get_by_role('heading',name=title,exact=True)).to_be_visible()
    expect(ed).to_have_value(regular)
    expect(p.locator('#worldMissionContext')).to_be_hidden()
    assert snap(p)['worldJob']['suspended']
    assert snap(p)['worldJob']['crisisId']==active['crisis']['id']
    tab(p,'city')
    return active['current'],draft,regular,active['crisis']['id']

def early_trade(p,_receipt,_editor,out):
    catalog=open_catalog(p)
    market=card_for(catalog,'market')
    wind=card_for(catalog,'solar')
    expect(wind.locator('[data-training-challenge]')).to_have_count(0)
    expect(wind).to_contain_text('Finish Valid Parentheses to open')
    name,id,before=select_job(p,market,'market',choice='valid-parens')
    assert name=='Valid Parentheses'
    before['goal']='market'
    actual_code(p,name,id,check_board=False)
    complete(p,name,id,'Hash Market',before,out,'First paid House 390×500','trade',allow_bonus='park')

def main(b,args):
    # The early real editor has Trade jobs even though the adaptive Age pool
    # is focused on Materials. The catalog must not hide this real path.
    crisis.move.starter.run(b,args.url,None,None,'house',entry='code',
        viewport=(390,500),reduced_motion='reduce',
        after_first_placement=lambda p,receipt,editor:early_trade(p,receipt,editor,args.out))
    kw=dict(is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
    with b.new_context(viewport={'width':390,'height':500},**kw) as ctx:
        p=ctx.new_page();crisis.move.build_actual_park(p,args.url)
        assert snap(p)['crisis'] is None,'the first training route begins without an active crisis'
        storage=ctx.storage_state()
        cat=open_catalog(p);card=card_for(cat,'academy')
        name,id,before=select_job(p,card,'academy')
        before['goal']='academy';actual_code(p,name,id)
        complete(p,name,id,'Interview Academy',before,args.out,'390×500')
    with b.new_context(viewport={'width':320,'height':390},storage_state=storage,**kw) as ctx:
        p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');R14.wait_city(p)
        crisis_id,draft,regular,record=prepare_crisis(p)
        cat=open_catalog(p);card=card_for(cat,'resilience-center')
        name,id,before=select_job(p,card,'resilience-center')
        before['goal']='resilience-center'
        print('Catalog versus crisis challenge:',id,crisis_id,flush=True)
        if id==crisis_id:
            expect(p.locator('#challengeTab #editor')).to_have_value(regular)
        actual_code(p,name,id,check_board=True)
        complete(p,name,id,'Resilience Command Center',before,args.out,'320×390')
        assert snap(p)['crisis']['id']==record
        # The separate crisis restores its own draft even when catalog work used the same problem.
        cat=p.locator('#p1BuildingCatalog:not(.hidden)')
        press(p,cat.get_by_role('button',name='Close building catalog'))
        press(p,p.locator('.r11-crisis-fab'))
        press(p,p.locator('.r11-crisis-panel').get_by_role('button',name='Resolve with coding',exact=True))
        expect(p.locator('#worldMissionContext')).to_contain_text('City mission')
        expect(p.locator('#challengeTab #editor')).to_have_value(draft)
        print('Actual crisis remained separate and explicit response resumes after catalog completion: OK',flush=True)
    with b.new_context(viewport={'width':1280,'height':800},storage_state=storage,reduced_motion='reduce',service_workers='block') as ctx:
        p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');R14.wait_city(p)
        cat=open_catalog(p);card=card_for(cat,'academy');name,id,before=select_job(p,card,'academy')
        before['goal']='academy';actual_code(p,name,id,check_board=False)
        complete(p,name,id,'Interview Academy',before,args.out,'1280×800')
if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('--url',required=True);cli.add_argument('--chromium-path');cli.add_argument('--canvas-runtime',action='store_true');cli.add_argument('--out',type=Path)
    args=cli.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium_path,args=['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        main(b,args);b.close()
