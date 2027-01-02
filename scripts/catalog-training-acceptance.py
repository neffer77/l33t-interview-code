#!/usr/bin/env python3
"""Earn a real city and exercise eligible exact catalog jobs, with and without a crisis."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse, importlib.util, re, copy, json
from pathlib import Path
from urllib.parse import urlsplit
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
            press(p,board.get_by_role('button',name='Keep typed draft' if board.locator('[data-pp-piece]').count() else 'Write Python',exact=True))
            expect(ed).to_have_value(draft)
            press(p,code.locator('.pp-switch').get_by_role('button',name='Assemble',exact=True))
            expect(board.locator(f'[data-pp-piece="{tile_id}"]')).to_be_visible()
        press(p,board.get_by_role('button',name='Keep typed draft' if board.locator('[data-pp-piece]').count() else 'Write Python',exact=True))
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
        tap_build(p,points[0]);expect(hud).to_be_hidden()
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


def assert_ordinary_growth(before,after,growth,id):
    # Plot identities include exact coordinates, placedAt and tier, not just
    # counts. An unrelated automatic bonus is an existing game entitlement;
    # it must be the *only* allowed plot/ownership delta and independently
    # documented in the actual award ledger. No matcher is based on the UI.
    diagnostic={'mission':id,'growth':growth,'owned_before':before['owned'],'owned_after':after['owned'],
                'placed_before':before['placed'],'placed_after':after['placed'],
                'growth_before':before['growthLedger'],'growth_after':after['growthLedger']}
    if not growth:
        assert before['owned']==after['owned'] and before['placed']==after['placed'] and before['growthLedger']==after['growthLedger'],diagnostic
        return
    assert len(growth)==1 and id not in before['solved'] and id in after['solved'],diagnostic
    row=growth[0];e=row['event'];plot=row['plot']
    assert e['ok'] is True and e['kind'] in ('build','upgrade') and plot[:3]==[e['id'],e['x'],e['y']] and plot[3] is not None and plot[4]==e['level'],diagnostic
    old=before['growthLedger'] or {'total':0,'builds':0,'upgrades':0,'history':[]}
    ledger=after['growthLedger']
    assert ledger['total']==old['total']+1 and ledger['builds']==old['builds']+(e['kind']=='build') and ledger['upgrades']==old['upgrades']+(e['kind']=='upgrade'),diagnostic
    last=ledger['history'][-1]
    assert {k:v for k,v in last.items() if k!='at'}==e and ledger['history'][:-1]==old['history'][-29:],diagnostic
    if e['kind']=='build':
        assert plot[4]==1 and not any(b[1:3]==plot[1:3] for b in before['placed']),diagnostic
        assert after['owned']==before['owned']+[e['id']] and [b for b in after['placed'] if b!=plot]==before['placed'] and after['placed'].count(plot)==1,diagnostic
    else:
        previous=[*plot[:4],plot[4]-1]
        assert plot[4] in (2,3) and before['placed'].count(previous)==1 and after['owned']==before['owned'] and after['placed']==[plot if b==previous else b for b in before['placed']],diagnostic


def ordinary_goal_progress(b,args,storage,quote):
    # Clone only the earned city; lower one spendable balance to make the
    # real goal meaningful. No solved challenge, reward or placement seeded.
    fixture=copy.deepcopy(storage)
    raw=next(item for origin in fixture['origins'] for item in origin['localStorage'] if item['name']=='codeopolis-save')
    saved=json.loads(raw['value']);cost=quote['economyCost'];need=cost['resources']['trade']
    old=saved['learningResources']['balances']['trade'];assert old>=need>0
    saved['learningResources']['balances']['trade']=need-1;raw['value']=json.dumps(saved)
    print('Ordinary goal receipt labeled downward-only earned fixture: Trade',old,'→',need-1,flush=True)
    for width,height in [(320,390),(390,500)]:
        with b.new_context(viewport={'width':width,'height':height},storage_state=fixture,
                           is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
            p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');R14.wait_city(p)
            def touch(btn):
                expect(btn).to_be_visible();expect(btn).to_be_enabled();btn.scroll_into_view_if_needed()
                hit=btn.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
                  owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
                assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
                p.evaluate("""()=>{window.__goalNative=null;document.addEventListener('click',e=>{
                  window.__goalNative={trusted:e.isTrusted,label:e.target.closest('button')?.getAttribute('data-reward-build-goal')||null};
                },{once:true,capture:true})}""")
                p.touchscreen.tap(hit['x'],hit['y'])
                assert p.evaluate('()=>window.__goalNative?.trusted') is True
            def quote_now():return p.evaluate("()=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'house')")
            def invariant():
                return p.evaluate("""()=>({current:state.current,drafts:state.attempts,assembly:state.assemblyEditorSources||null,
                  goal:state.learningCity?.purchaseGoal||null,active:state.learningCity?.active||null,pending:state.learningCity?.pending||null,
                  worldJob:state.worldOriginMissions?.active||null,owned:state.buildings,solved:state.solved,
                  mastery:state.mastery,xp:state.xp,history:state.history,rewards:state.codingRewards,earned:state.learningResources?.earned,
                  placed:Codeopolis.game.world.placedBuildings().map(v=>[v.id,v.x,v.y,v.tile.placedAt,v.tile.level||1]),
                  growthLedger:state.simCityGrowth||null,selected:Codeopolis.game.world.world.selected,tool:Codeopolis.game.world.world.tool})""")
            catalog=open_catalog(p);card=card_for(catalog,'house')
            assert quote_now()['missing']['resources']=={'trade':1}
            touch(card.locator('[data-plan-building="house"]'))
            expect(card.locator('[data-build-plan-status="house"]')).to_contain_text('Still needed: 1 Trade')
            # Learn can practice these exact real eligible challenges with no
            # build-specific origin. Derive candidates from the existing
            # catalog, but use actual visible ordinary Learn entry, not train.
            candidates={}
            for action in card.locator('[data-training-challenge]').all():
                id=action.get_attribute('data-training-challenge')
                row=p.evaluate("id=>{const c=CHALLENGES.find(x=>x.id===id);return {id:c.id,title:c.title,starter:c.starter}}",id)
                if row['title'] in crisis.SOLUTIONS:candidates[id]=row
            assert candidates
            touch(catalog.get_by_role('button',name='Close building catalog'))
            tab(p,'learning');learn=p.locator('#learningTab')
            ordinary=None
            for row in candidates.values():
                buttons=learn.get_by_role('button',name=row['title'],exact=True).or_(learn.get_by_role('button',name='Practice: '+row['title'],exact=True))
                ordinary=buttons if ordinary is None else ordinary.or_(buttons)
            chosen=ordinary.filter(visible=True).first;expect(chosen).to_be_visible(timeout=15000)
            touch(chosen)
            id=p.evaluate('()=>state.current');assert id in candidates,(id,candidates)
            row=candidates[id];code=p.locator('#challengeTab');ed=code.locator('#editor')
            expect(code.get_by_role('heading',name=row['title'],exact=True)).to_be_visible()
            expect(p.locator('#worldMissionContext')).to_be_hidden()
            assert not p.evaluate("()=>state.learningCity?.active?.catalogReturn&&!state.learningCity.active.paused")
            submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
            expect(submit).to_be_enabled(timeout=60000)
            def observe():
                p.evaluate("""()=>{window.__goalReceiptEvents=[];window.__goalDebits=[];window.__goalGrowth=[];
                  const w=Codeopolis.game.world;
                  Codeopolis.events.on('city-growth:applied',e=>window.__goalGrowth.push({
                    event:structuredClone(e),plot:[e.id,e.x,e.y,w.tile(e.x,e.y)?.placedAt,w.tile(e.x,e.y)?.level||1]}));
                  Codeopolis.events.on('reward:celebration',e=>window.__goalReceiptEvents.push({id:e.challenge.id,goal:e.goalProgress?{id:e.goalProgress.id,before:e.goalProgress.beforeMissing,after:e.goalProgress.afterMissing,ready:e.goalProgress.newlyReady,payout:e.goalProgress.payoutText}:null}));
                  Codeopolis.events.on('economy:spent',e=>{if(/^(building|upgrade):/.test(e.source||''))window.__goalDebits.push(e)});
                }""")
            observe()
            initial=snap(p);ed.fill(row['starter']);ed.blur();touch(submit)
            expect(code.locator('#feedback')).to_contain_text(re.compile('Visible tests failed|hidden test'),timeout=25000)
            expect(p.locator('#rewardOverlay.show')).to_have_count(0)
            assert p.evaluate('()=>[window.__goalReceiptEvents,window.__goalGrowth,window.__goalDebits]')==[[],[],[]] and snap(p)['reward']==initial['reward']
            assert quote_now()['missing']['resources']=={'trade':1}
            draft=crisis.SOLUTIONS[row['title']]+'\n# ordinary planned-building practice\n'
            ed.fill(draft);ed.blur()
            held=[];module_requests=[]
            def remember_module_request(request):
                path=urlsplit(request.url).path
                if path.endswith(('/codeopolis-runtime.js','/src/civilization/building-catalog-ui.js')):
                    module_requests.append({'path':path,'type':request.resource_type})
            if width==320:
                # A real cold Code resume with the renderer request held:
                # the pure catalog definition must provide the receipt before
                # Phaser publishes any catalog DOM. Do not fake a ready map.
                p.on("request",remember_module_request)
                ctx.route(re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$'),lambda route:held.append(route),times=1)
                p.reload(wait_until='domcontentloaded')
                expect(code.get_by_role('heading',name=row['title'],exact=True)).to_be_visible(timeout=35000)
                expect(ed).to_have_value(draft)
                expect(submit).to_be_enabled(timeout=60000)
                assert len(held)==1 and p.evaluate("()=>!!Codeopolis.BuildingCatalogUI&&!Codeopolis.phaserCity&&!document.getElementById('p1BuildingCatalog')"),'Real renderer entry is still held, but goal snapshot must be usable'
                # Capture the actual eager constructor before the renderer
                # runs; the compiled bundle must not be fetched twice or
                # fall back to a separately deleted source asset.
                p.evaluate("()=>{window.__heldCatalogClass=Codeopolis.BuildingCatalogUI}")
                observe()
            expect(ed).to_have_value(draft)
            before=invariant()
            assert before['drafts'].get(id)==draft,(id,before['drafts'].get(id),draft)
            print(f'{width}×{height} goal before actual pass: mission={id}, first={id not in before["solved"]}, owned={before["owned"]}, placed={before["placed"]}, goal={before["goal"]}',flush=True)
            touch(submit)
            reward=p.locator('#rewardOverlay.show');discovery=p.locator('#discoveryOverlay.show')
            expect(reward.or_(discovery).first).to_be_visible(timeout=35000)
            while discovery.is_visible():touch(discovery.locator('button.btn.primary'))
            expect(reward).to_be_visible(timeout=35000)
            progress=reward.locator('[data-build-goal-progress="house"]')
            expect(progress).to_have_attribute('data-goal-ready','true')
            expect(progress.locator('[data-build-goal-shortfall]')).to_have_text('1 Trade → Nothing missing')
            expect(progress.locator('[data-build-goal-status]')).to_have_text('Need supplies → Ready')
            expect(progress).to_contain_text('No purchase made.')
            expect(reward.locator('[data-purchase-funding-receipt]')).to_have_count(0)
            after=invariant();granted=after['rewards']['history'][-1]['granted']
            assert granted>0 and after['rewards']['history'][-1]['resourceId']=='trade'
            assert p.evaluate('()=>window.__goalReceiptEvents')==[{'id':id,'goal':{'id':'house','before':'1 Trade','after':'Nothing missing','ready':True,'payout':str(granted)+' Trade'}}]
            assert after['rewards']['solves']==before['rewards']['solves']+1 and after['earned']['trade']==before['earned']['trade']+granted
            growth=p.evaluate('()=>window.__goalGrowth')
            spends=p.evaluate('()=>window.__goalDebits')
            print(f'{width}×{height} goal after actual pass: owned={after["owned"]}, placed={after["placed"]}, goal={after["goal"]}, growth={growth}, spends={spends}',flush=True)
            assert after['drafts']==before['drafts'] and after['drafts'][id]==draft and after['assembly']==before['assembly'] and after['goal']==before['goal'],(
                {'drafts_before':before['drafts'],'drafts_after':after['drafts'],'assembly_before':before['assembly'],'assembly_after':after['assembly'],'goal_before':before['goal'],'goal_after':after['goal']})
            assert spends==[],spends
            # Ordinary first accepted solves can separately award the shipped
            # SimCity free growth bonus (unlike an explicit purchase-funding
            # job). The held renderer may not yet have installed that system.
            # Never excuse unknown ownership changes: require the one real
            # exact growth event, matching authoritative ledger and plot,
            # distinct free bonus receipt, and no purchase/upgrade debit.
            assert_ordinary_growth(before,after,growth,id)
            if growth:
                e=growth[0]['event']
                if e['kind']=='build':
                    expect(reward).to_contain_text('Bonus '+e['name'])
                    expect(reward).to_contain_text('Free bonus · construction started')
                else:
                    expect(reward).to_contain_text(e['name']+' → Level '+str(e['level']))
                    expect(reward).to_contain_text('Free bonus · upgraded automatically')
            if args.out:p.screenshot(path=str(args.out/f'ordinary-goal-receipt-{width}.png'))
            review=progress.get_by_role('button',name='Review build goal · Housing Block',exact=True)
            if held:
                assert p.evaluate("()=>!Codeopolis.phaserCity"),'Goal receipt must have appeared before the real renderer ran'
                touch(review)
                expect(progress.locator('[data-build-goal-review-status]')).to_contain_text('Your build goal is saved')
                expect(review).to_be_enabled();expect(reward).to_be_visible()
                assert invariant()==after and p.evaluate('()=>window.__goalDebits')==[]
                held.pop().continue_()
                p.wait_for_function("()=>!!Codeopolis.phaserCity?.catalog?.open",timeout=45000)
                registration=p.evaluate("""()=>({
                  scripts:[...document.scripts].filter(s=>s.src).map(s=>new URL(s.src,document.baseURI).pathname).filter(s=>s.endsWith('/codeopolis-runtime.js')||s.endsWith('/src/civilization/building-catalog-ui.js')),
                  sameClass:Codeopolis.BuildingCatalogUI===window.__heldCatalogClass,
                  exactInstance:Codeopolis.phaserCity.catalog.constructor===window.__heldCatalogClass
                })""")
                bundle=[path for path in registration['scripts'] if path.endswith('/codeopolis-runtime.js')]
                source=[path for path in registration['scripts'] if path.endswith('/src/civilization/building-catalog-ui.js')]
                # Production bundler deliberately embeds the class once in
                # codeopolis-runtime.js and removes its standalone source.
                # Source-server runs instead deliver exactly one source tag.
                assert ((len(bundle),len(source)) in ((1,0),(0,1))
                        and registration['sameClass'] and registration['exactInstance']
                        and module_requests==[{'path':registration['scripts'][0],'type':'script'}]), (registration,module_requests)
                p.remove_listener("request",remember_module_request)
                print('Held Code catalog registration proof:',registration,'actual requests:',module_requests,flush=True)
                hydrated=invariant()
                assert all(hydrated[k]==after[k] for k in ('current','drafts','assembly','goal','owned','solved','mastery','xp','history','rewards','earned','placed')), (after,hydrated)
                after=hydrated
                print('320×390 held real Phaser: goal receipt precedes renderer, loading review harmless; genuine renderer release and exact saved receipt review',flush=True)
            touch(review)
            assert p.evaluate('()=>window.__goalNative')=={'trusted':True,'label':'house'}
            catalog=p.locator('#p1BuildingCatalog:not(.hidden)');card=catalog.locator('[data-review-card="house"]')
            expect(card).to_be_visible(timeout=15000);expect(card.locator('[data-build-plan-status="house"]')).to_have_text('Your build goal · Ready')
            expect(card.locator('[data-build-id="house"]')).to_be_enabled()
            assert invariant()==after,'Review goal must not alter mission, drafts, pending, reward, plot, selection or ownership'
            assert p.evaluate('()=>window.__goalDebits')==[] and quote_now()['affordable']
            touch(catalog.get_by_role('button',name='Close building catalog'))
            p.reload(wait_until='domcontentloaded');R14.wait_city(p)
            expect(p.locator('#rewardOverlay.show')).to_have_count(0)
            expect(p.locator('#p1BuildFab')).to_have_attribute('data-plan-ready','true')
            cold=invariant()
            # A cold City camera/selection is allowed to rehydrate its own
            # view. The actual review above retained exact selection/tool.
            assert {k:v for k,v in cold.items() if k not in ('selected','tool')}=={k:v for k,v in after.items() if k not in ('selected','tool')}
            tab(p,'challenge');expect(ed).to_have_value(draft)
            p.evaluate("""()=>{window.__goalReplay=[];Codeopolis.events.on('challenge:solved',e=>window.__goalReplay.push({id:e.challenge.id,coins:e.coinPayout,repeat:e.repeat}));}""")
            expect(submit).to_be_enabled(timeout=60000);touch(submit)
            expect(reward.or_(discovery).first).to_be_visible(timeout=35000)
            while discovery.is_visible():touch(discovery.locator('button.btn.primary'))
            expect(reward).to_be_visible(timeout=35000)
            expect(reward.locator('[data-build-goal-progress]')).to_have_count(0)
            # A new ordinary repeat may still earn eligible concept
            # practice; the existing daily was claimed and no direct Coin
            # entitlement or goal readiness can be repeated.
            replay=p.evaluate('()=>window.__goalReplay')
            assert replay==[{'id':id,'coins':{'base':0,'daily':0,'total':0},'repeat':True}],replay
            again=invariant()
            assert again['goal']==after['goal'] and again['owned']==after['owned'] and again['placed']==after['placed'] and again['growthLedger']==after['growthLedger'] and again['drafts'][id]==draft,(again,after)
            touch(reward.get_by_role('button',name='Close',exact=True))
            print(f'{width}x{height} actual ordinary failed then accepted Python: exact named goal shortfall 1 Trade → none, direct receipt review/cold restore and no repeated readiness or Coin payout, exact mission/drafts/goal/ledger/plots preserved by review: OK',flush=True)


def purchase_funding(b,args,storage,quote,resource="trade"):
    # Clone the actually earned city, then create exactly one spendable
    # shortfall by LOWERING a single wallet value only. Earned lifetime
    # totals, solved jobs and city plots are not seeded. The subsequent grant and purchase
    # must both be actual UI/judge/economy transactions.
    assert quote['def']['id']=='house' and not quote['locked'] and quote['owned']==0 and quote['affordable'],quote
    cost=quote['economyCost'];coins=resource=='coins';need=cost['money'] if coins else cost['resources']['trade'];label='Coins' if coins else 'Trade'
    fixture=copy.deepcopy(storage)
    raw=next(item for origin in fixture['origins'] for item in origin['localStorage'] if item['name']=='codeopolis-save')
    saved=json.loads(raw['value'])
    if coins:
        old=saved['money'];assert old>=need>1 and saved['daily']['completed'],(old,need,saved['daily'])
        saved['money']=1
    else:
        old=saved['learningResources']['balances']['trade']
        assert old>=need>0,(old,need,saved['learningResources'])
        saved['learningResources']['balances']['trade']=need-1
    raw['value']=json.dumps(saved)
    print('Labeled downward-only wallet fixture on actual earned save:',label,old,'→',1 if coins else need-1,'cost',need,flush=True)
    for width,height in [(320,390),(390,500)]:
        with b.new_context(viewport={'width':width,'height':height},storage_state=fixture,
                           is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
            p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');R14.wait_city(p)
            def q():return p.evaluate("()=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'house')")
            def touch(btn,attribute=None):
                btn.scroll_into_view_if_needed()
                hit=btn.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,w:r.width,h:r.height,owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
                if attribute:
                    p.evaluate("""a=>{window.__fundTouch=null;document.addEventListener('click',e=>{
                      window.__fundTouch={trusted:e.isTrusted,value:e.target.closest('['+a+']')?.getAttribute(a)};
                    },{once:true,capture:true})}""",attribute)
                    value=btn.get_attribute(attribute)
                p.touchscreen.tap(hit['x'],hit['y'])
                if attribute:assert p.evaluate('()=>window.__fundTouch')=={'trusted':True,'value':value}
            cat=open_catalog(p);card=card_for(cat,'house')
            initial=q();print(f'{width}x{height} real ordinary Housing Block quote:',initial,flush=True)
            assert not initial['locked'] and initial['owned']==0 and not initial['affordable'],initial
            def shortfall(row):
                if coins:return row['missing'].get('money',0)>0 and not row['missing']['resources']
                return row['missing']['resources']=={'trade':1}
            assert shortfall(initial),initial
            expect(card.locator('[data-catalog-missing]')).to_contain_text('Coins' if coins else '1 Trade')
            expect(card.locator('[data-build-id]')).to_be_disabled()
            expect(card).to_contain_text('Earn missing '+label+' for this purchase')
            if not coins:
                # A deliberate build goal is independent of funding origin.
                # Only the established earned city was cloned; wallet lowered
                # above. The following plan, judge, payment and placement are real.
                fab=p.locator('#p1BuildFab')
                def goal_touch(btn,attr):
                    expect(btn).to_be_visible();expect(btn).to_be_enabled();btn.scroll_into_view_if_needed()
                    hit=btn.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
                      owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
                    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
                    touch(btn,attr)
                def plan_id():
                    return p.evaluate('()=>state.learningCity?.purchaseGoal?.buildingId||null')
                def plan_invariants():
                    row=snap(p)
                    return {**{k:row[k] for k in ('current','drafts','active','pending','worldJob','owned','placed','earnedResources','history','reward')},
                            'learning':p.evaluate("()=>({assembly:state.assemblyEditorSources||null,mastery:state.mastery,xp:state.xp,solved:state.solved})")}
                unchanged=plan_invariants()
                selection=lambda:p.evaluate('()=>({selected:Codeopolis.game.world.world.selected,tool:Codeopolis.game.world.world.tool})')
                old_selection=selection()
                p.evaluate("""()=>{window.__planSpends=[];Codeopolis.events.on('economy:spent',e=>{
                    if(/^(building|upgrade):/.test(e.source||''))window.__planSpends.push(e)
                })}""")
                goal_touch(card.locator('[data-plan-building="house"]'),'data-plan-building')
                expect(card.locator('[data-build-plan-status="house"]')).to_contain_text('Still needed: 1 Trade')
                expect(card.locator('[data-plan-building="house"]')).to_have_attribute('aria-pressed','true')
                assert plan_id()=='house' and plan_invariants()==unchanged
                # Replace with a second actual catalog row, remove it, then
                # set the intended House again. Neither action begins coding.
                park=card_for(cat,'park')
                goal_touch(park.locator('[data-plan-building="park"]'),'data-plan-building')
                assert plan_id()=='park'
                expect(card.locator('[data-plan-building="house"]')).to_have_attribute('aria-pressed','false')
                goal_touch(park.locator('[data-plan-building="park"]'),'data-plan-building')
                assert plan_id() is None
                goal_touch(card.locator('[data-plan-building="house"]'),'data-plan-building')
                assert plan_id()=='house' and plan_invariants()==unchanged and selection()==old_selection
                assert p.evaluate('()=>window.__planSpends')==[]
                touch(cat.get_by_role('button',name='Close building catalog'))
                expect(fab).to_have_attribute('data-planned-building','house')
                expect(fab).to_have_attribute('data-plan-ready','false')
                expect(fab).to_have_attribute('aria-label',re.compile(r'Build goal: Housing Block.*Still needed: 1 Trade'))
                p.reload(wait_until='domcontentloaded');R14.wait_city(p)
                manager=p.locator('#p1BuildingManager')
                if manager.is_visible():touch(manager.get_by_role('button',name='Close',exact=True))
                expect(fab).to_have_attribute('data-planned-building','house')
                assert plan_id()=='house' and plan_invariants()==unchanged
                goal_touch(fab,'data-planned-building')
                cat=p.locator('#p1BuildingCatalog:not(.hidden)');card=cat.locator('[data-review-card="house"]')
                expect(card).to_be_visible()
                expect(card.locator('[data-catalog-missing]')).to_contain_text('1 Trade')
                assert shortfall(q()) and q()['economyCost']==cost
            jobs=card.locator('[data-training-challenge]');expect(jobs.first).to_be_visible()
            action=None
            for i in range(jobs.count()):
                candidate=jobs.nth(i)
                candidate_id=candidate.get_attribute('data-training-challenge')
                canonical=p.evaluate("id=>{const c=CHALLENGES.find(c=>c.id===id);return {title:c.title,money:c.money,first:!state.solved.includes(id)}}",candidate_id)
                if canonical['title'] in crisis.SOLUTIONS and (not coins or canonical['first'] and canonical['money']>=cost['money']):
                    action=candidate;job=canonical;break
            assert action is not None,'Named eligible job must have an independent actual test solution'
            id=action.get_attribute('data-training-challenge');name=job['title']
            if coins:expect(action).to_contain_text(str(job['money'])+' Coins on eligible first pass')
            before=snap(p)
            touch(action,'data-training-challenge')
            code=p.locator('#challengeTab');ed=code.locator('#editor')
            expect(code.get_by_role('heading',name=name,exact=True)).to_be_visible(timeout=25000)
            expect(p.locator('#worldMissionContext')).to_contain_text('City project · Housing Block')
            active=snap(p)['active'];assert active['challengeId']==id and active['requirement']['purchaseFunding'] and active['requirement']['id']==resource,active
            assert snap(p)['drafts']==before['drafts']
            draft=crisis.SOLUTIONS[name]+'\n# exact purchase-funding draft\n'
            ed.fill(draft);ed.blur()
            # Leave without grading, return the exact unpaid card and resume
            # its genuine draft. No purchase or learning credit from opening.
            tab(p,'city');cat=open_catalog(p);card=card_for(cat,'house')
            assert shortfall(q()),q()
            left=snap(p);assert left['history']==before['history'] and left['owned']==before['owned'] and left['placed']==before['placed']
            touch(card.locator(f'[data-training-challenge="{id}"]'),'data-training-challenge')
            expect(ed).to_have_value(draft)
            p.reload(wait_until='domcontentloaded')
            expect(code.get_by_role('heading',name=name,exact=True)).to_be_visible(timeout=45000)
            expect(ed).to_have_value(draft)
            expect(p.locator('#worldMissionContext')).to_contain_text('City project · Housing Block')
            p.evaluate("""()=>{window.__projectDebits=[];window.__directCoinReceipts=[];Codeopolis.events.on('challenge:solved',e=>window.__directCoinReceipts.push({id:e.challenge.id,coins:e.coinPayout}));Codeopolis.events.on('economy:spent',e=>{
              if(/^(building|upgrade):/.test(e.source||''))window.__projectDebits.push(e)
            })}""")
            prior=snap(p);submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
            expect(submit).to_be_enabled(timeout=60000);touch(submit)
            reward=p.locator('#rewardOverlay.show');expect(reward).to_be_visible(timeout=35000)
            expect(reward.locator('[data-purchase-funding-receipt]')).to_contain_text('Housing Block')
            expect(reward.locator('[data-purchase-funding-receipt]')).to_contain_text('No purchase made')
            funded=snap(p);result=funded['pending']['purchaseFunding']
            assert funded['pending']['buildingId']=='house' and funded['pending']['returnPending'] and not funded['pending']['unlocked'],funded['pending']
            assert result['resourceId']==resource and result['granted']>0 and result['ready'],result
            if not coins:
                # Same named project already owns the return. Its goal
                # progress augments that exact receipt without another button.
                goal=reward.locator('[data-purchase-funding-receipt] [data-build-goal-progress="house"]')
                expect(goal).to_have_attribute('data-goal-ready','true')
                expect(goal.locator('[data-build-goal-shortfall]')).to_have_text('1 Trade → Nothing missing')
                expect(reward.locator('[data-reward-build-goal]')).to_have_count(0)
            if coins:
                assert result['granted']==result['base']==job['money'] and result['daily']==0,result
                assert p.evaluate('()=>window.__directCoinReceipts')==[{'id':id,'coins':{'base':job['money'],'daily':0,'total':job['money']}}]
                expect(reward.locator('[data-purchase-funding-receipt]')).to_contain_text('+'+str(job['money'])+' Coins')
                expect(reward.locator('[data-purchase-funding-receipt]')).to_contain_text('Daily Quest 0')
            else:
                assert funded['reward']['resourceId']=='trade' and funded['reward']['granted']==result['granted']
                assert funded['earnedResources']['trade']==prior['earnedResources']['trade']+result['granted']
            assert funded['history']==prior['history']+1 and funded['owned']==prior['owned'] and funded['placed']==prior['placed']
            assert p.evaluate('()=>window.__projectDebits')==[]
            touch(reward.get_by_role('button',name='Review Housing Block',exact=True))
            cat=p.locator('#p1BuildingCatalog:not(.hidden)');card=cat.locator('[data-review-card="house"]')
            expect(card).to_be_visible(timeout=15000);expect(card.locator('[data-build-id]')).to_be_enabled()
            expect(card.locator('[data-catalog-missing]')).to_have_count(0)
            expect(card.locator('[data-training-challenge]')).to_have_count(0)
            assert q()['economyCost']==cost and q()['affordable']
            if not coins:
                assert plan_id()=='house'
                expect(card.locator('[data-build-plan-status="house"]')).to_have_text('Your build goal · Ready')
                expect(fab).to_have_attribute('data-plan-ready','true')
                # The City shortcut reports the now-funded goal and explicitly
                # reopens its current quote rather than a different building.
                touch(cat.get_by_role('button',name='Close building catalog'))
                expect(fab).to_have_attribute('aria-label',re.compile('Build goal: Housing Block · Ready'))
                goal_touch(fab,'data-planned-building')
                card=cat.locator('[data-review-card="house"]');expect(card).to_be_visible()
                expect(card.locator('[data-build-id]')).to_be_enabled()
                assert snap(p)['owned']==funded['owned'] and snap(p)['placed']==funded['placed']
            # Observe the exact synchronous price and resource delta around
            # the actual purchase call; passive city ticks are not charges.
            p.evaluate("""()=>{const E=Codeopolis.MultiResourceEconomy,orig=E.purchaseBuilding;
              window.__quotedPurchase=[];E.purchaseBuilding=function(w,s,id){
                const snap=()=>({money:s.money,resources:Codeopolis.ConceptResources.balances(s),owned:[...s.buildings]});
                const before=snap(),r=orig.call(this,w,s,id);window.__quotedPurchase.push({id,before,after:snap(),result:r});return r;
              };window.__restoreQuotedPurchase=()=>{E.purchaseBuilding=orig};
            }""")
            try:
                touch(card.locator('[data-build-id]'),'data-build-id')
                hud=p.locator('.p1-placement-hud');expect(hud).to_contain_text('Place Housing Block')
                receipt=p.evaluate('()=>window.__quotedPurchase');assert len(receipt)==1,receipt
                row=receipt[0];assert row['id']=='house' and row['result']['ok'] and row['result']['cost']==cost,row
                assert abs(row['before']['money']-row['after']['money']-cost['money'])<1e-6,row
                for k,v in cost['resources'].items():assert row['before']['resources'][k]-row['after']['resources'][k]==v,row
                assert row['after']['owned'].count('house')==row['before']['owned'].count('house')+1
                assert len(p.evaluate('()=>window.__projectDebits'))==1
            finally:p.evaluate('()=>window.__restoreQuotedPurchase()')
            paid=snap(p)
            if not coins:assert plan_id()=='house','purchase alone must not complete the placement goal'
            touch(hud.get_by_role('button',name='Cancel',exact=True));expect(hud).to_be_hidden()
            assert snap(p)['owned']==paid['owned'] and snap(p)['placed']==paid['placed']
            p.reload(wait_until='domcontentloaded');R14.wait_city(p)
            cat=open_catalog(p);card=card_for(cat,'house')
            expect(card.locator('[data-catalog-cost]')).to_contain_text('No second payment')
            if not coins:
                assert plan_id()=='house'
                expect(fab).to_have_attribute('aria-label',re.compile(r'Build goal: Housing Block · Place paid.*No second payment'))
                expect(card).to_have_attribute('data-review-card','house')
                expect(card.locator('[data-build-plan-status="house"]')).to_have_text('Your build goal · Place paid')
            expect(card.locator('[data-training-challenge]')).to_have_count(0)
            p.evaluate("()=>{window.__resumeDebits=[];Codeopolis.events.on('economy:spent',e=>{if(/^(building|upgrade):/.test(e.source||''))window.__resumeDebits.push(e)})}")
            touch(card.locator('[data-build-id]'),'data-build-id');expect(hud).to_contain_text('Place Housing Block')
            points=R14.aimed_map_points(p);assert points
            site=points[0];tap_build(p,site);expect(hud).to_be_hidden()
            final=snap(p)
            assert final['owned']==paid['owned'] and len(final['placed'])==len(paid['placed'])+1 and ['house',site['x'],site['y']] in final['placed'],final
            assert p.evaluate('()=>window.__resumeDebits')==[],'Paid inventory must not be charged on resume/placement'
            assert final['history']==paid['history'] and final['reward']==paid['reward'] and final['earnedResources']==paid['earnedResources']
            if not coins:
                assert plan_id() is None
                expect(fab).not_to_have_attribute('data-planned-building','house')
            p.reload(wait_until='domcontentloaded');R14.wait_city(p)
            assert snap(p)['owned']==final['owned'] and snap(p)['placed']==final['placed']
            if not coins:
                assert plan_id() is None
                print(f'{width}x{height}: actual sticky Build goal replace/remove, cold current quote, genuine Trade grant, paid cancel/cold, matching placement retires and never purchases twice: OK',flush=True)
            print(f'{width}x{height} actual eligible {label} job, real judged direct grant, exact quote and purchase, cancel/cold/place with no second charge: OK',flush=True)

def upgrade_coin_funding(b,args,storage,quote):
    """Actual paid ordinary house, only Coins lowered, exact judge then paid tier."""
    for width,height in [(320,390),(390,500)]:
        with b.new_context(viewport={'width':width,'height':height},storage_state=storage,
                           is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
            p=ctx.new_page();p.goto(args.url,wait_until='domcontentloaded');R14.wait_city(p)
            shell=p.locator('#codeopolisIonicShell')
            manager=p.locator('#p1BuildingManager:not(.hidden)')
            upgrade=manager.get_by_role('region',name='Building upgrade')
            def touch(btn):
                btn.scroll_into_view_if_needed()
                hit=btn.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  window.__upgradeCoinTouch=null;b.addEventListener('click',e=>window.__upgradeCoinTouch={trusted:e.isTrusted,owned:b.contains(e.target)},{once:true});
                  return {x,y,w:r.width,h:r.height,owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
                p.touchscreen.tap(hit['x'],hit['y'])
                assert p.evaluate('()=>window.__upgradeCoinTouch')=={'trusted':True,'owned':True}
            # Genuine purchased, placed, commissioned ordinary House. No
            # synthetic ownership, solved IDs, grants, or plot selection.
            cat=open_catalog(p);card=card_for(cat,'house')
            expect(card.locator('[data-build-id]')).to_be_enabled()
            touch(card.locator('[data-build-id]'))
            hud=p.locator('.p1-placement-hud');expect(hud).to_contain_text('Place Housing Block')
            points=R14.aimed_map_points(p);assert points
            site=points[0];tap_build(p,site);expect(hud).to_be_hidden()
            target={'x':site['x'],'y':site['y']}
            p.wait_for_function("""p=>{const w=Codeopolis.game.world,t=w.tile(p.x,p.y);return t?.buildingId==='house'&&!w.constructionJobAt(p.x,p.y)}""",arg=target,timeout=60000)
            def read():
                return p.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y);
                  return {level:w.buildingLevel(p.x,p.y),placedAt:t.placedAt,selected:w.world.selected,
                    cost:w.multiResourceUpgradeCost(p.x,p.y),wallet:C.ConceptResources.balances(state),money:state.money,
                    active:state.interviewCityCampaign?.active||null,last:state.interviewCityCampaign?.lastCompleted||null,
                    worldJob:state.worldOriginMissions?.active||null,solves:state.codingRewards.solves,
                    solved:[...state.solved],drafts:{...state.attempts},owned:[...state.buildings],placed:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt])}}""",target)
            def inspect():
                if manager.is_visible() and read()['selected']!=target:touch(manager.get_by_role('button',name='Close',exact=True))
                if not manager.is_visible():
                    # Project exact completed tile from painted canvas camera,
                    # then real touch; do not change selection or camera via JS.
                    pos=p.wait_for_function("""p=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),c=C.phaserCity.game.canvas,cam=s.cameras.main,r=c.getBoundingClientRect();
                      const sx=s.scale.baseSize.width/r.width,sy=s.scale.baseSize.height/r.height,map=(x,y)=>cam.getWorldPoint((x-r.left)*sx,(y-r.top)*sy),o=map(r.left,r.top),a=map(r.right,r.top),b=map(r.left,r.bottom),wp=s.toWorld(p.x,p.y);
                      const ax=a.x-o.x,ay=a.y-o.y,bx=b.x-o.x,by=b.y-o.y,det=ax*by-bx*ay,dx=wp.x-o.x,dy=wp.y-o.y;
                      const x=Math.round(r.left+(dx*by-dy*bx)/det*r.width),y=Math.round(r.top+(ax*dy-ay*dx)/det*r.height),t=map(x,y),hit=s.fromWorld(t.x,t.y);
                      return document.elementFromPoint(x,y)===c&&hit.x===p.x&&hit.y===p.y?{x,y}:null}""",arg=target,timeout=15000).json_value()
                    p.touchscreen.tap(pos['x'],pos['y'])
                expect(manager).to_be_visible(timeout=15000)
                assert read()['selected']==target,read()
                details=manager.get_by_role('button',name='Details',exact=True)
                if details.is_visible():touch(details)
                expect(upgrade).to_be_visible(timeout=15000)
            actual=read();assert actual['level']==1 and actual['money']>=actual['cost']['money']>1,actual
            assert all(actual['wallet'][k]>=v for k,v in actual['cost']['resources'].items()),actual
            # Downward only real wallet, never seed any job, research or credit.
            fixture=p.evaluate("""p=>{const C=Codeopolis,w=C.game.world,cost=w.multiResourceUpgradeCost(p.x,p.y),old=state.money;
              state.money=1;persist(false);C.phaserCity.manager.render();
              return {old,now:state.money,missing:C.MultiResourceEconomy.missing(state,cost),cost}}""",target)
            assert fixture['now']==1 and fixture['missing']=={'money':actual['cost']['money']-1,'resources':{}},fixture
            print(f'{width}x{height} actual paid Housing Block exact L2: downward-only Coins',fixture,flush=True)
            inspect()
            expect(upgrade).to_contain_text('Missing:')
            expect(upgrade).to_contain_text('Coins')
            expect(manager.locator('.p1-upgrade')).to_be_disabled()
            earn=upgrade.get_by_role('button',name='Earn missing Coins',exact=True)
            expect(earn).to_be_visible()
            chosen=earn.get_attribute('data-upgrade-funding')
            source=p.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),offer=C.InterviewCityCampaign.plotUpgradeOffer(state,w,{id:'house',...p,placedAt:t.placedAt});
              return {id:offer.challenge.id,title:offer.challenge.title,level:offer.level,first:!state.solved.includes(offer.challenge.id),payout:offer.coinPayout}}""",target)
            assert source['id']==chosen and source['title'] in crisis.SOLUTIONS and source['payout']['total']>=actual['cost']['money'],source
            expect(upgrade.locator('#p1UpgradeFundingProblem')).to_contain_text(str(source['payout']['total']))
            before=read();touch(earn)
            code=p.locator('#challengeTab');editor=code.locator('#editor')
            expect(code.get_by_role('heading',name=source['title'],exact=True)).to_be_visible(timeout=25000)
            active=read()['active'];assert active['origin']['placedAt']==actual['placedAt'] and active['need']['fromLevel']==1 and active['need']['resource']=='money',active
            assert read()['solves']==before['solves'] and read()['level']==1 and read()['placed']==before['placed'] and read()['drafts']==before['drafts']
            solution=crisis.SOLUTIONS[source['title']]+'\n# keep upgrade draft\n'
            editor.fill(solution);editor.blur()
            # Explicitly select ordinary Two Sum, so the exact upgrade origin
            # is canceled even though the funded problem/draft still exists.
            tab(p,'learning')
            playlist=p.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
            playlist.get_by_role('combobox').select_option(label='Foundations Mix')
            playlist.get_by_role('button',name='Two Sum',exact=True).tap()
            canceled=read();assert canceled['active'] is None and canceled['worldJob'] is None and canceled['solves']==before['solves'] and canceled['drafts'][chosen]==solution,canceled
            tab(p,'city');R14.wait_city(p);inspect();touch(earn)
            expect(editor).to_have_value(solution)
            p.reload(wait_until='domcontentloaded')
            expect(code.get_by_role('heading',name=source['title'],exact=True)).to_be_visible(timeout=45000)
            expect(editor).to_have_value(solution)
            assert read()['active']['origin']['placedAt']==actual['placedAt']
            p.evaluate("""()=>{window.__upgradeCoinEvents={direct:[],debits:[],tiers:[]};
              Codeopolis.events.on('challenge:solved',e=>window.__upgradeCoinEvents.direct.push({id:e.challenge.id,coins:e.coinPayout}));
              Codeopolis.events.on('economy:spent',e=>{if(e.source?.startsWith('upgrade:'))window.__upgradeCoinEvents.debits.push(e)});
              Codeopolis.events.on('world:building-upgraded',e=>{if(e.economyCost)window.__upgradeCoinEvents.tiers.push(e)})
            }""")
            submit=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'));expect(submit).to_be_enabled(timeout=60000);touch(submit)
            reward=p.locator('#rewardOverlay.show');expect(reward).to_contain_text('CAMPAIGN · PYTHON PASSED',timeout=45000)
            earned=read();receipt=earned['last'];assert receipt['coinReward']==source['payout'] and receipt['origin']['placedAt']==actual['placedAt'] and receipt['need']['fromLevel']==1,receipt
            proof=p.evaluate('()=>window.__upgradeCoinEvents')
            assert proof['direct']==[{'id':chosen,'coins':source['payout']}] and not proof['debits'] and not proof['tiers'],proof
            assert earned['level']==1 and earned['solves']==before['solves']+1 and earned['placed']==before['placed'] and earned['owned']==before['owned'],earned
            expect(reward.locator('[data-campaign-reward-credit]')).to_contain_text('+'+str(source['payout']['total'])+' Coins earned')
            expect(reward.locator('[data-campaign-reward-status]')).to_contain_text('Nothing has been purchased')
            touch(reward.get_by_role('button',name='Review upgrade',exact=True))
            expect(shell).to_have_attribute('data-view','city')
            expect(upgrade).to_be_visible(timeout=15000)
            assert read()['selected']==target and read()['placedAt']==actual['placedAt']
            expect(upgrade).not_to_contain_text('Missing:')
            expect(upgrade.get_by_role('button',name='Earn missing Coins',exact=True)).to_have_count(0)
            p.reload(wait_until='domcontentloaded');R14.wait_city(p)
            if manager.is_visible():touch(manager.get_by_role('button',name='Close',exact=True))
            touch(p.get_by_role('button',name=re.compile(r'^(🎯 City jobs|↪ Resume job)$')).filter(visible=True))
            saved=p.locator('.r13-campaign-panel.show [data-campaign-receipt]')
            expect(saved).to_contain_text('+'+str(source['payout']['total'])+' Coins earned')
            touch(saved.get_by_role('button',name='Review upgrade',exact=True))
            expect(upgrade).to_be_visible(timeout=15000)
            funded=read();assert funded['selected']==target and funded['placedAt']==actual['placedAt'] and funded['level']==1 and funded['cost']==actual['cost']
            purchase=manager.locator('.p1-upgrade');expect(purchase).to_be_enabled()
            # Observe one real synchronous payment; passive accrual is not
            # a direct coding receipt and cannot change this exact debit.
            p.evaluate("""()=>{const w=Codeopolis.game.world,orig=w.upgradeBuilding;
              window.__actualUpgrade=[];w.upgradeBuilding=function(x,y,s){const snap=()=>({money:s.money,wallet:Codeopolis.ConceptResources.balances(s),solves:s.codingRewards.solves});
                const before=snap(),r=orig.call(this,x,y,s);window.__actualUpgrade.push({x,y,before,after:snap(),result:r});return r};
              window.__restoreUpgrade=()=>{w.upgradeBuilding=orig}
            }""")
            try:touch(purchase)
            finally:p.evaluate('()=>window.__restoreUpgrade()')
            proof=p.evaluate('()=>window.__actualUpgrade');assert len(proof)==1,proof
            row=proof[0];assert row['result']['ok'] and row['result']['economyCost']==funded['cost'] and row['result']['level']==2 and [row['x'],row['y']]==[target['x'],target['y']],row
            assert abs(row['before']['money']-row['after']['money']-funded['cost']['money'])<1e-6,row
            for k,v in funded['cost']['resources'].items():assert row['before']['wallet'][k]-row['after']['wallet'][k]==v,row
            assert row['before']['solves']==row['after']['solves']==funded['solves']
            if args.out:p.screenshot(path=str(args.out/f'upgrade-coins-{width}.png'))
            p.reload(wait_until='domcontentloaded');R14.wait_city(p)
            final=read();assert final['placedAt']==actual['placedAt'] and final['level']==2 and final['solves']==funded['solves'] and final['owned']==funded['owned'] and final['drafts'][chosen]==solution
            print(f'{width}x{height}: actual paid Housing Block Coin-only funding, ordinary selection cancellation, cold exact draft/receipt, one judged direct Coin grant and one paid tier: OK',flush=True)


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
        ordinary_quote=p.evaluate("()=>Codeopolis.BuildingRegistry.status(Codeopolis.game.world,state,'house')")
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
    ordinary_goal_progress(b,args,storage,ordinary_quote)
    purchase_funding(b,args,storage,ordinary_quote)
    purchase_funding(b,args,storage,ordinary_quote,'coins')
    upgrade_coin_funding(b,args,storage,ordinary_quote)
if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('--url',required=True);cli.add_argument('--chromium-path');cli.add_argument('--canvas-runtime',action='store_true');cli.add_argument('--out',type=Path)
    args=cli.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium_path,args=['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        main(b,args);b.close()
