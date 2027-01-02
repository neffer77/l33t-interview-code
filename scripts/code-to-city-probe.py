#!/usr/bin/env python3
"""Probe the first city build and optional follow-on job using the real Python judge.

Separate from seeded R14 coverage on purpose. No reward grant, money injection,
inventory seeding or direct placement. Fails with a state snapshot if a valid
submission cannot fund or place anything.
"""
from map_confirmation import tap_build, tap_road as map_tap_road, confirm_build, confirm_road
import argparse
import importlib.util
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError

R14_PATH = Path(__file__).with_name('r14-browser-acceptance.py')
SPEC = importlib.util.spec_from_file_location('r14', R14_PATH)
R14 = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(R14)
SOLUTION = """def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
    return []
"""


SECOND_SOLUTION = """def is_valid(s):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack
"""


# Prefix balances catch unmatched brackets by type, but not crossed nesting.
BALANCE_ONLY = """def is_valid(s):
    counts = dict.fromkeys('([{', 0)
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in s:
        if ch in pairs:
            opener = pairs[ch]
            counts[opener] -= 1
            if counts[opener] < 0:
                return False
        else:
            counts[ch] += 1
    return not any(counts.values())
"""


SHELF_SOLUTION = """def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
"""


def assert_solve_mentor(page, assisted, coached=False):
    card = page.locator('#rewardCard')
    quote = card.locator('.reward-mentor blockquote')
    if assisted:
        expect(card.locator('.reward-kicker')).to_have_text('ASSISTED SOLVE')
        expect(quote).to_contain_text('Your Python passed with help from code pieces.')
        expect(card).not_to_contain_text('part of your toolkit')
        expect(card).not_to_contain_text('newly mastered pattern')
    elif coached:
        expect(card.locator('.reward-kicker')).to_have_text('COACHED SOLVE')
        expect(card.locator('.reward-title')).to_have_text('MISSION CLEARED')
        expect(quote).to_contain_text('Your Python passed with approach coaching.')
        expect(card).not_to_contain_text('part of your toolkit')
        expect(card).not_to_contain_text('newly mastered pattern')
    else:
        expect(card.locator('.reward-kicker')).to_have_text('NEW KNOWLEDGE')
        expect(card.locator('.reward-title')).to_have_text('MISSION SOLVED')
        expect(quote).to_contain_text('Your Python passed the tests.')
        expect(card).not_to_contain_text('now part of your toolkit')
        expect(card).not_to_contain_text('newly mastered pattern')
    print(f'Solve mentor receipt ({"assisted" if assisted else "coached typed" if coached else "typed"}): judged path gets matching feedback: OK', flush=True)


def watch_pattern_bonus(page):
    page.wait_for_function("() => !!Codeopolis.game?.phase27?.tuning")
    page.evaluate("""() => {
      window.__patternBonus = {grants: [], toasts: []};
      Codeopolis.events.on('phase27:tuning-reward', grant => {
        if (grant.id.startsWith('variety:')) window.__patternBonus.grants.push(grant);
      });
      new MutationObserver(records => {
        const log = window.__patternBonus.toasts;
        for (const record of records) for (const node of record.addedNodes) {
          const toast = record.target.id === 'gameToast' ? record.target : node;
          if (toast.id === 'gameToast' && toast.getAttribute('role') === 'status') {
            const text = node.textContent;
            if (text && log.at(-1) !== text) log.push(text);
          }
        }
      }).observe(document.body, {childList:true, subtree:true});
    }""")


def assert_pattern_bonus(page, challenge, route):
    probe = page.evaluate('() => window.__patternBonus')
    assert probe['grants'] == [
        {'id': f'variety:{challenge}', 'money': 35, 'research': 8, 'label': 'New pattern bonus'}
    ], probe
    assert 'New pattern bonus: +35 credits · +8 research' in probe['toasts'], probe
    assert not any('Skill transfer bonus' in text for text in probe['toasts']), probe
    assert page.evaluate("""id => Codeopolis.game.phase27.tuning.meta.grants
        .filter(grant => grant === 'variety:' + id).length""", challenge) == 1
    print(f'New pattern bonus {route}: real judge, plain wording, unchanged +35 credits/+8 research, one grant: OK', flush=True)
    return probe['grants']


def assert_receipt_above_pending_dock(page, control):
    # Resolve the receipt inside the measurement, not via a retained handle:
    # City may redraw its inspector between locator resolution and evaluation.
    # Keep testing the genuine overlap at the Build button's pre-dock home.
    layout = page.evaluate("""({selector,name}) => {
      const host=document.getElementById('phaserCityHost');
      const manager=host?.querySelector('#p1BuildingManager');
      const matches=[...(manager?.querySelectorAll(selector)||[])].filter(n=>n.textContent.trim()===name);
      const build=host?.querySelector('#p1BuildFab');
      if(matches.length!==1||!build)return {host:!!host,manager:!!manager,matches:matches.length,build:!!build};
      const [node]=matches;
      const home=build.parentNode, sibling=build.nextSibling;
      if(home!==host)host.append(build);
      try{
        const target=node.getBoundingClientRect(), b=build.getBoundingClientRect();
        const x=target.left+target.width/2,y=target.top+target.height/2;
        const hit=document.elementFromPoint(x,y);
        return {overlaps:b.left<=x&&x<b.right&&b.top<=y&&y<b.bottom,
          owns:node.contains(hit),hit:hit?.id||hit?.className||hit?.tagName,height:target.height};
      }finally{if(home!==host)home.insertBefore(build,sibling)}
    }""", control)
    assert layout.get('overlaps') and layout.get('owns') and layout.get('height',0)>=44, layout
    print('390×844 Housing Block Compare Level 3 owns its touch even before the Build button docks: OK',flush=True)


def current_upgrade_touch(page, control, previous=None):
    # Resolve the live control and measure it in the same JavaScript call.
    # City activation can replace the inspector's children during a resize;
    # a previously resolved element handle can then have a zero rectangle.
    return page.evaluate("""({selector,name,previous}) => {
      const panel=document.getElementById('p1BuildingManager');
      const matches=[...(panel?.querySelectorAll(selector)||[])].filter(n=>n.textContent.trim()===name);
      const viewport={width:innerWidth,height:innerHeight,visualHeight:visualViewport?.height};
      if(matches.length!==1)return {owns:false,previousOwns:null,w:0,h:0,
        matches:matches.length,panel:panel?.className,viewport};
      const [node]=matches;
      const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const hit=document.elementFromPoint(x,y);
      const identify=n=>[n.tagName,n.id,String(n.className),getComputedStyle(n).zIndex];
      return {x,y,w:r.width,h:r.height,owns:node.contains(hit),
        panel:panel.className,viewport,
        previousOwns:previous ? node.contains(document.elementFromPoint(previous.x,previous.y)) : null,
        stack:document.elementsFromPoint(x,y).slice(0,5).map(identify)};
    }""", {**control,'previous':previous})


def assert_receipt_touches_reframed_view(page, compare):
    viewport=page.viewport_size
    old=current_upgrade_touch(page,compare)
    assert old["owns"] and min(old["w"],old["h"])>=44,old
    shorter={**viewport,"height":viewport["height"]-86}
    try:
        page.set_viewport_size(shorter)
        page.wait_for_function("h => innerHeight===h && Math.round(visualViewport.height)===h",
                               arg=shorter["height"])
        moved=current_upgrade_touch(page,compare,old)
        assert moved["owns"] and not moved["previousOwns"] and min(moved["w"],moved["h"])>=44,(old,moved)
    finally:
        page.set_viewport_size(viewport)
    page.wait_for_function("h => innerHeight===h && Math.round(visualViewport.height)===h",
                           arg=viewport["height"])
    print('Housing Compare reframe: old coordinate loses ownership; current 44px control still owns its center: OK',flush=True)


def earned_plot_upgrade(page, placed, old_items, out):
    panel = page.locator('#p1BuildingManager')
    region = panel.get_by_role('region', name='Neighborhood upgrade comparison', exact=True)
    completion = panel.get_by_role('button', name='See upgrades', exact=True)
    receipt = panel.get_by_role('region', name='Neighborhood jobs', exact=True)
    back = panel.get_by_role('button', name='Back to jobs', exact=True)
    shell = page.locator('#codeopolisIonicShell')
    measure = """({x,y})=>{
        const {state,world}=Codeopolis.game, tile=world.tile(x,y);
        return {level:world.buildingLevel(x,y),placedAt:tile.placedAt,
            credits:state.money,balances:Codeopolis.ConceptResources.balances(state),
            cost:world.multiResourceUpgradeCost(x,y),xp:state.xp,solved:state.solved,
            selected:world.world.selected};
    }"""

    def tap_clear(target, control):
        expect(target).to_be_visible()
        touch=current_upgrade_touch(page,control)
        if (not touch['owns'] or min(touch['w'],touch['h'])<44) and out:
            page.screenshot(path=str(out.with_name(f'{out.stem}-upgrade-touch-blocked{out.suffix}')))
        assert touch['owns'] and min(touch['w'],touch['h'])>=44,(control['name'],touch)
        # Unforced touch resolves the current role again and verifies the hit,
        # rather than replaying a coordinate measured before the next redraw.
        target.tap()

    before=page.evaluate(measure,placed)
    house=placed['id']=='house'
    assert before['level']==(2 if house else 3), before
    assert bool(before['cost'])==house, before
    compare_name='Compare Level 3' if house else 'See upgrades'
    compare=panel.get_by_role('button',name=compare_name,exact=True) if house else completion
    compare_control={'selector':'button.p1-earned-compare','name':compare_name}
    expect(receipt.locator('.p1-starter-outcome')).to_have_count(0)
    buy = region.get_by_role('button', name='Buy Level 3', exact=True)
    if house:
        assert before['credits']>=before['cost']['money'] and all(
            before['balances'].get(k,0)>=n for k,n in before['cost']['resources'].items()), before
    if house and page.viewport_size=={'width':390,'height':844}:
        assert_receipt_above_pending_dock(page, compare_control)
        assert_receipt_touches_reframed_view(page,compare_control)
    if not house and page.viewport_size['height']<=550:
        # Camera away from the earned lot (for example after a reload or
        # drag while the inspector is open), matching the hosted failure.
        page.evaluate("""({x,y}) => {
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const c=s.cameras.main,p=s.toWorld(x,y),width=s.layout.worldWidth;
          // A fixed pan can hit a map bound while the plot is still visible.
          // At a normal player zoom, move to the legal edge opposite the plot.
          c.panEffect?.reset?.();
          c.setZoom(Math.min(2.5,Math.max(c.zoom,2.2*c.width/width)));
          c.centerOn(p.x<width/2?width:0,p.y);
          s.frameCamera();
        }""",placed)
        away=page.wait_for_function("""({x,y}) => {
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const p=s.toWorld(x,y),v=s.cameras.main.worldView;
          const box=s.game.canvas.getBoundingClientRect();
          const screenX=box.left+(p.x-v.x)*box.width/v.width;
          return screenX<box.left-5||screenX>box.right+5
            ?{screenX,left:box.left,right:box.right,plot:[x,y]}:null;
        }""",arg=placed,timeout=8000).json_value()
        print(f'Short-phone earned park before comparison is outside the canvas: {away}',flush=True)
    tap_clear(compare,compare_control)
    expect(region).to_be_visible()
    expect(shell).to_have_attribute('data-view','city')
    own=page.evaluate(measure,placed)
    for k in ('level','placedAt','balances','xp','solved','selected'):
        assert own[k]==before[k], (k,own,before)
    expect(region).to_contain_text('Base capacity: 38 → 50' if house else 'Base happiness: 8 → 16')
    if house:
        expect(region).to_contain_text(f"{before['cost']['money']} credits")
        for resource,n in before['cost']['resources'].items():
            expect(region).to_contain_text(f"{n} {resource.capitalize()}")
    else:
        expect(region).to_contain_text('Level 3 is the maximum. Coding rewards helped upgrade this plot.')
        expect(buy).not_to_be_attached()
    frames=region.get_by_role('group', name='Upgrade appearance').locator('canvas')
    expect(frames).to_have_count(2)
    atlas_match=frames.evaluate_all("""(frames,{id,levels})=>{
        const C=Codeopolis, s=C.phaserCity.game.scene.getScene('CodeopolisCity');
        return frames.every((c,i)=>{
            const expected=C.BuildingTierVisuals.atlasPreview(s,'bld-'+id+'-'+levels[i]);
            if(!expected||c.width!==expected.width||c.height!==expected.height)return false;
            const pixels=expected.getContext('2d').getImageData(0,0,c.width,c.height).data;
            const actual=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            return pixels.some((n,k)=>k%4===3&&n===255)&&pixels.every((n,k)=>n===actual[k]);
        });
    }""",{'id':placed['id'],'levels':[2,3] if house else [1,3]})
    assert atlas_match, 'comparison must show the exact actual atlas frames'
    if page.viewport_size['height']<=550:
        inspect_visible_plot(page,placed,['neighborhoodJobMarker','neighborhoodDepotMarker'],out,'earned-upgrade',wait_for_arrival=True)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-earned-comparison{out.suffix}')))
    tap_clear(back,{'selector':'button.p1-plot-details-toggle','name':'Back to jobs'})
    expect(receipt.get_by_role('listitem')).to_have_text(old_items)
    expect(region).not_to_be_attached()
    assert page.evaluate(measure,placed)['balances']==before['balances']
    if not house:
        assert page.evaluate(measure,placed)['level']==3
        print(f"park {page.viewport_size}: maximum Level 3 shows original and current art and base happiness without a purchase: OK",flush=True)
        return
    tap_clear(compare,compare_control)
    # Separate negative UI check: temporarily remove one genuinely earned
    # resource, then restore the original exact balance before any purchase.
    page.evaluate("""() => {
        const C=Codeopolis,s=C.game.state;
        window.__earnedMaterialBalance=s.learningResources.balances.materials;
        s.learningResources.balances.materials=0;
        C.phaserCity.manager.render();
    }""")
    expect(buy).to_be_disabled()
    expect(region).to_contain_text('Missing:')
    expect(region).to_contain_text('Arrays problem for Materials')
    assert page.evaluate(measure,placed)['level']==2
    page.evaluate("""() => {
        const C=Codeopolis;
        C.game.state.learningResources.balances.materials=window.__earnedMaterialBalance;
        C.phaserCity.manager.render();
    }""")
    assert page.evaluate(measure,placed)['balances']==before['balances']
    expect(buy).to_be_enabled()
    page.evaluate("""() => {
        window.__paidUpgradeEvents=[];
        window.__repeatEarnedBuy=document.querySelector('.p1-earned-buy').onclick;
        Codeopolis.events.on('economy:spent',e=>{
            if(e.source.startsWith('upgrade:'))window.__paidUpgradeEvents.push(e);
        });
    }""")
    tap_clear(buy,{'selector':'button.p1-earned-buy','name':'Buy Level 3'})
    page.wait_for_function("""({x,y,id}) => {
        const w=Codeopolis.game.world,s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
        return w.buildingLevel(x,y)===3&&s.buildingRefs.get(x+','+y)?.image?.frame?.name==='bld-'+id+'-3';
    }""",arg=placed,timeout=12000)
    expect(shell).to_have_attribute('data-view','city')
    expect(receipt.get_by_role('listitem')).to_have_text(old_items)
    expect(compare).not_to_be_attached()
    expect(completion).to_be_visible()
    page.evaluate("() => window.__repeatEarnedBuy()")
    paid=page.evaluate(measure,placed)
    assert paid['level']==3 and paid['placedAt']==before['placedAt'] and paid['xp']==before['xp']
    assert paid['selected']==before['selected'] and paid['solved']==before['solved']
    for resource,n in before['cost']['resources'].items():
        assert paid['balances'].get(resource,0)==before['balances'][resource]-n, paid
    bill=page.evaluate("() => window.__paidUpgradeEvents")
    assert len(bill)==1 and bill[0]['source']==f"upgrade:{placed['id']}:L3" and bill[0]['cost']==before['cost'],bill
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-earned-level-three{out.suffix}')))
    page.reload(wait_until='domcontentloaded')
    shell.wait_for(state='visible',timeout=20000)
    R14.wait_city(page)
    page.evaluate("({x,y})=>Codeopolis.game.world.select(x,y)",placed)
    page.wait_for_function("""({x,y,id}) =>
        Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').buildingRefs.get(x+','+y)?.image?.frame?.name==='bld-'+id+'-3'
    """,arg=placed,timeout=10000)
    expect(receipt.get_by_role('listitem')).to_have_text(old_items)
    expect(compare).not_to_be_attached()
    expect(completion).to_be_visible()
    restored=page.evaluate(measure,placed)
    for k in ('level','placedAt','balances','xp','solved'):
        assert restored[k]==paid[k], (k,restored,paid)
    print(f"house {page.viewport_size}: exact Level 2-to-3 preview and base capacity, real earned paid upgrade once, same-plot receipt and art after reload: OK",flush=True)


FOLLOWUP_BOARDS = {
    'max-profit': {
        'title': 'Best Time to Buy and Sell Stock', 'fn': 'max_profit',
        'wrong': ('floor','best','scan','profit','buy','finish'), 'fix': 'buy',
        'receipt': 'Depot supply prices checked', 'brief': 'Help the depot plan', 'resource': 'Materials',
    },
    'binary-search': {
        'title': 'Binary Search', 'fn': 'search',
        'wrong': ('bounds','loop','empty','mid','singleton','found','narrow','miss'), 'fix': 'found',
        'receipt': 'Supply shelf locations verified', 'brief': 'Supply shelf lookup', 'resource': 'Research',
    },
}


def assert_available_piece_touch_target(page, piece):
    # A Code render can replace the piece between resolving a locator and
    # measuring its detached handle. Resolve and measure the visible button
    # together on the active board. A missing or smaller target still fails.
    box = page.wait_for_function("""id => {
      const node = document.querySelector(
        '#challengeTab [data-phone-practice]:not([hidden]) [data-pp-tile="' + id + '"]');
      if (!node || getComputedStyle(node).visibility !== 'visible') return null;
      const {width, height} = node.getBoundingClientRect();
      return width && height ? {width, height} : null;
    }""", arg=piece, timeout=5000).json_value()
    assert box['height'] >= 44, (piece, box)


def assemble_followup_job(page, placed, editor, draft, challenge_id, prior_receipts, out):
    spec=FOLLOWUP_BOARDS[challenge_id]
    panel=page.locator('[data-phone-practice]')
    editor_assemble=page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True)
    shell=page.locator('#codeopolisIonicShell')
    overlay=page.locator('#rewardOverlay')
    check=panel.get_by_role('button',name='Check solution',exact=True)
    status=panel.get_by_role('status')
    write=panel.get_by_role('button',name='Keep typed draft',exact=True)
    back=overlay.get_by_role('button',name='Back to your block →',exact=True)
    card=page.locator('#p1BuildingManager').get_by_role('region',name='Neighborhood jobs',exact=True)
    verify_receipts=[*prior_receipts,spec['receipt']]
    def record():
        return page.evaluate("""({id,plot})=>{
          const C=Codeopolis,s=C.game.state,w=C.game.world,t=w.tile(plot.x,plot.y);
          const first=(s.codingRewards?.history||[]).filter(r=>r.firstSolve);
          return {current:s.current,origin:s.r4Construction.neighborhoodJob||null,placedAt:t.placedAt,
            typed:s.attempts[id],solved:[...s.solved],xp:s.xp,resources:C.ConceptResources.balances(s),
            receipts:C.ManualConstructionLoop.completedNeighborhoodJobs(s,w,plot),
            firstCount:first.length,reward:first.at(-1),history:s.history.filter(r=>r.id===id&&r.passed),
            cleanMock:s.interviewReadiness?.cleanMockSolves??0,transfer:s.transferGeneralization?.transferSolves??0};
        }""",{'id':challenge_id,'plot':placed})
    before=record()
    assert before['current']==challenge_id and before['typed']==draft and challenge_id not in before['solved'],before
    assert before['receipts']==prior_receipts and before['origin']=={
        'buildingId':placed['id'],'x':placed['x'],'y':placed['y'],
        'challengeId':challenge_id,'placedAt':before['placedAt']},before
    expect(page.locator('[data-code-city-job]')).to_contain_text(spec['brief'])
    if challenge_id=='binary-search':
        page.get_by_role('button',name='Think first',exact=True).tap()
        think=page.locator('[data-approach-practice]')
        expect(think.get_by_role('heading',name='Binary Search',exact=True)).to_be_visible()
        think.get_by_role('button',name='Assemble',exact=True).tap()
    else:
        editor_assemble.tap()
    expect(panel.get_by_role('heading',name=spec['title'],exact=True)).to_be_visible()
    expect(panel.get_by_role('group',name='Practice challenges')).to_have_count(0)
    expect(panel.locator('[data-pp-city-job]')).to_contain_text(spec['brief'])
    reward_brief = panel.locator('[data-pp-mission-reward]')
    expect(reward_brief).to_have_text(f"First pass can earn {spec['resource']} for your city.")
    for piece in spec['wrong']:
        tile=panel.locator(f'[data-pp-tile="{piece}"]')
        assert_available_piece_touch_target(page, piece)
        tile.tap()
        panel.get_by_role('button',name='Add to end',exact=True).tap()
    assert panel.locator('[data-pp-piece]').evaluate_all('els=>els.map(e=>e.dataset.ppPiece)')==list(spec['wrong'])
    panel.get_by_text('View assembled Python',exact=True).tap()
    expect(panel.locator('details.pp-preview pre')).to_contain_text(f"def {spec['fn']}(")
    page.evaluate("""id=>{
      window.__followupAwards=0;
      Codeopolis.events.on('reward:celebration',e=>{if(e.challenge?.id===id)window.__followupAwards++});
    }""",challenge_id)
    expect(check).to_be_enabled(timeout=60000)
    panel.get_by_role('button',name='Run examples',exact=True).tap()
    expect(status).to_contain_text('Examples passed',timeout=20000)
    assert record()==before,'visible examples are not a City solve'
    check.tap()
    expect(status).to_contain_text('another test failed',timeout=20000)
    assert record()==before and page.evaluate('window.__followupAwards')==0,'hidden rejection cannot change the lot'
    expect(overlay).not_to_have_class(re.compile(r'\bshow\b'))
    panel.locator(f'[data-pp-piece="{spec["fix"]}"]').tap()
    panel.get_by_role('button',name='Move up',exact=True).tap()
    corrected=list(spec['wrong'])
    at=corrected.index(spec['fix'])
    corrected[at-1:at+1]=reversed(corrected[at-1:at+1])
    assert panel.locator('[data-pp-piece]').evaluate_all('els=>els.map(e=>e.dataset.ppPiece)')==corrected
    check.tap()
    expect(back).to_be_visible(timeout=25000)
    expect(overlay).to_have_class(re.compile(r'\bshow\b'))
    expect(page.locator('#rewardCard .reward-problem')).to_have_text(spec['title'])
    assert_solve_mentor(page, assisted=True)
    accepted=record()
    assert accepted['solved'].count(challenge_id)==1 and accepted['xp']==before['xp']+100,accepted
    assert accepted['firstCount']==before['firstCount']+1 and accepted['reward']['assisted'] is True,accepted
    assert page.evaluate('key => Codeopolis.ConceptResources.RESOURCE_DEFS[key].name',
                         accepted['reward']['resourceId']) == spec['resource'], accepted
    assert len(accepted['history'])==1 and accepted['history'][0]['assemblyAssisted'] is True,accepted
    assert accepted['receipts']==verify_receipts and accepted['origin']==before['origin'],accepted
    assert all(accepted[k]==before[k] for k in ('typed','cleanMock','transfer','placedAt')),accepted
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-{challenge_id}-assisted{out.suffix}')))
    back.tap()
    expect(shell).to_have_attribute('data-view','city')
    page.wait_for_function("""({x,y})=>{
      const a=Codeopolis.game.world.world.selected;return a?.x===x&&a?.y===y;
    }""",arg=placed)
    expect(card.get_by_role('listitem')).to_have_text(verify_receipts)
    returned=record()
    assert returned=={**accepted,'origin':None},returned
    # Reopen through ordinary Code. Neither the prior origin nor a second
    # celebration, reward, history row or independent mastery can follow.
    R14.switch_view(page,'challenge')
    if panel.is_visible():
        write.tap()
    expect(editor).to_have_value(draft)
    editor_assemble.tap()
    expect(panel.locator('[data-pp-city-job]')).not_to_be_attached()
    # Actual replay previously lost Running Python then went blank when a
    # normal card redraw replaced its DOM during judging. Reproduce that
    # precise boundary with the real judge promise, not a manufactured pass.
    probe_replay = challenge_id == 'max-profit'
    if probe_replay:
        page.evaluate("""id=>{
          const original=judge,proof={touch:[],calls:0,redraw:null};
          const read=()=>{const b=document.querySelector('[data-phone-practice]'),check=b?.querySelector('[data-pp-action="check"]');
            return {panel:b,notice:b?.querySelector('[role="status"]')?.textContent,
              busy:!!check?.disabled,pieces:[...b?.querySelectorAll('[data-pp-piece]')||[]].map(p=>p.dataset.ppPiece)};};
          const click=e=>{const b=e.target.closest?.('[data-pp-action="check"]');if(b)proof.touch.push({trusted:e.isTrusted,owned:b.contains(e.target)});};
          document.addEventListener('click',click,true);
          judge=async function(challenge,source,cases){
            const real=original.apply(this,arguments);
            if(challenge.id===id&&++proof.calls===1){
              const before=read();renderChallenge();
              // Wait for the normal mount microtask; the canonical judge
              // invocation is already real but its continuation cannot be
              // delivered until the actual replacement has been observed.
              await new Promise(resolve=>requestAnimationFrame(resolve));
              const after=read();
              proof.redraw={replaced:!!after.panel&&before.panel!==after.panel&&!before.panel?.isConnected,
                beforeNotice:before.notice,afterNotice:after.notice,beforeBusy:before.busy,afterBusy:after.busy,
                samePieces:JSON.stringify(before.pieces)===JSON.stringify(after.pieces)};
            }
            return await real;
          };
          window.stopReplayProbe=()=>{judge=original;document.removeEventListener('click',click,true);delete window.stopReplayProbe;return proof;};
        }""",challenge_id)
    try:
        check.tap()
        expect(reward_brief).to_have_text('No new first-solve reward on replay.')
        expect(status).to_contain_text('All Python tests passed. Replay complete.',timeout=20000)
    finally:
        if probe_replay:
            replay_proof=page.evaluate('()=>window.stopReplayProbe()')
            print('Trusted Assemble replay through actual judge-time card redraw:',replay_proof,flush=True)
    if probe_replay:
        assert replay_proof['touch']==[{'trusted':True,'owned':True}] and replay_proof['calls']==2,replay_proof
        assert replay_proof['redraw']=={'replaced':True,'beforeNotice':'Running Python…','afterNotice':'Running Python…',
          'beforeBusy':True,'afterBusy':True,'samePieces':True},replay_proof
    expect(overlay).not_to_have_class(re.compile(r'\bshow\b'))
    assert page.evaluate('window.__followupAwards')==1 and record()==returned
    write.tap()
    R14.switch_view(page,'city')
    page.reload(wait_until='domcontentloaded')
    shell.wait_for(state='visible',timeout=20000)
    R14.wait_city(page)
    assert record()==returned
    R14.switch_view(page,'challenge')
    expect(editor).to_have_value(draft)
    editor_assemble.tap()
    assert panel.locator('[data-pp-piece]').evaluate_all('els=>els.map(e=>e.dataset.ppPiece)')==corrected
    write.tap()
    R14.switch_view(page,'city')
    page.evaluate("({x,y}) => Codeopolis.game.world.select(x,y)",placed)
    expect(card.get_by_role('listitem')).to_have_text(verify_receipts)
    print(f'Same-mission Assemble {challenge_id} {placed["id"]} {page.viewport_size}: public examples, hidden rejection, exact plot and one assisted payout, ordinary repeat and both saved drafts: OK',flush=True)


def supply_shelf_job(page, placed, previous, editor, submit, back, entry, out, followup_assemble=False):
    panel = page.locator('#p1BuildingManager')
    job = panel.get_by_role('region', name='Next neighborhood job', exact=True)
    start = job.get_by_role('button', name='Start: Supply shelf lookup', exact=True)
    resume = job.get_by_role('button', name='Continue: Supply shelf lookup', exact=True)
    receipt = panel.get_by_role('region', name='Neighborhood jobs', exact=True)
    shell = page.locator('#codeopolisIonicShell')
    shelf = 'Supply shelf locations verified'
    old_items = [previous, 'Depot supply prices checked']
    here = """({x,y}) => {
        const world=Codeopolis.game.world;
        world.select(x,y);
    }"""

    def read_awards():
        return page.evaluate("""() => {
            const s=Codeopolis.game.state;
            return {xp:s.xp, solved:s.solved, origin:s.r4Construction.neighborhoodJob,
                firstAwards:(s.codingRewards?.history||[]).filter(e=>e.firstSolve).length,
                shelf:s.r4Construction.neighborhoodCompletion.shelvesChecked===true};
        }""")

    page.evaluate(here, placed)
    expect(receipt.get_by_role('listitem')).to_have_text(old_items)
    expect(start).to_be_visible()
    assert start.bounding_box()['height'] >= 44
    assert page.evaluate("() => Codeopolis.game.state.current") == 'max-profit', 'inspection must not navigate'
    before = read_awards()
    assert 'binary-search' not in before['solved'] and not before['shelf']
    if entry == 'assemble':
        # The deliberately ordinary Code solve uses the same real Python judge.
        page.evaluate("() => selectChallenge('binary-search')")
        expect(page.locator('[data-shelf-job]')).not_to_be_attached()
        page.get_by_role('button', name='Think first', exact=True).tap()
        mixed = page.locator('[data-approach-practice]')
        expect(mixed.locator('[data-think-prompt]')).to_be_visible()
        expect(mixed.get_by_role('button', name='This job', exact=True)).not_to_be_attached()
        mixed.get_by_role('button', name='Back to Binary Search', exact=True).tap()
        editor.fill(SHELF_SOLUTION)
        submit.tap()
        page.wait_for_function("() => Codeopolis.game.state.solved.includes('binary-search')", timeout=25000)
        assert page.evaluate("""() => Codeopolis.game.state.history.some(
            e => e.id === 'binary-search' && e.passed && !e.approachAssisted)""")
        expect(page.locator('#rewardOverlay')).to_have_class(re.compile(r'\bshow\b'))
        expect(back).not_to_be_visible()
        page.locator('#rewardCard [data-close-reward]').first.tap()
        R14.switch_view(page, 'city')
        page.evaluate(here, placed)
        expect(receipt.get_by_role('listitem')).to_have_text(old_items)
        expect(job).not_to_be_attached()
        expect(panel.locator('.p1-earned-compare')).not_to_be_attached()
        assert not read_awards()['shelf']
        print('Ordinary Code Binary Search passes the real judge without a shelf receipt or plot-return action', flush=True)
        return

    # Tap at the actual point above the navigation bar, not a forced event.
    box = start.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    assert page.evaluate("([x,y])=>!!document.elementFromPoint(x,y)?.closest('.p1-manager-next-job button')", [x,y])
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-supply-offer{out.suffix}')))
    page.touchscreen.tap(x, y)
    expect(shell).to_have_attribute('data-view', 'challenge')
    expect(page.locator('#challengeTab h3')).to_have_text('Binary Search')
    expect(page.locator('[data-shelf-job]')).to_contain_text('Supply shelf lookup')
    expect(editor).to_have_value(re.compile(r'^def search\('))
    origin = read_awards()['origin']
    assert {k:origin[k] for k in ('x','y')} == {k:placed[k] for k in ('x','y')} and origin['buildingId']==placed['id']
    draft = 'def search(nums, target):\n    # Keep this shelf draft at its original plot.\n    return -1\n'
    editor.fill(draft)
    if followup_assemble:
        editor.blur()
        shelf_python_operations(page,editor,placed,draft,out)
        assemble_followup_job(page,placed,editor,draft,'binary-search',old_items,out)
        expect(job).not_to_be_attached()
        return
    shelf_boundary_recall(page, editor, placed, draft, out)
    editor.blur()
    R14.switch_view(page, 'city')
    page.reload(wait_until='domcontentloaded')
    shell.wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    page.evaluate(here, placed)
    expect(resume).to_be_visible()
    expect(start).not_to_be_attached()
    resume.tap()
    expect(editor).to_have_value(draft)
    page.get_by_role('button', name='Think first', exact=True).tap()
    expect(page.locator('[data-approach-practice] [data-chosen]')).to_have_count(1)
    shelf_graphic(page,page.locator('[data-approach-practice]'),True)
    page.locator('[data-approach-practice]').get_by_role('button', name='Write Python', exact=True).tap()
    expect(editor).to_have_value(draft)
    expect(submit).to_be_enabled(timeout=60000)
    feedback = page.locator('#challengeTab #feedback')
    submit.tap()
    expect(feedback).to_contain_text('Visible tests failed', timeout=20000)
    expect(feedback).to_contain_text('expected 4, got -1')
    # A normal Code redraw must restore the graded feedback, not only Ready.
    page.evaluate("() => renderChallenge()")
    expect(editor).to_have_value(draft)
    expect(feedback).to_contain_text('expected 4, got -1')
    expect(feedback).to_contain_text('Input: ([-1,0,3,5,9,12], 9)')
    assert 'binary-search' not in read_awards()['solved'] and not read_awards()['shelf']
    expect(back).not_to_be_visible()
    missing_boundary = SHELF_SOLUTION.replace('lo <= hi','lo < hi')
    editor.fill(missing_boundary)
    expect(feedback).to_contain_text('expected 4, got -1')
    page.locator('#challengeTab').get_by_role('button',name=re.compile('Run tests')).tap()
    expect(feedback).to_contain_text('Visible tests passed')
    expect(feedback).not_to_contain_text('got -1')
    submit.tap()
    expect(feedback).to_contain_text('1 hidden test(s) failed', timeout=20000)
    page.evaluate("() => renderChallenge()")
    expect(editor).to_have_value(missing_boundary)
    expect(feedback).to_contain_text('1 hidden test(s) failed')
    expect(feedback).to_contain_text('edge cases')
    expect(feedback).not_to_contain_text(re.compile(r'expected|got|\[5\]'))
    assert not read_awards()['shelf']
    if out:
        feedback.scroll_into_view_if_needed()
        page.screenshot(path=str(out.with_name(f'{out.stem}-typed-failure{out.suffix}')))
    # Hold the real judge response just long enough to edit the current code.
    # The old result must not paint, record a new attempt, or pay a reward.
    attempts = page.evaluate("() => Codeopolis.game.state.mastery['binary-search'].attempts")
    page.evaluate("""() => {
      const live=judge;
      judge=async (...args)=>{
        const result=await live(...args);
        await new Promise(resolve=>{window.__releaseHeldTypedJudge=()=>{judge=live;resolve()};});
        return result;
      };
    }""")
    submit.tap()
    page.wait_for_function("() => typeof window.__releaseHeldTypedJudge==='function'")
    editor.fill(SHELF_SOLUTION)
    page.evaluate("() => window.__releaseHeldTypedJudge()")
    page.wait_for_function("() => !pendingSubmission")
    expect(editor).to_have_value(SHELF_SOLUTION)
    expect(feedback).to_contain_text('Ready.')
    expect(feedback).not_to_contain_text('hidden test(s) failed')
    assert page.evaluate("() => Codeopolis.game.state.mastery['binary-search'].attempts")==attempts
    assert not read_awards()['shelf']
    submit.tap()
    expect(back).to_be_visible(timeout=25000)
    expect(shell).to_have_attribute('data-view', 'challenge')
    expect(feedback).not_to_contain_text('hidden test(s) failed')
    earned = read_awards()
    assert earned['shelf'] and earned['solved'].count('binary-search') == 1 and earned['xp'] == before['xp'] + 100
    assert earned['firstAwards'] == before['firstAwards'] + 1, earned
    assert page.evaluate("""() => Codeopolis.game.state.history.some(
        e => e.id === 'binary-search' && e.passed && e.approachAssisted)"""), 'Revealed choices must not count as independent practice'
    back.tap()
    expect(shell).to_have_attribute('data-view', 'city')
    page.wait_for_function("""({x,y}) => {
        const picked=Codeopolis.game.world.world.selected;
        return picked?.x===x&&picked?.y===y;
    }""", arg=placed, timeout=10000)
    expect(page.locator('#gameToast')).to_contain_text(shelf)
    assert read_awards()['xp'] == earned['xp'], 'the return does not grant another reward'
    expect(receipt.get_by_role('listitem')).to_have_text([*old_items,shelf])
    expect(job).not_to_be_attached()
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-supply-receipt{out.suffix}')))
    page.reload(wait_until='domcontentloaded')
    shell.wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    page.evaluate(here, placed)
    expect(receipt.get_by_role('listitem')).to_have_text([*old_items,shelf])
    assert read_awards()['firstAwards']==earned['firstAwards'] and not read_awards().get('origin')
    expect(job).not_to_be_attached()
    if placed['id'] == 'house':
        page.evaluate("() => selectChallenge('binary-search')")
        expect(page.locator('[data-shelf-job]')).not_to_be_attached()
        page.get_by_role('button', name='Think first', exact=True).tap()
        mixed = page.locator('[data-approach-practice]')
        expect(mixed.locator('[data-think-prompt]')).to_be_visible()
        expect(mixed.get_by_role('button', name='This job', exact=True)).not_to_be_attached()
        mixed.get_by_role('button', name='Back to Binary Search', exact=True).tap()
        page.locator('#challengeTab').get_by_role('button', name='Re-submit', exact=True).tap()
        # Coaching provenance remains attached to this job's history after a
        # reload. The ordinary replay is coached but never reissues the first reward.
        expect(page.locator('#rewardCard .reward-problem')).to_have_text('Binary Search', timeout=25000)
        assert_solve_mentor(page, assisted=False, coached=True)
        expect(back).not_to_be_visible()
        replay = read_awards()
        assert replay['firstAwards'] == earned['firstAwards'] and replay['xp'] == earned['xp']
        page.locator('#rewardCard [data-close-reward]').first.tap()
        R14.switch_view(page, 'city')
        page.evaluate(here, placed)
        expect(receipt.get_by_role('listitem')).to_have_text([*old_items,shelf])
    page.evaluate("() => selectChallenge('two-sum')")
    expect(feedback).not_to_contain_text(re.compile(r'expected 4, got -1|hidden test\(s\) failed'))
    R14.switch_view(page, 'city')
    page.evaluate(here, placed)
    expect(receipt.get_by_role('listitem')).to_have_text([*old_items,shelf])
    print(f"Typed judge feedback {placed['id']} {page.viewport_size}: retained visible example and safe hidden failure through redraw, cleared on retry and mission change, stale edited result discarded, real first reward: OK", flush=True)
    print(f"{placed['id']} {page.viewport_size}: Supply shelf lookup optional tap, failed draft, one real first Python payout, and exact-plot receipt after reload: OK", flush=True)
    earned_plot_upgrade(page,placed,[*old_items,shelf],out)


def shelf_graphic(page,card,answer=False):
    # The original question still owns the actual response. This read-only
    # diagram never contains choices, match result, or code update pre-answer.
    figure=card.locator('[data-shelf-boundary]');expect(figure).to_be_visible()
    figure.scroll_into_view_if_needed()
    geometry=figure.evaluate("""fig=>{const r=fig.getBoundingClientRect(),grid=fig.querySelector('.pp-shelf-cells'),g=grid.getBoundingClientRect(),scroll=document.querySelector('#challengeTab'),
      sr=scroll.getBoundingClientRect(),rows=[...fig.querySelectorAll('[data-shelf-index]')].map(cell=>{
        const q=cell.getBoundingClientRect(),index=cell.querySelector('.pp-shelf-index'),value=cell.querySelector('.pp-shelf-value'),ptr=cell.querySelector('.pp-shelf-pointer');
        return {i:index.textContent,v:value.textContent,state:cell.dataset.shelfState,ptr:ptr.textContent,
          x:q.left,right:q.right,w:q.width,color:getComputedStyle(value).color,bg:getComputedStyle(value).backgroundColor,
          fit:cell.scrollWidth<=cell.clientWidth+1&&ptr.scrollWidth<=ptr.clientWidth+1};});
      return {rows,figure:[r.left,r.right],grid:[g.left,g.right],scroller:[sr.left,sr.right],viewport:innerWidth,
        noOverflow:scroll.scrollWidth<=scroll.clientWidth+1&&fig.scrollWidth<=fig.clientWidth+1,
        label:grid.getAttribute('aria-label'),pointer:fig.querySelector('[data-shelf-pointer]')?.parentElement.dataset.shelfIndex,
        noButtons:!fig.querySelector('button,input,select,a')};}""")
    assert geometry['noOverflow'] and geometry['noButtons'] and geometry['pointer']=='4',geometry
    assert geometry['figure'][0]>=max(0,geometry['scroller'][0])-1 and geometry['figure'][1]<=min(geometry['viewport'],geometry['scroller'][1])+1,geometry
    assert geometry['grid'][0]>=geometry['figure'][0] and geometry['grid'][1]<=geometry['figure'][1],geometry
    rows=geometry['rows']
    assert [(r['i'],r['v'],r['state']) for r in rows]==[(str(i),str(v),'candidate' if i==4 else 'eliminated') for i,v in enumerate([-1,0,3,5,9,12])],geometry
    assert all(r['fit'] and r['w']>0 for r in rows) and all(a['right']<=b['x'] for a,b in zip(rows,rows[1:])),geometry
    assert rows[4]['ptr']=='lo↓ hi↓' and all(not r['ptr'] for i,r in enumerate(rows) if i!=4),geometry
    assert rows[4]['bg']!=rows[0]['bg'] and rows[4]['color']!=rows[0]['color'] and 'Both lo and hi point to index 4' in geometry['label'],geometry
    outcome=card.locator('[data-shelf-outcome]')
    if answer:
        expect(outcome).to_contain_text('return 4')
        expect(outcome).to_contain_text('lo = 5, hi = 4')
        expect(outcome).to_contain_text('lo = 4, hi = 3')
        expect(outcome).to_contain_text('while lo <= hi')
    else:expect(outcome).to_have_count(0)
    print('Actual indexed shelf graphic geometry, no answer leak before attempt, same pointer and contrasting candidate',page.viewport_size,answer,geometry,flush=True)
    return geometry

def shelf_graphic_touch(page,card,choice):
    button=card.locator('[data-approach-choice="'+choice+'"]')
    button.scroll_into_view_if_needed()
    hit=button.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      own:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}}""")
    assert min(hit['w'],hit['h'])>=44 and hit['own'],hit
    page.evaluate("""()=>{window.__shelfGraphicPress=null;document.addEventListener('pointerdown',e=>{
      window.__shelfGraphicPress={trusted:e.isTrusted,type:e.pointerType,key:e.target.closest?.('[data-approach-choice]')?.dataset.approachChoice||null};},{capture:true,once:true})}""")
    page.touchscreen.tap(hit['x'],hit['y'])
    assert page.evaluate('()=>window.__shelfGraphicPress')=={'trusted':True,'type':'touch','key':choice}
    expect(card.locator('[data-approach-choice="'+choice+'"]')).to_have_attribute('data-chosen','')

def shelf_python_operations(page,editor,placed,draft,out):
    # Actual earned depot-to-shelf origin, before the existing real
    # hidden-reject and accepted Assemble checks. No injected job or award.
    original=page.viewport_size
    if placed['id']=='house':page.set_viewport_size({'width':320,'height':390})
    assert page.viewport_size in ({'width':320,'height':390},{'width':390,'height':500})
    entry=page.get_by_role('button',name='Think first',exact=True)
    card=page.locator('[data-approach-practice]');board=page.locator('[data-phone-practice]')
    write=card.get_by_role('button',name='Write Python',exact=True)
    trace=card.locator('[data-shelf-trace]');choices=card.locator('[data-shelf-choice]')
    seen="()=>Object.hasOwn(Codeopolis.game.state.approachPractice||{},'binary-search')"
    def state_without_passive_cash():
        return {**{k:v for k,v in snapshot(page).items() if k not in ('cash','catalog')},**page.evaluate("""()=>{const C=Codeopolis,s=C.game.state;return {current:s.current,origin:s.r4Construction.neighborhoodJob,completion:s.r4Construction.neighborhoodCompletion,history:s.history,mastery:s.mastery,attempts:s.attempts,research:s.research,daily:s.daily,hints:s.hints,rewards:s.codingRewards,board:CodeopolisPhonePractice.load(localStorage,CodeopolisPhonePractice.get('binary-search'),'mission'),scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')};}""")}
    before=state_without_passive_cash()
    assert before['origin']['buildingId']==placed['id'] and before['origin']['challengeId']=='binary-search' and before['board']['order']==[]
    entry.tap();expect(card.get_by_role('heading',name='Binary Search',exact=True)).to_be_visible()
    expect(card).to_contain_text('Supply shelf lookup')
    expect(card.locator('[data-approach-choice]')).to_have_count(0)
    expect(card.get_by_role('button',name='Practice shelf binary search operations')).to_have_count(0)
    shelf_graphic(page,card)
    write.tap();expect(editor).to_have_value(draft);assert not page.evaluate(seen)
    assert state_without_passive_cash()==before
    entry.tap();card.get_by_role('button',name='Assemble',exact=True).tap()
    board.locator('[data-pp-tile="bounds"]').tap();board.get_by_role('button',name='Add to end',exact=True).tap()
    expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece','bounds')
    board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(draft)
    partial=state_without_passive_cash();assert partial['board']['order']==['bounds']
    assert {k:v for k,v in partial.items() if k!='board'}=={k:v for k,v in before.items() if k!='board'}
    entry.tap();card.get_by_role('button',name='Show choices',exact=True).tap()
    shelf_graphic(page,card)
    due_bytes=lambda:page.evaluate("()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('codeopolis.missedOperation.v1.')))")
    due_before=due_bytes()
    choice='keep-midpoint' if placed['id']=='house' else 'check-and-move'
    shelf_graphic_touch(page,card,choice)
    expect(card.get_by_role('status')).to_contain_text('same shelf 4' if choice=='keep-midpoint' else 'discard shelf 4')
    shelf_graphic(page,card,True)
    assert due_bytes()==due_before and state_without_passive_cash()==partial
    launch=card.get_by_role('button',name='Practice shelf binary search operations',exact=True)
    expect(launch).to_have_attribute('data-pp-id','shelf');launch.tap()
    def choose(key):
        b=card.locator(f'[data-shelf-choice="{key}"]');b.scroll_into_view_if_needed()
        hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,w:r.width,h:r.height,owned:b.contains(document.elementFromPoint(x,y))}}""")
        assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
        page.evaluate("""()=>{window.__shelfTouch=null;document.addEventListener('click',e=>{const b=e.target.closest?.('[data-shelf-choice]');window.__shelfTouch={trusted:e.isTrusted,key:b?.dataset.shelfChoice};},{once:true,capture:true})}""")
        page.touchscreen.tap(hit['x'],hit['y']);assert page.evaluate('()=>window.__shelfTouch')=={'trusted':True,'key':key}
    steps=[
      ('past-end','wrong: hi = 4','inclusive-bounds','lo = 0, hi = 3'),
      ('exclusive-guard','wrong: singleton skipped','bounded-loop','one candidate: check index 0'),
      ('float-mid','wrong: mid = 1.5','integer-mid','mid = 1; nums[mid] = 0'),
      ('return-value','wrong: returns 3 instead of 2','return-index','returns index 2'),
      ('two-left','wrong: can stop before last candidate','singleton-miss','one candidate tested and ruled out'),
      ('keep-mid','wrong: lo = 1','discard-mid','lo = 2, hi = 3'),
      ('insertion-index','wrong: returns an insertion position','return-miss','returns -1'),
    ]
    for i,(wrong,negative,correct,positive) in enumerate(steps):
        expect(choices).to_have_count(0);card.get_by_role('button',name='Show choices',exact=True).tap();choose(wrong);expect(trace).to_contain_text(negative)
        if wrong=='exclusive-guard':
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            page.locator('#mobileStartup').wait_for(state='hidden',timeout=35000)
            page.wait_for_function("()=>{const C=Codeopolis,g=C.game;return !!C.ManualConstructionLoop?.shelfJobBrief?.(g?.state,g?.world)}",timeout=60000)
            R14.switch_view(page,'challenge');expect(trace).to_contain_text(negative,timeout=15000)
            expect(card.get_by_role('status')).to_contain_text('while lo <= hi')
        card.get_by_role('button',name='Try this step again',exact=True).tap();choose(correct);expect(trace).to_contain_text(positive)
        if i<len(steps)-1:card.get_by_role('button',name='Next operation',exact=True).tap()
    expect(card.get_by_role('status')).to_contain_text('O(log n) time and O(1) extra space')
    assert state_without_passive_cash()==partial,'Shelf operations altered actual origin, drafts, progress or reward ledger'
    if out:page.screenshot(path=str(out.with_name(f'{out.stem}-shelf-operations-{page.viewport_size["width"]}.png')))
    # The actual cold retry above must preserve the first visual-boundary
    # answer. Revisit after completing all seven operations, not by replacing
    # the in-progress retry step or resubmitting the answer.
    card.get_by_role('button',name='This job',exact=True).tap()
    expect(card.locator('[data-approach-choice="'+choice+'"]')).to_have_attribute('data-chosen','')
    shelf_graphic(page,card,True)
    if out:page.screenshot(path=str(out.with_name(f'{out.stem}-shelf-graphic-{page.viewport_size["width"]}.png')))
    assert state_without_passive_cash()==partial
    card.get_by_role('button',name='Assemble',exact=True).tap();expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece','bounds')
    board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(draft)
    assert state_without_passive_cash()==partial
    page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
    board.locator('[data-pp-piece="bounds"]').tap();board.get_by_role('button',name='Remove',exact=True).tap()
    expect(board.locator('[data-pp-piece]')).to_have_count(0)
    board.get_by_role('button',name='Write Python',exact=True).tap();expect(editor).to_have_value(draft)
    assert state_without_passive_cash()==before
    print(f'Binary Search earned shelf {placed["id"]} {page.viewport_size}: seven clue-first inclusive operations, trusted wrong/retry/reload, exact both drafts/origin and no reward: OK',flush=True)
    if page.viewport_size!=original:page.set_viewport_size(original)


def shelf_boundary_recall(page, editor, placed, draft, out):
    entry = page.get_by_role('button', name='Think first', exact=True)
    card = page.locator('[data-approach-practice]')
    view = card.get_by_role('button', name='Show choices', exact=True)
    write = card.get_by_role('button', name='Write Python', exact=True)
    answer = 'keep-midpoint' if placed['id'] == 'house' else 'check-and-move'
    storage = """() => {
      const s = Codeopolis.game.state;
      return {current:s.current, origin:s.r4Construction.neighborhoodJob,
        receipt:s.r4Construction.neighborhoodCompletion, history:s.history, mastery:s.mastery,
        attempts:s.attempts, research:s.research, daily:s.daily,
        gate:localStorage.getItem('codeopolis.unaidedPython.v1')};
    }"""
    seen = "() => Object.hasOwn(Codeopolis.game.state.approachPractice || {}, 'binary-search')"
    before = {**snapshot(page), **page.evaluate(storage)}
    entry.tap()
    expect(card.get_by_role('heading', name='Binary Search', exact=True)).to_be_visible()
    expect(card).to_contain_text('Supply shelf lookup')
    expect(card).to_contain_text('Given sorted nums and target, return its index or -1.')
    expect(card).to_contain_text('shelf 4')
    expect(editor).not_to_be_visible()
    expect(card.locator('[data-approach-choice]')).to_have_count(0)
    expect(card.get_by_role('status')).not_to_be_attached()
    shelf_graphic(page,card)
    assert not page.evaluate(seen), 'Opening without looking at options is not assisted exposure'
    write.tap()
    expect(editor).to_be_focused()
    expect(editor).to_have_value(draft)
    assert not page.evaluate(seen), 'Skipping goes directly to the original draft without recording exposure'
    assert {**snapshot(page), **page.evaluate(storage)} == before
    entry.tap()
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-shelf-recall-first{out.suffix}')))
    view.tap()
    choices = card.locator('[data-approach-choice]')
    expect(choices).to_have_count(3)
    assert all(h >= 44 for h in choices.evaluate_all('items => items.map(b => b.getBoundingClientRect().height)'))
    expect(choices.first).to_be_focused()
    expect(card.get_by_role('status')).to_be_empty()
    shelf_graphic(page,card)
    shelf_graphic_touch(page,card,answer)
    expect(card.get_by_role('status')).to_contain_text('same shelf 4' if answer == 'keep-midpoint' else 'discard shelf 4')
    expect(card.get_by_role('status')).to_be_focused()
    expect(card.locator('[data-approach-choice="stop-at-equal"]')).to_be_disabled()
    shelf_graphic(page,card,True)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-shelf-recall-feedback{out.suffix}')))
    write.tap()
    expect(editor).to_be_focused()
    expect(editor).to_have_value(draft)
    assert {**snapshot(page), **page.evaluate(storage)} == before, 'Recall must not change judge history, timer, plot, draft, or rewards'
    print(f"Shelf boundary recall {placed['id']} {page.viewport_size}: optional skip, recall before choices, {answer} feedback, same draft and no payout: OK", flush=True)


def stack_job_recall(page, editor, placed, recall, draft, out):
    entry = page.get_by_role('button', name='Think first', exact=True)
    panel = page.locator('[data-approach-practice]')
    where = """() => {
      const s = Codeopolis.game.state;
      return {current:s.current, origin:s.r4Construction?.neighborhoodJob,
        history:s.history, mastery:s.mastery, attempts:s.attempts, research:s.research,
        clock:localStorage.getItem('codeopolis.unaidedPython.v1'),
        tiles:Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('codeopolis.phonePractice.')))};
    }"""
    before = {**snapshot(page), **page.evaluate(where)}
    assert before['current'] == 'valid-parens'
    assert all(before['origin'][k] == placed[k] for k in ('x', 'y')), before['origin']
    expect(page.locator('#challengeTab .tag').filter(has_text=re.compile(r'\bStack\b'))).to_have_count(0)
    entry.tap()
    expect(panel.get_by_role('heading', name='Valid Parentheses', exact=True)).to_be_visible()
    expect(panel).to_contain_text('new address records' if placed['id'] == 'house' else 'park route signs')
    expect(editor).not_to_be_visible()
    choices = panel.locator('[data-approach-choice]')
    expect(choices).to_have_count(0)
    write = panel.get_by_role('button', name='Write Python', exact=True)
    expect(write).to_be_visible()
    assert not page.evaluate("() => Object.hasOwn(state.approachPractice || {}, 'valid-parens')")
    write.tap()
    expect(editor).to_have_value(draft)
    expect(editor).to_be_focused()
    entry.tap()
    panel.get_by_role('button', name='Show choices', exact=True).tap()
    expect(choices).to_have_count(3)
    assert all(c >= 44 for c in choices.evaluate_all("items => items.map(b => b.getBoundingClientRect().height)"))
    panel.locator(f'[data-approach-choice="{recall}"]').tap()
    status = panel.get_by_role('status')
    expect(status).to_contain_text('([)]')
    expect(status).to_contain_text('A stack keeps this order' if recall == 'stack' else 'not just the totals')
    expect(panel.locator('[data-approach-choice="queue"]')).to_be_disabled()
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out.with_name(f'{out.stem}-stack-recall{out.suffix}')))
    panel.get_by_role('button', name='Practice stack operations', exact=True).tap()
    expect(panel.get_by_role('heading', name='Stack operations', exact=True)).to_be_visible()
    operations = panel.locator('[data-stack-choice]')
    trace = panel.locator('[data-stack-trace]')
    expect(operations).to_have_count(3)
    expect(trace).to_have_count(0)
    assert all(h >= 44 for h in operations.evaluate_all('items => items.map(b => b.getBoundingClientRect().height)'))
    wrong = recall != 'stack'
    panel.locator('[data-stack-choice="' + ('dict' if wrong else 'list') + '"]').tap()
    expect(trace).to_contain_text('stack = ' + ('{}' if wrong else '[]'))
    panel.get_by_role('button', name='Next operation', exact=True).tap()
    panel.locator('[data-stack-choice="' + ('push' if wrong else 'append') + '"]').tap()
    expect(trace).to_contain_text('AttributeError' if wrong else "['(', '[']")
    # The active pane and chosen result, not a stale review pane, survive a real redraw.
    page.evaluate('() => renderChallenge()')
    expect(panel.get_by_role('heading', name='Stack operations', exact=True)).to_be_visible()
    expect(panel.locator('[data-stack-choice][data-chosen]')).to_have_count(1)
    panel.get_by_role('button', name='Next operation', exact=True).tap()
    panel.locator('[data-stack-choice="' + ('oldest' if wrong else 'pop') + '"]').tap()
    expect(trace).to_contain_text("returns '('; stack = ['[']" if wrong else "returns '['; stack = ['(']")
    expect(status).to_contain_text('LIFO')
    expect(status).to_contain_text('if not stack:')
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-stack-operations{out.suffix}')))
    write.tap()
    expect(panel).not_to_be_visible()
    expect(editor).to_be_focused()
    expect(editor).to_have_value(draft)
    assert {**snapshot(page), **page.evaluate(where)} == before, 'Drills must not change the drafts, clock, reward, or origin'
    print(f'Neighborhood stack operations ({recall}): list, append and pop, actual before/after, unchanged drafts, clock, reward and exact plot: OK', flush=True)


def snapshot(page):
    return page.evaluate("""() => {
       const C = window.Codeopolis, world = C.game.world, save = C.game.state;
       return {
         stage: save.r4Construction?.stage, solved: [...save.solved], xp: save.xp,
         starterAssisted: !!save.r4Construction?.starterAssisted,
         starterGrants: (save.learningResources?.history || []).filter(e => e.concept === 'Starter construction').length,
         cash: Math.floor(save.money), resources: C.ConceptResources.balances(save),
         placed: world.placedBuildings().length,
         structures: world.placedBuildings().map(({id,x,y}) => ({id,x,y})),
         catalog: C.BuildingRegistry.catalog(world, save).map(r => ({
           id: r.def.id, available: !!(r.canAcquire || r.canPlace), locked: r.locked, missing: r.missing
         }))
       };
    }""")


def starter_price_before_purchase(page, choices):
    prices = choices.locator('article').evaluate_all('''cards => Object.fromEntries(cards.map(card => {
      const price=card.querySelector('.p1-building-cost');
      const box=price.getBoundingClientRect(), within=card.getBoundingClientRect();
      return [card.querySelector('[data-build-id]').dataset.buildId,
        {text:price.textContent.trim(),fits:box.left>=within.left&&box.right<=within.right
          &&price.scrollWidth<=price.clientWidth+1}];
    }))''')
    page.evaluate('''() => {
      const C=Codeopolis, state=C.game.state, world=C.game.world;
      window.__starterPriceProbe={
        before:{coins:state.money,balances:C.ConceptResources.balances(state)},
        expected:Object.fromEntries(['house','park'].map(id=>
          [id,C.BuildingRegistry.status(world,state,id).economyCost])),
        names:Object.fromEntries(Object.entries(C.ConceptResources.RESOURCE_DEFS).map(([id,r])=>[id,r.name])),
        spends:[]};
      C.events.on('economy:spent', result=>{
        if(result.source.startsWith('building:'))window.__starterPriceProbe.spends.push(result);
      });
    }''')
    return prices


def starter_price_matches_purchase(page, building, prices, viewport):
    proof=page.evaluate('''() => ({...window.__starterPriceProbe,
      now:{coins:Codeopolis.game.state.money,balances:Codeopolis.ConceptResources.balances(Codeopolis.game.state)}})''')
    before, now, spends, cost = proof['before'], proof['now'], proof['spends'], proof['expected'][building]
    assert len(spends)==1 and spends[0]['source']==f'building:{building}' and spends[0]['cost']==cost, proof
    assert abs(before['coins']-spends[0]['money']-cost['money']) < 0.01, proof
    assert now['coins'] >= spends[0]['money'] and all(
        before['balances'][id]-spends[0]['balances'][id]==cost['resources'].get(id,0)
        for id in before['balances']), proof
    for id, label in prices.items():
        quote = proof['expected'][id]
        items=[f"{quote['money']} Coins", *(f"{n} {proof['names'][key]}" for key,n in quote['resources'].items())]
        assert label['fits'] and all(item in label['text'] for item in items), (
            f'{id} must show the named and exact price paid at purchase', label, proof)
    print(f'Starter price {building} {viewport}: both named offers match actual purchase quote; '
          f"coins {before['coins']:.2f} → {spends[0]['money']:.2f}; {cost['resources']}; one debit: OK", flush=True)


def assert_starter_art(page, choices):
    art = choices.evaluate("""section => {
      const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const grid=section.closest('.p1-catalog-grid'), clip=grid.getBoundingClientRect();
      const inside=(e,decorative=false)=>{
        if(!e)return false;
        const r=e.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        const hitOwner=decorative?e.closest('article'):e; // Artwork is visible but intentionally not a touch control.
        return r.height>0&&r.width>0&&r.top>=clip.top-1&&r.bottom<=clip.bottom+1
          &&r.top>=0&&r.bottom<=innerHeight&&hitOwner.contains(hit);
      };
      return [...section.querySelectorAll('article')].map(card=>{
        const button=card.querySelector('[data-build-id]'), id=button.dataset.buildId;
        const canvas=card.querySelector('canvas[data-starter-frame]');
        const key='bld-'+id+'-1', f=scene.textures.getFrame('city',key);
        let matches=false;
        if(canvas&&f&&canvas.width===f.cutWidth&&canvas.height===f.cutHeight){
          const expected=document.createElement('canvas');
          expected.width=f.cutWidth;expected.height=f.cutHeight;
          const ctx=expected.getContext('2d');
          ctx.drawImage(f.source.image,f.cutX,f.cutY,f.cutWidth,f.cutHeight,0,0,f.cutWidth,f.cutHeight);
          const pixels=ctx.getImageData(0,0,expected.width,expected.height).data;
          const actual=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          matches=pixels.some((value,i)=>i%4===3&&value===255)&&pixels.every((value,i)=>value===actual[i]);
        }
        return {id,key,shown:canvas?.dataset.starterFrame||null,matches,artVisible:inside(canvas,true),
          aspectSafe:!!canvas&&getComputedStyle(canvas).objectFit==='contain',
          titleVisible:inside(card.querySelector('.p1-building-title')),
          effectsVisible:inside(card.querySelector('.p1-building-desc')),buttonVisible:inside(button),
          buttonHeight:button.getBoundingClientRect().height,scrollTop:grid.scrollTop};
      });
    }""")
    assert [item['id'] for item in art] == ['house','park'], art
    assert all(item['shown'] == item['key'] and item['matches'] and item['aspectSafe'] for item in art), (
        'Both earned options must show the exact Tier I atlas pixels', art)
    assert all(item['artVisible'] and item['titleVisible'] and item['effectsVisible']
               and item['buttonVisible'] and item['buttonHeight'] >= 44
               and item['scrollTop'] == 0 for item in art), (
        'Both previews, titles, effects and placement controls must fit together before scrolling', art)
    print(f'Starter atlas previews and both reachable choices: {art}', flush=True)


def assert_ordinary_catalog_art(page, catalog, inspect_fallback):
    # Inspect actual native-size atlas crops, not just matching frame labels.
    rows = catalog.locator('article.p1-building-card').evaluate_all("""cards => {
      const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const {state,world}=Codeopolis.game;
      return cards.map(card=>{
        const id=card.querySelector('[data-build-id]').dataset.buildId;
        const status=Codeopolis.BuildingRegistry.status(world,state,id);
        const train=[...card.querySelectorAll('[data-train-build-id]')];
        const loop=Codeopolis.LearningCityLoop, contract=loop.contract(state,world,id), named=loop.catalogTraining(state,world,id,contract);
        const key='bld-'+id+'-1', art=card.querySelector('[data-catalog-frame]');
        const frame=scene.hasArt(key)?scene.textures.getFrame('city',key):null;
        const title=card.querySelector('.p1-building-title'), icon=title.querySelector('.p1-catalog-emoji');
        const rect=art?.getBoundingClientRect(), text=title.innerText.trim();
        const clip=card.closest('.p1-catalog-grid').getBoundingClientRect();
        const hit=rect&&document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
        const visible=!!rect&&rect.top>=clip.top&&rect.bottom<=clip.bottom&&title.contains(hit);
        let same=false;
        if(art&&frame&&art.width===frame.cutWidth&&art.height===frame.cutHeight){
          const expected=document.createElement('canvas');
          expected.width=frame.cutWidth;expected.height=frame.cutHeight;
          const ctx=expected.getContext('2d');
          ctx.drawImage(frame.source.image,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,0,0,expected.width,expected.height);
          const pixels=ctx.getImageData(0,0,art.width,art.height).data;
          const actual=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
          same=pixels.some((value,i)=>i%4===3&&value===255)&&pixels.every((value,i)=>value===actual[i]);
        }
        return {id,key,known:!!frame,shown:art?.dataset.catalogFrame||null,same,
          icon:icon&&getComputedStyle(icon).display!=='none'?icon.textContent.trim():null,
          aspect:art?getComputedStyle(art).objectFit:null,
          compact:!!rect&&rect.width>0&&rect.width<=42&&rect.height>0&&rect.height<=38,
          width:rect?.width,height:rect?.height,
          decorative:!!art&&art.getAttribute('aria-hidden')==='true'&&getComputedStyle(art).pointerEvents==='none',
          visible,title:text,cost:card.querySelector('[data-catalog-cost]').textContent.trim(),
          missing:card.querySelector('[data-catalog-missing]')?.textContent.trim()||'',
          expectedCost:status.owned?'Already paid · No second payment':[
            ...(status.economyCost.money?[status.economyCost.money+' Coins']:[]),
            ...Object.entries(status.economyCost.resources).filter(([,n])=>n>0).map(([id,n])=>n+' '+Codeopolis.ConceptResources.RESOURCE_DEFS[id].name)
          ].join(' · ')||'Free',
          expectedMissing:status.owned?'':[
            ...(status.missing.money?[Math.ceil(status.missing.money*100)/100+' Coins']:[]),
            ...Object.entries(status.missing.resources||{}).filter(([,n])=>n>0).map(([id,n])=>n+' '+Codeopolis.ConceptResources.RESOURCE_DEFS[id].name)
          ].join(' · '),
          readable:['.p1-building-title','.p1-building-desc','.p1-building-cost','.p1-building-meta'].every(selector=>{
            const n=card.querySelector(selector),r=n.getBoundingClientRect();
            return parseFloat(getComputedStyle(n).fontSize)>=(selector==='.p1-building-meta'?12:14)
              &&n.scrollWidth<=n.clientWidth+1&&r.width>0;
          }),
          actionHeight:card.querySelector('[data-build-id]').getBoundingClientRect().height,
          expectedJobs:named?.challenge?[named.challenge,...named.alternatives].map(c=>c.id):[],
          actualJobs:train.map(b=>b.dataset.trainingChallenge||null),
          actionable:train.every(b=>{
            const challenge=CHALLENGES.find(c=>c.id===b.dataset.trainingChallenge);
            if(!challenge||!unlocked(challenge)||b.disabled||!b.textContent.includes(challenge.title))return false;
            const req=named?.requirement;
            const preview=Codeopolis.CodingRewardPipeline.evaluate({challenge,correct:true,source:'judge',firstSolve:!state.solved.includes(challenge.id)},state);
            return !!req&&(['earned','balance','support'].includes(req.type)?preview.resourceId===req.id&&preview.amount>0:preview.progressionEligible!==false);
          }),
          reason:named?.reason||null, reasonVisible:!named?.reason||card.innerText.includes(named.reason)};
      });
    }""")
    assert all(row['cost']==row['expectedCost'] and row['missing']==(
        'Still needed: '+row['expectedMissing'] if row['expectedMissing'] else '')
        and row['readable'] and row['actionHeight']>=44 for row in rows), ('Named exact costs and readable ordinary cards',rows)
    assert any(row['expectedMissing'] for row in rows), 'Actual earned city must show an unaffordable quote'
    native = [row for row in rows if row['known']]
    assert {'house', 'market', 'park', 'transit', 'lab', 'knowledge-exchange', 'routing-nexus',
            'optimization-institute', 'resilience-center'}.issubset({row['id'] for row in native}), rows
    assert all(row['shown'] == row['key'] and row['same'] and row['icon'] is None
               and row['aspect'] == 'contain' and row['compact'] and row['decorative']
               for row in native), ('Ordinary catalog needs exact compact Tier I atlas pixels', rows)
    assert all(row['icon'] and row['shown'] is None for row in rows if not row['known']), rows
    assert rows[0]['id'] == 'house' and rows[0]['title'] == 'Housing Block' and rows[0]['cost'], rows[0]
    assert rows[1]['id'] == 'market' and rows[1]['title'] == 'Hash Market' and rows[1]['cost'], rows[1]
    assert rows[0]['visible'], ('The first thumbnail must be visible before scrolling', rows[0])
    market = catalog.locator('article:has([data-build-id="market"])')
    expect(market.locator('.p1-building-reason')).to_contain_text('Learn more first')
    expect(market.locator('[data-build-id="market"]')).to_be_disabled()
    assert all(row['actualJobs'] == row['expectedJobs'] and row['actionable'] and row['reasonVisible']
               for row in rows), ('Show only exact unlocked, paying eligible jobs; explain unavailable training', rows)
    # This real first paid city can earn Trade via an editor-unlocked job even
    # when its recommended Age curriculum is currently focused on Materials.
    # Do not require a count of generic Train buttons for locked problems.
    trade_jobs = page.evaluate("""()=>CHALLENGES.filter(c=>{
      if(!unlocked(c))return false;
      const p=Codeopolis.CodingRewardPipeline.evaluate({challenge:c,correct:true,source:'judge',firstSolve:!state.solved.includes(c.id)},state);
      return p.resourceId==='trade'&&p.amount>0;
    }).map(c=>c.id)""")
    market_row=next(row for row in rows if row['id']=='market')
    if trade_jobs:
        assert market_row['actualJobs'] and all(id in trade_jobs for id in market_row['actualJobs']), (
            'A real Trade gate must offer an unlocked paying job, independent of the suggested curriculum pool', market_row,trade_jobs)
    wind=next(row for row in rows if row['id']=='solar')
    if not wind['actualJobs']:
        assert wind['reason'] and wind['reasonVisible'], ('An unavailable Wind job must explain the real prerequisite',wind)
    print('Ordinary catalog training: real named eligible jobs and honest unavailable requirements',flush=True)
    # The established shortest-phone layout has one column. The next
    # card may require list scrolling, but should be visible and readable.
    market_art=market.locator('[data-catalog-frame="bld-market-1"]')
    market_art.scroll_into_view_if_needed()
    assert market_art.evaluate("""art => {
      const r=art.getBoundingClientRect(),clip=art.closest('.p1-catalog-grid').getBoundingClientRect();
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.top>=clip.top&&r.bottom<=clip.bottom&&art.closest('.p1-catalog-title').contains(hit);
    }"""), 'The next thumbnail must be reachable by scrolling the list'
    catalog.locator('.p1-catalog-grid').evaluate('grid => { grid.scrollTop = 0 }')
    if inspect_fallback:
        # All current buildings have custom art; let the real catalog repaint
        # with one frame unavailable without replacing a building or its save.
        fallback = page.evaluate("""() => {
          const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const catalog=Codeopolis.phaserCity.catalog, original=scene.hasArt;
          const art=()=>document.querySelector('[data-build-id="market"]').closest('article');
          try {
            scene.hasArt=function(key){return key!=='bld-market-1'&&original.call(this,key)};
            catalog.render();
            const card=art(),icon=card.querySelector('.p1-catalog-emoji');
            return {shown:!!card.querySelector('[data-catalog-frame]'),
              icon:icon&&getComputedStyle(icon).display!=='none'?icon.textContent.trim():'',
              expected:Codeopolis.game.world.buildingDef('market').icon};
          } finally {
            delete scene.hasArt;
            if(scene.hasArt!==original)scene.hasArt=original;
            catalog.render();
          }
        }""")
        assert not fallback['shown'] and fallback['icon'] == fallback['expected'], fallback
        expect(catalog.locator('[data-catalog-frame="bld-market-1"]')).to_have_count(1)
    print(f'Ordinary catalog atlas thumbnails: {len(native)} exact, decorative, and compact; icon fallback {"held" if inspect_fallback else "unchanged"}', flush=True)

    # Real phone tap: filter only by the exact existing build action's
    # enabled state. A locked building is never transformed into a purchase.
    before=snapshot(page)
    all_ids=catalog.locator('[data-build-id]').evaluate_all("buttons=>buttons.map(b=>b.dataset.buildId)")
    ready_ids=catalog.locator('[data-build-id]:not([disabled])').evaluate_all("buttons=>buttons.map(b=>b.dataset.buildId)")
    ready=catalog.get_by_role('button',name=f'Ready to build ({len(ready_ids)})',exact=True)
    all_buildings=catalog.get_by_role('button',name=f'All buildings ({len(all_ids)})',exact=True)
    expect(ready).to_be_visible()
    assert ready.evaluate("""b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44
      &&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""), 'Ready filter must own its touch center'
    ready.tap()
    expect(ready).to_have_attribute('aria-pressed','true')
    assert catalog.locator('[data-build-id]').evaluate_all("buttons=>buttons.map(b=>b.dataset.buildId)")==ready_ids
    if not ready_ids: expect(catalog.locator('.p1-catalog-empty')).to_be_visible()
    else: expect(catalog.locator('.p1-building-ready')).to_have_count(len(ready_ids))
    all_buildings.tap()
    expect(all_buildings).to_have_attribute('aria-pressed','true')
    assert catalog.locator('[data-build-id]').evaluate_all("buttons=>buttons.map(b=>b.dataset.buildId)")==all_ids
    after=snapshot(page)
    for key in ('structures','solved','xp','resources','starterGrants','placed'):
        assert after[key]==before[key],f'Availability browsing changed {key}'
    print(f'Ordinary catalog Ready filter: {len(ready_ids)}/{len(all_ids)} real enabled actions, no reward or placement, All restores original order',flush=True)
    if inspect_fallback:
        # Real City catalog -> jobs -> City. Browse without selecting a
        # problem or spending supplies; the ordinary Build control returns.
        page.wait_for_function("()=>typeof Codeopolis.phaserCity?.campaign?.openPanel==='function'")
        before_job=page.evaluate("()=>JSON.stringify({current:Codeopolis.game.state.current,campaign:Codeopolis.game.state.interviewCityCampaign?.active,history:Codeopolis.game.state.interviewCityCampaign?.history?.length,selected:Codeopolis.game.world.world.selected})")
        browse=catalog.get_by_role('button',name='Earn supplies',exact=True)
        expect(browse).to_be_visible()
        assert browse.evaluate("b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")
        browse.tap()
        expect(catalog).not_to_be_visible()
        jobs=page.locator('#r13CityJobs')
        expect(jobs.get_by_role('heading',name=re.compile('City jobs'))).to_be_visible()
        expect(jobs.get_by_role('button',name='Done',exact=True)).to_be_focused()
        expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
        assert page.evaluate("()=>JSON.stringify({current:Codeopolis.game.state.current,campaign:Codeopolis.game.state.interviewCityCampaign?.active,history:Codeopolis.game.state.interviewCityCampaign?.history?.length,selected:Codeopolis.game.world.world.selected})")==before_job
        jobs.get_by_role('button',name='Done',exact=True).tap()
        expect(jobs).not_to_be_visible()
        expect(page.locator('#p1BuildFab')).to_be_focused()
        page.locator('#p1BuildFab').tap()
        expect(catalog.get_by_role('heading',name=re.compile('Build in Codeopolis'))).to_be_visible()
        expect(catalog.locator('[data-catalog-jobs]')).to_be_visible()
        for key in ('structures','solved','xp','resources','starterGrants','placed'):
            assert snapshot(page)[key]==before[key],f'Browsing jobs changed {key}'
        print('Ordinary Build -> Earn supplies opens real City jobs without starting a mission, restores Build focus, no placement/reward',flush=True)




def catalog_touch_targets(page, first_selector=None):
    return page.evaluate("""selector => {
      const e = s => document.querySelector(s);
      const sample = node => {
        if (!node) return null;
        const {left,top,right,bottom,width,height} = node.getBoundingClientRect();
        const x = left + width/2, y = top + height/2;
        const hit = document.elementFromPoint(x,y);
        return {owned:!!hit && node.contains(hit), width,height,
          hit:hit?.closest('.r4-start-panel')?.className || hit?.closest('[id]')?.id || hit?.tagName, top,bottom};
      };
      return {
        close:sample(e('#p1BuildingCatalog .p1-catalog-close')),
        first:sample(selector && e(selector)),
        hud:sample(e('#p2ResourceHud')),
        hudMore:sample(e(matchMedia('(max-width:899px)').matches?'#p2ResourceHud .p2-compact-open':'#p2ResourceHud [data-more]')),
        offer:sample(e('.r4-start-panel[data-starter-building]')),
        job:sample(e('.r4-start-panel[data-starter-building] [data-r4-earn]')),
        build:sample(e('#p1BuildFab')),
        head:sample(e('#codeopolisMoreButton')),
        cityTab:sample(e('#codeopolisIonicTabs [data-tab="city"]'))
      };
    }""", first_selector)


def check_ordinary_catalog_close(page, catalog, offer, out):
    close = catalog.get_by_role('button', name='Close building catalog', exact=True)
    expect(close).to_be_visible()
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-catalog-open{out.suffix}')))
    before = catalog_touch_targets(page)
    assert before['close']['owned'], ('City catalog Close is covered by another control', before)
    assert before['close']['width'] >= 44 and before['close']['height'] >= 44, (
        'Catalog Close must have a 44px touch target', before)
    first = catalog.locator('button:is([data-build-id],[data-train-build-id],.p1-market-tech,.p1-wind-research):not([disabled])').first
    if first.count():
        # Some runs legitimately earn no available second building yet. When
        # there's an action, it must be reachable by scrolling only the catalog.
        selector = first.evaluate("""b => {
          const prefix='#'+b.closest('section[id]').id;
          if(b.dataset.buildId)return prefix+' [data-build-id="'+b.dataset.buildId+'"]';
          if(b.dataset.trainBuildId)return prefix+' [data-training-challenge="'+b.dataset.trainingChallenge+'"]';
          return prefix+(b.classList.contains('p1-market-tech')?' .p1-market-tech':' .p1-wind-research');
        }""")
    else:
        selector = '#p1BuildingCatalog .p1-building-card:first-child .p1-building-title'
        first = page.locator(selector)
    first.scroll_into_view_if_needed()
    open_targets = catalog_touch_targets(page, selector)
    assert open_targets['first']['owned'] and open_targets['close']['owned'], (
        'The first available action or building details must be reachable without losing Close', open_targets)
    assert open_targets['head']['owned'] and open_targets['cityTab']['owned'], (
        'Opening Build cannot cover the phone header or City tab', open_targets)
    close.tap()
    expect(catalog).not_to_be_visible()
    # Check the settled City, not the gap before the optional job card returns.
    expect(offer).to_be_visible(timeout=8000)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-catalog-closed{out.suffix}')))
    after = catalog_touch_targets(page)
    assert after['hud']['owned'] and after['build']['owned'] and after['job']['owned'], (
        'Closing Build must restore the resource bar, Build and the optional job without overlap', after)
    assert after['offer']['top'] >= after['hud']['bottom'], (
        'The restored optional job card must sit below the resources', after)
    if page.viewport_size['width']<900:
        assert after['hudMore'] and after['hudMore']['owned'] and min(after['hudMore']['width'],after['hudMore']['height'])>=44, ('The direct full-wallet control must be thumb reachable',after)
    elif after['hudMore']:
        assert after['hudMore']['owned'], ('The desktop empty-resources toggle must be tappable', after)
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    print(f'Ordinary Build catalog Close returned to City: open={open_targets}, restored={after}', flush=True)



def check_ordinary_catalog_motion(page, catalog, offer, reduced):
    fab = page.locator('#p1BuildFab')
    close = catalog.get_by_role('button', name='Close building catalog', exact=True)
    view = page.locator('#codeopolisIonicShell')
    expect(fab).to_have_attribute('aria-controls', 'p1BuildingCatalog')
    expect(fab).to_have_attribute('aria-expanded', 'false')
    expect(catalog).not_to_be_visible()

    # Keep real touch input, while pinning a frame so a busy test runner cannot
    # make the animation disappear before a tap can reach the browser.
    sample_motion = """node => {
      const animation=node.getAnimations().find(a=>a.animationName==='p1CatalogIn');
      if (!animation) return null;
      animation.pause();
      const duration=animation.effect.getTiming().duration;
      const read=ms=>{
        animation.currentTime=ms;
        const style=getComputedStyle(node), box=node.getBoundingClientRect();
        return {opacity:Number(style.opacity),rect:[box.x,box.y,box.width,box.height],transform:style.transform};
      };
      const start=read(0), end=read(duration-1);
      read(duration/2);
      return {duration,start,end};
    }"""
    scroll = page.evaluate("() => [window.scrollX,window.scrollY,document.querySelector('#codeopolisIonicShell').scrollTop]")
    fab.focus()
    fab.press('Enter')
    expect(close).to_be_focused()
    expect(fab).to_have_attribute('aria-expanded', 'true')
    sample = catalog.evaluate(sample_motion)
    if reduced:
        assert sample is None, ('Reduced motion must open without animation', sample)
    else:
        assert sample and 80 <= sample['duration'] <= 180, sample
        assert sample['start']['opacity'] < sample['end']['opacity'], sample
        assert sample['start']['rect'] == sample['end']['rect'], sample
        assert sample['start']['transform'] == sample['end']['transform'] == 'none', sample
    # A real resource-driven render changes the list, not the open sheet.
    page.evaluate("() => Codeopolis.events.emit('learning:resource-earned', {})")
    expect(close).to_be_focused()
    if not reduced:
        assert catalog.evaluate("""node => node.getAnimations().some(a=>
            a.animationName==='p1CatalogIn' && a.playState==='paused')""")
    close.press('Escape')
    expect(catalog).not_to_be_visible()
    expect(fab).to_be_focused()
    expect(fab).to_have_attribute('aria-expanded', 'false')
    assert page.evaluate("() => [window.scrollX,window.scrollY,document.querySelector('#codeopolisIonicShell').scrollTop]") == scroll

    # Programmatic openings (like selecting an empty lot) must not move focus.
    # A programmatic close for placement/acquisition must not refocus Build.
    page.evaluate("() => Codeopolis.phaserCity.catalog.open()")
    expect(fab).to_be_focused()
    expect(close).to_be_visible()
    close.focus()
    page.evaluate("() => Codeopolis.phaserCity.catalog.close()")
    expect(catalog).not_to_be_visible()
    assert not fab.evaluate("b => b === document.activeElement")

    # Reopen and take the first actual available action with a trusted touch,
    # intercepting only this click so a training/purchase doesn't alter the city.
    fab.evaluate("""button => button.addEventListener('click', () => {
      const panel=document.getElementById('p1BuildingCatalog');
      const animation=panel.getAnimations().find(a=>a.animationName==='p1CatalogIn');
      if(animation){animation.pause();animation.currentTime=70;}
    }, {once:true})""")
    fab.tap()
    expect(close).to_be_focused()
    if not reduced:
        assert catalog.evaluate("""node => node.getAnimations().some(a=>
            a.animationName==='p1CatalogIn' && a.playState==='paused' && a.currentTime===70)""")
    action = catalog.locator('button:is([data-build-id],[data-train-build-id],.p1-market-tech,.p1-wind-research):not([disabled])').first
    expect(action).to_be_attached()
    action.scroll_into_view_if_needed()
    action.evaluate("""button => {
      window.__catalogActionTap=null;
      button.addEventListener('click', e => {
        window.__catalogActionTap = {trusted:e.isTrusted, type:e.pointerType};
        e.preventDefault(); e.stopImmediatePropagation();
      }, {capture:true,once:true});
    }""")
    action.tap()
    assert page.evaluate("() => window.__catalogActionTap") == {'trusted': True, 'type': 'touch'}
    close.evaluate("""button => button.addEventListener('click', e => {
      window.__catalogCloseTap = {trusted:e.isTrusted,type:e.pointerType};
    }, {once:true})""")
    close.tap()
    assert page.evaluate("() => window.__catalogCloseTap") == {'trusted': True, 'type': 'touch'}
    expect(catalog).not_to_be_visible()
    expect(fab).to_be_focused()
    expect(fab).to_have_attribute('aria-expanded', 'false')
    expect(view).to_have_attribute('data-view', 'city')

    # Immediate reopen must run a fresh entrance rather than keeping a stale
    # close timer, and the ordinary close must hand real City targets back.
    fab.press('Enter')
    expect(close).to_be_focused()
    again = catalog.evaluate(sample_motion)
    assert (again is None) == reduced, again
    close.tap()
    expect(catalog).not_to_be_visible()
    expect(fab).to_be_focused()
    expect(offer).to_be_visible()
    restored = catalog_touch_targets(page)
    assert all(restored[key]['owned'] for key in ('hud','job','head','cityTab','build')), restored
    print(f'Ordinary City Build motion {page.viewport_size["width"]}×{page.viewport_size["height"]} '
          f'{"reduced" if reduced else "normal"}: stable geometry, trusted action and Close, '
          'keyboard focus return, no programmatic focus theft, repeat open, City targets: OK', flush=True)


def marker_tap_point(page, slot, pixel):
    # Aim after the map has finished moving. The inspector can reframe the
    # camera, so a second tap needs the new screen position of the same art.
    page.evaluate("() => { window.__markerCameraKey=null; window.__markerCameraStable=0 }")
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      const camera=s?.cameras.main,payoff=Codeopolis.CityPayoff?._state?.();
      // Zoom can pause at its showcase scale before restoring later. A few
      // stable frames or the absence of a running pan alone are not enough.
      if(!camera||payoff?.playing||payoff?.queue?.length||camera.panEffect?.isRunning||camera.zoomEffect?.isRunning){
        window.__markerCameraKey=null;window.__markerCameraStable=0;return false;
      }
      const v=camera.worldView,b=s.game.canvas.getBoundingClientRect();
      const key=[camera.zoom,camera.scrollX,camera.scrollY,v.x,v.y,v.width,v.height,b.x,b.y,b.width,b.height]
        .map(n=>Math.round(n*1000)).join(',');
      if(window.__markerCameraKey===key)window.__markerCameraStable++;
      else{window.__markerCameraKey=key;window.__markerCameraStable=0}
      return window.__markerCameraStable>=6;
    }""", timeout=12000)
    return page.evaluate("""({slot,pixel}) => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'), canvas=s.game.canvas;
      const m=s[slot], b=canvas.getBoundingClientRect(), v=s.cameras.main.worldView;
      const wx=m.x+m.displayWidth*(pixel[0]/m.width-m.originX);
      const wy=m.y+m.displayHeight*(pixel[1]/m.height-m.originY);
      const x=Math.round(b.left+(wx-v.x)*b.width/v.width);
      const y=Math.round(b.top+(wy-v.y)*b.height/v.height);
      const wp=s.cameras.main.getWorldPoint((x-b.left)*s.scale.width/b.width,(y-b.top)*s.scale.height/b.height);
      const hit=document.elementFromPoint(x,y), manager=document.querySelector('#p1BuildingManager');
      const sx=Math.floor(wp.x-m.x+m.displayOriginX),sy=Math.floor(wp.y-m.y+m.displayOriginY);
      const opaque=sx>=0&&sy>=0&&sx<m.width&&sy<m.height&&s.textures.getPixelAlpha(sx,sy,m.texture.key)>=128;
      return {x,y,raw:s.fromWorld(wp.x,wp.y),clear:hit===canvas,opaque,
        hit:hit?{tag:hit.tagName,id:hit.id,className:hit.className}:null,
        sheetTop:manager?.getBoundingClientRect().top};
    }""", {'slot': slot, 'pixel': pixel})


def inspect_earned_marker(page, placed, slot, pixel, texts, out, label):
    # Use an opaque pixel outside the anchor's footprint. A center-of-tile tap
    # could pass even if the visible sprite is not a hit target.
    original = {'x': placed['x'], 'y': placed['y']}
    if out:
        marker_tap_point(page, slot, pixel)
        page.screenshot(path=str(out.with_name(f'{out.stem}-{label}-before{out.suffix}')))
    sheet = page.locator('#p1BuildingManager')
    region = sheet.get_by_role('region', name='Neighborhood jobs', exact=True)
    before = snapshot(page)
    # Re-sample immediately before the real touch, not before screenshot I/O.
    point = marker_tap_point(page, slot, pixel)
    assert point['clear'] and point['opaque'] and point['raw'] != original, (label, point, placed)
    page.touchscreen.tap(point['x'],point['y'])
    selected = page.evaluate("() => Codeopolis.game.world.world.selected")
    assert selected == {'x': placed['x'], 'y': placed['y']}, (
        f'Tapping earned {label} must select its original plot, not the tile behind it',
        point, selected, placed)
    expect(region).to_be_visible()
    for text in texts:
        expect(region.get_by_text(text, exact=True)).to_be_visible()
    next_job = sheet.get_by_role('region', name='Next neighborhood job', exact=True)
    if len(texts) == 1:
        expect(next_job.get_by_role('button', name='Start: Best Time to Buy and Sell Stock', exact=True)).to_be_visible()
    elif len(texts) == 2:
        expect(next_job.get_by_role('button', name='Start: Supply shelf lookup', exact=True)).to_be_visible()
    else:
        expect(next_job).not_to_be_attached()
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-{label}-open{out.suffix}')))
    # Re-sample for each tap after any inspector-triggered reframe; every
    # repeat has to hit the prop and select its original plot independently.
    details = sheet.get_by_role('button', name='Details', exact=True)
    expect(details).to_be_visible()
    expect(details).to_have_attribute('aria-expanded', 'false')
    for _ in range(2):
        again = marker_tap_point(page, slot, pixel)
        assert again['clear'] and again['opaque'] and again['raw'] != original, (
            f'{label} should remain an opaque tap target above the inspector', again, placed)
        page.touchscreen.tap(again['x'],again['y'])
        actual = page.evaluate("() => Codeopolis.game.world.world.selected")
        assert actual == selected, (label, again, selected, actual)
    expect(region).to_be_visible()
    after = snapshot(page)
    for key in ('xp','resources','starterGrants','structures','solved'):
        assert after[key] == before[key], (key, before, after)
    print(f'Marker {label} selected exact original {selected} instead of {point["raw"]}: {texts}; '
          f'repeat hit at ({again["x"]}, {again["y"]}), inspector top {again["sheetTop"]:.1f}', flush=True)
    sheet.get_by_role('button', name='Close', exact=True).tap()
    expect(sheet).not_to_be_visible()


def assemble_first_win(page, editor, before):
    draft = 'def two_sum(nums, target):\n    # My draft stays separate.\n    pass'
    editor.fill(draft)
    page.get_by_role('button', name='Assemble', exact=True).tap()
    panel = page.locator('[data-phone-practice]')
    expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
    expect(panel).to_contain_text('Your first pass unlocks a house or park')
    expect(panel).to_contain_text('Given nums and target')
    expect(editor).not_to_be_visible()
    check = panel.get_by_role('button', name='Check solution', exact=True)
    choose = panel.get_by_role('button', name='Choose your first building', exact=True)
    status = panel.get_by_role('status')
    panel.locator('[data-pp-tile="no"]').tap()
    panel.get_by_role('button', name='Add to end', exact=True).tap()
    panel.get_by_role('button', name='Keep typed draft', exact=True).tap()
    expect(editor).to_have_value(draft)
    page.get_by_role('button', name='Think first', exact=True).tap()
    approach = page.locator('[data-approach-practice]')
    approach.get_by_role('button', name='Show choices', exact=True).tap()
    approach.get_by_role('button', name='A dictionary from weight to original index', exact=True).tap()
    expect(approach.get_by_role('status')).to_contain_text('get its original index')
    assert snapshot(page)['starterGrants'] == before['starterGrants']
    approach.get_by_role('button', name='Assemble', exact=True).tap()
    expect(approach).not_to_be_visible()
    expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_focused()
    expect(panel.locator('[data-pp-piece="no"]')).to_be_visible()
    for piece in ('seen','loop','need','found','remember'):
        panel.locator(f'[data-pp-tile="{piece}"]').tap()
        panel.get_by_role('button',name='Add to end',exact=True).tap()
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(status).to_contain_text('Example 1',timeout=20000)
    expect(choose).not_to_be_visible()
    failed = snapshot(page)
    for key in ('stage','solved','xp','resources','starterGrants','placed'):
        assert failed[key] == before[key], (key, failed, before)
    panel.locator('[data-pp-piece="no"]').tap()
    panel.get_by_role('button',name='Place at end',exact=True).tap()
    panel.get_by_role('button',name='Keep typed draft',exact=True).tap()
    expect(editor).to_have_value(draft)
    page.get_by_role('button',name='Assemble',exact=True).tap()
    expect(panel.locator('[data-pp-piece]')).to_have_count(6)
    panel.get_by_role('button',name='Run examples',exact=True).tap()
    expect(status).to_contain_text('Examples passed',timeout=20000)
    assert snapshot(page)['resources'] == before['resources']
    expect(choose).not_to_be_visible()
    check.tap()
    expect(status).to_contain_text('Supply order filled',timeout=20000)
    after = snapshot(page)
    assert after['stage'] == 'build' and after['starterAssisted'], after
    for key in ('solved','xp'):
        assert after[key] == before[key], (key, before, after)
    assert page.evaluate("() => !(Codeopolis.game.state.mastery['two-sum']?.passes)",arg=None)
    # Reload before spending, and repeat the same correct assisted check.
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
    R14.switch_view(page, 'challenge')
    expect(choose).to_be_visible(timeout=20000)
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(status).to_contain_text('Supply order filled',timeout=20000)
    replay = snapshot(page)
    for key in ('resources','starterGrants','solved','xp'):
        assert replay[key] == after[key], (key, after, replay)
    panel.get_by_role('button',name='Keep typed draft',exact=True).tap()
    expect(editor).to_have_value(draft)
    page.get_by_role('button',name='Assemble',exact=True).tap()
    return choose


def inspect_visible_plot(page, plot, marker_slots, out, phase, *, wait_for_arrival=False):
    expect(page.locator('#p1BuildingManager')).to_be_visible(timeout=8000)
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      return !!s && !s.cameras.main.panEffect?.isRunning;
    }""", timeout=8000)
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    measure = """({plot,marker_slots}) => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'), canvas=s.game.canvas;
      const camera=s.cameras.main, box=canvas.getBoundingClientRect(), view=camera.worldView;
      const inspector=document.querySelector('#p1BuildingManager').getBoundingClientRect();
      const screen=(p)=>({x:box.left+(p.x-view.x)*box.width/view.width,y:box.top+(p.y-view.y)*box.height/view.height});
      const anchor=s.toWorld(plot.x,plot.y);
      const bounds=s.buildingRefs.get(plot.x+','+plot.y)?.image?.getBounds();
      const core={tile:anchor,building:bounds?{x:bounds.centerX,y:bounds.centerY}:anchor};
      for(const slot of marker_slots){
        const mark=s[slot], b=mark?.getBounds();
        if(b && s.children.exists(mark))core[slot]={x:b.centerX,y:b.centerY};
        else core[slot]=null;
      }
      const targets=Object.fromEntries(Object.entries(core).map(([id,p])=>{
        if(!p)return [id,null];
        const q=screen(p), hit=document.elementFromPoint(q.x,q.y);
        return [id,{...q,visible:q.y < inspector.top && hit===canvas,hit:hit?.id || hit?.className || hit?.tagName}];
      }));
      return {sheetTop:inspector.top,canvasTop:box.top,canvasBottom:box.bottom,targets,
        moving:!!(camera.panEffect?.isRunning||camera.zoomEffect?.isRunning)};
    }"""
    args = {'plot':plot,'marker_slots':marker_slots}
    if wait_for_arrival:
        # World selection and sprite creation precede the scheduled camera
        # focus. Observe the painted return, not merely the idle gap before it.
        try:
            page.wait_for_function(f"""args => {{
              const m=({measure})(args);
              return !m.moving && Object.values(m.targets).every(p=>p?.visible);
            }}""", arg=args, timeout=8000)
        except PlaywrightTimeoutError as error:
            raise AssertionError(f'Camera did not return to the visible {phase} plot: {page.evaluate(measure,args)}') from error
    metrics = page.evaluate(measure,args)
    print(f'Open inspector {phase}: {metrics}', flush=True)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-{phase}-open{out.suffix}')))
    assert all(t and t['visible'] for t in metrics['targets'].values()), f'plot/props must stay above the open inspector: {metrics}'
    return metrics


def return_motion_probe(page, back, placed, confirmation, out, mode):
    """Use the already-earned site. Trace the actual click and first paint without fake time."""
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out.with_name(out.stem + '-code.png')))
    state = snapshot(page)
    learning = page.evaluate("""() => ({
      draft:Codeopolis.game.state.attempts['valid-parens'],
      rewards:Codeopolis.game.state.codingRewards.history.length
    })""")
    page.evaluate("""() => {
      const R = window.returnMotionTrace = {frames:[], played:[]};
      Codeopolis.events.on('city-payoff:played', e => R.played.push(e));
      document.addEventListener('click', function capture(e) {
        if (!e.target.closest('[data-reward-neighborhood]')) return;
        document.removeEventListener('click', capture, true);
        const t = performance.now(), end = t + 1050;
        function sample(now) {
          const s = Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'), cue = s.neighborhoodReturnCue;
          const b = document.querySelector('#p1BuildingManager .p1-manager-next-job button');
          const r = b?.getBoundingClientRect();
          const x = r && r.left + r.width/2, y = r && r.top + r.height/2;
          const hit = r && document.elementFromPoint(x,y);
          return {ms:Math.round(now-t), pan:s.cameras.main.panEffect?.isRunning,
            zoom:s.cameras.main.zoomEffect?.isRunning, cue:cue?.active ? {x:cue.x,y:cue.y,alpha:cue.alpha,input:!!cue.input} : null,
            button:!!(r && r.width>=44 && r.height>=44 && hit?.closest('button')===b)};
        }
        document.addEventListener('click', () => { R.arrival=sample(performance.now()); }, {once:true});
        function tick(now) {
          R.frames.push(sample(now));
          if (now < end) requestAnimationFrame(tick); else R.done=true;
        }
        requestAnimationFrame(tick);
      }, true);
    }""")
    card = page.locator('#rewardCard [data-block-return-receipt]')
    if mode != 'baseline':
        expect(card).to_contain_text(confirmation)
        expect(card).to_contain_text('Housing Block' if placed['id'] == 'house' else 'Recovery Park')
    back.tap()
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
    take = page.evaluate("""() => {
      const b = document.querySelector('#p1BuildingManager .p1-manager-next-job button'), r = b?.getBoundingClientRect();
      const x = r?.left + r?.width/2, y = r?.top + r?.height/2;
      const receipt=document.querySelector('#p1BuildingManager:not(.hidden) .p1-manager-job-history');
      return {x,y,width:r?.width,height:r?.height, owns:!!(r && document.elementFromPoint(x,y)?.closest('button')===b),
        receipt:receipt?.textContent};
    }""")
    if mode != 'baseline':
        assert take['owns'] and min(take['width'],take['height']) >= 44 and confirmation in take.get('receipt',''), take
    if mode == 'verify':
        page.touchscreen.tap(take['x'],take['y'])
        expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','challenge')
        assert page.evaluate("""p => {
          const r=Codeopolis.game.state.r4Construction.neighborhoodJob;
          return r?.challengeId==='max-profit' && r.x===p.x && r.y===p.y && r.buildingId===p.id;
        }""",placed)
    elif out:
        page.screenshot(path=str(out.with_name(out.stem + '-city.png')))
    page.wait_for_function('window.returnMotionTrace.done', timeout=8000)
    trace=page.evaluate('window.returnMotionTrace')
    a=page.evaluate("""p => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');return s.toWorld(p.x,p.y);
    }""",placed)
    if mode != 'baseline':
        f=trace['frames']
        assert trace['arrival']['button'], trace['arrival']
        cues=[x['cue'] for x in [trace['arrival'],*f] if x['cue']]
        assert cues and all(c['x']==a['x'] and c['y']==a['y'] and not c['input'] for c in cues), (a,f)
        if mode == 'measure':
            assert any(x['button'] for x in f[-3:]), f
        paid=[v for v in trace['played'] if v.get('challenge')=='valid-parens']
        assert len(paid)==1 and paid[0].get('presentation')=='neighborhood-return',paid
        assert [paid[0]['x'],paid[0]['y']]==[placed['x'],placed['y']],paid
        assert not any(x['zoom'] for x in f), f
        reduced=page.evaluate("matchMedia('(prefers-reduced-motion:reduce)').matches")
        if reduced:
            assert not any(x['pan'] for x in f) and len({c['alpha'] for c in cues})==1, f
        if mode == 'verify':
            R14.switch_view(page,'city')
        else:
            expect(page.get_by_role('region',name='Neighborhood jobs')).to_contain_text(confirmation)
        page.reload(wait_until='domcontentloaded')
        R14.wait_city(page)
        assert page.evaluate("""({x,y,id}) => Codeopolis.ManualConstructionLoop.completedNeighborhoodJob(
            Codeopolis.game.state,Codeopolis.game.world,{x,y,id})""", placed) == confirmation
        after=snapshot(page)
        for k in ('resources','xp','solved','structures'):
            assert state[k]==after[k], (k,state[k],after[k])
        assert learning==page.evaluate("""() => ({
          draft:Codeopolis.game.state.attempts['valid-parens'],
          rewards:Codeopolis.game.state.codingRewards.history.length
        })""")
    if out:
        out.with_suffix('.json').write_text(json.dumps({'mode':mode,'point':a,**trace}, indent=2))
    frames=trace['frames']
    intervals=sorted(b['ms']-a['ms'] for a,b in zip(frames,frames[1:]))
    p95=intervals[int(.95*(len(intervals)-1))] if intervals else None
    motion='reduced' if page.evaluate("matchMedia('(prefers-reduced-motion:reduce)').matches") else 'normal'
    w,h=page.viewport_size.values()
    print(f"Neighborhood return {mode} {placed['id']} {w}×{h} {motion}: {len(frames)} frames, p95 {p95} ms, "
          f"pan frames {sum(bool(f['pan']) for f in frames)}, zoom frames {sum(bool(f['zoom']) for f in frames)}, "
          f"next target owns first read {take['owns']}: OK",flush=True)


def growth_ledger(page):
    return page.evaluate("() => state.simCityGrowth?.history || []")


def track_growth_cost(page):
    # Inspect real economy events during the actual solve, not balances that
    # may include passive production. The legacy growth action is not a buy.
    page.evaluate("""()=>{window.__growthConstructionSpend=[];
      Codeopolis.events.on('economy:spent',e=>{
        if(/^(building|upgrade):/.test(e.source||''))window.__growthConstructionSpend.push(e);
      });}""")


def assert_neighborhood_bonus(page, placed, previous, out):
    """Compare the actual growth outcome with the two distinct reward labels."""
    current = growth_ledger(page)
    assert page.evaluate('()=>window.__growthConstructionSpend') == [], 'automatic growth must not charge construction resources'
    growth = current[-1] if len(current) == len(previous) + 1 else None
    assert current == previous or (growth and current[:-1] == previous), (previous, current)
    card = page.locator('#rewardCard')
    original = card.locator('[data-block-return-receipt]')
    city = card.locator('.reward-city-growth')
    name = 'Housing Block' if placed['id'] == 'house' else 'Recovery Park'
    if placed['id'] == 'house':
        assert growth and growth['kind'] == 'build' and growth['id'] == 'park', growth
    if growth and growth['kind'] == 'build':
        assert (growth['x'], growth['y']) != (placed['x'], placed['y'])
        assert {k:growth[k] for k in ('id','x','y')} in snapshot(page)['structures']
        assert page.evaluate('''bonus => {
          const C = Codeopolis;
          return C.ManualConstructionLoop.completedNeighborhoodJob(C.game.state,C.game.world,bonus);
        }''', {k:growth[k] for k in ('id','x','y')}) is None
        expect(original).to_contain_text('Your original ' + name)
        expect(city).to_contain_text('Bonus ' + growth['name'])
        expect(city).to_contain_text('Construction started automatically on another lot · free')
        if out:
            page.screenshot(path=str(out.with_name(f'{out.stem}-bonus-building{out.suffix}')))
        print(f"Neighborhood bonus {placed['id']}: actual {growth['name']} on a separate lot, original receipt kept: OK", flush=True)
    else:
        expect(original).to_contain_text(name)
        if growth:
            expect(city).not_to_contain_text('Bonus ')
            expect(city).to_contain_text('Free bonus · upgraded automatically')
        else:
            expect(city).to_have_count(0)
        print(f"Neighborhood bonus {placed['id']}: no new building claim for {growth['kind'] if growth else 'no growth'}: OK", flush=True)
    return current


def open_plot_stack_lesson(page, placed, answer_text, *, keyboard=False):
    sheet = page.locator('#p1BuildingManager')
    history = sheet.get_by_role('region', name='Neighborhood jobs', exact=True)
    primary = sheet.get_by_role('button', name='Start: Best Time to Buy and Sell Stock', exact=True)
    more = history.get_by_role('button', name='Why it worked', exact=True)
    dialog = page.get_by_role('dialog', name='Why check if the stack is empty?', exact=True)
    close = dialog.get_by_role('button', name='Close', exact=True)
    read = '''() => {
      const C=Codeopolis,s=C.game.state;
      return {day:s.daily, xp:s.xp, solved:s.solved, history:s.history, resources:C.ConceptResources.balances(s),
        rewards:s.codingRewards, boost:s.r4Construction?.constructionBoost, receipt:s.r4Construction?.neighborhoodCompletion,
        origin:s.r4Construction?.neighborhoodJob, mastery:s.mastery, readiness:s.interviewReadiness?.cleanMockSolves,
        transfer:s.transferGeneralization?.transferSolves, selected:C.game.world.world.selected};
    }'''
    before = page.evaluate(read)
    expect(primary).to_be_in_viewport()
    expect(more).to_be_in_viewport()
    assert more.bounding_box()['height'] >= 44
    assert more.evaluate("(el,b) => !!(b.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)",primary.element_handle())
    if keyboard:
        more.focus()
        page.keyboard.press('Enter')
    else:
        more.tap()
    expect(dialog).to_be_visible()
    expect(dialog.locator('p')).to_have_text(answer_text)
    expect(close).to_be_focused()
    expect(close).to_be_in_viewport()
    assert close.bounding_box()['height']>=44
    assert dialog.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    if keyboard:
        page.keyboard.press('Escape')
    else:
        close.tap()
    expect(dialog).not_to_be_visible()
    expect(more).to_be_focused()
    expect(primary).to_be_in_viewport()
    assert page.evaluate(read) ==before, 'reading the saved lesson cannot modify the ledger or the selected plot'
    assert all(before['selected'][k]==placed[k] for k in ('x','y'))


def assemble_neighborhood_job(page, placed, draft, editor, offer, plot_job, expected, out, copied=False):
    """The current earned plot, not a fixture or practice-library problem."""
    panel = page.locator('[data-phone-practice]')
    approach = page.locator('[data-approach-practice]')
    shell = page.locator('#codeopolisIonicShell')
    status = panel.get_by_role('status')
    check = panel.get_by_role('button', name='Check solution', exact=True)
    overlay = page.locator('#rewardOverlay')
    explanation = overlay.locator('[data-stack-guard-explanation]')
    back = overlay.get_by_role('button', name='Back to your block →', exact=True)
    write = panel.get_by_role('button', name='Keep typed draft', exact=True)
    code_assemble = page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True)
    read = """() => {
      const s = state;
      return { origin: s.r4Construction.neighborhoodJob || null, solved: [...s.solved], xp: s.xp,
        citySolves: s.codingRewards?.solves ?? 0, stackPasses: s.mastery['valid-parens']?.passes || 0,
        typed: s.attempts['valid-parens'], matching: s.history.filter(x=>x.id==='valid-parens' && x.passed),
        readiness: s.interviewReadiness?.cleanMockSolves ?? 0, transfer: s.transferGeneralization?.transferSolves ?? 0 };
    }"""
    job_text = ('Check the bracket pairs in the new address records.' if placed['id'] == 'house'
                else 'Check the bracket pairs in the park route signs.')
    typed_brief = page.locator('#challengeTab [data-code-city-job]')
    tile_brief = panel.locator('[data-pp-city-job]')
    expect(typed_brief).to_have_text('City job: ' + job_text, timeout=4000)
    expect(typed_brief).to_be_visible()
    assert page.locator('#challengeTab .code-action-row').first.get_by_role(
        'button',name='Submit mission',exact=True).bounding_box()['height'] >= 44
    before = page.evaluate(read)
    before_growth = growth_ledger(page)
    assert all(before['origin'][k] == placed[k] for k in ('x','y')), before
    expect(code_assemble).to_be_visible()
    assert code_assemble.bounding_box()['height'] >= 44
    code_assemble.tap()
    expect(panel.get_by_role('heading', name='Valid Parentheses', exact=True)).to_be_visible()
    expect(panel.get_by_role('group', name='Practice challenges')).to_have_count(0)
    reward_brief = panel.locator('[data-pp-mission-reward]')
    expect(tile_brief).to_have_text('City job: ' + job_text)
    expect(tile_brief).to_be_visible()
    expect(typed_brief).not_to_be_visible()
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-city-brief-assemble{out.suffix}')))
    expect(reward_brief).to_have_text('First pass can earn Trade for your city.')
    expect(editor).not_to_be_visible()
    for piece in ('pairs','stack','scan','opener','empty','match','finish'):
        tile = panel.locator(f'[data-pp-tile="{piece}"]')
        assert tile.bounding_box()['height'] >= 44
        tile.tap()
        panel.get_by_role('button', name='Add to end', exact=True).tap()
    assert panel.locator('[data-pp-piece]').count() == 7
    tail = panel.locator('[data-pp-piece="finish"]')
    tail.tap()
    panel.get_by_role('button', name='Indent', exact=True).tap()
    expect(tail).to_have_attribute('style', re.compile(r'--pp-indent:\s*1'))
    write.tap()
    expect(editor).to_have_value(draft)
    expect(typed_brief).to_have_text('City job: ' + job_text)
    R14.switch_view(page,'city')
    page.reload(wait_until='domcontentloaded')
    shell.wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    offer.get_by_role('button', name='Continue: Valid Parentheses', exact=True).tap()
    expect(editor).to_have_value(draft)
    expect(typed_brief).to_have_text('City job: ' + job_text)
    page.get_by_role('button', name='Think first', exact=True).tap()
    expect(approach.get_by_role('heading',name='Valid Parentheses')).to_be_visible()
    approach.get_by_role('button',name='Assemble',exact=True).tap()
    expect(tail).to_have_attribute('style',re.compile(r'--pp-indent:\s*1'))
    expect(tile_brief).to_have_text('City job: ' + job_text)
    expect(check).to_be_enabled(timeout=60000)
    watch_pattern_bonus(page)
    page.evaluate('''() => {
      window.__assembledJobCelebrations = 0;
      Codeopolis.events.on('reward:celebration', e => {
        if (e.challenge?.id === 'valid-parens') window.__assembledJobCelebrations++;
      });
    }''')
    panel.get_by_role('button', name='Run examples', exact=True).tap()
    expect(status).to_contain_text('Examples passed', timeout=20000)
    expect(overlay).not_to_have_class(re.compile(r'\bshow\b'))
    expect(explanation).to_have_count(0)
    assert page.evaluate(read) == before, 'examples cannot earn the reward'
    check.tap()
    expect(status).to_contain_text('another test failed', timeout=20000)
    assert page.evaluate(read) == before and plot_job() is None, 'examples-only board cannot earn the reward'
    expect(overlay).not_to_have_class(re.compile(r'\bshow\b'))
    expect(explanation).to_have_count(0)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-hidden-reject{out.suffix}')))
    tail.tap()
    panel.get_by_role('button',name='Unindent',exact=True).tap()
    expect(tail).to_have_attribute('style',re.compile(r'--pp-indent:\s*0'))
    if copied:
        panel.get_by_role('button',name='Write Python',exact=True).tap()
        expect(editor).to_have_value(re.compile(r'if not stack:'))
        page.locator('#challengeTab').get_by_role('button',name='Submit mission',exact=True).tap()
        expect(back).to_be_visible(timeout=25000)
        assert_solve_mentor(page,assisted=True)
        assert plot_job()==expected
        expect(explanation).to_have_count(0)
        back.tap()
        expect(shell).to_have_attribute('data-view','city')
        sheet = page.locator('#p1BuildingManager')
        expect(sheet.get_by_role('region',name='Neighborhood jobs',exact=True)).to_contain_text(expected)
        expect(sheet.get_by_role('button',name='Why it worked',exact=True)).to_have_count(0)
        print(f"City stack lesson {placed['id']} copied Python: actual assisted first pass keeps receipt but does not earn the lesson: OK",flush=True)
        return
    expect(check).to_be_enabled(timeout=20000)
    track_growth_cost(page)
    check.tap()
    expect(back).to_be_visible(timeout=25000)
    assert_solve_mentor(page, assisted=True)
    family_grants = assert_pattern_bonus(page, 'valid-parens', 'assisted Valid Parentheses')
    won_growth = assert_neighborhood_bonus(page, placed, before_growth, out)
    won_structures = snapshot(page)['structures']
    won = page.evaluate(read)
    assert won['citySolves'] == before['citySolves'] + 1
    assert won['xp'] == before['xp'] + 100 and won['stackPasses'] == before['stackPasses'] + 1
    assert won['solved'].count('valid-parens') == 1 and won['matching'][0]['assemblyAssisted']
    assert won['typed'] == draft and won['readiness'] == before['readiness'] and won['transfer'] == before['transfer']
    assert page.evaluate("() => state.codingRewards.history.at(-1).assisted === true")
    assert page.evaluate("() => state.codingRewards.history.at(-1).resourceId") == 'trade'
    assert plot_job() == expected and page.evaluate('() => window.__assembledJobCelebrations') == 1
    expect(explanation).to_be_visible()
    summary = explanation.locator('summary')
    answer = explanation.locator('p')
    expect(summary).to_have_text('Why check if the stack is empty?')
    expect(back).to_be_focused()
    expect(back).to_be_in_viewport()
    expect(answer).not_to_be_visible()
    assert summary.bounding_box()['height'] >= 44
    if placed['id'] == 'house':
        page.keyboard.press('Tab')
        expect(summary).to_be_focused()
        page.keyboard.press('Enter')
    else:
        summary.tap()
    expect(answer).to_be_visible()
    expect(answer).to_contain_text(']')
    expect(answer).to_contain_text('if not stack')
    expect(answer).to_contain_text('before stack.pop()')
    expect(answer).to_contain_text('return not stack')
    expect(answer).to_contain_text('IndexError')
    expect(answer).to_contain_text('unmatched openers')
    answer_text=answer.text_content()
    expect(answer.locator('code').last).to_have_text('[')
    assert page.evaluate(read) == won, 'opening the explanation must not change progress'
    assert growth_ledger(page) == won_growth, 'opening the explanation must not change the city'
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-stack-explanation{out.suffix}')))
    if placed['id'] == 'house':
        page.keyboard.press('Enter')
    else:
        summary.tap()
    expect(answer).not_to_be_visible()
    print(f"Valid Parentheses stack explanation {placed['id']}: judged-only, optional, primary City action and ledger unchanged: OK", flush=True)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-earned{out.suffix}')))
    back.tap()
    expect(shell).to_have_attribute('data-view','city')
    page.wait_for_function("""({x,y})=>{const p=Codeopolis.game.world.world.selected; return p?.x===x&&p?.y===y}""",arg=placed)
    assert plot_job() == expected
    returned = page.evaluate(read)
    assert returned == {**won, 'origin': None}, ('return consumes only the active origin', won, returned)
    open_plot_stack_lesson(page,placed,answer_text,keyboard=placed['id']=='house')
    bonus=next((b for b in won_structures if (b['x'],b['y'])!=(placed['x'],placed['y'])),None)
    if bonus:
        page.evaluate("p=>Codeopolis.game.world.select(p.x,p.y)",bonus)
        expect(page.locator('#p1BuildingManager')).to_be_visible()
        expect(page.locator('#p1BuildingManager').get_by_role('button',name='Why it worked',exact=True)).to_have_count(0)
        page.evaluate("p=>Codeopolis.game.world.select(p.x,p.y)",placed)

    R14.switch_view(page,'challenge')
    if panel.is_visible():
        write.tap()
    expect(editor).to_have_value(draft)
    expect(typed_brief).not_to_be_attached()
    code_assemble.tap()
    expect(tile_brief).not_to_be_attached()
    expect(tail).to_have_attribute('style',re.compile(r'--pp-indent:\s*0'))
    check.tap()
    expect(reward_brief).to_have_text('No new first-solve reward on replay.')
    expect(status).to_contain_text('All Python tests passed. Replay complete.', timeout=20000)
    # A dismissed card retains old DOM at opacity zero. Check the actual
    # active overlay, reward event and ledger rather than DOM attachment.
    expect(overlay).not_to_have_class(re.compile(r'\bshow\b'))
    assert overlay.evaluate("el => getComputedStyle(el).pointerEvents === 'none'")
    assert page.evaluate('() => window.__assembledJobCelebrations') == 1
    assert page.evaluate('() => window.__patternBonus.grants') == family_grants
    assert page.evaluate(read) == returned, 'repeat does not award or record a second solve'
    write.tap()
    expect(editor).to_have_value(draft)
    R14.switch_view(page,'city')
    page.reload(wait_until='domcontentloaded')
    shell.wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    assert plot_job() == expected and page.evaluate(read) == returned
    assert growth_ledger(page) == won_growth and snapshot(page)['structures'] == won_structures, (
        'replay and reload preserve the exact city without a second bonus')
    page.evaluate("p=>Codeopolis.game.world.select(p.x,p.y)",placed)
    open_plot_stack_lesson(page,placed,answer_text)
    print(f"City stack lesson {placed['id']}: original receipt only, same explanation, next job reachable, keyboard/touch close, reload and no reward or credit: OK",flush=True)

    R14.switch_view(page,'challenge')
    expect(editor).to_have_value(draft)
    code_assemble.tap()
    expect(tail).to_have_attribute('style',re.compile(r'--pp-indent:\s*0'))
    expect(reward_brief).to_have_text('No new first-solve reward on replay.')
    print(f'City job brief {placed["id"]} {page.viewport_size}: same job in Write Python and Assemble, both drafts and exact plot after reload, no stale brief or extra replay credit: OK',flush=True)
    print(f'Assemble City reward real {placed["id"]} lot: keeps exact origin, names and pays Trade, replay and reload show no new reward: OK', flush=True)
    print(f'Valid Parentheses same-mission Assemble {placed["id"]} {page.viewport_size}: shown Python, two examples, hidden reject, one canonical assisted payout, exact plot, repeat/reload and separate drafts: OK', flush=True)


def stock_running_minimum(page, editor, placed, draft, out, skip=False, operations=False):
    entry = page.get_by_role('button',name='Think first',exact=True)
    card = page.locator('[data-approach-practice]')
    write = card.get_by_role('button',name='Write Python',exact=True)
    title = FOLLOWUP_BOARDS['max-profit']['title']
    read = """() => {
      const s = Codeopolis.game.state;
      return {current:s.current, origin:s.r4Construction.neighborhoodJob,
        completed:s.r4Construction.neighborhoodCompletion, attempts:s.attempts, daily:s.daily, hints:s.hints,
        history:s.history, mastery:s.mastery, rewards:s.codingRewards,
        board:CodeopolisPhonePractice.load(localStorage, CodeopolisPhonePractice.get('max-profit'), 'mission'),
        scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')};
    }"""
    seen = "() => Object.hasOwn(Codeopolis.game.state.approachPractice || {}, 'max-profit')"
    def lesson_state():
        # House income ticks independently while the card is open. Affordability
        # follows that cash balance; use the actual reward ledger instead.
        return {**{k: v for k, v in snapshot(page).items() if k not in ('cash','catalog')},
                **page.evaluate(read)}
    before = lesson_state()
    entry.tap()
    expect(card.get_by_role('heading',name=title,exact=True)).to_be_visible()
    expect(card).to_contain_text('Help the depot plan')
    expect(card).to_contain_text('[7, 1, 5]')
    expect(card.locator('[data-approach-choice]')).to_have_count(0)
    expect(card.get_by_text('See the Python trace',exact=True)).to_have_count(0)
    card.get_by_role('button',name='Mixed review',exact=True).tap()
    expect(card.locator('[data-think-prompt]')).to_be_visible()
    card.get_by_role('button',name='This job',exact=True).tap()
    expect(card.get_by_role('heading',name=title,exact=True)).to_be_visible()
    write.tap()
    expect(editor).to_have_value(draft)
    assert not page.evaluate(seen), 'Opening, visiting mixed review and skipping are not assisted exposure'
    assert lesson_state() == before
    if skip:
        return
    entry.tap()
    card.get_by_role('button',name='Show choices',exact=True).tap()
    choices = card.locator('[data-approach-choice]')
    expect(choices).to_have_count(3)
    assert all(h >= 44 for h in choices.evaluate_all('items => items.map(b => b.getBoundingClientRect().height)'))
    expect(choices.first).to_be_focused()
    answer = 'earlier-low' if placed['id'] == 'park' else 'first-price'
    card.locator(f'[data-approach-choice="{answer}"]').tap()
    feedback = card.get_by_role('status')
    expect(feedback).to_contain_text('best profit so far is 4' if answer == 'earlier-low' else 'not the lowest earlier price')
    expect(feedback).to_be_focused()
    expect(card.locator('[data-approach-choice="today"]')).to_be_disabled()
    trace = card.get_by_text('See the Python trace',exact=True)
    trace.tap()
    expect(card.locator('details[open]')).to_contain_text('5 - 1')
    expect(card.locator('details[open]')).to_contain_text('[7, 6, 4]')
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-depot-recall{out.suffix}')))
    write.tap()
    expect(editor).to_be_focused()
    expect(editor).to_have_value(draft)
    after = lesson_state()
    assert after == before, {k: (v, after.get(k)) for k,v in before.items() if v != after.get(k)}
    print(f'Stock depot running-minimum recall {placed["id"]} {page.viewport_size}: same job before choices, Mixed review, {answer} feedback, trace, same draft and no payout: OK',flush=True)
    if not operations:return
    # The genuine earned House job supplies the 320×390 short phone case;
    # Park already uses 390×500. Keep the original route size for subsequent
    # placement/receipt tests. Nothing here manufactures a City job or award.
    original_viewport=page.viewport_size
    if placed['id']=='house':page.set_viewport_size({'width':320,'height':390})
    assert page.viewport_size in ({'width':320,'height':390},{'width':390,'height':500})
    entry.tap();board=page.locator('[data-phone-practice]')
    card.get_by_role('button',name='Assemble',exact=True).tap()
    expect(board.get_by_role('heading',name=title,exact=True)).to_be_visible()
    assert before['board']['order']==[],before['board']
    board.locator('[data-pp-tile="floor"]').tap()
    board.get_by_role('button',name='Add to end',exact=True).tap()
    expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece','floor')
    board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(draft)
    partial=lesson_state();assert partial['board']['order']==['floor']
    assert {k:v for k,v in partial.items() if k!='board'}=={k:v for k,v in before.items() if k!='board'}
    entry.tap();launch=card.get_by_role('button',name='Practice running minimum operations',exact=True)
    expect(launch).to_have_attribute('data-pp-id','stock');launch.tap()
    choose_buttons=card.locator('[data-stock-choice]');trace=card.locator('[data-stock-trace]')
    def choose(key):
        button=card.locator(f'[data-stock-choice="{key}"]');button.scroll_into_view_if_needed()
        hit=button.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,w:r.width,h:r.height,owned:b.contains(document.elementFromPoint(x,y))}}""")
        assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
        page.evaluate("""()=>{window.__stockTouch=null;document.addEventListener('click',e=>{const b=e.target.closest?.('[data-stock-choice]');window.__stockTouch={trusted:e.isTrusted,key:b?.dataset.stockChoice};},{once:true,capture:true})}""")
        page.touchscreen.tap(hit['x'],hit['y']);assert page.evaluate('()=>window.__stockTouch')=={'trusted':True,'key':key}
    steps=[
      ('zero-low','wrong: phantom purchase at 0','infinite-low','low = inf; no purchase yet'),
      ('negative-profit','wrong: starts with a loss','zero-profit','best = 0'),
      ('start-zero-day','wrong: day - 1 wraps to last price','later-sale-days','sale days = 1, 2'),
      ('today-only-start','wrong: first buy day omitted','earlier-price','low = min(1,3) = 1'),
      ('overwrite-profit','wrong: best drops to 1','max-difference','best = max(4,3-2) = 4'),
      ('return-low','wrong: returns 1','return-best','returns best = 5'),
    ]
    for index,(wrong,negative,correct,positive) in enumerate(steps):
        expect(choose_buttons).to_have_count(0)
        card.get_by_role('button',name='Show choices',exact=True).tap();choose(wrong)
        expect(trace).to_contain_text(negative)
        if wrong=='today-only-start':
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            page.locator('#mobileStartup').wait_for(state='hidden',timeout=35000)
            page.wait_for_function("()=>{const C=Codeopolis,g=C.game;return !!C.ManualConstructionLoop?.activeJobBrief?.(g?.state,g?.world,'max-profit')}",timeout=60000)
            R14.switch_view(page,'challenge')
            expect(trace).to_contain_text(negative,timeout=15000)
            expect(card.get_by_role('status')).to_contain_text('skips day 0 entirely')
        card.get_by_role('button',name='Try this step again',exact=True).tap();choose(correct)
        expect(trace).to_contain_text(positive)
        if index<len(steps)-1:card.get_by_role('button',name='Next operation',exact=True).tap()
    expect(card.get_by_role('status')).to_contain_text('O(n) time and O(1) extra space')
    assert lesson_state()==partial,'Stock operations changed actual origin, board, progress or reward ledger'
    if out:page.screenshot(path=str(out.with_name(f'{out.stem}-depot-running-minimum-{page.viewport_size["width"]}.png')))
    card.get_by_role('button',name='Assemble',exact=True).tap();expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece','floor')
    board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(draft)
    assert lesson_state()==partial
    # Restore the intentionally created partial board through its own controls
    # before the prior exact hidden-reject/accepted Assemble route begins.
    page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
    board.locator('[data-pp-piece="floor"]').tap();board.get_by_role('button',name='Remove',exact=True).tap()
    expect(board.locator('[data-pp-piece]')).to_have_count(0)
    board.get_by_role('button',name='Write Python',exact=True).tap();expect(editor).to_have_value(draft)
    assert lesson_state()==before,'Test cleanup should restore original board and ledger'
    print(f'Stock actual depot {placed["id"]} {page.viewport_size}: six optional earlier-buy operations trusted correction/reload, both real drafts, exact original plot and no payout: OK',flush=True)
    if page.viewport_size!=original_viewport:page.set_viewport_size(original_viewport)



def check_followup_assemble_chain(page, placed, placed_card, editor, submit, entry, out):
    """Earn the same jobs through player controls, without the unrelated catalog probes."""
    shell=page.locator('#codeopolisIonicShell')
    back=page.locator('#rewardOverlay').get_by_role('button',name='Back to your block →',exact=True)
    start=placed_card.get_by_role('button',name='Start next coding job',exact=True)
    start.tap()
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    editor.fill(SECOND_SOLUTION)
    expect(submit).to_be_enabled(timeout=60000)
    expect(editor).to_have_value(SECOND_SOLUTION)
    expect(shell).to_have_attribute('data-view','challenge')
    # The failed hosted route reached the first payoff at 29.546 seconds,
    # immediately before the 30-second economy redraw. Force exactly that
    # real background callback during the genuine native Submit touch; it
    # must neither replace the tapped control nor lose the accepted receipt.
    page.evaluate("""source=>{
      const trace=window.__followupTickTrace={events:[],tick:null,rewards:[],errors:[]};
      const submit=document.querySelector('#challengeTab button[onclick="submitCode()"]');
      const editor=document.querySelector('#challengeTab #editor');
      const feedback=document.querySelector('#challengeTab #feedback');
      const snapshot=()=>({at:Math.round(performance.now()),mission:current()?.id,
        job:typedJobKey(current()),renderedIdentity:renderedCode?{id:renderedCode.id,job:renderedCode.job,
          sameOwner:renderedCode.owner===state,sameEditor:renderedCode.editor===document.querySelector('#challengeTab #editor'),done:renderedCode.done}:null,
        sourceMatches:document.querySelector('#challengeTab #editor')?.value===source,
        savedSourceMatches:state.attempts[current()?.id]===source,
        submitSame:submit===document.querySelector('#challengeTab button[onclick="submitCode()"]'),
        editorSame:editor===document.querySelector('#challengeTab #editor'),
        feedbackSame:feedback===document.querySelector('#challengeTab #feedback'),
        pendingSubmission,check:typedCheck?{id:typedCheck.id,job:typedCheck.job,pending:typedCheck.pending,tone:typedCheck.tone}:null,
        pyStatus,solved:[...state.solved],feedback:document.querySelector('#challengeTab #feedback')?.innerText?.slice(0,250),
        overlay:document.querySelector('#rewardOverlay')?.className,
        overlayActions:[...document.querySelectorAll('#rewardOverlay button')].map(b=>b.textContent.trim()).slice(0,10)});
      window.__followupTickSnapshot=snapshot;
      const note=(event)=>{if(trace.events.length<16)trace.events.push({event:event.type,at:Math.round(performance.now()),
        target:event.target.closest?.('button')?.textContent?.trim()?.slice(0,70),same:event.target.closest?.('button')===submit,
        trusted:event.isTrusted,pointer:event.pointerType||null});};
      for(const event of ['pointerdown','pointerup','click'])document.addEventListener(event,note,true);
      document.addEventListener('pointerdown',function tick(event){
        if(event.target.closest?.('button')!==submit)return;
        document.removeEventListener('pointerdown',tick,true);
        trace.tick={before:snapshot()};
        refreshEconomyTick();
        trace.tick.after=snapshot();
      },true);
      Codeopolis.events.on('reward:celebration',e=>{if(trace.rewards.length<5)trace.rewards.push({job:e.challenge?.id,first:e.first});});
      window.addEventListener('error',e=>{if(trace.errors.length<5)trace.errors.push(String(e.message).slice(0,200));});
    }""",SECOND_SOLUTION)
    submit.tap()
    try:
        expect(back).to_be_visible(timeout=25000)
    except AssertionError:
        print('Followup native touch diagnostic:',json.dumps(page.evaluate("()=>({...window.__followupTickTrace,final:window.__followupTickSnapshot()})")),flush=True)
        if out: page.screenshot(path=str(out.with_name(f'{out.stem}-typed-followup-failure{out.suffix}')))
        raise
    trace=page.evaluate('()=>({...window.__followupTickTrace,final:window.__followupTickSnapshot()})')
    assert trace['tick'] and trace['tick']['before']['renderedIdentity']['job']==trace['tick']['before']['job'],trace
    assert all(trace['tick']['after'][k] for k in ('submitSame','editorSame','feedbackSame','sourceMatches','savedSourceMatches')),trace
    assert any(e['event']=='click' and e['same'] and e['trusted'] for e in trace['events']),trace
    assert any(e['job']=='valid-parens' and e['first'] for e in trace['rewards']),trace
    print('Followup native touch through exact economy tick kept Code nodes, actual judge and original plot reward:',json.dumps(trace),flush=True)
    back.tap()
    expect(shell).to_have_attribute('data-view','city')
    # A fading receipt can stay painted, but its old action must not remain
    # available to keyboard navigation or to the next job's accessible query.
    expect(back).to_have_count(0)
    assert page.locator('#rewardOverlay').evaluate('el => el.inert')
    page.wait_for_function("""({x,y})=>{
      const a=Codeopolis.game.world.world.selected;return a?.x===x&&a?.y===y;
    }""",arg=placed)
    inspector=page.locator('#p1BuildingManager')
    previous='Address records checked' if placed['id']=='house' else 'Park route signs checked'
    expect(inspector.get_by_role('region',name='Neighborhood jobs',exact=True).get_by_role('listitem')).to_have_text([previous])
    next_button=inspector.get_by_role('region',name='Next neighborhood job',exact=True).get_by_role(
        'button',name='Start: Best Time to Buy and Sell Stock',exact=True)
    expect(next_button).to_be_visible()
    # The same unsolved Code board is reachable away from the job, but
    # opening it there cannot manufacture the city briefing or a plot origin.
    page.evaluate("() => selectChallenge('max-profit')")
    expect(page.locator('[data-code-city-job]')).not_to_be_attached()
    page.get_by_role('button',name='Think first',exact=True).tap()
    mixed = page.locator('[data-approach-practice]')
    expect(mixed.locator('[data-think-prompt]')).to_be_visible()
    expect(mixed.get_by_role('button',name='This job',exact=True)).not_to_be_attached()
    mixed.get_by_role('button',name='Back to '+FOLLOWUP_BOARDS['max-profit']['title'],exact=True).tap()
    page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
    ordinary=page.locator('[data-phone-practice]')
    expect(ordinary.get_by_role('heading',name=FOLLOWUP_BOARDS['max-profit']['title'],exact=True)).to_be_visible()
    expect(ordinary.get_by_role('group',name='Practice challenges')).not_to_be_attached()
    expect(ordinary.locator('[data-pp-city-job]')).not_to_be_attached()
    assert page.evaluate("() => !Codeopolis.game.state.r4Construction.neighborhoodJob")
    # No Stock pieces have been placed yet in this actual ordinary visit.
    # The new explicit Keep affordance only exists when there is something
    # to transfer; the empty board's Write Python must preserve everything.
    expect(ordinary.locator('[data-pp-piece]')).to_have_count(0)
    expect(ordinary.get_by_role('button',name='Keep typed draft',exact=True)).to_have_count(0)
    empty_state = """()=>{const s=Codeopolis.game.state,M=CodeopolisPhonePractice;return {
      current:s.current,board:M.load(localStorage,M.get('max-profit'),'mission'),typed:s.attempts['max-profit']??null,
      source:s.assemblyEditorSources?.['max-profit']??null,backup:M.editorBackups(s,'max-profit'),
      origin:s.r4Construction.neighborhoodJob??null,solved:s.solved,xp:s.xp,history:s.history,mastery:s.mastery,
      reward:s.codingRewards?.history,resources:Codeopolis.ConceptResources.balances(s)};}"""
    empty_before=page.evaluate(empty_state)
    assert empty_before['current']=='max-profit' and empty_before['board']['order']==[] and empty_before['source'] is None and empty_before['backup']==[] and empty_before['origin'] is None,empty_before
    prior_typed=editor.input_value()
    action=ordinary.get_by_role('button',name='Write Python',exact=True)
    action.scroll_into_view_if_needed()
    hit=action.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      owned:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
    action.evaluate("""b=>{window.__emptyBoardReturn=null;b.addEventListener('pointerdown',e=>window.__emptyBoardReturn={trusted:e.isTrusted,type:e.pointerType},{once:true,capture:true})}""")
    page.touchscreen.tap(hit['x'],hit['y'])
    expect(ordinary).to_be_hidden();expect(editor).to_have_value(prior_typed)
    assert page.evaluate('()=>window.__emptyBoardReturn')=={'trusted':True,'type':'touch'}
    after_empty=page.evaluate(empty_state)
    assert after_empty==empty_before,(empty_before,after_empty)
    print('Fresh ordinary Max Profit board: actual empty persisted order, owned Write Python, no origin/draft/provenance/reward change',hit,empty_before,flush=True)
    R14.switch_view(page,'city')
    page.evaluate("({x,y})=>Codeopolis.game.world.select(x,y)",placed)
    expect(next_button).to_be_visible()
    assert next_button.bounding_box()['height']>=44
    next_button.tap()
    draft='def max_profit(prices):\n    # This draft belongs to the depot job.\n    return 0\n'
    editor.fill(draft)
    editor.blur()
    stock_running_minimum(page, editor, placed, draft, out, operations=True)
    assemble_followup_job(page,placed,editor,draft,'max-profit',[previous],out)
    supply_shelf_job(page,placed,previous,editor,submit,back,entry,out,followup_assemble=True)


def check_first_paid_placement(page, final, after, placed_card, reduced, out):
    site=final['structures'][0]
    house=site['id']=='house'
    effect,shape=('capacity','roof') if house else ('happiness','leaf')
    proof=page.wait_for_function("""({id,x,y})=>{
      const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const p=s.toWorld(x,y),cue=s.firstPaidPlacementCue,t=C.game.world.tile(x,y);
      const shown=window.__placementTrace.find(e=>e.event==='city-payoff:played'&&e.presentation==='first-paid-placement');
      const button=document.querySelector('.r4-start-panel[data-starter-building] [data-r4-earn]');
      const copy=button?.closest('.r4-start-panel')?.querySelector('[data-r4-copy]');
      const d=C.BuildingRegistry.definition(C.game.world,id),amount=d[id==='house'?'population':'happiness'];
      if(!shown||!cue?.active||cue.alpha<.25||!button||!copy?.textContent.includes('+'+amount+' base'))return null;
      const b=button.getBoundingClientRect(),px=b.left+b.width/2,py=b.top+b.height/2;
      return {shown,amount,placedAt:t.placedAt,shape:cue.effectShape,pos:[cue.x,cue.y],
        anchor:[p.x,p.y+12],visible:!!s.buildingRefs.get(x+','+y)?.image?.visible,
        reachable:button.contains(document.elementFromPoint(px,py))&&b.height>=44,
        point:{px,py},text:copy.textContent,view:document.querySelector('#codeopolisIonicShell').dataset.view,
        sampledAt:performance.now(),cueAlpha:cue.alpha,
        motions:window.__firstPlacementMotion,spends:window.__firstPlacementSpend,
        generic:!!document.querySelector('.city-payoff-complete.show')};
    }""",arg=site,timeout=42000).json_value()
    # Send the real touch before collecting screenshots or doing other browser
    # calls. The capture below reads the actual cue state at pointerdown.
    page.touchscreen.tap(proof['point']['px'],proof['point']['py'])
    touch=page.evaluate("() => window.__firstPlacementNextTouch")
    timing={'cueStartedAt':proof['shown']['at'], 'sampledAt':proof['sampledAt'],
            'sampledAlpha':proof['cueAlpha'], 'touch':touch}
    if out:
        out.with_name(f'{out.stem}-timing.json').write_text(json.dumps(timing,indent=2))
    assert touch and touch['trusted'] and touch['type']=='touch' and touch['duringCue'],timing
    assert touch['building']==site['id'] and touch['at']>=proof['sampledAt']>=proof['shown']['at'],timing
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','challenge')
    expect(page.locator('#challengeTab h3')).to_contain_text('Valid Parentheses')
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-next-job.png')))
    shown=proof['shown']
    assert [shown['id'],shown['x'],shown['y']]==[site['id'],site['x'],site['y']],proof
    assert shown['placedAt']==proof['placedAt'] and shown['amount']==proof['amount']>0,proof
    assert [shown['effect'],shown['shape'],shown['reducedMotion']]==[effect,shape,reduced],proof
    assert proof['shape']==shape and proof['pos']==proof['anchor'] and proof['visible'],proof
    assert proof['reachable'] and proof['view']=='city' and not proof['generic'],proof
    assert f'+{proof["amount"]} base {effect}' in proof['text'] and 'Next job (optional)' in proof['text'],proof
    bills=proof['spends']
    assert len(bills)==1 and bills[0]['source']==f'building:{site["id"]}' and bills[0]['cost']['money']>0,bills
    assert all(final['resources'][key]==amount-bills[0]['cost']['resources'].get(key,0)
               for key,amount in after['resources'].items()),(final,bills)
    assert not any(m['method']=='zoomTo' or m['when']=='completed' or reduced
                   for m in proof['motions']),proof
    after_touch=snapshot(page)
    for key in ('resources','xp','solved','structures','starterGrants'):
        assert after_touch[key]==final[key],key
    payoffs=page.evaluate("""id=>window.__placementTrace.filter(
      t=>t.event==='city-payoff:played'&&t.type==='complete'&&t.id===id)""",site['id'])
    assert len(payoffs)==1,payoffs
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
    R14.wait_city(page)
    expect(placed_card).to_contain_text(f'+{proof["amount"]} base {effect}')
    assert page.evaluate("""({id,x,y,placedAt})=>{
      const C=Codeopolis,t=C.game.world.tile(x,y),s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      return t.buildingId===id&&t.placedAt===placedAt&&!s.firstPaidPlacementCue&&
        !C.CityPayoff.pending().some(e=>e.type==='complete'&&e.id===id&&e.x===x&&e.y===y);
    }""",{**site,'placedAt':proof['placedAt']}),proof
    print(f'First placement touch timing: {json.dumps(timing)}',flush=True)
    print(f'First paid placement {site["id"]} {page.viewport_size}: {shape}, +{proof["amount"]} base {effect}, exact lot, one paid build and optional next tap during cue, no reload replay: OK',flush=True)


def check_placed_building_count(page, expected, step):
    label = 'building' if expected == 1 else 'buildings'
    expect(page.locator('#citySummary')).to_contain_text(f'🏘️ {expected} {label}')
    page.locator('#codeopolisIonicTabs [data-tab="stats"]').tap()
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'stats')
    metric = page.locator('#statsTab .metric').filter(has_text=re.compile(r'building[s]?$'))
    expect(metric).to_be_visible()
    expect(metric.locator('b')).to_have_text(str(expected))
    expect(metric.locator('.muted')).to_have_text(label)
    page.locator('#codeopolisIonicTabs [data-tab="city"]').tap()
    R14.wait_city(page)
    print(f'Placed building count ({step}): Progress and City both show {expected} {label}: OK', flush=True)


def starter_next_move(page, placed, viewport, out):
    manager=page.locator('#p1BuildingManager')
    before=snapshot(page)
    before_growth=growth_ledger(page)
    tier=lambda: page.evaluate("p=>Codeopolis.game.world.buildingLevel(p.x,p.y)",placed)
    # The judged neighborhood job can already have awarded a real Park
    # upgrade. The preview must preserve the actual tier, not assume tier I.
    before_tier=tier()
    house=placed['id']=='house'
    label='Housing capacity' if house else 'Happiness'
    name='Plan a road' if house else 'See park upgrade'
    row=manager.locator('.p1-starter-outcome')
    action=row.get_by_role('button',name=name,exact=True)

    def check_receipt():
        expect(action).to_be_visible(timeout=35000)
        actual=page.evaluate("""({id,x,y})=>{
            const world=Codeopolis.game.world;
            return id==='house' ? world.buildingServiceStatus(x,y).housingCapacity :
              world.buildingEffects(x,y).happiness;
        }""", placed)
        expect(row).to_contain_text(f'This plot · {label}: 0 → {actual}')
        expect(action).to_be_in_viewport()
        assert action.evaluate("""el=>{
          const r=el.getBoundingClientRect();
          return r.height>=44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }"""), 'The optional action must be a real short-screen touch target'
        expect(manager.get_by_role('region',name='Next neighborhood job',exact=True).locator('button')).to_be_in_viewport()

    check_receipt()
    if house or viewport!=(320,390):
        inspect_visible_plot(page, placed, ['neighborhoodJobMarker'], None, 'starter-outcome', wait_for_arrival=True)
    # The new compact Park check exercises the preview on its existing receipt.
    # Its preexisting marker/camera layout is covered on the ordinary widths;
    # here the exact plot and unchanged camera are asserted after the handoff.
    if out:
        page.screenshot(path=str(out.with_name(out.stem+'-outcome.png')))
    if house:
        build = page.locator('#p1BuildFab')
        if viewport[0] <= 899 and viewport[1] <= 550:
            close = manager.get_by_role('button', name='Close', exact=True)
            catalog = page.locator('#p1BuildingCatalog')
            city_pose = """() => {
              const C=Codeopolis, w=C.game.world.world, s=C.phaserCity.game.scene.getScene('CodeopolisCity');
              const c=s.cameras.main;
              return {lot:w.selected, camera:[c.scrollX,c.scrollY,c.zoom], tool:w.tool.mode};
            }"""
            before_catalog=snapshot(page)
            pose=page.evaluate(city_pose)
            assert pose['lot']=={k:placed[k] for k in ('x','y')}, pose
            assert not build.is_visible(), build.evaluate("""b=>{
              const r=b.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              return ['The receipt must not advertise a covered Build',hit?.className,r.toJSON()];
            }""")
            assert page.get_by_role('button',name=re.compile(r'Build$')).count()==0
            def owns_touch(loc):
                return loc.evaluate("""b=>{
                  const r=b.getBoundingClientRect();
                  return r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                }""")
            assert owns_touch(close), 'The 44px receipt Close must own its tap'
            close.tap()
            expect(manager).not_to_be_visible()
            expect(build).to_be_visible()
            assert owns_touch(build), 'Restored 44px Build must own its tap'
            build.tap()
            expect(catalog).to_be_visible()
            expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
            assert page.evaluate(city_pose)==pose, 'Opening the catalog cannot move the original lot or camera'
            after_catalog=snapshot(page)
            for key in ('solved','xp','starterGrants','resources','structures'):
                assert after_catalog[key]==before_catalog[key], (key,before_catalog[key],after_catalog[key])
            catalog.get_by_role('button',name='Close building catalog',exact=True).tap()
            expect(catalog).not_to_be_visible()
            page.get_by_role('button',name='Find my last job',exact=True).tap()
            check_receipt()
            assert page.evaluate(city_pose)['lot']==pose['lot']
            print(f"Housing receipt Build {viewport[0]}x{viewport[1]}: no covered control, real Close then Build, same lot/camera and no reward: OK",flush=True)
        else:
            expect(build).to_be_visible()
        action.press('Enter')
        hud=page.locator('.p1-road-hud')
        done=hud.get_by_role('button',name='Done',exact=True)
        expect(done).to_be_focused()
        assert page.evaluate('()=>Codeopolis.game.world.roadTiles().length')==0, 'Opening planner never paints'
        # Paint an actual adjacent lot through a trusted canvas tap.
        road=page.wait_for_function("""({x,y})=>{
          const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
          const cv=s.game.canvas,r=cv.getBoundingClientRect(),cam=s.cameras.main,scale=s.scale;
          const toWorld=(px,py)=>cam.getWorldPoint(scale.transformX(px+scrollX),scale.transformY(py+scrollY));
          const a=toWorld(r.left,r.top),rt=toWorld(r.right,r.top),dn=toWorld(r.left,r.bottom);
          const ax=rt.x-a.x,ay=rt.y-a.y,bx=dn.x-a.x,by=dn.y-a.y,det=ax*by-bx*ay;
          if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
          for(const t of w.neighbors(x,y)){
            if(w.tile(t.x,t.y)?.buildingId || w.tile(t.x,t.y)?.road)continue;
            const p=s.toWorld(t.x,t.y),dx=p.x-a.x,dy=p.y-a.y;
            const px=Math.round(r.left+(dx*by-dy*bx)/det*r.width),py=Math.round(r.top+(ax*dy-ay*dx)/det*r.height);
            const q=toWorld(px,py),actual=s.fromWorld(q.x,q.y);
            if(actual.x===t.x&&actual.y===t.y&&document.elementFromPoint(px,py)===cv)
              return {...t,px,py};
          }
          return null;
        }""",arg=placed,timeout=6500).json_value()
        map_tap_road(page,road['px'],road['py'],True)
        page.wait_for_function("p=>Codeopolis.game.world.tile(p.x,p.y)?.road",arg=road)
        done.tap()
        expect(hud).not_to_be_visible()
    else:
        camera_state = """() => {
          const cam=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
          return [cam.scrollX,cam.scrollY,cam.zoom].map(n=>Math.round(n*100));
        }"""
        # Failure-only observation: keep the original exact camera assertion,
        # and identify whether a quote action or an asynchronous viewport/scene
        # update actually moved it. The original methods still do all work.
        page.evaluate("""()=>{
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),c=s.cameras.main;
          const host=Codeopolis.phaserCity.host,trace=[],restore=[],listeners=new AbortController();
          const pose=()=>[c.scrollX,c.scrollY,c.zoom].map(n=>Math.round(n*100));
          const snap=(kind,stack)=>{const v=window.visualViewport,r=host.getBoundingClientRect(),cv=s.game.canvas.getBoundingClientRect();
            trace.push({kind,t:Math.round(performance.now()),pose:pose(),viewport:v&&[v.width,v.height,v.offsetLeft,v.offsetTop],
              host:[r.x,r.y,r.width,r.height],canvas:[cv.x,cv.y,cv.width,cv.height],scale:[s.scale.width,s.scale.height,c.width,c.height],
              quote:!!document.querySelector('.p1-park-quote[open]'),focus:document.activeElement?.className,stack});
            if(trace.length>100)trace.shift();};
          for(const [object,name] of [[s,'syncCameraBounds'],[c,'setZoom'],[c,'setScroll'],[c,'centerOn'],[c,'pan']]){
            const fn=object[name];if(typeof fn!=='function')continue;
            const wrapped=function(...args){const before=pose().join(',');const result=fn.apply(this,args);
              if(pose().join(',')!==before)snap(name,new Error().stack?.split(String.fromCharCode(10)).slice(2,7));return result;};
            object[name]=wrapped;restore.push(()=>{if(object[name]===wrapped)object[name]=fn;});
          }
          for(const [target,type] of [[window,'resize'],[window.visualViewport,'resize'],[window.visualViewport,'scroll']])
            target?.addEventListener(type,()=>snap(type),{passive:true,signal:listeners.signal});
          let frame=0,last=pose().join(',');const tick=()=>{const next=pose().join(',');if(next!==last){last=next;snap('frame')}
            frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
          window.__parkCameraTrace=trace;window.__parkCameraMark=snap;
          window.__parkCameraStop=()=>{cancelAnimationFrame(frame);listeners.abort();restore.reverse().forEach(fn=>fn());};
          snap('before quote');
        }""")
        pose=page.evaluate(camera_state)
        exact=page.evaluate("""({x,y})=>{
          const C=Codeopolis,w=C.game.world,fx=w.buildingEffects(x,y),svc=w.buildingServiceStatus(x,y);
          const c=w.multiResourceUpgradeCost(x,y);
          return {cost:c,fee:[c.money+' Coins',...Object.entries(c.resources||{}).map(([id,count])=>
            count+' '+C.ConceptResources.RESOURCE_DEFS[id].name)].join(' · '),
            happiness:fx.happiness, percent:Math.round(svc.efficiency*100), connected:svc.roadConnected,
            placedAt:w.tile(x,y).placedAt, draft:document.querySelector('#challengeTab #editor').value};
        }""",placed)
        action.tap()
        # A cost string in a scrollable sheet can be mounted but below the fold.
        cost=page.locator('.p1-park-quote-cost:visible, #p1PlotDetails .p2-upgrade-cost:visible').first
        expect(cost).to_be_visible()
        drawn=cost.evaluate("""el=>{
          const r=el.getBoundingClientRect();let top=0,bottom=innerHeight;
          for(let parent=el.parentElement;parent;parent=parent.parentElement){
            if(parent.matches('dialog, .p1-manager')||/auto|hidden|scroll|clip/.test(getComputedStyle(parent).overflowY)){
              const b=parent.getBoundingClientRect();top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);
            }
            // An open modal is in the browser's top layer outside its host's clipping.
            if(parent.matches('dialog'))break;
          }
          const hit=document.elementFromPoint(r.x + Math.min(4,r.width/2),r.y+r.height/2);
          return {top:r.top,bottom:r.bottom,clipTop:top,clipBottom:bottom,owns:el.contains(hit)};
        }""")
        assert drawn['top']>=drawn['clipTop'] and drawn['bottom']<=drawn['clipBottom'] and drawn['owns'], drawn
        preview=page.get_by_role('dialog',name='Recovery Park upgrade',exact=True)
        expect(preview).to_be_visible()
        expect(preview).to_contain_text(exact['fee'])
        expect(preview).to_contain_text(f'Now · Level {before_tier}')
        expect(preview).to_contain_text(f'Next · Level {before_tier+1}')
        impact=preview.locator('.p1-park-quote-happiness')
        expect(impact).to_be_in_viewport()
        value=lambda n: f'+{n}' if n>0 else str(n)
        previewed=impact.locator('strong').inner_text()
        assert previewed.startswith(f"Plot Happiness: {value(exact['happiness'])} → "), previewed
        projected=int(previewed.split(' → ')[1])
        expect(impact).to_contain_text(f"{exact['percent']}%")
        if projected==exact['happiness']:
            expect(impact).to_contain_text('No change')
        if out:
            page.screenshot(path=str(out.with_name(out.stem+'-happiness.png')))
        if not exact['connected']:
            expect(preview).to_contain_text('No road connection')
        details_link=preview.get_by_role('button',name='Open upgrade details',exact=True)
        expect(details_link, 'The real Park preview needs a direct path to Details').to_be_visible()
        expect(preview.get_by_role('button')).to_have_count(2)
        def owns_target(control):
            return control.evaluate("""el=>{
              const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44
                &&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }""")
        assert owns_target(details_link), 'Direct Details must own its full-size mobile target'
        back=preview.get_by_role('button',name='Back to your park',exact=True)
        expect(back).to_be_focused()
        assert back.evaluate("""el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44
          &&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""")
        back.tap()
        expect(preview).not_to_be_visible()
        expect(action).to_be_focused()
        expect(manager.get_by_role('region',name='Next neighborhood job',exact=True).locator('button')).to_be_in_viewport()
        action.press('Enter')
        expect(preview).to_be_visible()
        page.keyboard.press('Escape')
        expect(preview).not_to_be_visible()
        expect(action).to_be_focused()
        page.evaluate("()=>window.__parkCameraMark('after Back and Escape')")
        actual_pose=page.evaluate(camera_state)
        assert actual_pose==pose, ('A read-only preview cannot pan or zoom the camera',pose,actual_pose,page.evaluate('()=>window.__parkCameraTrace'))
        assert snapshot(page)['cash']==before['cash'] and tier()==before_tier
        assert page.evaluate("""({x,y})=>[Codeopolis.game.world.tile(x,y).placedAt,
          document.querySelector('#challengeTab #editor').value]""",placed)==[exact['placedAt'],exact['draft']]
        details=manager.locator('.p1-plot-details-toggle')
        expect(details).to_have_attribute('aria-expanded','false')
        # Use ordinary Tab/Enter, not a programmatic purchase or selection.
        action.press('Enter')
        expect(back).to_be_focused()
        page.keyboard.press('Tab')
        expect(details_link).to_be_focused()
        page.keyboard.press('Enter')
        expect(preview).not_to_be_visible()
        expect(details).to_have_attribute('aria-expanded','true')
        upgrade=manager.locator('.p1-upgrade')
        expect(upgrade if upgrade.is_enabled() else manager.locator('.p2-upgrade-cost')).to_be_focused()
        assert snapshot(page)==before and growth_ledger(page)==before_growth
        page.evaluate("()=>window.__parkCameraMark('after direct Details')")
        actual_pose=page.evaluate(camera_state)
        assert actual_pose==pose, ('Direct Details changed camera',pose,actual_pose,page.evaluate('()=>window.__parkCameraTrace'))
        page.evaluate('()=>window.__parkCameraStop()')
        assert page.evaluate("()=>Codeopolis.game.world.world.selected")=={k:placed[k] for k in ('x','y')}
        details.tap()
        expect(details).to_have_attribute('aria-expanded','false')
        if viewport==(390,550):
            # Browsers restore focus synchronously, but dispatch the native
            # close event asynchronously. Reopen in the gap deterministically,
            # then exercise the actual keyboard path in the reopened dialog.
            action.tap()
            expect(preview).to_be_visible()
            close_during_reopen=preview.evaluate("""dialog=>new Promise(resolve=>{
              const manager=document.querySelector('#p1BuildingManager');
              dialog.addEventListener('close',()=>resolve({
                open:dialog.open,focusInside:dialog.contains(document.activeElement)
              }),{once:true});
              dialog.querySelector('.p1-stack-lesson-close').click();
              manager.querySelector('.p1-park-quote-open').click();
            })""")
            assert close_during_reopen=={'open':True,'focusInside':True}, close_during_reopen
            expect(back).to_be_focused()
            page.keyboard.press('Tab')
            expect(details_link).to_be_focused()
            page.keyboard.press('Enter')
            expect(preview).not_to_be_visible()
            expect(details).to_have_attribute('aria-expanded','true')
            assert snapshot(page)==before and growth_ledger(page)==before_growth
            details.tap()
            expect(details).to_have_attribute('aria-expanded','false')
            print('Park rapid quote reopen: queued close cannot steal focus or clear original plot: OK',flush=True)
            # Isolated identity fixture: a quote held across a same-coordinate
            # replacement must not expand details for the replacement.
            action.tap()
            preview.evaluate("""el=>el.addEventListener('close',()=>{
              el.dataset.staleCloseObserved='yes';
            },{once:true})""")
            page.evaluate("p=>{Codeopolis.game.world.tile(p.x,p.y).placedAt=p.placedAt+1}",
                          {**placed,'placedAt':exact['placedAt']})
            try:
                details_link.tap()
                expect(page.locator('.p1-park-quote')).to_have_attribute('data-stale-close-observed','yes')
                expect(details).to_have_attribute('aria-expanded','false')
            finally:
                page.evaluate("p=>{Codeopolis.game.world.tile(p.x,p.y).placedAt=p.placedAt}",
                              {**placed,'placedAt':exact['placedAt']})
            assert snapshot(page)==before and tier()==before_tier
            print('Stale Park quote: same coordinate, changed placement identity, no redirect or debit: OK',flush=True)
        print(f'Park first-tap quote {viewport[0]}x{viewport[1]}: fully drawn, live tier and price, read-only, no camera change, Back/Escape and next job: OK',flush=True)
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
    page.reload(wait_until='domcontentloaded')
    R14.wait_city(page)
    page.get_by_role('button',name='Find my last job',exact=True).tap()
    expect(manager.locator('.p1-manager-title')).to_contain_text('Housing Block' if house else 'Recovery Park')
    if house:
        expect(row).to_contain_text(label)
        expect(action).to_have_count(0)
        assert page.evaluate("p=>Codeopolis.game.world.buildingServiceStatus(p.x,p.y).roadConnected",placed)
    else:
        check_receipt()
        expect(manager.get_by_role('button',name='Details',exact=True)).to_have_attribute('aria-expanded','false')
    assert page.evaluate("()=>Codeopolis.game.world.world.selected")=={k:placed[k] for k in ('x','y')}
    after=snapshot(page)
    assert tier()==before_tier and growth_ledger(page)==before_growth
    for key in ('solved','xp','resources','starterGrants','structures'):
        assert after[key]==before[key], (key,before,after)
    if not house:
        # Reopen on the exact saved lot and confirm the displayed value
        # against the game after an explicit paid action, not the preview helper.
        shortfall=page.evaluate("""cost=>{
          const C=Codeopolis;
          return C.MultiResourceEconomy.missing(C.game.state,cost);
        }""",exact['cost'])
        action.tap()
        shown=preview.locator('.p1-park-quote-happiness strong')
        expect(shown).to_have_text(previewed)
        if shortfall.get('money') or shortfall['resources']:
            expect(preview).to_contain_text('Upgrade not yet affordable')
            back.tap()
            assert snapshot(page)['resources']==after['resources'] and tier()==before_tier
            # Everything through the actual unfunded quote was earned normally.
            # Fund only its exact shortfall in this isolated test city to
            # exercise a genuine paid Level III purchase without a third job.
            page.evaluate("""({money=0,resources})=>{
              const C=Codeopolis,s=C.game.state,balances=C.ConceptResources.ensure(s).balances;
              s.money+=money;
              for(const [id,n] of Object.entries(resources)) balances[id]+=n;
            }""",shortfall)
            print(f'Park paid-route wallet fixture added only quoted shortfall: {shortfall}',flush=True)
            # Unlike earning supplies in-game, directly funding a test wallet
            # does not emit an event that refreshes the cached inspector.
            # Reopen through the real City controls before checking Details.
            manager.get_by_role('button',name='Close',exact=True).tap()
            expect(manager).not_to_be_visible()
            page.get_by_role('button',name='Find my last job',exact=True).tap()
            check_receipt()
            assert page.evaluate("()=>Codeopolis.game.world.world.selected")=={k:placed[k] for k in ('x','y')}
            assert tier()==before_tier
            action.tap()
        expect(preview).to_contain_text('No purchase yet.')
        funded=shown.inner_text()
        current_happiness=page.evaluate("p=>Codeopolis.game.world.buildingEffects(p.x,p.y).happiness",placed)
        assert funded.startswith(f"Plot Happiness: {value(current_happiness)} → "), funded
        projected=int(funded.split(' → ')[1])
        before_open=snapshot(page)
        if viewport==(320,390):
            # Model a longer remembered job label (e.g. at larger type) rather
            # than relying on browser/font timing to reproduce receipt crowding.
            manager.locator('.p1-manager-job-history li').first.evaluate(
                "node=>node.append(' · Longer completed job name and original plot notes'.repeat(5))")
        details_link.tap()
        expect(preview).not_to_be_visible()
        expect(manager.locator('.p1-plot-details-toggle')).to_have_attribute('aria-expanded','true')
        before_buy=snapshot(page)
        assert before_buy==before_open and tier()==before_tier
        assert page.evaluate("()=>Codeopolis.game.world.world.selected")=={k:placed[k] for k in ('x','y')}
        page.evaluate("""()=>{
          window.__parkQuoteSpend=[];
          Codeopolis.events.on('economy:spent',e=>{
            if(e.source?.startsWith('upgrade:park:'))window.__parkQuoteSpend.push(e.cost);
          });
        }""")
        upgrade=manager.locator('.p1-upgrade')
        expect(upgrade).to_be_enabled()
        expect(upgrade).to_be_focused()
        assert owns_target(upgrade), ('The distinct purchase controls must remain tappable',
            upgrade.evaluate("""button=>{
              const r=button.getBoundingClientRect(),d=document.querySelector('#p1PlotDetails'),m=d.closest('.p1-manager');
              return {button:r.toJSON(),details:d.getBoundingClientRect().toJSON(),manager:m.getBoundingClientRect().toJSON(),
                hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.className};
            }"""))
        upgrade.tap()
        page.wait_for_function("(p)=>Codeopolis.game.world.buildingLevel(p.x,p.y)===p.level",
                               arg={**placed,'level':before_tier+1})
        actual=page.evaluate("p=>Codeopolis.game.world.buildingEffects(p.x,p.y).happiness",placed)
        assert actual==projected, (projected,actual)
        after_buy=snapshot(page)
        assert page.evaluate('()=>window.__parkQuoteSpend')==[exact['cost']]
        for resource, fee in exact['cost']['resources'].items():
            assert before_buy['resources'][resource]-after_buy['resources'][resource]==fee, (before_buy,after_buy,fee)
        assert after_buy['solved']==before_buy['solved'] and after_buy['xp']==before_buy['xp']
        assert before_buy['cash']-after_buy['cash']==exact['cost']['money']
        page.reload(wait_until='domcontentloaded')
        R14.wait_city(page)
        expect(page.get_by_role('button',name='Find my last job',exact=True)).to_be_visible()
        page.get_by_role('button',name='Find my last job',exact=True).tap()
        assert page.evaluate("()=>Codeopolis.game.world.world.selected")=={k:placed[k] for k in ('x','y')}
        assert tier()==before_tier+1
        assert snapshot(page)['resources']==after_buy['resources']
        assert page.evaluate("p=>Codeopolis.game.world.tile(p.x,p.y).placedAt",placed)==exact['placedAt']
        print(f"Park direct upgrade Details {viewport[0]}x{viewport[1]}: exact original lot, keyboard and touch, {current_happiness} → {projected}, no debit on open, one paid upgrade and tier survives reload: OK",flush=True)
    print(f"Starter next move {placed['id']} {viewport[0]}x{viewport[1]}: real receipt, contribution, distinct optional action, no extra payout and exact reload: OK",flush=True)


def assert_contextual_undo(page, label, compact, *, previous=None, unavailable_reason="Nothing to undo"):
    button=page.locator('#p1UndoFab')
    expect(button).to_be_visible()
    expect(button.locator('.p1-undo-title')).to_have_text('↩ Undo')
    expect(button.locator('.p1-undo-action')).to_have_text(compact)
    if label is None:
        expect(button).to_be_disabled()
        expect(button).to_have_attribute('aria-label','Undo unavailable: '+unavailable_reason)
        expect(button).to_have_attribute('title',unavailable_reason)
    else:
        expect(button).to_be_enabled()
        expect(button).to_have_attribute('aria-label','Undo '+label)
        expect(button).to_have_attribute('title','Undo '+label)
    proof=button.evaluate("""b=>{
      const r=b.getBoundingClientRect(),a=b.querySelector('.p1-undo-action'), ar=a.getBoundingClientRect();
      const dock=b.closest('.hud-dock'),dr=dock?.getBoundingClientRect();
      return {rect:[r.x,r.y,r.width,r.height],size:Math.min(r.width,r.height),
        compactVisible:ar.width>0&&ar.height>0&&a.scrollWidth<=a.clientWidth+1&&getComputedStyle(a).visibility==='visible',
        owned:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)))),
        insideDock:!dr||r.left>=dr.left&&r.right<=dr.right&&r.top>=dr.top&&r.bottom<=dr.bottom};}
    """)
    assert proof['size']>=44 and proof['compactVisible'] and proof['owned'] and proof['insideDock'],proof
    if previous is not None:
        assert proof['rect']==previous,('Undo label changed the dock position/size',previous,proof)
    return proof['rect']


def check_venue_geometry(page,plot,out=None,phase='paid'):
    # Use actual Phaser world-space bounds and the original purchased plot,
    # after all atlas/renderer wrappers have drawn. No state is manufactured.
    proof=page.wait_for_function("""p=>{
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),layer=s.systemVenueLayer,cam=s.cameras.main,
        canvas=s.game.canvas,r=canvas.getBoundingClientRect();
      if(!layer?.active||!layer.visible||!s.children.exists(layer)||s.systemVenueAnchors?.size!==5||cam.panEffect?.isRunning)return null;
      const b=s.buildingRefs.get(p.x+','+p.y)?.image?.getBounds();if(!b)return null;
      const current=s.systemVenueScale,expected=C.ExistingSystemWorldVenues.scaleFor(s);
      if(current!==expected)return null;
      const boxes=[...s.systemVenueAnchors.values()].map(a=>{const point=s.toWorld(a.x,a.y),t=w.tile(a.x,a.y),rect=a.label.getBounds();
        return {id:a.id,x:a.x,y:a.y,exact:a.label.x===point.x&&a.label.y===point.y,empty:!t?.road&&!t?.buildingId&&!t?.occupiedBy,
          inside:w.inside(a.x,a.y),outside:a.outside,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},font:parseFloat(a.label.style.fontSize)*cam.zoom*a.label.scaleX*r.width/cam.width,
          alpha:a.label.alpha,tween:s.tweens.isTweening(a.label),interactive:!!a.label.input};});
      const other=[...s.buildingRefs.values()].map(ref=>ref.image?.getBounds?.()).filter(Boolean).map(v=>({x:v.x,y:v.y,width:v.width,height:v.height}));
      for(const road of w.roadTiles()){const point=s.toWorld(road.x,road.y);other.push({x:point.x-34,y:point.y-36,width:82,height:54})}
      return {boxes,other,ownArt:{x:b.x,y:b.y,width:b.width,height:b.height},motion:C.CityPayoff.reducedMotion(),
        placed:w.placedBuildings().map(t=>({id:t.id,x:t.x,y:t.y,placedAt:t.tile.placedAt})),wallet:C.ConceptResources.balances(C.game.state),
        solves:C.game.state.codingRewards?.solves,cam:[cam.scrollX,cam.scrollY,cam.zoom]};}""",arg=plot,timeout=10000).json_value()
    assert len(proof['boxes'])==5,proof
    overlap=lambda a,b:a['x']+a['width']>b['x'] and b['x']+b['width']>a['x'] and a['y']+a['height']>b['y'] and b['y']+b['height']>a['y']
    for i,item in enumerate(proof['boxes']):
        assert item['exact'] and item['empty'] and item['inside']!=item['outside'] and not item['interactive'] and not item['tween'] and item['alpha']==1,proof
        assert 11<=item['font']<=15,proof
        assert not any(overlap(item['rect'],other) for other in proof['other']),proof
        assert not any(overlap(item['rect'],other['rect']) for other in proof['boxes'][i+1:]),proof
    # Verify geometry/readability did not change the paid plot, rewards,
    # wallet or camera. Existing trusted City buttons and road flows remain.
    after=page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;return {
      placed:w.placedBuildings().map(t=>({id:t.id,x:t.x,y:t.y,placedAt:t.tile.placedAt})),wallet:C.ConceptResources.balances(C.game.state),
      solves:C.game.state.codingRewards?.solves,cam:[cam.scrollX,cam.scrollY,cam.zoom]};}""")
    assert after=={k:proof[k] for k in after},(proof,after)
    if out:page.screenshot(path=str(out.with_name(f'{out.stem}-venue-geometry-{phase}.png')))
    print(f'Actual {page.viewport_size} {phase} venue geometry: five readable noninteractive nonoverlapping ISO signs outside real paid art/roads, no wallet/plot/camera changes; Comfort={proof["motion"]}',proof,flush=True)

def reveal_street_activity(page,line):
    # Real native scroll of the selected Details pane. We never force
    # visibility, touch through a blocker, or programmatically scroll the
    # map. Preserve full-text fit and show exactly which surface owns it.
    def geometry():
        return line.evaluate("""el=>{const r=el.getBoundingClientRect(),pane=el.closest('.p1-plot-details'),p=pane.getBoundingClientRect();
          const full=r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1,
            center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),own=el.contains(center);
          const direction=r.bottom>p.bottom+1?-1:1;
          let drag=null;
          for(const f of [.68,.5,.34])for(const x of [p.left+p.width*.5,p.left+p.width*.25,p.left+p.width*.75]){
            const a={x:Math.round(x),y:Math.round(p.top+p.height*(direction<0?.84:.16))},
              b={x:a.x,y:Math.round(a.y+direction*p.height*f)};
            if(Math.abs(a.y-b.y)<24)continue;
            if([0,.25,.5,.75,1].every(t=>pane.contains(document.elementFromPoint(a.x,a.y+(b.y-a.y)*t)))){drag=[a,b];break}
          }
          return {line:r.toJSON(),pane:p.toJSON(),full,own,owner:center?.className||center?.tagName,scroll:pane.scrollTop,
            client:pane.clientHeight,total:pane.scrollHeight,drag,details:el.closest('#p1BuildingManager').className};}""")
    readings=[]
    device=page.context.new_cdp_session(page)
    try:
        for _ in range(8):
            g=geometry();readings.append(g)
            if g['full'] and g['own']:
                # Let genuine inertial scrolling settle before using the
                # exact final hit. A transient full line is not evidence.
                page.evaluate('()=>{window.__streetScrollStable={key:null,count:0}}')
                page.wait_for_function("""()=>{const el=document.querySelector('#p1BuildingManager:not(.hidden) [data-street-activity]'),pane=el?.closest('.p1-plot-details');
                  if(!el||!pane)return false;const r=el.getBoundingClientRect(),f=window.__streetScrollStable,key=JSON.stringify([r.x,r.y,r.width,r.height,pane.scrollTop,pane.clientHeight]);
                  f.count=f.key===key?f.count+1:0;f.key=key;return f.count>=6}""",timeout=4000)
                settled=geometry();readings.append(settled)
                if not settled['full'] or not settled['own']:continue
                assert settled['client']>=44,readings
                print('Actual native Housing Details scroll geometry:',page.viewport_size,readings,flush=True)
                return settled
            assert g['client']>=44 and g['client']>=g['line']['height'] and g['drag'],('Housing Details has no readable/owned native scroll region',readings)
            a,b=g['drag'];device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[a]})
            for f in [.25,.5,.75,1]:
                device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':a['x'],'y':round(a['y']+(b['y']-a['y'])*f)}]})
                page.evaluate('()=>new Promise(done=>requestAnimationFrame(done))')
            device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
        raise AssertionError(('Actual native scroll never exposed full Housing status',readings,geometry()))
    finally:device.detach()

def check_road_planner(page, plot, out, reduced):
    fab = page.locator('#p1RoadFab')
    hud = page.locator('.p1-road-hud')
    more = page.locator('.hud-dock-more')
    done = hud.get_by_role('button', name='Done', exact=True)
    undo = page.locator('#p1UndoFab')
    inspect = """() => {
      const hud=document.querySelector('.p1-road-hud'), b=hud.querySelector('button');
      const dock=document.querySelector('.hud-dock'), host=document.querySelector('#phaserCityHost');
      const r=b.getBoundingClientRect(), h=hud.getBoundingClientRect();
      const d=dock?.getBoundingClientRect(), a=host.getBoundingClientRect();
      const x=r.left+r.width/2, y=r.top+r.height/2;
      const hit=document.elementFromPoint(x,y);
      return {x,y,height:r.height,owns:b.contains(hit),target:hit?.textContent.trim().slice(0,90),
        clear:!d?.height || h.bottom <= d.top,
        inFrame:h.top>=Math.max(0,a.top)-1 && h.bottom<=Math.min(innerHeight,a.bottom)+1,
        expanded:dock?.classList.contains('hud-dock-open')||false};
    }"""
    road_state = """() => {
      const C=Codeopolis,w=C.game.world;
      return {roads:w.roadTiles().map(t=>[t.x,t.y]),structures:w.placedBuildings().map(t=>[t.id,t.x,t.y]),
        solved:[...C.game.state.solved], resources:C.ConceptResources.balances(C.game.state),
        edits:w.ensureEditState().undo.length};
    }"""
    expect(hud).not_to_be_visible()
    # Short landscape can open the earned plot inspector after the first build.
    # Dismiss it through its own control before trying another City tool.
    inspector = page.locator('#p1BuildingManager')
    close_plot = inspector.get_by_role('button', name='Close', exact=True)
    if close_plot.is_visible():
        close_plot.tap()
        expect(inspector).not_to_be_visible()
    expect(fab).to_be_visible()
    expect(more).to_have_attribute('aria-expanded','false')
    baseline = page.evaluate(road_state)
    assert baseline['structures']==[[plot['id'],plot['x'],plot['y']]] and not baseline['roads'],baseline
    receipt=page.locator(f'.r4-start-panel[data-starter-building="{plot["id"]}"]')
    connect=receipt.get_by_role('button',name='Connect your house',exact=True)
    job=receipt.get_by_role('button',name='Start next coding job',exact=True)
    get_camera="""() => {
      const c=Codeopolis.phaserCity.roads.scene.cameras.main;
      return [c.scrollX,c.scrollY,c.zoom];
    }"""
    # Inspect actual preexisting static renderer layer, not just model mask.
    # The only temporary diagnostic change is visibility of one overlay.
    phone_art=page.viewport_size in ({'width':320,'height':390},{'width':390,'height':500})
    surface_at="""p=>{
      const C=Codeopolis,s=C.phaserCity.roads.scene,w=C.game.world;
      const g=(s.__r10AgeObjects||[]).find(g=>g.active&&g.name==='age-road-surface'&&g.roadTopology?.x===p.x&&g.roadTopology?.y===p.y);
      if(!g)return null;
      const mask=[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]].reduce((m,[bit,dx,dy])=>m|(w.tile(p.x+dx,p.y+dy)?.road?bit:0),0);
      const z=s.toWorld(p.x,p.y),key='road-'+mask,base=s.terrainSprites.find(t=>t.x===z.x&&t.y===z.y&&(t.frame?.name===key||t.texture?.key===key));
      return {topology:g.roadTopology,mask,base:!!base,static:!g.input&&!s.tweens.isTweening(g),commands:g.commandBuffer.length,visible:g.visible};
    }"""
    def street_surface(p,kind,mask=None):
        page.wait_for_function('('+surface_at+')',arg=p,timeout=10000)
        surface=page.evaluate(surface_at,p)
        assert surface['topology']=={'x':p['x'],'y':p['y'],'mask':surface['mask'],'kind':kind},surface
        assert surface['base'] and surface['static'] and surface['commands']>0 and surface['visible'],surface
        if mask is not None:assert surface['mask']==mask,surface
        return surface
    def street_pixels(p,kind):
        surface=street_surface(p,kind)
        pixels=page.evaluate("""async p=>{
          const s=Codeopolis.phaserCity.roads.scene,cam=s.cameras.main,canvas=s.game.canvas,context=canvas.getContext('2d');
          if(!context)throw Error('Expected actual phone Canvas street surface');
          const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const current=()=>s.__r10AgeObjects.find(g=>g.active&&g.name==='age-road-surface'&&g.roadTopology?.x===p.x&&g.roadTopology?.y===p.y);
          for(let pass=0;pass<4;pass++){
            await frame();const g=current();if(!g?.visible||!cam.renderList.includes(g))continue;
            const z=s.toWorld(p.x,p.y),v=cam.worldView,x=Math.max(0,Math.floor((z.x-19-v.x)*canvas.width/v.width)),y=Math.max(0,Math.floor((z.y-12-v.y)*canvas.height/v.height)),
              right=Math.min(canvas.width,Math.ceil((z.x+19-v.x)*canvas.width/v.width)),bottom=Math.min(canvas.height,Math.ceil((z.y+12-v.y)*canvas.height/v.height)),w=right-x,h=bottom-y;
            if(w<=0||h<=0)throw Error('No sampleable committed road');
            const sample=()=>context.getImageData(x,y,w,h).data,shown=sample();let hidden,hiddenSubmitted;
            try{g.setVisible(false);await frame();hidden=sample();hiddenSubmitted=cam.renderList.includes(g)}
            finally{if(g.active)g.setVisible(true)}
            await frame();if(current()!==g||!g.active)continue;
            const restored=sample();let changed=0;
            for(let i=0;i<shown.length;i+=4){let diff=0,rest=0;
              for(let j=0;j<3;j++){diff+=Math.abs(shown[i+j]-hidden[i+j]);rest+=Math.abs(shown[i+j]-restored[i+j])}
              if(diff>12&&rest<4)changed++;
            }
            return {changed,rect:[x,y,w,h],hiddenSubmitted,renderedAgain:cam.renderList.includes(g),visible:g.visible,static:!g.input&&!s.tweens.isTweening(g),same:current()===g};
          }
          return {invalidated:true};
        }""",p)
        assert pixels.get('changed',0)>=2 and not pixels['hiddenSubmitted'] and pixels['renderedAgain'] and pixels['visible'] and pixels['static'] and pixels['same'],(surface,pixels)
        print('Actual committed street accent Canvas pixels:',page.viewport_size,surface,pixels,flush=True)
    def street_gone(p):
        page.wait_for_function("""p=>{const s=Codeopolis.phaserCity.roads.scene;
          return !(s.__r10AgeObjects||[]).some(g=>g.active&&g.roadTopology?.x===p.x&&g.roadTopology?.y===p.y)}""",arg=p,timeout=10000)
    if plot['id']=='house':
        expect(connect).to_be_visible(timeout=4000)
        expect(job).to_be_visible()
        # A new paid map receipt may be created before the mobile surface has
        # settled. It must not be interactive while its resource strip is offscreen.
        if page.viewport_size['width']<900:
            assert receipt.evaluate('''el=>{
              const box=el.getBoundingClientRect(),strip=document.querySelector('#p2ResourceHud')?.getBoundingClientRect(),map=document.querySelector('#phaserCityHost')?.getBoundingClientRect();
              return document.querySelector('#phaserCityHost').scrollTop===0&&document.querySelector('#phaserCityHost').scrollLeft===0&&!!strip?.height&&!!map?.height&&strip.top>=Math.max(0,map.top)-1&&strip.bottom<=Math.min(innerHeight,map.bottom)+1&&box.top>=Math.max(0,map.top);
            }'''),'An interactive first-house receipt must be anchored to the visible City'
        box=connect.bounding_box()
        assert box and box['height']>=44
        assert page.evaluate("(b)=>document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')?.textContent==='Connect your house'",box)
        camera_before=page.evaluate(get_camera)
        if page.viewport_size=={'width':740,'height':390}:
            connect.focus()
            page.keyboard.press('Enter')
            expect(done).to_be_focused()
        else:
            page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(hud).to_be_visible()
        assert page.evaluate(get_camera)==camera_before and page.evaluate(road_state)==baseline
    else:
        expect(connect).not_to_be_visible()
        fab.tap()
    expect(hud).to_be_visible()
    if page.viewport_size['width']<900:
        expect(page.locator('#p2ResourceHud .p2-compact-open')).not_to_be_visible()
    if plot['id']=='park':
        expect(hud).to_be_visible()
        expect(hud.get_by_role('button',name='Show my house',exact=True)).not_to_be_visible()
        expect(hud.get_by_text('Housing Block connected',exact=True)).not_to_be_visible()
        expect(page.locator('.p1-first-road-guide')).not_to_be_visible()
        assert page.evaluate(road_state)==baseline
        # Ordinary Roads has no special first-house guide. Use the real paid
        # Park and paint a native exact two-cell stroke into its road access.
        plan=page.wait_for_function("""p=>{
          const C=Codeopolis,w=C.game.world,s=C.phaserCity.roads.scene,canvas=s.game.canvas,
            r=canvas.getBoundingClientRect(),cam=s.cameras.main,scale=s.scale;
          const map=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
          const a=map(r.left,r.top),b=map(r.right,r.top),c=map(r.left,r.bottom);
          const ax=b.x-a.x,ay=b.y-a.y,bx=c.x-a.x,by=c.y-a.y,det=ax*by-bx*ay;
          if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
          const fp=w.footprintCellsAt(p.x,p.y)?.cells||[p],near=new Set(fp.flatMap(q=>w.neighbors(q.x,q.y)).map(q=>q.x+','+q.y));
          const point=(x,y,blocked=false)=>{
            const t=w.tile(x,y);if(!w.inside(x,y)||t?.road)return null;
            const can=w.canSetRoad(x,y,true);
            if(blocked?can.ok:!can.ok)return null;
            const v=s.toWorld(x,y),dx=v.x-a.x,dy=v.y-a.y,px=Math.round(r.left+(dx*by-dy*bx)/det*r.width),py=Math.round(r.top+(ax*dy-ay*dx)/det*r.height);
            if(document.elementFromPoint(px,py)!==canvas)return null;
            const mapped=map(px,py),tile=s.fromWorld(mapped.x,mapped.y);
            return tile.x===x&&tile.y===y?{x,y,px,py}:null;
          };
          let connect=null,away=null;
          for(const cell of fp)for(const n of w.neighbors(cell.x,cell.y)){
            const edge=point(n.x,n.y);if(!edge)continue;
            for(const q of w.neighbors(n.x,n.y)){
              const far=point(q.x,q.y);
              if(far&&!near.has(q.x+','+q.y)&&Math.hypot(edge.px-far.px,edge.py-far.py)>10){connect=[far,edge];break}
            }
            if(connect)break;
          }
          for(let y=0;y<w.world.height&&!away;y++)for(let x=0;x<w.world.width&&!away;x++){
            const first=point(x,y);if(!first||near.has(x+','+y))continue;
            for(const q of w.neighbors(x,y)){
              const second=point(q.x,q.y);
              if(second&&!near.has(q.x+','+q.y)&&Math.hypot(first.px-second.px,first.py-second.py)>10){away=[first,second];break}
            }
          }
          const alternate=connect&&[...near].map(k=>point(...k.split(',').map(Number)))
            .find(q=>q&&(q.x!==connect[1].x||q.y!==connect[1].y));
          let blocked=null;
          for(const b of w.placedBuildings())for(const cell of w.footprintCellsAt(b.x,b.y)?.cells||[b]){
            const obstacle=point(cell.x,cell.y,true);if(!obstacle)continue;
            for(const n of w.neighbors(cell.x,cell.y)){
              const from=point(n.x,n.y);
              if(from&&Math.hypot(from.px-obstacle.px,from.py-obstacle.py)>10){blocked=[from,obstacle];break}
            }
            if(blocked)break;
          }
          return connect&&away&&alternate&&blocked?{connect,away,alternate,blocked}:null;
        }""",arg=plot,timeout=12000).json_value()
        model=lambda: page.evaluate("""p=>{const C=Codeopolis,w=C.game.world,t=w.tile(p.x,p.y),i=w.infrastructureStatus(p.x,p.y);
          return {placedAt:t.placedAt,road:i.roadConnected,power:i.powerConnected,solves:C.game.state.codingRewards.solves,
            history:C.game.state.codingRewards.history,resources:C.ConceptResources.balances(C.game.state)};}""",plot)
        old=model();assert not old['road'] and not old['power'],old
        comfort=page.evaluate("""()=>({os:matchMedia('(prefers-reduced-motion: reduce)').matches,
          saved:Codeopolis.game.state.quality.reducedMotion,
          persisted:JSON.parse(localStorage.getItem('codeopolis-save')||'{}').quality?.reducedMotion,
          effective:Codeopolis.CityPayoff.reducedMotion()})""")
        assert comfort['effective']==reduced,comfort
        if reduced and not comfort['os']:
            assert comfort['saved'] is True and comfort['persisted'] is True,comfort
        print('Road planner actual motion preference at paid plot:',comfort,flush=True)
        camera_before=page.evaluate(get_camera)
        status=hud.get_by_role('status')
        owned=lambda b: b.evaluate("""b=>{const r=b.getBoundingClientRect();return {size:Math.min(r.width,r.height),owned:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))};}""")
        device=page.context.new_cdp_session(page)
        frame="() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))"
        page.evaluate("""()=>{const C=Codeopolis,canvas=C.phaserCity.game.canvas;
          window.roadOutcomeProbe={strokes:[],touch:[],cues:[]};
          const s=C.phaserCity.roads.scene,show=s.showRoadConnections;
          s.showRoadConnections=function(lots){
            const result=show.call(this,lots);
            for(const lot of lots){
              const c=this.connectionCues.get('road:'+lot.x+','+lot.y);
              if(c)window.roadOutcomeProbe.cues.push({lot,alpha:c.label?.alpha,
                reduced:C.CityPayoff.reducedMotion(),tween:this.tweens.isTweening(c.label)});
            }
            return result;
          };
          C.events.on('road:stroke',e=>window.roadOutcomeProbe.strokes.push({count:e.changed,value:e.value}));
          for(const kind of ['pointerdown','pointerup','pointercancel'])canvas.addEventListener(kind,e=>window.roadOutcomeProbe.touch.push({kind,trusted:e.isTrusted}),true);
        }""")
        cue_snapshot=lambda:page.evaluate("""p=>{const C=Codeopolis,r=C.phaserCity.roads,s=r.scene,key='road:'+p.x+','+p.y,c=s.connectionCues.get(key);
          return {outcome:r.roadOutcome?.lots||null,cue:c?{lot:c.lot,text:c.label?.text,alpha:c.label?.alpha,animate:!!c.animate,tween:s.tweens.isTweening(c.label)}:null};}""",plot)
        preview_boundary="""()=>{const C=Codeopolis,w=C.game.world,s=C.game.state,e=w.ensureEditState();
          const save=JSON.parse(localStorage.getItem('codeopolis-save')||'{}');
          return {roads:w.roadTiles(),savedRoads:Object.entries(save.world?.tiles||{}).filter(([,t])=>t.road).map(([k])=>k).sort(),
            selected:w.world.selected,tx:e.tx,undo:e.undo.length,roadsBuilt:w.world.stats.roadsBuilt,
            solves:s.codingRewards.solves,resources:C.ConceptResources.balances(s)};}"""
        preview_copy=hud.locator('.p1-road-preview-copy')
        outcome_node=hud.locator('.p1-road-edge[role="status"]')
        expect(outcome_node).to_have_count(1)
        expect(status).to_have_count(1)
        retained_status=outcome_node.element_handle()
        preview_pan=hud.get_by_role('button',name='Pan map',exact=True)
        def stroke(points, *, cancel=False, blocked=False):
            dry=page.evaluate(preview_boundary)
            for i,point in enumerate(points):
                device.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove',
                    'touchPoints':[{'x':point['px'],'y':point['py']}]})
                page.evaluate(frame)
                assert page.evaluate(preview_boundary)==dry,'Pressed native road preview must not write roads, save, selection, Undo, transaction or reward'
            # The old committed outcome node is deliberately hidden from
            # the accessibility tree during the visible dry preview; prove
            # it is still the SAME attached, blank node, not a torn-down HUD.
            expect(hud).to_be_visible()
            expect(outcome_node).to_have_count(1)
            assert retained_status.evaluate("e=>e.isConnected&&e===document.querySelector('.p1-road-edge[role=status]')")
            expect(outcome_node).to_have_text('')
            expect(outcome_node).to_be_hidden()
            assert outcome_node.evaluate("e=>e.parentElement.classList.contains('has-preview')&&getComputedStyle(e).visibility==='hidden'")
            expect(status).to_have_count(0)
            assert page.evaluate("()=>Codeopolis.phaserCity.roads.painting()"),'Held preview must retain active road planner'
            assert cue_snapshot()=={'outcome':None,'cue':None},'preview stroke must not announce'
            expect(preview_copy).to_have_count(1)
            expect(preview_copy).to_be_visible()
            expect(preview_copy).to_have_attribute('aria-hidden','false')
            current=page.evaluate("""()=>{const r=Codeopolis.phaserCity.roads,g=r.roadPreview;
              return {cells:[...r.stroke.cells.values()],active:g.active&&r.scene.children.exists(g),
                alpha:g.alpha,tween:r.scene.tweens.isTweening(g),interactive:!!g.input,commands:g.commandBuffer.length};}""")
            assert current['active'] and current['alpha']==1 and not current['tween'] and not current['interactive'] and current['commands']>0,current
            assert [(c['x'],c['y']) for c in current['cells']]==[(pt['x'],pt['y']) for pt in points],current
            if blocked:
                assert [c['kind'] for c in current['cells']]==['add','blocked'],current
                expect(preview_copy).to_have_text('Add 1 · Blocked 1')
                expect(preview_copy).to_have_attribute('title',re.compile('A building occupies this tile.*No road changes yet'))
                if out:page.screenshot(path=str(out.with_name(f'{out.stem}-blocked-road-preview.png')))
            else:
                assert all(c['kind'] in ('add','erase') for c in current['cells']),current
                expect(preview_copy).to_have_text(('Add ' if current['cells'][0]['kind']=='add' else 'Erase ')+str(len(points)))
            for b in (done,undo,preview_pan):
                expect(b).to_have_count(1)
                hit=owned(b);assert hit['owned'] and hit['size']>=44,hit
            device.send('Input.dispatchTouchEvent',{'type':'touchCancel' if cancel else 'touchEnd','touchPoints':[]})
            page.evaluate(frame)
            if not cancel:
                assert page.evaluate(preview_boundary)==dry,'Released selection is still dry until Build roads'
                confirm_road(page)
            expect(hud).to_be_visible()
            expect(preview_copy).to_have_text('')
            expect(preview_copy).to_have_attribute('aria-hidden','true')
            expect(preview_copy).to_be_hidden()
            expect(outcome_node).to_have_count(1)
            expect(status).to_have_count(1)
            assert outcome_node.evaluate("e=>!e.parentElement.classList.contains('has-preview')&&getComputedStyle(e).visibility==='visible'")
            assert retained_status.evaluate("e=>e.isConnected&&e===document.querySelector('.p1-road-edge[role=status]')")
            assert page.evaluate("()=>{const r=Codeopolis.phaserCity.roads;return r.painting()&&!r.roadPreview&&!r.stroke&&!r.down}"), 'Planner must remain active but retire preview graphics and pointer state'
            for b in (done,undo,preview_pan):
                expect(b).to_have_count(1)
                hit=owned(b);assert hit['owned'] and hit['size']>=44,hit
            if cancel:
                expect(status).to_have_text('')
                assert page.evaluate(preview_boundary)==dry,'Cancelled held preview must not change model, save, Undo, selection, transaction or reward'
        # The existing paid placement is the prior committed edit.
        undo_rect=assert_contextual_undo(page,'Place Recovery Park','Place Park')
        # Actual occupied footprint blocks the proposed cell before any write.
        stroke(plan['blocked'],cancel=True,blocked=True)
        assert page.evaluate(road_state)==baseline
        assert_contextual_undo(page,'Place Recovery Park','Place Park',previous=undo_rect)
        # Disconnected commit and explicit cancelled connection never qualify.
        stroke(plan['away'])
        assert_contextual_undo(page,'Paint road stroke','Paint roads',previous=undo_rect)
        expect(status).to_have_text('')
        assert cue_snapshot()=={'outcome':None,'cue':None} and not model()['road']
        assert owned(undo)['owned'] and owned(undo)['size']>=44
        undo.tap();assert page.evaluate(road_state)==baseline
        assert_contextual_undo(page,'Place Recovery Park','Place Park',previous=undo_rect)
        stroke(plan['connect'],cancel=True)
        assert_contextual_undo(page,'Place Recovery Park','Place Park',previous=undo_rect)
        expect(status).to_have_text('')
        assert cue_snapshot()=={'outcome':None,'cue':None} and page.evaluate(road_state)==baseline
        stroke(plan['connect'])
        assert_contextual_undo(page,'Paint road stroke','Paint roads',previous=undo_rect)
        expect(status).to_have_text('Road access: Recovery Park')
        expect(status).to_have_attribute('aria-label','Road access: Recovery Park. Power and other services are separate.')
        proof=cue_snapshot()
        assert proof['outcome']==[{'x':plot['x'],'y':plot['y'],'id':'park','placedAt':old['placedAt']}],proof
        assert proof['cue']['lot']==proof['outcome'][0] and proof['cue']['text']=='Road connected',proof
        born=page.evaluate('()=>window.roadOutcomeProbe.cues')
        assert len(born)==1 and born[0]['lot']==proof['outcome'][0] and born[0]['reduced']==reduced,born
        if reduced:
            assert born[0]['alpha']==1 and not born[0]['tween'],born
            assert proof['cue']['alpha']==1 and not proof['cue']['animate'] and not proof['cue']['tween'],proof
        else:
            assert born[0]['alpha']<1,born
        print('Road access cue actual initial presentation:',born,flush=True)
        new=model();assert new=={**old,'road':True},new
        wanted={(p['x'],p['y']) for p in plan['connect']}
        assert {tuple(p) for p in page.evaluate(road_state)['roads']}==wanted
        assert page.evaluate(get_camera)==camera_before
        if phone_art:
            edge,far=plan['connect'][1],plan['connect'][0]
            expected=1 if edge['x']==far['x'] and edge['y']==far['y']-1 else 2 if edge['x']==far['x']+1 else 4 if edge['y']==far['y']+1 else 8
            street_surface(far,'endpoint',expected)
            street_surface(edge,'endpoint',((expected<<2)|(expected>>2))&15)
            street_pixels(far,'endpoint')
            assert page.evaluate(get_camera)==camera_before and model()==new
        for b in (done,undo):
            hit=owned(b);assert hit['owned'] and hit['size']>=44,hit
        if out:page.screenshot(path=str(out.with_name(f'{out.stem}-named-road.png')))
        def loss():
            expect(status).to_have_text('Road access lost: Recovery Park')
            expect(status).to_have_attribute('aria-label','Road access lost: Recovery Park. Power and other services are separate.')
            result=cue_snapshot()
            assert result=={'outcome':proof['outcome'],'cue':None},result
            assert status.evaluate("el=>el.parentElement.classList.contains('has-loss') && getComputedStyle(el).color==='rgb(255, 223, 167)'")
            assert model()==old and page.evaluate(get_camera)==camera_before
            for b in (done,undo):
                hit=owned(b);assert hit['owned'] and hit['size']>=44,hit
        def tap_road(pt):
            assert page.evaluate("p=>document.elementFromPoint(p.px,p.py)===Codeopolis.phaserCity.game.canvas",pt),pt
            map_tap_road(page,pt['px'],pt['py'])
            page.evaluate(frame)
        undo.tap()
        loss()
        if phone_art:
            street_gone(plan['connect'][0]);street_gone(plan['connect'][1])
        assert_contextual_undo(page,'Place Recovery Park','Place Park',previous=undo_rect)
        assert page.evaluate(road_state)==baseline
        if out:page.screenshot(path=str(out.with_name(f'{out.stem}-access-lost.png')))
        stroke(plan['connect'])
        expect(status).to_have_text('Road access: Recovery Park')
        if phone_art:street_surface(plan['connect'][0],'endpoint',expected)
        # A second actual adjacent route keeps access when the first edge is erased.
        tap_road(plan['alternate']);expect(status).to_have_text('');assert model()==new
        assert_contextual_undo(page,'Build road','Build road',previous=undo_rect)
        tap_road(plan['connect'][1]);expect(status).to_have_text('');assert model()==new
        assert_contextual_undo(page,'Remove road','Remove road',previous=undo_rect)
        tap_road(plan['alternate']);loss()
        # Undo the last erase restores access, clearing the loss; then undo the
        # earlier erase and alternate build to return to the original two-cell road.
        undo.tap();expect(status).to_have_text('');assert model()==new
        undo.tap();expect(status).to_have_text('');assert model()==new
        undo.tap();expect(status).to_have_text('');assert model()==new
        assert {tuple(p) for p in page.evaluate(road_state)['roads']}==wanted
        stroke(plan['connect'],cancel=True);expect(status).to_have_text('');assert model()==new
        stroke(plan['connect']);loss()
        assert_contextual_undo(page,'Erase road stroke','Erase roads',previous=undo_rect)
        assert not page.evaluate(road_state)['roads']
        undo.tap();expect(status).to_have_text('');assert model()==new
        assert_contextual_undo(page,'Paint road stroke','Paint roads',previous=undo_rect)
        done.tap();expect(hud).not_to_be_visible()
        assert model()==new
        events=page.evaluate('()=>window.roadOutcomeProbe')
        assert all(e['trusted'] for e in events['touch']) and events['touch'],events
        assert events['strokes']==[{'count':2,'value':True}]*3+[{'count':2,'value':False}],events
        page.reload(wait_until='domcontentloaded');R14.wait_city(page)
        assert model()==new and cue_snapshot()=={'outcome':None,'cue':None}
        if close_plot.is_visible():close_plot.tap()
        assert_contextual_undo(page,None,'No edits')
        assert {tuple(p) for p in page.evaluate(road_state)['roads']}==wanted
        check_venue_geometry(page,plot,out,'road-cold')
        print('Actual ordinary Park road stroke',page.viewport_size,'static' if reduced else 'normal',proof,events,'actual last access loss by Undo/tap/stroke, alternate access, cancelled erasure, restoration and reload no reward: OK',flush=True)
        # Separate real journey: erase the access road in the new session,
        # earn a genuinely judged coding job, then undo only that road edit.
        # No mutation is injected to manufacture a reward or a history entry.
        fab.tap();expect(hud).to_be_visible()
        edge=plan['connect'][1]
        # Cold responsive framing and the 320px dock can move/cover the
        # previously readable tile center. Keep the exact sole access edge,
        # but sample its whole visible interior, not the stale center alone.
        aim_edge="""p=>{
          const s=Codeopolis.phaserCity.roads.scene,c=s.cameras.main,canvas=s.game.canvas,r=canvas.getBoundingClientRect(),scale=s.scale;
          const at=(x,y)=>c.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
          const a=at(r.left,r.top),b=at(r.right,r.top),d=at(r.left,r.bottom),ax=b.x-a.x,ay=b.y-a.y,bx=d.x-a.x,by=d.y-a.y,det=ax*by-bx*ay;
          if(!Number.isFinite(det)||Math.abs(det)<1e-6)return null;
          const toScreen=v=>{const dx=v.x-a.x,dy=v.y-a.y;return {px:Math.round(r.left+(dx*by-dy*bx)/det*r.width),py:Math.round(r.top+(ax*dy-ay*dx)/det*r.height)}};
          const center=toScreen(s.toWorld(p.x,p.y)),candidates=[center];
          // Interior offsets stay within the diamond's own tile coordinates.
          for(const dx of [-.3,0,.3])for(const dy of [-.3,0,.3])candidates.push(toScreen(s.toWorld(p.x+dx,p.y+dy)));
          const samples=candidates.map(pt=>{const hit=s.fromWorld(at(pt.px,pt.py).x,at(pt.px,pt.py).y),owner=document.elementFromPoint(pt.px,pt.py);
            return {...pt,tile:hit,owned:owner===canvas,interceptor:owner?.outerHTML?.slice(0,100)||null}});
          const point=samples.find(q=>q.owned&&q.tile.x===p.x&&q.tile.y===p.y)||null;
          const free=[];
          for(let y=Math.max(0,r.top)+12;y<Math.min(innerHeight,r.bottom)-12;y+=12)
            for(let x=Math.max(0,r.left)+12;x<Math.min(innerWidth,r.right)-12;x+=12)
              if([[-8,0],[8,0],[0,-8],[0,8],[0,0]].every(([dx,dy])=>document.elementFromPoint(x+dx,y+dy)===canvas)
                &&Math.abs(x-center.px)+Math.abs(y-center.py)>12)free.push({x,y});
          // Choose a canvas-owned point near the clear map's middle; keep
          // the sampled road HUD/dock interception visible in diagnostics.
          free.sort((a,b)=>Math.hypot(a.x-innerWidth/2,a.y-innerHeight*.42)-Math.hypot(b.x-innerWidth/2,b.y-innerHeight*.42));
          return {point,center,samples,desired:free[0]||null,freeCount:free.length,
            camera:[c.scrollX,c.scrollY,c.zoom],canvas:[r.x,r.y,r.width,r.height]};}"""
        page.evaluate(frame)
        aim=page.evaluate(aim_edge,edge)
        print('Cold earned Undo edge initial projection:',edge,aim,flush=True)
        pan=hud.get_by_role('button',name='Pan map',exact=True)
        resume=hud.get_by_role('button',name='Resume painting',exact=True)
        def touch_owned(button):
            hit=button.evaluate("""b=>{const r=b.getBoundingClientRect();
              return {x:r.x+r.width/2,y:r.y+r.height/2,size:Math.min(r.width,r.height),
                owned:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
            assert hit['size']>=44 and hit['owned'],hit
            page.touchscreen.tap(hit['x'],hit['y'])
        def pan_state():
            return page.evaluate("""()=>{const C=Codeopolis,r=C.phaserCity.roads,w=C.game.world,s=C.game.state;
              return {tool:w.world.tool.mode,selected:w.world.selected,guide:r.guideLot||null,power:r.powerLot||null,
                roads:w.roadTiles().map(t=>[t.x,t.y]),edits:w.ensureEditState().undo.map(e=>e.label),
                tx:!!w.ensureEditState().tx,solved:s.solved,xp:s.xp,history:s.codingRewards.history,
                resources:C.ConceptResources.balances(s)};}""")
        before_pan=pan_state()
        assert before_pan['tool']=='road' and before_pan['tx'] is False,before_pan
        # Explicit Pan must retain this road planner instance and exact job.
        # Switching modes is not itself a camera move.
        anchor=page.evaluate(get_camera)
        touch_owned(pan);expect(resume).to_be_visible()
        expect(hud).to_have_class(re.compile(r'\bis-panning\b'))
        assert page.evaluate(get_camera)==anchor and pan_state()==before_pan
        page.evaluate("""()=>{const canvas=Codeopolis.phaserCity.game.canvas;
          window.__roadPanTouches=[];
          for(const type of ['pointerdown','pointermove','pointerup'])canvas.addEventListener(type,e=>{
            window.__roadPanTouches.push({type,trusted:e.isTrusted});},{passive:true});}
        """)
        drag_device=page.context.new_cdp_session(page)
        def pan_drag(delta):
            # Each native drag begins and ends on the actual canvas. The
            # persistent Road planner stays open (never Done/reopen).
            drag=page.evaluate("""d=>{
              const canvas=Codeopolis.phaserCity.game.canvas,r=canvas.getBoundingClientRect();
              for(let f of [1,.75,.5,.25]){
                const dx=Math.round(d.x*f),dy=Math.round(d.y*f);if(Math.abs(dx)+Math.abs(dy)<=10)continue;
                for(let y=Math.max(0,r.top)+12;y<Math.min(innerHeight,r.bottom)-12;y+=8)
                  for(let x=Math.max(0,r.left)+12;x<Math.min(innerWidth,r.right)-12;x+=8)
                    if([0,.25,.5,.75,1].every(t=>document.elementFromPoint(x+dx*t,y+dy*t)===canvas))
                      return [{x,y},{x:x+dx,y:y+dy}];
              }return null;}""",delta)
            if not drag:return False
            camera_before=page.evaluate(get_camera)
            drag_device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[drag[0]]})
            drag_device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[drag[1]]})
            drag_device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            page.evaluate(frame)
            assert pan_state()==before_pan,('Pan changed roads, undo, selection or earned state',before_pan,pan_state())
            expect(hud).to_be_visible();expect(resume).to_be_visible()
            return page.evaluate(get_camera)!=camera_before
        def pan_zoom_for_room():
            # If the camera is clamped at its fit bounds, use the same
            # existing two-finger zoom that a player can use, then still
            # require an actual one-finger pan toward the original tile.
            fingers=page.evaluate("""()=>{
              const canvas=Codeopolis.phaserCity.game.canvas,r=canvas.getBoundingClientRect();
              for(let y=Math.max(0,r.top)+10;y<Math.min(innerHeight,r.bottom)-10;y+=8)
                for(let x=Math.max(0,r.left)+36;x<Math.min(innerWidth,r.right)-36;x+=8)
                  if([-34,-20,20,34].every(dx=>document.elementFromPoint(x+dx,y)===canvas))
                    return {start:[{x:x-20,y,id:0},{x:x+20,y,id:1}],end:[{x:x-34,y,id:0},{x:x+34,y,id:1}]};
              return null;}""")
            assert fingers,('No native two-finger canvas space',aim)
            zoom=page.evaluate(get_camera)[2]
            drag_device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':fingers['start']})
            page.evaluate(frame)
            drag_device.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':fingers['end']})
            page.evaluate(frame)
            drag_device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            page.evaluate(frame)
            assert page.evaluate(get_camera)[2]>zoom and pan_state()==before_pan
            expect(resume).to_be_visible()
        moved=False
        # If the edge is initially open, make a real pan anyway (prefer
        # moving it toward the planner); after the cold layout naturally
        # occludes it, recover the *same* painted access edge.
        if aim and aim['point']:
            strip=hud.bounding_box();target={'x':strip['x']+strip['width']/2,'y':strip['y']+strip['height']/2}
            dx,dy=target['x']-aim['center']['px'],target['y']-aim['center']['py']
            scale=max(1,abs(dx)/80,abs(dy)/80)
            for delta in ({'x':round(dx/scale),'y':round(dy/scale)},{'x':55,'y':0},{'x':-55,'y':0},{'x':0,'y':45},{'x':0,'y':-45}):
                if pan_drag(delta):moved=True;break
            aim=page.evaluate(aim_edge,edge)
            print('Exact edge after deliberate in-context pan:',edge,aim,flush=True)
        for attempt in range(6):
            if moved and aim and aim['point']:break
            assert aim and aim['desired'],('No clear map target for exact edge',edge,aim)
            desired,center=aim['desired'],aim['center']
            dx,dy=desired['x']-center['px'],desired['y']-center['py']
            scale=max(1,abs(dx)/80,abs(dy)/80)
            delta={'x':round(dx/scale),'y':round(dy/scale)}
            changed=pan_drag(delta)
            moved=moved or changed
            if not changed:
                print('Camera fit clamped native pan; zoom in via existing gesture',edge,aim,flush=True)
                pan_zoom_for_room()
            aim=page.evaluate(aim_edge,edge)
            print('Cold earned Undo edge after in-context Pan:',attempt,aim,flush=True)
        assert moved and aim and aim['point'],('Exact edge not reachable via genuine active road Pan',edge,aim)
        # A tap on the original road in Pan mode must neither erase it nor
        # open a building/marker or change selection and Undo history.
        page.touchscreen.tap(aim['point']['px'],aim['point']['py'])
        page.evaluate(frame)
        assert pan_state()==before_pan and not inspector.is_visible(),(before_pan,pan_state())
        assert page.evaluate('()=>{const s=Codeopolis.phaserCity.roads.scene;return !s.worldInteractionPanel&&!s.citizenDialoguePanel}'),'Pan taps must not open sprite interactions'
        touches=page.evaluate('()=>window.__roadPanTouches')
        assert all(t['trusted'] for t in touches) and {t['type'] for t in touches}>={'pointerdown','pointermove','pointerup'},touches
        camera_after_pan=page.evaluate(get_camera)
        touch_owned(resume);expect(pan).to_be_visible()
        expect(hud).not_to_have_class(re.compile(r'\bis-panning\b'))
        assert pan_state()==before_pan and page.evaluate(get_camera)==camera_after_pan
        # Reproject after the visible button label changes; require the same
        # actual owned road tile and no automatic reframe.
        page.evaluate(frame)
        aim=page.evaluate(aim_edge,edge)
        assert aim and aim['point'],('Resume painting obscured exact road',edge,aim)
        print('Active road Pan/Resume exact state, trusted native drag and no brush reward:',page.viewport_size,before_pan,touches,flush=True)
        point=aim['point']
        print('Cold earned Undo exact edge trusted target:',edge,point,flush=True)
        map_tap_road(page,point['px'],point['py'],False)
        expect(status).to_have_text('Road access lost: Recovery Park')
        assert_contextual_undo(page,'Remove road','Remove road')
        assert not model()['road']
        done.tap();expect(hud).not_to_be_visible()
        if close_plot.is_visible():close_plot.tap()
        before_job=page.evaluate("""()=>({solves:state.codingRewards.solves,xp:state.xp,money:state.money,
          solved:[...state.solved],history:state.codingRewards.history,resources:Codeopolis.ConceptResources.balances(state)})""")
        job.tap()
        coding=page.locator('#challengeTab #editor');expect(coding).to_have_value(re.compile(r'^def is_valid\('))
        coding.fill(SECOND_SOLUTION)
        submit=page.locator('#challengeTab').get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
        expect(submit).to_be_enabled(timeout=60000);submit.tap()
        back=page.locator('#rewardOverlay').get_by_role('button',name='Back to your block →',exact=True)
        expect(back).to_be_visible(timeout=25000);back.tap()
        expect(page.locator('#p1BuildingManager')).to_contain_text('Park route signs checked')
        close_plot.tap();expect(inspector).not_to_be_visible()
        after_job=page.evaluate("""()=>({solves:state.codingRewards.solves,xp:state.xp,money:state.money,
          solved:[...state.solved],history:state.codingRewards.history,resources:Codeopolis.ConceptResources.balances(state)})""")
        assert after_job['solves']==before_job['solves']+1 and 'valid-parens' in after_job['solved'] and 'valid-parens' not in before_job['solved'],(before_job,after_job)
        assert after_job['xp']>before_job['xp'] and after_job['money']>before_job['money'],(before_job,after_job)
        assert after_job['history']!=before_job['history'] and any(after_job['resources'][k]>before_job['resources'][k] for k in after_job['resources']),(before_job,after_job)
        # Observe the actual kernel at the trusted UI Undo, independently of
        # asynchronous passive income between browser reads.
        page.evaluate("""p=>{
          const C=Codeopolis,w=C.game.world,orig=w.undoCityEdit;
          const read=()=>{const s=w.state,tile=w.tile(p.x,p.y),tiles=structuredClone(w.world.tiles);
            const k=p.x+','+p.y;delete tiles[k];
            return {money:s.money,research:s.research,xp:s.xp,solved:[...s.solved],rewards:structuredClone(s.codingRewards),
              resources:C.ConceptResources.balances(s),boost:structuredClone(w.world.construction),owned:[...s.buildings],
              completion:structuredClone(s.r4Construction.neighborhoodCompletion),tiles,camera:structuredClone(w.world.camera),
              road:!!tile?.road};};
          window.__earnedUndoBoundary=null;
          w.undoCityEdit=function(){const before=read();try{const result=orig.call(this);window.__earnedUndoBoundary={before,after:read(),result};return result}
            finally{w.undoCityEdit=orig}};
        }""",edge)
        assert_contextual_undo(page,'Remove road','Remove road')
        undo.tap()
        result=page.evaluate('()=>window.__earnedUndoBoundary')
        assert result and result['result']=={'ok':True,'label':'Remove road'},result
        assert result['before']['road'] is False and result['after']=={**result['before'],'road':True},result
        # Valid Parentheses is the first neighborhood receipt, not the
        # later Stock (depotChecked) milestone. Assert exact original Park
        # identity separately from road persistence and coding ledger.
        completion=result['after']['completion']
        assert completion=={'buildingId':'park','x':plot['x'],'y':plot['y'],'placedAt':new['placedAt']},completion
        def persisted_snapshot(source):
            return page.evaluate("""({p,source})=>{
              const s=source==='saved'?JSON.parse(localStorage.getItem('codeopolis-save')):Codeopolis.game.state;
              return {road:s.world.tiles[p.x+','+p.y]?.road,solved:s.solved,completion:s.r4Construction.neighborhoodCompletion,
                xp:s.xp,rewards:s.codingRewards};}""",{'p':edge,'source':source})
        def assert_persisted(snapshot):
            assert snapshot['road'] is True,snapshot
            assert snapshot['solved']==result['after']['solved'] and snapshot['xp']==result['after']['xp'],snapshot
            assert snapshot['completion']==completion,snapshot
            assert snapshot['rewards']==result['after']['rewards'],snapshot
        saved=persisted_snapshot('saved');print('Earned Undo save boundary',saved,flush=True)
        assert_persisted(saved)
        page.reload(wait_until='domcontentloaded');R14.wait_city(page)
        reopened=persisted_snapshot('live');print('Earned Undo reload boundary',reopened,flush=True)
        assert_persisted(reopened)
        print('Actual earned coding mission between road edit and Undo:',page.viewport_size,{'beforeCoins':result['before']['money'],'afterCoins':result['after']['money'],'solves':result['after']['rewards']['solves']},'only exact road restored; later reward, city, boost, ownership and camera preserved after reload: OK',flush=True)
        return
    expect(hud.get_by_text('Road planner',exact=False).first).to_be_visible()
    expect(hud).to_contain_text('Undo removes')
    guide = page.locator('.p1-first-road-guide')
    locator=hud.get_by_role('button',name='Show my house',exact=True)
    # A guide may briefly be hidden while Phaser delivers resize/camera frames.
    # Sample a settled, correctly projected canvas-owned tile OR an actually
    # reachable locate button in one browser evaluation, rather than checking
    # CSS visibility of one and rechecking the other on a later frame.
    sample_ready = """(allowLocate) => {
      const r=Codeopolis.phaserCity.roads,s=r.scene,canvas=s.game.canvas;
      const c=canvas.getBoundingClientRect(),b=s.scale.canvasBounds;
      if(r.guideSettleFrames||Math.abs(c.width-b.width)>1||Math.abs(c.height-b.height)>1||
          s.cameras.main.width!==s.scale.width||s.cameras.main.height!==s.scale.height)return null;
      const e=r.guide;
      if(e&&!e.hidden){
        const q=e.getBoundingClientRect(),px=q.x+q.width/2,py=q.y+q.height/2;
        if(px>=0&&px<innerWidth&&py>=0&&py<innerHeight&&document.elementFromPoint(px,py)===canvas){
          const p=s.cameras.main.getWorldPoint(s.scale.transformX(px+scrollX),s.scale.transformY(py+scrollY));
          const tile=s.fromWorld(p.x,p.y),x=Number(e.dataset.x),y=Number(e.dataset.y);
          if(tile.x===x&&tile.y===y)return {kind:'guide',x,y,px,py};
        }
      }
      const locate=r.locate;
      if(allowLocate&&locate&&!locate.hidden&&locate.getClientRects().length){
        const q=locate.getBoundingClientRect(),px=q.x+q.width/2,py=q.y+q.height/2;
        if(q.height>=44&&document.elementFromPoint(px,py)?.closest('button')===locate)
          return {kind:'locate',px,py};
      }
      return null;
    }"""
    def ready_house_guide():
        cue=page.wait_for_function(sample_ready,arg=True,timeout=6000).json_value()
        assert page.evaluate(road_state)==baseline
        if cue['kind']=='locate':
            before_locate=page.evaluate(get_camera)
            page.touchscreen.tap(cue['px'],cue['py'])
            cue=page.wait_for_function(sample_ready,arg=False,timeout=6000).json_value()
            after_locate=page.evaluate(get_camera)
            # The responsive fit can expose the very same legal tile between
            # observing the locate button and dispatching the touch. In that
            # case moving the camera again is unnecessary. The explicit
            # genuinely offscreen locator case below still requires movement.
            assert page.evaluate(road_state)==baseline,('Locator touch edited the city',before_locate,after_locate,cue)
            print('First-road natural locate:',page.viewport_size,before_locate,after_locate,cue,flush=True)
        return cue
    ready_house_guide()
    # Real first-house guide retains the exact target when pausing and
    # resuming painting; switching controls alone cannot reframe or edit.
    house_guide=page.evaluate("""()=>structuredClone(Codeopolis.phaserCity.roads.guideLot)""")
    house_camera=page.evaluate(get_camera)
    pan=hud.get_by_role('button',name='Pan map',exact=True)
    resume=hud.get_by_role('button',name='Resume painting',exact=True)
    for button,next_button in ((pan,resume),(resume,pan)):
        box=button.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,
          size:Math.min(r.width,r.height),owned:[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
        assert box['owned'] and box['size']>=44,box
        page.touchscreen.tap(box['x'],box['y'])
        expect(next_button).to_be_visible()
        assert page.evaluate("()=>Codeopolis.phaserCity.roads.guideLot")==house_guide
        assert page.evaluate(get_camera)==house_camera and page.evaluate(road_state)==baseline
    ready_house_guide()
    expect(hud).to_contain_text('Tap the outlined tile')
    if page.viewport_size['width'] < 900 and page.viewport_size['height'] <= 550:
        expect(page.locator('#p1BuildFab')).not_to_be_visible()
        expect(undo).to_be_visible()
        expect(more).to_be_visible()
    sample_touch = '''() => {
      const e=document.querySelector('.p1-first-road-guide:not([hidden])');
      const r=Codeopolis.phaserCity.roads,s=r.scene;
      if(!e||r.guideSettleFrames)return null;
      const box=e.getBoundingClientRect(),px=box.x+box.width/2,py=box.y+box.height/2;
      if(px<0||px>=innerWidth||py<0||py>=innerHeight||
          document.elementFromPoint(px,py)!==s.game.canvas)return null;
      const p=s.cameras.main.getWorldPoint(s.scale.transformX(px+scrollX),s.scale.transformY(py+scrollY));
      const tile=s.fromWorld(p.x,p.y),x=Number(e.dataset.x),y=Number(e.dataset.y);
      return tile.x===x&&tile.y===y ? {x,y,px,py} : null;
    }'''
    locate=hud.get_by_role('button',name='Show my house',exact=True)
    explicit_offscreen=page.viewport_size in ({'width':390,'height':500},{'width':740,'height':390})
    if explicit_offscreen:
        # A controlled saved-camera equivalent, not a seeded city. The House above
        # was earned, paid and placed through the real UI. Change only the viewport.
        done.tap()
        camera="""() => {
          const c=Codeopolis.phaserCity.roads.scene.cameras.main;
          return [c.scrollX,c.scrollY,c.zoom];
        }"""
        original_camera=page.evaluate(camera)
        page.evaluate("""(p)=>{
          const s=Codeopolis.phaserCity.roads.scene,c=s.cameras.main,w=s.world.world;
          const x=p.x<w.width/2?w.width-1:0,y=p.y<w.height/2?w.height-1:0;
          const far=s.toWorld(x,y);c.setZoom(2.5);c.centerOn(far.x,far.y);s.syncCameraBounds();
        }""",plot)
        page.evaluate("() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")
        away=page.evaluate(camera)
        fab.tap()
        assert page.evaluate(camera)==away,'Opening Roads must never reframe'
        expect(guide).not_to_be_visible()
        expect(locate).to_be_visible(timeout=2500)
        box=locate.bounding_box()
        assert box and box['height']>=44
        assert page.evaluate("(b)=>document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')?.textContent==='Show my house'",box)
        page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        page.wait_for_function(sample_touch,timeout=6000)
        located=page.evaluate(camera)
        assert located!=away and page.evaluate(road_state)==baseline,('Explicit offscreen locator failed',page.viewport_size,away,located,page.evaluate(road_state),baseline)
        expect(locate).not_to_be_visible()
        print('First-road explicit offscreen locate:',page.viewport_size,away,located,flush=True)
    # Actual renderer evidence: the commissioned paid home alone is not a
    # fictitious occupied home; a decorative street neighbor appears on a
    # genuine road after release, and disappears on loss of its last access.
    residents = '''() => {
      const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),w=C.game.world;
      return (s.livingCitizens||[]).filter(c=>c.neighborhood&&c.sprite?.active&&s.children.exists(c.sprite)).map(c=>{
        const spr=c.sprite,cam=s.cameras.main,box=s.game.canvas.getBoundingClientRect(),v=cam.worldView;
        const px=box.left+(spr.x-v.x)/v.width*box.width,py=box.top+(spr.y-v.y)/v.height*box.height;
        return {home:c.home,path:c.route,frame:spr.frame?.name,visible:spr.visible,alpha:spr.alpha,
          flags:spr.renderFlags,mask:Phaser.GameObjects.GameObject.RENDER_MASK,willRender:spr.willRender(cam),
          energy:C.CityVisualStateProjection?.profile(C.game.state).citizenEnergy,
          submitted:cam.renderList.includes(spr),depth:spr.depth,scale:[spr.scaleX,spr.scaleY],size:[spr.displayWidth,spr.displayHeight],
          owned:!spr.input,step:!!c.step&&s.tweens.isTweening(c.step),
          x:spr.x,y:spr.y,screen:[px,py],canvasOwn:document.elementFromPoint(px,py)===s.game.canvas,
          inCanvas:px>=box.left&&px<box.right&&py>=box.top&&py<box.bottom,
          inViewport:px>=0&&px<innerWidth&&py>=0&&py<innerHeight,
          viewport:[innerWidth,innerHeight],camera:[cam.scrollX,cam.scrollY,cam.zoom],
          generation:s.citizenGen,spriteGeneration:c.gen,
          trueRoad:c.route.every(r=>w.tile(r.x,r.y)?.road),count:s.livingCitizens.length,
          population:C.PopulationSimulation.summary(C.game.state,w).population};
      });
    }'''
    def resident_ready(path_len=1, visible=True):
        # A real map refresh may replace the current sprite after a previous
        # generation was submitted, before the next rendered frame. Never
        # combine one frame's renderList wait with a later generation's row.
        # Return the full current, submitted, canvas-owned sample atomically.
        sample="requireVisible=>{const rows=("+residents+")();"+"""if(rows.length!==1)return null;
          const r=rows[0];
          if(r.generation!==r.spriteGeneration||!Number.isFinite(r.energy)
            ||Math.abs(r.alpha-Math.max(.95,.72+r.energy*.0028))>=1e-8||Math.abs(r.scale[0]-Math.max(1.2,.9+r.energy/250))>=1e-8)return null;
          if(requireVisible&&(!r.submitted||!r.canvasOwn||!r.inCanvas||!r.inViewport))return null;
          return structuredClone(r);}"""
        try:r=page.wait_for_function(sample,arg=visible,timeout=6000).json_value()
        except Exception:
            print('Real resident atomic-sample failure:',page.viewport_size,page.evaluate(residents),flush=True)
            raise
        assert r['home']['id']=='house' and r['home']['x']==plot['x'] and r['home']['y']==plot['y'] and r['home']['placedAt']==page.evaluate('p=>Codeopolis.game.world.tile(p.x,p.y).placedAt',plot),r
        # Exact intentional profile values, independently of renderer setters.
        # Real street residents have a legible quiet-state floor; the legacy NPC profile is unchanged.
        assert 0<=r['energy']<=100 and abs(r['alpha']-max(.95,.72+r['energy']*.0028))<1e-8 and all(abs(z-max(1.2,.9+r['energy']/250))<1e-8 for z in r['scale']),r
        assert r['visible'] and r['flags']==r['mask']==15 and r['willRender'] and min(r['size'])>0 and r['owned'] and r['trueRoad'] and r['frame'].startswith('cit-') and r['count']<=min(10,r['population']),r
        assert len(r['path'])==path_len and r['step']==(path_len>1 and not reduced),r
        assert r['generation']==r['spriteGeneration'],r
        if visible:assert r['canvasOwn'] and r['submitted'] and r['inCanvas'] and r['inViewport'],r
        return r
    def prove_render_replacement_boundary():
        # Exercise the actual production renderer refresh used by the
        # coalesced road/population updates, between the two observations
        # of the former test. This is diagnostic presentation only, after
        # the genuine native road commit; never edit road/model/camera/input.
        exact=page.evaluate(road_state)
        capture="()=>{const read=("+residents+");"+"""const C=Codeopolis,s=C.phaserCity.roads.scene;
          const before=read()[0],old=s.livingCitizens.find(c=>c.neighborhood)?.sprite;
          if(!before?.submitted||!before.canvasOwn||!before.inViewport||!old?.active)return null;
          C.LivingCityCitizens.refresh();
          const current=s.livingCitizens.find(c=>c.neighborhood)?.sprite;
          return structuredClone({before,after:read()[0]||null,newSprite:!!current&&current!==old,oldDestroyed:!old.active});}"""
        boundary=page.wait_for_function(capture,timeout=6000).json_value()
        before,after=boundary['before'],boundary['after']
        assert boundary['newSprite'] and boundary['oldDestroyed'] and after and after['generation']>before['generation'],boundary
        # The old split test would have considered the previous renderList
        # ready and then failed this legitimate new generation's first read.
        assert before['submitted'] and not after['submitted'] and after['visible'] and after['canvasOwn'] and after['inViewport'] and after['owned'],boundary
        assert all(before[k]==after[k] for k in ('home','path','camera','screen','alpha','scale','trueRoad')),boundary
        fresh=resident_ready()
        assert fresh['generation']>=after['generation'] and fresh['home']==before['home'] and fresh['path']==before['path'] and fresh['camera']==before['camera'],(fresh,boundary)
        assert page.evaluate(road_state)==exact,(exact,page.evaluate(road_state))
        print('Actual renderer replacement boundary: former split-sample RED, same-generation renderList/canvas GREEN',page.viewport_size,boundary,fresh,flush=True)
        return fresh
    def proof_actual_pixels():
        # Phone City uses the real Canvas renderer. Confirm that a submitted
        # resident actually changes final canvas pixels (e.g. not hidden behind
        # an opaque roof). This diagnostic toggles only its renderer visibility,
        # never a save, model, event, input, depth, animation or screen position.
        # A true shown → hidden → restored pixel triplet rules out most other
        # moving details. Repeat only if a legitimate map rebuild invalidated
        # the sampled sprite between real frames; never retry a zero contribution.
        proof=page.evaluate('''async()=>{
          const s=Codeopolis.phaserCity.roads.scene,canvas=s.game.canvas,cam=s.cameras.main;
          const context=canvas.getContext('2d');
          if(!context)throw Error('Expected actual phone Canvas renderer');
          const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const current=()=>s.livingCitizens.find(c=>c.neighborhood)?.sprite;
          for(let pass=0;pass<4;pass++){
            await frame();
            const spr=current();if(!spr?.active||!spr.visible||!cam.renderList.includes(spr))continue;
            const b=spr.getBounds(),v=cam.worldView;
            const x=Math.max(0,Math.floor((b.left-v.x)*canvas.width/v.width)),
              y=Math.max(0,Math.floor((b.top-v.y)*canvas.height/v.height)),
              right=Math.min(canvas.width,Math.ceil((b.right-v.x)*canvas.width/v.width)),
              bottom=Math.min(canvas.height,Math.ceil((b.bottom-v.y)*canvas.height/v.height)),
              w=right-x,h=bottom-y;
            if(w<=0||h<=0)throw Error('Actual resident has no sampleable canvas rectangle');
            const pixels=()=>context.getImageData(x,y,w,h).data,shown=pixels(),initialAlpha=spr.alpha,initialScale=spr.scaleX;
            let hidden,hiddenSubmitted;
            try{spr.setVisible(false);await frame();hidden=pixels();hiddenSubmitted=cam.renderList.includes(spr);}
            finally{if(spr.active)spr.setVisible(true)}
            await frame();
            if(current()!==spr||!spr.active)continue;
            const restored=pixels(),renderedAgain=cam.renderList.includes(spr);
            let changed=0;
            for(let i=0;i<shown.length;i+=4){
              let diff=0,rest=0;
              for(let j=0;j<3;j++){diff+=Math.abs(shown[i+j]-hidden[i+j]);rest+=Math.abs(shown[i+j]-restored[i+j])}
              if(diff>24&&rest<4)changed++;
            }
            return {changed,rect:[x,y,w,h],hiddenSubmitted,renderedAgain,depth:spr.depth,frame:spr.frame?.name,
              visible:spr.visible,alpha:spr.alpha,flags:spr.renderFlags,initialAlpha,initialScale,scale:spr.scaleX,energy:Codeopolis.CityVisualStateProjection.profile(Codeopolis.game.state).citizenEnergy};
          }
          return {invalidated:true};
        }''')
        assert proof.get('changed',0)>=6 and not proof['hiddenSubmitted'] and proof['renderedAgain'] and proof['visible'] and proof['flags']==15,proof
        assert abs(proof['alpha']-max(.95,.72+proof['energy']*.0028))<1e-8 and abs(proof['scale']-max(1.2,.9+proof['energy']/250))<1e-8 and proof['initialAlpha']==proof['alpha'] and proof['initialScale']==proof['scale'],proof
        return proof
    def no_resident():
        page.wait_for_function('''() => {
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          return !(s.livingCitizens||[]).some(c=>c.neighborhood&&c.sprite?.active&&s.children.exists(c.sprite));
        }''',timeout=6000)
        assert page.evaluate(residents)==[]
    no_resident()
    hint=page.wait_for_function(sample_touch,timeout=6000).json_value()
    assert abs(hint['x']-plot['x'])+abs(hint['y']-plot['y']) == 1, hint
    start_camera = page.evaluate('() => {const c=Codeopolis.phaserCity.game.scene.getScene("CodeopolisCity").cameras.main;return [c.scrollX,c.scrollY,c.zoom];}')
    map_tap_road(page,hint['px'],hint['py'],True)
    expect(guide).not_to_be_visible()
    expect(hud.get_by_text('Housing Block connected',exact=True)).to_be_visible()
    connected = page.evaluate('p=>Codeopolis.game.world.adjacencyStatus(p.x,p.y).roadConnected',plot)
    assert connected and page.evaluate(road_state)['roads']==[[hint['x'],hint['y']]]
    r=resident_ready()
    assert r['path']==[{'x':hint['x'],'y':hint['y']}],r
    if phone_art or page.viewport_size=={'width':740,'height':390}:
        r=prove_render_replacement_boundary()
        assert r['path']==[{'x':hint['x'],'y':hint['y']}],r
    assert page.evaluate(road_state)['resources']==baseline['resources'] and page.evaluate(road_state)['solved']==baseline['solved']
    if phone_art:
        street_surface(hint,'isolated',0)
        street_pixels(hint,'isolated')
        print('Actual resident final canvas pixel contribution',page.viewport_size,proof_actual_pixels(),flush=True)
    elif page.viewport_size=={'width':740,'height':390}:
        print('Actual landscape resident final canvas pixel contribution',page.viewport_size,proof_actual_pixels(),flush=True)
    if out:page.screenshot(path=str(out.with_name(f'{out.stem}-connected-neighbor.png')))
    print('Actual commissioned House street neighbor',page.viewport_size,r,flush=True)
    assert page.evaluate('p=>JSON.parse(localStorage.getItem("codeopolis-save")).world.tiles[p.x+","+p.y].road',hint)
    assert page.evaluate('() => {const c=Codeopolis.phaserCity.game.scene.getScene("CodeopolisCity").cameras.main;return [c.scrollX,c.scrollY,c.zoom];}') == start_camera
    done.tap()
    expect(receipt).to_be_visible()
    expect(job).to_be_visible()
    expect(connect).not_to_be_visible()
    def inspect_house_street(kind):
        # Actual player-visible directory selection; the same model has
        # already proven the native road and genuine resident sprite.
        buildings=page.locator('#cityBuildingsFab')
        if not buildings.is_visible():more.tap()
        buildings.tap()
        directory=page.locator('#cityBuildingsPanel')
        expect(directory).to_be_visible()
        expect(receipt).not_to_be_visible()
        # Back restores the exact starter receipt instead of losing its job.
        directory.get_by_role('button',name='Back',exact=True).tap()
        expect(directory).not_to_be_visible();expect(receipt).to_be_visible()
        if not buildings.is_visible():more.tap()
        buildings.tap();expect(directory).to_be_visible();expect(receipt).not_to_be_visible()
        directory.get_by_label('Filter buildings').select_option('all')
        row=directory.get_by_role('button',name=f'Locate Housing Block at plot {plot["x"]}, {plot["y"]}',exact=True)
        row.scroll_into_view_if_needed()
        hit=row.evaluate("""b=>{const r=b.getBoundingClientRect(),hits=[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)));
          return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,owned:hits.every(p=>b.contains(p)),owners:hits.map(p=>p?.className||p?.tagName)}}""")
        assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
        page.touchscreen.tap(hit['x'],hit['y'])
        expect(directory).not_to_be_visible()
        expect(inspector).to_be_visible()
        fixed_rows=lambda:inspector.evaluate("""m=>[...m.querySelectorAll(':scope > .p1-manager-job-history,:scope > .p1-manager-next-job')].map(el=>({text:el.textContent,shown:el.getClientRects().length>0}))""")
        collapsed=fixed_rows()
        details=inspector.get_by_role('button',name='Details',exact=True)
        if details.is_visible():details.tap()
        assert all(not row['shown'] for row in fixed_rows()),fixed_rows()
        line=inspector.locator('[data-street-activity]')
        expect(line).to_have_attribute('data-street-activity',kind,timeout=8000)
        reveal_street_activity(page,line)
        actual=line.evaluate("""el=>{const r=el.getBoundingClientRect(),p=el.closest('.p1-plot-details').getBoundingClientRect(),s=Codeopolis.phaserCity.manager.selected();
          return {kind:el.dataset.streetActivity,text:el.textContent,lot:[s.tile.buildingId,s.x,s.y],
            fit:r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1,
            own:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}""")
        assert actual['lot']==['house',plot['x'],plot['y']] and actual['fit'] and actual['own'],actual
        if kind=='single-road':expect(line).to_contain_text('another connected road cell')
        else:expect(line).to_contain_text('Connect a road')
        less=inspector.get_by_role('button',name='Less',exact=True)
        expect(less).to_be_visible();less.tap();expect(line).not_to_be_visible()
        expect(inspector.get_by_role('button',name='Details',exact=True)).to_be_visible()
        assert fixed_rows()==collapsed,(collapsed,fixed_rows())
        close_plot.tap()
        expect(inspector).not_to_be_visible();expect(receipt).to_be_visible()
        print('Genuine Housing street inspector after native road edit/Undo',page.viewport_size,actual,flush=True)
    if phone_art:
        before_inspect=page.evaluate(road_state)
        inspect_house_street('single-road')
        assert page.evaluate(road_state)==before_inspect
    undo.tap()
    expect(connect).to_be_visible()
    no_resident()
    if phone_art:
        before_inspect=page.evaluate(road_state)
        inspect_house_street('no-road')
        assert page.evaluate(road_state)==before_inspect
    if phone_art:street_gone(hint)
    connect.tap()
    hint=page.wait_for_function(sample_touch,timeout=6000).json_value()
    map_tap_road(page,hint['px'],hint['py'],True)
    expect(hud.get_by_text('Housing Block connected',exact=True)).to_be_visible()
    if page.viewport_size=={'width':740,'height':390}:
        again=resident_ready()
        assert again['path']==[{'x':hint['x'],'y':hint['y']}],again
        print('Actual landscape native reconnect rendered exact resident',again,proof_actual_pixels(),flush=True)
    print(f'City receipt Connect your house {page.viewport_size}: exact normal Road access, unchanged camera and city before touch, job remains after connection, Undo restores action: OK',flush=True)
    map_tap_road(page,hint['px'],hint['py'],False)
    expect(guide).to_be_visible()
    assert not page.evaluate(road_state)['roads']
    no_resident()
    undo.tap()
    expect(guide).not_to_be_visible()
    resident_ready(visible=False)
    if phone_art:street_surface(hint,'isolated',0)
    undo.tap()
    no_resident()
    expect(guide).to_be_visible()
    assert page.evaluate(road_state) == baseline
    expect(hud.get_by_text('Housing Block connected',exact=True)).not_to_be_visible()
    def cold_neighborhood():
        # End-of-route separate genuine connection. Restore via the visible
        # guide/locator; never assign a world road or manufacture a resident.
        if not hud.is_visible():connect.tap()
        ready=page.wait_for_function(sample_ready,arg=True,timeout=6000).json_value()
        if ready['kind']=='locate':page.touchscreen.tap(ready['px'],ready['py'])
        first=page.wait_for_function(sample_touch,timeout=6000).json_value()
        map_tap_road(page,first['px'],first['py'],True)
        expect(hud.get_by_text('Housing Block connected',exact=True)).to_be_visible()
        resident_ready(visible=False)
        length=1
        if phone_art:
            # A second real street cell enables a gentle stroll along the
            # painted edge, not through the house or unrelated road stubs.
            neighbor=page.wait_for_function('''p=>{
              const C=Codeopolis,s=C.phaserCity.roads.scene,w=C.game.world,cam=s.cameras.main,box=s.game.canvas.getBoundingClientRect(),v=cam.worldView;
              for(const n of w.neighbors(p.x,p.y)){
                if(!w.canSetRoad(n.x,n.y,true).ok||w.tile(n.x,n.y)?.road)continue;
                for(const [dx,dy] of [[0,0],[-.24,0],[.24,0],[0,-.24],[0,.24],[-.24,-.24],[.24,.24]]){
                  const z=s.toWorld(n.x+dx,n.y+dy),px=Math.round(box.left+(z.x-v.x)/v.width*box.width),py=Math.round(box.top+(z.y-v.y)/v.height*box.height);
                  if(document.elementFromPoint(px,py)!==s.game.canvas)continue;
                  const mapped=cam.getWorldPoint(s.scale.transformX(px+scrollX),s.scale.transformY(py+scrollY)),t=s.fromWorld(mapped.x,mapped.y);
                  if(t.x===n.x&&t.y===n.y)return {...n,px,py};
                }
              }return null;
            }''',arg=first,timeout=6000).json_value()
            map_tap_road(page,neighbor['px'],neighbor['py'],True)
            length=2
            page.wait_for_function('''()=>{const s=Codeopolis.phaserCity.roads.scene;return s.livingCitizens?.some(c=>c.neighborhood&&c.route.length===2)}''',timeout=6000)
            r=resident_ready(length,visible=False)
            assert {tuple(t.values()) for t in r['path']}=={(first['x'],first['y']),(neighbor['x'],neighbor['y'])},r
            endpoint=street_surface(first,'endpoint')
            second=street_surface(neighbor,'endpoint')
            assert (endpoint['mask']<<2|endpoint['mask']>>2)&15==second['mask'],(endpoint,second)
            street_pixels(neighbor,'endpoint')
            if not reduced:
                # Observe real nonzero travel on the normal-motion route.
                page.wait_for_function('''p=>{const c=Codeopolis.phaserCity.roads.scene.livingCitizens.find(c=>c.neighborhood);return c&&Math.hypot(c.sprite.x-p.x,c.sprite.y-p.y)>1}''',arg={'x':r['x'],'y':r['y']},timeout=7000)
        done.tap()
        before=page.evaluate(road_state)
        assert before['resources']==baseline['resources'] and before['solved']==baseline['solved'] and before['structures']==baseline['structures']
        page.reload(wait_until='domcontentloaded')
        R14.wait_city(page)
        expect(fab).to_be_visible(timeout=25000)
        after=page.evaluate(road_state)
        assert all(after[k]==before[k] for k in ('roads','structures','solved','resources')),(before,after)
        r=resident_ready(length,visible=False)
        if phone_art:
            street_surface(first,'endpoint' if length==2 else 'isolated')
            if length==2:street_surface(neighbor,'endpoint')
        print('Cold real completed Housing and road resident persisted via model only',page.viewport_size,r,flush=True)
    if explicit_offscreen:
        print(f'First-road locator {page.viewport_size}: no auto reframe or edit; owned locate and road taps, exact building, connection and Undo: OK',flush=True)
        # The rest of this existing test measures camera stability and ordinary
        # pan after a pinch. Restore its original camera precondition without
        # editing the city, after verifying the locator's own camera effect.
        page.evaluate("""([x,y,zoom])=>{
          const s=Codeopolis.phaserCity.roads.scene,c=s.cameras.main;
          c.setZoom(zoom);c.scrollX=x;c.scrollY=y;s.syncCameraBounds();s.persistCamera();
        }""",original_camera)
        page.evaluate("() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")

    if page.viewport_size=={'width':320,'height':390}:
        done.tap()
        expect(guide).not_to_be_visible()
        expect(page.locator('#p1BuildFab')).to_be_visible()
        assert page.evaluate(road_state)==baseline
        # The paid receipt must fit the *actual* dock geometry after Road
        # restores normal tools, not just be visible in the viewport.
        inspect_gap = '''()=>{
          const panel=document.querySelector('.r4-start-panel'),dock=document.querySelector('#phaserCityHost > .hud-dock'),strip=document.querySelector('#p2ResourceHud'),fab=document.querySelector('#p1BuildFab');
          const rect=e=>e?.getBoundingClientRect().toJSON(),b=rect(fab),a=rect(panel),d=rect(dock),r=rect(strip);
          const visible=panel?.getClientRects().length>0&&getComputedStyle(panel).visibility==='visible';
          const hit=b?document.elementFromPoint(b.x+b.width/2,b.y+b.height/2):null;
          const buttons=[...panel.querySelectorAll('button:not([hidden])')].map(e=>{const q=rect(e);return {text:e.textContent,rect:q,owns:document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.closest('button')===e}});
          return {panel:a,dock:d,strip:r,visible,fab:b,owner:hit?.outerHTML.slice(0,240),owns:hit?.closest('button')===fab,buttons,
            dockOpen:dock?.classList.contains('hud-dock-open'),font:getComputedStyle(panel).fontFamily};
        }'''
        # The receipt intentionally disappears in Road mode, then restores
        # from the queued world:tool render. Build may become visible first.
        # Wait for the receipt itself; the physical ownership assertions below
        # still reject visible overlap and inaccessible buttons.
        expect(receipt).to_be_visible(timeout=3000)
        gap=page.evaluate(inspect_gap)
        print('Short phone Done restored dock geometry:',gap,flush=True)
        assert gap['visible'] and gap['panel']['bottom']<=gap['dock']['top']-1 and gap['owns'] and all(b['owns'] and b['rect']['height']>=44 for b in gap['buttons']),('Paid receipt blocks ordinary dock or its own action',gap)
        more.tap()
        expect(more).to_have_attribute('aria-expanded','true')
        expanded=page.evaluate(inspect_gap)
        print('Short phone expanded dock geometry:',expanded,flush=True)
        assert expanded['owns'] and (not expanded['visible'] or expanded['panel']['bottom']<=expanded['dock']['top']-1),('Paid receipt blocks expanded dock',expanded)
        more.tap()
        expect(more).to_have_attribute('aria-expanded','false')
        expect(receipt).to_be_visible()
        gap=page.evaluate(inspect_gap)
        assert gap['owns'] and gap['panel']['bottom']<=gap['dock']['top']-1 and all(b['owns'] and b['rect']['height']>=44 for b in gap['buttons']),('Paid receipt not restored correctly',gap)
        page.locator('#p1BuildFab').tap()
        expect(page.locator('#p1BuildingCatalog')).to_be_visible()
        print("First-house road guide 320x390: reachable legal tile, no automatic edit, touch connect and erase, persisted and undone, Done restores Build: OK", flush=True)
        page.locator('#p1BuildingCatalog').get_by_role('button',name='Close building catalog',exact=True).tap()
        cold_neighborhood()
        return
    print(f"First-house road guide {page.viewport_size['width']}x{page.viewport_size['height']}: reachable legal tile, no automatic edit, touch connect and erase, persisted and undone: OK", flush=True)
    hit = page.evaluate(inspect)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-road-closed-more.png')))
    # Use the physical center even on the predecessor: old layout dispatches it to More.
    page.touchscreen.tap(hit['x'],hit['y'])
    assert hit['owns'] and hit['clear'] and hit['inFrame'] and hit['height']>=44,(
        'Road planner must sit above the dock and own its Done touch',
        hit,more.get_attribute('aria-expanded'))
    expect(hud).not_to_be_visible()
    expect(more).to_have_attribute('aria-expanded','false')
    expect(fab).to_be_focused()
    assert page.evaluate(road_state)==baseline

    # Moving the dock's height (More opens a second set of actions) must not
    # put the planner back underneath it. Leave More as the player set it.
    fab.tap()
    more.tap()
    expect(more).to_have_attribute('aria-expanded','true')
    page.wait_for_function("""() => {
      const hud=document.querySelector('.p1-road-hud'), dock=document.querySelector('.hud-dock');
      const b=hud.querySelector('button'), r=b.getBoundingClientRect();
      return hud.getBoundingClientRect().bottom <= dock.getBoundingClientRect().top
        && b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }""",timeout=5000)
    hit=page.evaluate(inspect)
    assert hit['owns'] and hit['clear'] and hit['inFrame'] and hit['expanded'],hit
    page.touchscreen.tap(hit['x'],hit['y'])
    expect(hud).not_to_be_visible()
    expect(more).to_have_attribute('aria-expanded','true')
    expect(fab).to_be_focused()
    more.tap()
    expect(more).to_have_attribute('aria-expanded','false')

    # From a real earned plot, use trusted touch input on the real canvas.
    fab.tap()
    map_points = """(edge=false) => {
      const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
      const canvas=s.game.canvas, r=canvas.getBoundingClientRect(), cam=s.cameras.main, scale=s.scale;
      const map=(x,y)=>cam.getWorldPoint(scale.transformX(x+scrollX),scale.transformY(y+scrollY));
      const a=map(r.left,r.top), right=map(r.right,r.top), down=map(r.left,r.bottom);
      const ax=right.x-a.x,ay=right.y-a.y,bx=down.x-a.x,by=down.y-a.y, det=ax*by-bx*ay;
      if(!Number.isFinite(det) || Math.abs(det)<1e-6)return null;
      const pick=(x,y)=>{
        if ((!edge && !w.inside(x,y)) || w.tile(x,y)?.buildingId || w.tile(x,y)?.road || w.tile(x,y)?.terrain==='water') return null;
        const p=s.toWorld(x,y), dx=p.x-a.x, dy=p.y-a.y;
        const px=Math.round(r.left+(dx*by-dy*bx)/det*r.width),
              py=Math.round(r.top+(ax*dy-ay*dx)/det*r.height);
        const mapped=map(px,py),t=s.fromWorld(mapped.x,mapped.y);
        return t.x===x && t.y===y && document.elementFromPoint(px,py)===canvas ? {x,y,px,py} : null;
      };
      if(edge){
        for(let y=0;y<w.world.height;y++) for(let x=0;x<w.world.width;x++){
          for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
            if(w.inside(x-dx,y-dy) || !w.inside(x+2*dx,y+2*dy))continue;
            const row=[-1,0,1,2].map(i=>pick(x+i*dx,y+i*dy));
            if(row.every(Boolean))return row;
          }
        }
        return null;
      }
      for(let y=1;y<w.world.height-2;y++) for(let x=1;x<w.world.width-2;x++){
        for(const [dx,dy] of [[1,0],[0,1]]){
          const row=[0,1,2].map(i=>pick(x+i*dx,y+i*dy));
          if(row.every(Boolean))return row;
        }
      }
      return null;
    }"""
    points = page.wait_for_function(map_points).json_value()
    first=points[0]
    map_tap_road(page,first['px'],first['py'],True)
    expect(fab).to_have_text('✓ Road mode')
    page.wait_for_function("p=>Codeopolis.game.world.tile(p.x,p.y)?.road",arg=first)
    map_tap_road(page,first['px'],first['py'],False)
    page.wait_for_function("p=>!Codeopolis.game.world.tile(p.x,p.y)?.road",arg=first)
    before_stroke=page.evaluate(road_state)
    assert {k:v for k,v in before_stroke.items() if k!='edits'} == {k:v for k,v in baseline.items() if k!='edits'}
    # Selection from the toggle can reframe the camera. Measure the live input
    # projection again on settled animation frames before the continuous gesture.
    page.evaluate("() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")
    points = page.wait_for_function(map_points).json_value()
    first=points[0]
    device=page.context.new_cdp_session(page)
    frame = "() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))"
    camera = """() => {
      const c=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
      return [c.scrollX,c.scrollY,c.zoom];
    }"""
    # Project a real boundary crossing, and ensure the whole gesture reaches
    # the canvas (not a button drawn over it). Do not seed roads or camera state.
    edge = page.wait_for_function(map_points, arg=True, timeout=5000).json_value()
    outside, rim, middle, inner = edge
    cash = lambda: page.evaluate('() => Codeopolis.game.state.money')
    def road_gesture(path):
        for i, pt in enumerate(path):
            device.send('Input.dispatchTouchEvent', {
                'type':'touchStart' if i==0 else 'touchMove',
                'touchPoints':[{'x':pt['px'],'y':pt['py']}],
            })
            page.evaluate(frame)
        device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        page.evaluate(frame)
    cue = hud.get_by_text('Start your road inside city limits.', exact=True)
    initial_geometry = page.evaluate(inspect)
    initial_camera, initial_cash = page.evaluate(camera), cash()
    road_gesture([outside,rim,middle])
    assert page.evaluate(road_state)==before_stroke, ('An off-grid start must never paint its in-grid release tile',edge,before_stroke,page.evaluate(road_state))
    expect(cue).to_be_visible()
    expect(hud.get_by_role('status')).to_have_text('Start your road inside city limits.')
    expect(more).to_have_attribute('aria-expanded','false')
    assert page.evaluate(camera)==initial_camera and cash()==initial_cash
    after = page.evaluate(inspect)
    assert after['owns'] and after['clear'] and after['inFrame']
    assert (after['x'],after['y'],after['height'])==(initial_geometry['x'],initial_geometry['y'],initial_geometry['height']), (initial_geometry,after)
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-road-edge-cue.png')))
    page.touchscreen.tap(outside['px'],outside['py'])
    expect(cue).to_be_visible()
    assert page.evaluate(road_state)==before_stroke and cash()==initial_cash
    road_gesture([inner,middle,rim,outside])
    assert page.evaluate(road_state)==before_stroke
    confirm_road(page,True)
    expect(cue).not_to_be_visible()
    assert page.evaluate(camera)==initial_camera and cash()==initial_cash
    at_edge=page.evaluate(road_state)
    assert {tuple(t) for t in at_edge['roads']}=={(t['x'],t['y']) for t in edge[1:]},at_edge
    assert at_edge['edits']==before_stroke['edits']+1
    expect(undo).to_have_attribute('title','Undo Paint road stroke')
    undo.tap()
    assert page.evaluate(road_state)==before_stroke
    expect(fab).to_have_text('✓ Road mode')
    road_gesture([outside,middle])
    expect(cue).to_be_visible()
    done.tap()
    expect(cue).not_to_be_visible()
    fab.tap()
    expect(cue).not_to_be_visible()
    assert page.evaluate(road_state)==before_stroke
    print(f"Road edge {page.viewport_size}: outside start cannot paint, inline status stays clear of Done, valid stroke past grid keeps exact tiles and one Undo: OK",flush=True)
    # The old tests treated actual model writes during a held finger as
    # evidence of painting. The dry brush instead must show the exact staged
    # path while the model, persisted roads and edit ownership remain unchanged.
    saved_roads = "() => Object.entries(JSON.parse(localStorage.getItem('codeopolis-save')).world.tiles).filter(([,t])=>t.road).map(([k])=>k)"
    dry_boundary="""()=>{const w=Codeopolis.game.world,e=w.ensureEditState();
      return {selected:w.world.selected,tx:e.tx,roadsBuilt:w.world.stats.roadsBuilt,undo:e.undo.length};}"""
    preview=page.locator('.p1-road-preview-copy')
    def expect_held_roads(expected,boundary):
        proof=page.evaluate("""()=>{const r=Codeopolis.phaserCity.roads,g=r.roadPreview;
          return {cells:[...(r.stroke?.cells?.values()||[])].map(c=>[c.x,c.y,c.kind]),
            graphic:!!g?.active&&r.scene.children.exists(g),alpha:g?.alpha??null,
            tween:!!g&&r.scene.tweens.isTweening(g),interactive:!!g?.input,commands:g?.commandBuffer?.length||0};}""")
        assert proof['cells']==[[p['x'],p['y'],'add'] for p in expected],proof
        assert proof['graphic'] and proof['alpha']==1 and not proof['interactive'] and not proof['tween'] and proof['commands']>0,proof
        expect(preview).to_be_visible()
        expect(preview).to_have_text('Add '+str(len(expected)))
        assert page.evaluate(road_state)==before_stroke,'Held finger must not commit roads or an Undo entry'
        assert page.evaluate(dry_boundary)==boundary,'Held finger must not start a model edit, change selection or road stats'
        assert not page.evaluate(saved_roads),'Held preview must not persist uncommitted roads'
    def expect_preview_retired():
        expect(preview).to_have_text('')
        assert page.evaluate("()=>{const r=Codeopolis.phaserCity.roads;return !r.roadPreview&&!r.stroke&&!r.down}"),'Released or cancelled gesture must retire its renderer and pointer state'
    points = page.wait_for_function(map_points).json_value()
    first=points[0]
    anchor = page.evaluate(camera)
    cash_before = page.evaluate('() => Codeopolis.game.state.money')
    samples = []
    held_boundary=page.evaluate(dry_boundary)
    device.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':first['px'],'y':first['py']}]})
    page.evaluate(frame);expect_held_roads([first],held_boundary)
    # Deliberately skip the middle tile in a single fast input sample.
    for pt in points[2:]:
        device.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':pt['px'],'y':pt['py']}]})
        page.evaluate(frame)
        samples.append(page.evaluate(camera))
    expect_held_roads(points,held_boundary)
    device.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    page.evaluate(frame)
    assert page.evaluate(road_state)==before_stroke and page.evaluate(dry_boundary)==held_boundary and not page.evaluate(saved_roads)
    confirm_road(page,True);expect_preview_retired()
    samples.append(page.evaluate(camera))
    assert all(sample==anchor for sample in samples), ('Road paint must not move the camera',anchor,samples)
    expect(undo).to_have_attribute('title','Undo Paint road stroke')
    painted=page.evaluate(road_state)
    assert painted['edits']==before_stroke['edits']+1, painted
    road_set={tuple(x) for x in painted['roads']}
    expected={(pt['x'],pt['y']) for pt in points}
    assert road_set==expected, ('A steady stroke must paint the exact endpoints and middle',road_set,expected)
    assert all(painted[k]==before_stroke[k] for k in ('resources','structures','solved'))
    assert page.evaluate('() => Codeopolis.game.state.money') >= cash_before, 'Road paint unexpectedly debited cash'
    assert set(page.evaluate(saved_roads))=={f'{x},{y}' for x,y in expected}
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-road-stroke.png')))
    hit=page.evaluate(inspect)
    page.touchscreen.tap(hit['x'],hit['y'])
    expect(hud).not_to_be_visible()
    undo.tap()
    undone=page.evaluate(road_state)
    assert undone==before_stroke, ('One Undo must erase the stroke without touching the paid plot',before_stroke,undone)
    expect(more).to_have_attribute('aria-expanded','false')
    assert not page.evaluate(saved_roads)
    assert page.evaluate("() => Codeopolis.game.world.world.tool.mode")=='inspect'
    expect(hud).not_to_be_visible()
    expect(page.locator('#p1BuildingCatalog')).not_to_be_visible()
    if page.viewport_size=={'width':390,'height':500}:
        # A mouse drag on the same playable canvas must not reclaim the camera.
        fab.tap()
        expect(hud).to_contain_text('Tap or drag to plan. Build or Erase roads confirms.')
        expect(fab).to_have_text('✓ Road mode')
        points=page.wait_for_function(map_points).json_value()
        a,b,c=points
        anchor=page.evaluate(camera)
        held_boundary=page.evaluate(dry_boundary)
        page.mouse.move(a['px'],a['py'])
        page.mouse.down()
        page.mouse.move(c['px'],c['py'])
        page.evaluate(frame)
        expect_held_roads(points,held_boundary)
        assert page.evaluate(camera)==anchor, 'Mouse paint moved the camera'
        page.mouse.up()
        page.evaluate(frame)
        assert page.evaluate(road_state)==before_stroke and page.evaluate(dry_boundary)==held_boundary and not page.evaluate(saved_roads)
        confirm_road(page,True,mouse=True);expect_preview_retired()
        assert {tuple(x) for x in page.evaluate(road_state)['roads']}=={(pt['x'],pt['y']) for pt in points}
        done.tap()
        undo.tap()
        assert page.evaluate(road_state)==before_stroke

        # Adding a second finger during paint cancels the uncommitted stroke
        # instead of leaving half a road or discarding the usual pinch zoom.
        fab.tap()
        a,b,c=page.wait_for_function(map_points).json_value()
        def finger(pt, number, x_offset=0):
            return {'x':pt['px']+x_offset,'y':pt['py'],'id':number}
        def touch(kind, *fingers):
            device.send('Input.dispatchTouchEvent', {'type':kind,'touchPoints':list(fingers)})
            page.evaluate(frame)
        held_boundary=page.evaluate(dry_boundary)
        touch('touchStart',finger(a,0))
        expect_held_roads([a],held_boundary)
        touch('touchMove',finger(b,0))
        expect_held_roads([a,b],held_boundary)
        zoom=page.evaluate(camera)[2]
        touch('touchStart',finger(b,0),finger(c,1))
        expect_preview_retired()
        assert page.evaluate(road_state)==before_stroke
        assert page.evaluate(dry_boundary)==held_boundary and not page.evaluate(saved_roads)
        dx=1 if c['px']>b['px'] else -1
        touch('touchMove',finger(b,0,-10*dx),finger(c,1,10*dx))
        touch('touchEnd')
        expect_preview_retired()
        assert page.evaluate(camera)[2]>zoom, 'Pinch must still zoom in Road mode'
        assert page.evaluate(road_state)==before_stroke, 'A pinch must not leave paint or an Undo entry'
        assert page.evaluate(dry_boundary)==held_boundary and not page.evaluate(saved_roads)
        done.tap()
        page.evaluate(frame)
        points=page.wait_for_function(map_points).json_value()
        a,c=points[0],points[-1]
        anchor=page.evaluate(camera)
        for first,last in ((a,c),(c,a)):
            touch('touchStart',finger(first,0))
            touch('touchMove',finger(last,0))
            touch('touchEnd')
            if page.evaluate(camera)[:2]!=anchor[:2]:
                break
        assert page.evaluate(camera)[:2]!=anchor[:2], 'Done must restore ordinary one-finger pan'
        assert page.evaluate(road_state)==before_stroke
        print('390x500 touch and mouse: steady dry Road preview and exact commit, pinch discards pre-release plan, Done restores pan: OK',flush=True)
    # On exit Done is absent from hit-testing and the ordinary Build control
    # remains usable; returning to Roads must not reopen More.
    assert hud.evaluate("""h=>h.getClientRects().length===0""")
    build=page.locator('#p1BuildFab')
    expect(build).to_be_visible()
    build.tap()
    catalog=page.locator('#p1BuildingCatalog')
    expect(catalog).to_be_visible()
    catalog.get_by_role('button',name='Close building catalog',exact=True).tap()
    expect(catalog).not_to_be_visible()
    print(f"Road planner Done {page.viewport_size} {'reduced' if reduced else 'normal'}: clear of wrapped dock, touch closes without opening More, steady exact connected road stroke saved and one Undo: OK",flush=True)
    if page.viewport_size=={'width':390,'height':500}:
        page.reload(wait_until='domcontentloaded')
        expect(fab).to_be_visible(timeout=25000)
        restored=page.evaluate(road_state)
        assert restored['structures']==baseline['structures'] and not restored['roads']
        expect(connect).to_be_visible()
        connect.tap()
        expect(hud).to_be_visible()
        expect(hud.get_by_text('Housing Block connected',exact=True)).not_to_be_visible()
        page.wait_for_function('''() => {
          const button=document.querySelector('.p1-road-locate:not([hidden])');
          const guide=document.querySelector('.p1-first-road-guide:not([hidden])');
          return !!(button||guide);
        }''')
        assert page.evaluate(road_state)==restored
        print('First-road locator after cold reload: paid House saved, undone connection absent, no implicit edit and a clear road action: OK',flush=True)
        cold_neighborhood()



def find_last_neighborhood_job(page, placed, placed_card, editor, submit, viewport, out, job_brief=None):
    shortcut = page.get_by_role('button', name='Find my last job', exact=True)
    expect(shortcut).not_to_be_visible()
    placed_card.get_by_role('button', name='Start next coding job', exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    if job_brief:
        expect(page.locator('#challengeTab')).to_contain_text(job_brief)
    expect(submit).to_be_enabled(timeout=60000)
    editor.fill(SECOND_SOLUTION)
    submit.tap()
    back = page.locator('#rewardOverlay').get_by_role('button', name='Back to your block →', exact=True)
    expect(back).to_be_visible(timeout=14000)
    awarded = snapshot(page)
    growth = growth_ledger(page)
    assert 'valid-parens' in awarded['solved'], awarded
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    R14.switch_view(page, 'city')
    R14.wait_city(page)
    manager = page.locator('#p1BuildingManager')
    expect(manager).not_to_be_visible()
    expect(shortcut, 'Cold-reloaded City needs a visible Find my last job action after a real neighborhood solve').to_be_visible(timeout=4500)
    assert shortcut.evaluate("""el=>{
      const r=el.getBoundingClientRect(),tabs=document.querySelector('#codeopolisIonicShell ion-tab-bar').getBoundingClientRect();
      return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=tabs.top
        && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), 'Find must own its 44px target above the tab bar'
    read_dock = """el=>{
      const d=el.closest('.hud-dock'), controls=[...d.children].map(b=>{
        const r=b.getBoundingClientRect();
        return {label:b.textContent.trim(), width:r.width, height:r.height, y:r.top+r.height/2,
          owned:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
      }).filter(r=>r.height);
      const centers=controls.map(r=>r.y).sort((a,b)=>a-b);
      const rows=centers.filter((y,i)=>!i||y-centers[i-1]>20).length;
      return {rows,height:d.offsetHeight,controls};
    }"""
    dock = shortcut.evaluate(read_dock)
    assert dock['rows'] <= 2 and dock['height'] <= 115, f'The optional shortcut must not add a third dock row: {dock}'
    if viewport[0] <= 420:
        # Wider system/fallback fonts must not reintroduce a third row.
        wide_metrics = page.add_style_tag(content='.hud-dock:not(.hud-dock-open) > button { font-family: monospace !important; letter-spacing: 1.2px !important; }')
        try:
            stressed = shortcut.evaluate(read_dock)
            assert stressed['rows'] <= 2 and stressed['height'] <= 115 and all(b['owned'] and min(b['width'], b['height']) >= 44 for b in stressed['controls']), f'Wider font metrics must retain two usable rows: {stressed}'
            print(f"Narrow last-job dock, wider fallback: {stressed['rows']} rows / {stressed['height']}px; {len(stressed['controls'])} intact 44px targets: OK", flush=True)
        finally:
            wide_metrics.evaluate('el=>el.remove()')
    cam = """()=>{const c=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
      return [c.scrollX,c.scrollY,c.zoom,!!c.panEffect.isRunning]}"""
    page.wait_for_timeout(250)
    idle = page.evaluate(cam)
    page.wait_for_timeout(300)
    assert page.evaluate(cam) == idle and not idle[3], 'Opening City did not request a pan'
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out))
    if placed['id'] == 'park':
        shortcut.focus()
        shortcut.press('Enter')
    else:
        shortcut.tap()
    title = manager.locator('.p1-manager-title')
    expect(title).to_contain_text('Housing Block' if placed['id'] == 'house' else 'Recovery Park')
    expect(title).to_be_focused(timeout=8000)
    if placed['id'] == 'park':
        # Deliver the same exact-plot redraw a normal construction-complete
        # event can queue after the keyboard receipt handoff. This does not
        # modify the plot, pay a reward, or move either camera or selection.
        page.evaluate("p=>Codeopolis.events.emit('world:construction-complete',p)",placed)
        expect(title).to_be_focused(timeout=1200)
        # Later normal redraws must not steal focus once the player moves on.
        close = manager.get_by_role('button',name='Close',exact=True)
        close.focus()
        page.evaluate("p=>Codeopolis.events.emit('world:construction-complete',p)",placed)
        expect(title).not_to_be_focused()
        print('Park receipt redraw: exact focused title survives construction refresh without stealing later focus: OK',flush=True)
    receipt = manager.get_by_role('region', name='Neighborhood jobs', exact=True)
    expect(receipt).to_contain_text('Address records checked' if placed['id'] == 'house' else 'Park route signs checked')
    next_job = manager.get_by_role('region', name='Next neighborhood job', exact=True).locator('button').first
    expect(next_job).to_be_in_viewport()
    if out:
        page.screenshot(path=str(out.with_name(out.stem+'-receipt.png')))
    assert next_job.evaluate("""el=>{
      const r=el.getBoundingClientRect();
      return r.height>=44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), 'Reopening the receipt must keep the primary next-job button tappable'
    selected = page.evaluate("()=>Codeopolis.game.world.world.selected")
    assert selected == {'x':placed['x'],'y':placed['y']}, (selected,placed)
    found = snapshot(page)
    for key in ('solved','resources','xp','placed','structures'):
        assert awarded[key] == found[key], (key, awarded, found)
    assert growth_ledger(page) == growth
    # The job can be earned while the building is still under construction.
    # Wait for normal completion before attempting this test-only replacement:
    # the real world API correctly refuses to unplace an active build.
    # Simulate a real construction refresh from the selected plot between
    # pointerdown and click. Close must keep its original pointer target.
    manager.evaluate("""(el,plot)=>el.addEventListener('pointerdown',e=>{
      if(e.target.closest('.p1-manager-close'))Codeopolis.events.emit('world:construction-complete',plot);
    },{once:true})""",placed)
    manager.get_by_role('button', name='Close', exact=True).tap()
    expect(manager).not_to_be_visible()
    expect(shortcut).to_be_visible()
    page.wait_for_function("""({x,y})=>!Codeopolis.game.world.constructionJobAt(x,y)""",
                           arg=placed, timeout=35000)
    # Only after the real positive route: replace the original on the same tile.
    replaced = page.evaluate("""({x,y,id})=>{
      const w=Codeopolis.game.world, before=w.tile(x,y)?.placedAt;
      const removed=w.unplaceBuilding(x,y);
      if(!removed.ok)throw new Error('fixture: cannot remove old plot: '+removed.reason);
      const added=w.placeBuilding(id,x,y,{construction:false});
      if(!added.ok)throw new Error('fixture: cannot build replacement: '+added.reason);
      const after=w.tile(x,y);
      return {before, after:after?.placedAt, id:after?.buildingId};
    }""",placed)
    assert replaced['id'] == placed['id'] and replaced['after'] > replaced['before'], replaced
    expect(manager).not_to_be_visible()
    # Inspect the button's own hidden state so a panel overlay cannot mask a regression.
    expect(page.locator('.r4-last-job-fab')).to_have_attribute('hidden', '')
    page.evaluate('({x,y})=>Codeopolis.game.world.select(x,y)', placed)
    expect(manager).to_be_visible()
    expect(receipt).not_to_be_attached()
    print(f"Find my last job {placed['id']} {viewport[0]}x{viewport[1]} touch: real solve, reload, 44px shortcut, original receipt and focus, next job, no new credit, replacement excluded: OK", flush=True)


def check_surround_backing(page, *, phase):
    # Passive proof on the actual Phaser Canvas renderer, not a synthetic save
    # or an injected scene refresh. The placement path must retain the same
    # shared texture across real world redraws.
    observed=page.wait_for_function("""() => {
      const scene=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      const texture=scene?.textures?.get('city-surround-chunk');
      const image=texture?.getSourceImage?.();
      const chunks=scene?.children?.list?.filter(o=>o.name==='terrain-surround-chunk')||[];
      if(!image||chunks.length!==48)return null;
      const previous=window.__surroundBacking, oldChunks=window.__surroundChunks||[];
      const retired=oldChunks.every(c=>chunks.includes(c)||!c.active);
      window.__surroundBacking=texture;window.__surroundChunks=chunks;
      const textures=Object.values(scene.textures.list);
      return {retired,landscapeTextures:textures.filter(t=>t.key==='city-surround-chunk').length,
        oldLandscape:textures.filter(t=>{const src=t.getSourceImage?.();return src?.width===4096&&src?.height===3072}).length,
        dimensions:[image.width,image.height],same:!previous||previous===texture,
        backend:Codeopolis.phaserCity.rendererBackend,
        shared:chunks.every(c=>c.texture===texture&&!c.input),
        aligned:chunks.every(c=>((c.x-scene.layout.originX)%512)===0&&((c.y-scene.layout.originY)%512)===0),
        oversized:scene.children.list.some(o=>o.type==='TileSprite'&&o.canvas?.width*o.canvas?.height>512*512)};
    }""",timeout=12000).json_value()
    assert observed=={'dimensions':[512,512],'same':True,'backend':'canvas',
                       'shared':True,'aligned':True,'oversized':False,'retired':True,
                       'landscapeTextures':1,'oldLandscape':0},(phase,observed)
    print(f'City allocation {page.viewport_size} {phase}: one shared 512×512 landscape texture, no world-sized TileSprite: OK',flush=True)


def check_placement_reopen(page, shell, placed_card, editor, final, source, assemble_piece, later_view, preview_url=None):
    orig = final['structures'][0]
    page.reload(wait_until='domcontentloaded')
    # wait_city() switches tabs; never use it to assert what startup selected.
    expect(shell).to_have_attribute('data-view', 'city', timeout=12000)
    expect(placed_card.get_by_role('button', name='Start next coding job', exact=True)).to_be_visible(timeout=20000)
    reloaded = snapshot(page)
    for key in ('cash', 'resources', 'solved', 'xp', 'starterGrants', 'structures'):
        assert reloaded[key] == final[key], (key, final, reloaded)
    assert reloaded['structures'] == [orig]
    check_surround_backing(page,phase='cold reopen of paid plot')
    assert page.evaluate('() => Codeopolis.game.state.current') == 'two-sum'
    page.locator('#codeopolisIonicTabs ion-tab-button[data-tab="challenge"]').tap()
    expect(shell).to_have_attribute('data-view', 'challenge')
    if assemble_piece:
        panel = page.locator('[data-phone-practice]')
        expect(panel.locator('[data-pp-piece="no"]')).to_be_visible()
        panel.get_by_role('button', name='Keep typed draft', exact=True).tap()
    expect(editor).to_have_value(source)
    expect(page.locator('[data-pp-paid-starter]')).not_to_be_visible()
    if later_view == 'learning':
        page.locator('#codeopolisIonicTabs ion-tab-button[data-tab="learning"]').tap()
    expect(shell).to_have_attribute('data-view', later_view)
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_have_attribute('data-view', later_view, timeout=12000)
    assert snapshot(page)['structures'] == [orig]
    if preview_url:
        purl=preview_url+('&' if '?' in preview_url else '?')+'r14qa=1'
        page.goto(purl,wait_until='domcontentloaded')
        expect(shell).to_have_attribute('data-view', later_view, timeout=20000)
        assert snapshot(page)['structures']==[orig]
        print(f'Opt-in City respects the saved {later_view} tab and exact paid plot: OK',flush=True)
    print(f'Starter City reopen {orig["id"]}: exact paid plot and drafts, no new job or charge, later {later_view} wins: OK', flush=True)


def run(browser, url, cache, out, building, entry='map', reduced_motion='no-preference',
        viewport=(390,844), catalog_only=False, stack_recall=None, return_motion=None, second_assemble=False,
        first_placement=False, followup_assemble=False, road_planner=False, copied_stack_lesson=False, find_last_job=False,
        after_first_placement=None, before_first_solve=None, starter_resume=False, check_next_move=False, check_reopen=False, map_entry_check=False, saved_reduced_motion=False):
    context = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, reduced_motion=reduced_motion,
                                  is_mobile=True, has_touch=True, service_workers='block')
    if cache:
        # Optional byte-identical upstream runtime assets for a restricted test network.
        def local_asset(route):
            name = Path(urlparse(route.request.url).path).name
            file = cache / name
            if not file.is_file():
                route.continue_()
                return
            mime = {'.js': 'text/javascript', '.mjs': 'text/javascript',
                    '.wasm': 'application/wasm', '.json': 'application/json'}.get(file.suffix, 'application/octet-stream')
            route.fulfill(path=file, headers={'Content-Type': mime, 'Access-Control-Allow-Origin': '*'})
        context.route('https://cdn.jsdelivr.net/pyodide/v314.0.3/full/**', local_asset)
        context.route('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js', local_asset)
    # Match the preexisting route: no game progress or Comfort preference seeded.
    context.add_init_script("""() => {
      if (!localStorage.getItem('codeopolis-save')) {
        localStorage.setItem('codeopolis-save', JSON.stringify({quality:{onboardingDone:true}}));
      }
    }""")
    page = context.new_page()
    # Code/Assemble-specific journeys explicitly enter Code; the map-entry
    # route deliberately leaves the default unqualified.
    if entry != 'map' and 'start' not in parse_qs(urlparse(url).query):
        url += ('&' if '?' in url else '?') + 'start=code'
    page.goto(url + ('&' if '?' in url else '?') + 'r14qa=1', wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    preview_entry=map_entry_check and parse_qs(urlparse(url).query).get('start')==['city']
    if map_entry_check:
        shell = page.locator('#codeopolisIonicShell')
        if preview_entry:
            expect(shell).to_have_attribute('data-view', 'city')
            expect(page.locator('main.app > .top')).not_to_be_visible()
            print(f'Opt-in City starts on the real mobile map {viewport[0]}x{viewport[1]}: OK',flush=True)
        else:
            expect(shell).to_have_attribute('data-view', 'city')
            expect(page.locator('main.app > .top')).not_to_be_visible()
            print(f'Default City starts on the real mobile map {viewport[0]}x{viewport[1]}: OK',flush=True)
    R14.wait_city(page)
    before = snapshot(page)
    assert before['placed'] == 0 and not before['solved'] and before['stage'] == 'earn', before
    if catalog_only:
        check_placed_building_count(page, 0, 'fresh city')
    if entry == 'map':
        starter = page.locator('.r4-start-panel')
        target = starter.locator('[data-r4-earn]')
        if map_entry_check:
            expect(target).to_have_text('Earn supplies for your first building', timeout=3500)
            expect(starter).to_contain_text('Housing Block')
            expect(starter).to_contain_text('Recovery Park')
            expect(starter.locator('.r4-goal-art')).to_be_visible(timeout=12000)
            expect(starter.locator('.r4-goal-art canvas')).to_have_count(2)
            assert target.evaluate("""el => {
              const r=el.getBoundingClientRect(), footer=document.querySelector('#codeopolisIonicTabs').getBoundingClientRect();
              return r.width>=44 && r.height>=44 && el.closest('.r4-start-panel').getBoundingClientRect().bottom<=footer.top-4 && r.bottom<=footer.top
                && r.top>=innerHeight*.5
                && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }"""), 'Starter action is not thumb-reachable above the real City tabs'
            if out:
                out.parent.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(out.with_name(f'{out.stem}-city{out.suffix}')))
        target.tap()
    else:
        R14.switch_view(page, 'challenge')
    editor = page.locator('#challengeTab #editor')
    expect(editor).to_be_visible(timeout=25000)
    expect(editor).to_have_value(re.compile(r'^def two_sum\('))
    if starter_resume: expect(page.locator('[data-pp-paid-starter]')).not_to_be_visible()
    if preview_entry:
        assert 'start' not in parse_qs(urlparse(page.url).query)
    if map_entry_check:
        expect(page.get_by_role('button',name='Assemble',exact=True).filter(visible=True)).to_be_visible()
        draft=SOLUTION+'# Keep the City job draft.\n'
        editor.fill(draft)
        page.locator('#challengeTab').get_by_role('button',name=re.compile('Run tests')).tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests passed',timeout=60000)
        unchanged=snapshot(page)
        for k in ('resources','cash','solved','xp','starterGrants','structures'):
            assert unchanged[k]==before[k], (k, before[k], unchanged[k])
        shell.locator('ion-tab-button[data-tab="city"]').tap()
        expect(starter.locator('.r4-goal-art')).to_be_visible()
        starter.get_by_role('button',name='Resume starter coding job',exact=True).tap()
        expect(editor).to_have_value(draft)
    if first_placement or road_planner:
        page.wait_for_function("() => !!Codeopolis.game?.phase11?.onboarding && !!Codeopolis.CityGameFeel",timeout=25000)
        if saved_reduced_motion:
            # Use the normal application preference setter/persistence, not an
            # init-script assumption or gameplay fixture. Observe both values.
            setting_before=page.evaluate("""()=>({
              os:matchMedia('(prefers-reduced-motion: reduce)').matches,
              saved:Codeopolis.game.state.quality.reducedMotion,
              persisted:JSON.parse(localStorage.getItem('codeopolis-save')||'{}').quality?.reducedMotion
            })""")
            assert setting_before['os'] is False,setting_before
            page.evaluate("()=>Codeopolis.game.phase11.ui.setPref('reducedMotion',true)")
            setting_after=page.evaluate("""()=>({
              os:matchMedia('(prefers-reduced-motion: reduce)').matches,
              saved:Codeopolis.game.state.quality.reducedMotion,
              persisted:JSON.parse(localStorage.getItem('codeopolis-save')||'{}').quality?.reducedMotion,
              effective:Codeopolis.CityPayoff.reducedMotion()
            })""")
            assert setting_after=={'os':False,'saved':True,'persisted':True,'effective':True},(setting_before,setting_after)
            print('Saved Comfort toggled through ordinary app preference persistence with OS motion enabled:',setting_after,flush=True)
    if first_placement:
        page.evaluate("""() => {
          const C=Codeopolis,cam=C.phaserCity.game.scene.getScene('CodeopolisCity').cameras.main;
          window.__hiddenSolveMotions=[];
          for(const method of ['pan','shake']){
            const original=cam[method];
            cam[method]=function(...args){
              if(document.querySelector('#codeopolisIonicShell').dataset.view==='challenge')
                window.__hiddenSolveMotions.push(method);
              return original.apply(this,args);
            };
          }
        }""")
    if before_first_solve:
        before_first_solve(page, editor)
    submit = page.locator('#challengeTab').get_by_role('button', name='Submit mission', exact=True)
    expect(submit).to_be_enabled(timeout=60000)

    if entry == 'assemble':
        step = assemble_first_win(page, editor, before)
    else:
        editor.fill('def two_sum(nums, target):\n    return [-1, -1]\n')
        submit.tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=20000)
        failed = snapshot(page)
        assert failed['stage'] == ('solve' if entry == 'map' or before_first_solve else 'earn') and failed['solved'] == before['solved'], failed
        assert failed['resources'] == before['resources'] and failed['placed'] == 0, failed
        assert failed['cash'] == before['cash'] and failed['xp'] == before['xp'], failed

        editor.fill(SOLUTION)
        submit.tap()
        try:
            page.wait_for_function("""() => Codeopolis.game.state.solved.includes('two-sum')
              && Codeopolis.game.state.r4Construction?.stage === 'build'""", timeout=25000)
        except PlaywrightTimeoutError as error:
            raise AssertionError('Correct Python did not return to a build-ready city: ' + json.dumps(snapshot(page))) from error
        step = page.locator('#rewardOverlay').get_by_role('button', name='Choose your first building →', exact=True)
    after = snapshot(page)
    print('First honest solve:', json.dumps(after), flush=True)
    assert any(after['resources'][k] > before['resources'].get(k, 0) for k in after['resources']), after
    buildable = [r['id'] for r in after['catalog'] if r['available']]
    blockers = []
    if not {'house', 'park'}.issubset(buildable):
        blockers.append('the first pass did not fund a real choice of Housing Block or Recovery Park')
    if after['placed'] != before['placed']:
        blockers.append('the game placed a building before the player chose or tapped a lot')
    assert not blockers, '; '.join(blockers) + ': ' + json.dumps(after)
    if first_placement:
        assert page.evaluate("() => window.__hiddenSolveMotions.length===0"), page.evaluate("() => window.__hiddenSolveMotions")
        print('Real Python solve did not pan or shake the hidden City camera: OK',flush=True)
    # The reward button, not a fallback navigation or an automatic popup, must open the shop.
    expect(step).to_be_visible(timeout=12000)
    if entry != 'assemble':
        assert_solve_mentor(page, assisted=False)
    expect(page.locator('#rewardCard .reward-city-growth')).to_have_count(0)
    catalog = page.locator('#p1BuildingCatalog')
    expect(catalog).not_to_be_visible()
    if entry != 'assemble':
        step.scroll_into_view_if_needed()
        assert step.evaluate("""b=>{
          const r=b.getBoundingClientRect();
          return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }"""), 'First-build reward must own its real touch center before City comes to the foreground'
    step.tap()
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
    R14.wait_city(page)
    expect(catalog).to_be_visible(timeout=12000)
    expect(catalog.get_by_role('heading', name='Choose your first building', exact=True)).to_be_visible()
    expect(page.locator('.r4-start-panel .r4-goal-art')).not_to_be_visible()
    if entry != 'assemble':
        print(f'Starter reward foreground {viewport[0]}x{viewport[1]}: touch owns the reward action and opens Build: OK', flush=True)
    choices = catalog.get_by_role('region', name='First building options', exact=True)
    expect(catalog.locator('#p1CatalogTile')).to_contain_text('Starter supplies cover either build')
    expect(choices.locator('[data-build-id]')).to_have_count(2)
    expect(choices).to_contain_text('+25 base housing capacity')
    expect(choices).to_contain_text('-1 energy')
    expect(choices).to_contain_text('+8 happiness')
    expect(catalog.locator('#p1CatalogTile')).to_contain_text('Both lead to Valid Parentheses.')
    targets = {'house':'address records', 'park':'park route signs'}
    for option, target in targets.items():
        card = choices.locator('article').filter(has=page.locator(f'[data-build-id="{option}"]'))
        preview = card.locator('.p1-starter-job-preview')
        expect(preview).to_have_text(f'City job: check {target}')
        expect(preview).to_be_in_viewport(ratio=1)
        assert preview.evaluate('''node=>{
          const r=node.getBoundingClientRect(),clip=node.closest('.p1-catalog-grid').getBoundingClientRect();
          return r.top>=clip.top-1&&r.bottom<=clip.bottom+1&&node.scrollWidth<=node.clientWidth+1;
        }'''), f'{option} job preview must be readable before paying'
    expect(catalog.locator('article').filter(has=page.locator('[data-build-id="market"]')).locator('.p1-starter-job-preview')).to_have_count(0)
    assert snapshot(page)==after, 'reading the previews cannot spend resources, earn credit, or change the map'
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out.with_name(f'{out.stem}-choices{out.suffix}')))
    if not road_planner:
        assert_starter_art(page, choices)
    visible = choices.locator('[data-build-id]').evaluate_all("""buttons => buttons.map(b => {
        const r = b.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        return {id: b.dataset.buildId, x, y, touchable: r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(x, y))};
    })""")
    assert [x['id'] for x in visible] == ['house', 'park'], visible
    assert visible[0]['x'] < visible[1]['x'] and all(x['touchable'] for x in visible), visible
    expect(catalog.locator('[data-build-id="market"]')).to_have_count(1)
    build = catalog.locator(f'[data-build-id="{building}"]')
    expect(catalog.locator('[data-build-id="park"]')).to_be_enabled(timeout=12000)
    expect(build).to_be_enabled(timeout=12000)
    if first_placement:
        page.evaluate("""id=>{
          const C=Codeopolis,scene=C.phaserCity.game.scene.getScene('CodeopolisCity');
          window.__firstPlacementSpend=[];window.__firstPlacementMotion=[];let when='placement';
          C.events.on('economy:spent',r=>{
            if(r.source===`building:${id}`)window.__firstPlacementSpend.push(r);
          });
          C.events.on('world:construction-complete',e=>{if(e.id===id)when='completed'});
          for(const method of ['pan','zoomTo']){
            const original=scene.cameras.main[method];
            scene.cameras.main[method]=function(...args){
              window.__firstPlacementMotion.push({method,when});
              return original.apply(this,args);
            };
          }
          document.addEventListener('pointerdown',e=>{
            const button=e.target.closest('.r4-start-panel[data-starter-building] [data-r4-earn]');
            if(!button)return;
            const cue=scene.firstPaidPlacementCue;
            window.__firstPlacementNextTouch={
              trusted:e.isTrusted,type:e.pointerType,duringCue:!!cue?.active&&cue.alpha>=.25,
              building:button.closest('[data-starter-building]').dataset.starterBuilding,
              at:performance.now(),alpha:cue?.alpha??null
            };
          },true);
        }""",building)
    starter_prices = starter_price_before_purchase(page, choices)
    build.tap()
    expect(catalog).not_to_be_visible()
    page.wait_for_function("""() => Codeopolis.game.world.world.tool?.mode === 'building'""")
    expect(page.locator('.r4-start-panel')).not_to_be_visible(timeout=5000)
    building_name = 'Housing Block' if building == 'house' else 'Recovery Park'
    placement_prompt = page.locator('.p1-placement-hud')
    instruction = placement_prompt.get_by_text(f'Tap an empty tile to place {building_name}', exact=True)
    expect(instruction).to_be_visible(timeout=5000)
    assert placement_prompt.evaluate("""hud => {
      const r = hud.getBoundingClientRect(), b = hud.querySelector('[data-placement-cancel]').getBoundingClientRect();
      const t = hud.querySelector('[data-placement-title]').getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
        && b.width >= 44 && b.height >= 44
        && hud.querySelector('[data-placement-cancel]').contains(document.elementFromPoint(b.x + b.width/2, b.y + b.height/2))
        && document.elementFromPoint(t.x + t.width/2, t.y + t.height/2)?.tagName === 'CANVAS';
    }"""), 'Starter instruction must stay in view and allow map taps through the label'
    if check_reopen and not starter_resume:
        paid = snapshot(page)
        starter_price_matches_purchase(page, building, starter_prices, viewport)
        page.wait_for_timeout(450)
        misses = R14.aimed_map_points(page, rejected=True)
        assert misses, 'need an uncovered invalid tile on the real placement map'
        page.evaluate("""() => {window.__starterRejected=null;
          Codeopolis.events.once('placement:rejected', e => window.__starterRejected=e.reason)
        }""")
        page.touchscreen.tap(misses[0]['px'], misses[0]['py'])
        page.wait_for_function('() => !!window.__starterRejected', timeout=8000)
        expect(instruction).to_be_visible()
        assert snapshot(page) == paid
        placement_prompt.get_by_role('button', name='Cancel', exact=True).tap()
        page.reload(wait_until='domcontentloaded')
        shell = page.locator('#codeopolisIonicShell')
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=12000)
        expect(placement_prompt).not_to_be_visible()
        source = editor.input_value()
        R14.wait_city(page)
        assert snapshot(page) == paid
        page.locator('[data-r4-earn]').tap()
        expect(instruction).to_be_visible()
        expect(catalog).not_to_be_visible()
        print('Starter City reopen: rejected map tile and Cancel keep default Code and paid inventory: OK', flush=True)
    if starter_resume:
        other = 'park' if building == 'house' else 'house'
        paid = snapshot(page)
        starter_price_matches_purchase(page, building, starter_prices, viewport)
        expect(placement_prompt.locator('[data-placement-status]')).to_have_text('Select a tile, then Build. Cancel saves this building for later.')
        placement_prompt.get_by_role('button', name='Cancel', exact=True).tap()
        expect(placement_prompt).not_to_be_visible()
        for reloading in (False, True):
            if reloading:
                page.reload(wait_until='domcontentloaded')
                page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
                R14.wait_city(page)
            expect(page.locator('.r4-start-panel')).to_contain_text(f'{building_name} is already paid for')
            assert snapshot(page) == paid, (paid, snapshot(page))
            resume = page.locator('[data-r4-earn]')
            expect(resume).to_have_text('Resume first placement')
            resume.tap()
            expect(instruction, 'City Resume must go straight to the paid tile picker').to_be_visible()
            expect(catalog).not_to_be_visible()
            assert snapshot(page) == paid, (paid, snapshot(page))
            placement_prompt.get_by_role('button', name='Cancel', exact=True).tap()
            expect(placement_prompt).not_to_be_visible()
            # The real receipt opens the paid starter sheet, not the City FAB.
            compare = page.locator('.r4-start-panel').get_by_role('button', name='Open Build', exact=True)
            close_catalog = catalog.get_by_role('button', name='Close building catalog', exact=True)
            if reloading:
                compare.focus()
                page.keyboard.press('Enter')
            else:
                compare.tap()
            expect(catalog).to_be_visible()
            if reloading:
                expect(close_catalog, 'Keyboard Open Build must focus inside the paid starter sheet').to_be_focused()
                page.keyboard.press('Tab')
                expect(choices.locator(f'[data-build-id="{building}"]')).to_be_focused()
                page.keyboard.press('Escape')
                expect(catalog).not_to_be_visible()
                expect(compare).to_be_focused()
                page.keyboard.press('Enter')
                expect(close_catalog).to_be_focused()
            expect(catalog).not_to_contain_text('Starter supplies cover either build')
            owned = choices.locator(f'[data-build-id="{building}"]')
            expect(owned).to_have_accessible_name(f'Place your paid {building_name}')
            expect(owned).to_have_text(f'Place your paid {building_name}')
            assert choices.locator('[data-build-id]').first.get_attribute('data-build-id') == building
            alternate = choices.locator(f'[data-build-id="{other}"]')
            expect(alternate).to_be_disabled()
            expect(alternate).to_have_text('Need 🪵 3 Materials')
            if not reloading:
                catalog.get_by_role('button', name='Close building catalog').tap()
        page.keyboard.press('Enter')
        expect(catalog).not_to_be_visible()
        expect(compare).to_be_focused()
        assert snapshot(page) == paid, 'Keyboard dismissal must not spend or place'
        print(f'Paid {building} Build keyboard {viewport}: enters Close, tabs to paid choice, Escape and Enter restore the real opener after reload: OK', flush=True)
        R14.switch_view(page, 'challenge')
        overlay=page.locator('#rewardOverlay.show .reward-close')
        if overlay.is_visible(): overlay.tap()
        source = SOLUTION + '# Keep this separate typed draft\n'
        editor.fill(source)
        editor.blur()
        panel = page.locator('[data-phone-practice]')
        switcher = page.locator('#challengeTab .pp-switch')
        switcher.get_by_role('button', name='Assemble', exact=True).tap()
        panel.locator('[data-pp-tile="no"]').tap()
        panel.get_by_role('button', name='Add to end', exact=True).tap()
        panel.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(source)
        editor.blur()
        page.reload(wait_until='domcontentloaded')
        shell=page.locator('#codeopolisIonicShell')
        shell.wait_for(state='visible', timeout=20000)
        expect(shell).to_have_attribute('data-view','challenge')
        shortcut=page.get_by_role('button',name=f'Place your paid {building_name}',exact=True)
        expect(shortcut).to_be_visible(timeout=25000)
        expect(editor).to_have_value(source)
        switcher.get_by_role('button', name='Assemble', exact=True).tap()
        expect(panel.locator('[data-pp-piece="no"]')).to_be_visible()
        panel.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(source)
        editor.blur()
        if check_reopen:
            switcher.get_by_role('button', name='Assemble', exact=True).tap()
            expect(panel.locator('[data-pp-piece="no"]')).to_be_visible()
        shortcut.scroll_into_view_if_needed()
        assert shortcut.evaluate("""b=>{const r=b.getBoundingClientRect();
          return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }"""), 'the named Code shortcut must own a 44px touch target'
        page.evaluate("""() => {
          window.__resumeSpends=[];
          Codeopolis.events.on('economy:spent',e=>{
            if(e.source.startsWith('building:'))window.__resumeSpends.push(e);
          });
        }""")
        keyboard = building == 'house' and not map_entry_check
        if map_entry_check:
            R14.wait_city(page)
            resume = page.locator('[data-r4-earn]')
            expect(resume).to_have_text('Resume first placement')
            expect(page.locator('.r4-start-panel .r4-goal-art')).not_to_be_visible()
            assert resume.evaluate("""b=>{const r=b.getBoundingClientRect(),footer=document.querySelector('#codeopolisIonicTabs').getBoundingClientRect();
              return Math.min(r.width,r.height)>=44&&b.closest('.r4-start-panel').getBoundingClientRect().bottom<=footer.top-4&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            }"""), 'City Resume must own its touch target and leave the tabs clear'
            resume.tap()
        elif keyboard:
            shortcut.focus()
            shortcut.press('Enter')
        else:
            shortcut.tap()
        expect(shell).to_have_attribute('data-view','city')
        expect(catalog).not_to_be_visible()
        expect(instruction).to_be_visible()
        cancel=placement_prompt.get_by_role('button', name='Cancel', exact=True)
        if keyboard:
            expect(cancel).to_be_focused()
        else:
            assert cancel.evaluate("""b=>{const r=b.getBoundingClientRect();
              return Math.min(r.width,r.height)>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            }"""), 'Cancel remains a reachable touch target'
        assert snapshot(page) == paid, (paid,snapshot(page))
    if first_placement and building == 'park':
        R14.switch_view(page, 'challenge')
        expect(placement_prompt).not_to_be_visible()
        R14.switch_view(page, 'city')
        expect(instruction).to_be_visible()
        before_cancel = snapshot(page)
        placement_prompt.get_by_role('button', name='Cancel', exact=True).tap()
        expect(placement_prompt).not_to_be_visible()
        for key in ('cash', 'resources', 'placed'):
            assert snapshot(page)[key] == before_cancel[key]
        page.locator('[data-r4-earn]').tap()
        expect(instruction).to_be_visible()
        expect(catalog).not_to_be_visible()
        print('Starter placement prompt park: hidden off City, cancel retains paid park, resume without another purchase: OK', flush=True)
    if catalog_only:
        check_placed_building_count(page, 0, 'paid but not placed')
        expect(instruction).to_be_visible()
    if map_entry_check:
        page.wait_for_function("""()=>{const layer=Codeopolis.phaserCity?.game?.scene?.getScene('CodeopolisCity')?.systemVenueLayer;
          return layer?.active&&layer.visible===false}""",timeout=8000)
    # Let the placement layout settle before calculating tap coordinates.
    page.wait_for_timeout(600)
    check_surround_backing(page,phase='before paid placement')
    if first_placement and out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-before.png')))
    page.evaluate("""() => {
       const view=document.querySelector('#codeopolisIonicShell');
       window.__placementTrace=[{event:'before tap',view:view.dataset.view}];
       new MutationObserver(records=>records.forEach(row=>window.__placementTrace.push({
          event:'view',old:row.oldValue,view:view.dataset.view
       }))).observe(view,{attributes:true,attributeFilter:['data-view'],attributeOldValue:true});
       for(const event of ['world:building-placed','placement:confirmed','placement:rejected','world:construction-complete','city-payoff:played']){
         Codeopolis.events.on(event,row=>window.__placementTrace.push({
           event,id:row?.id,type:row?.type,x:row?.x,y:row?.y,reason:row?.reason,view:view.dataset.view,
           presentation:row?.presentation,effect:row?.effect,shape:row?.shape,amount:row?.amount,
           placedAt:row?.placedAt,reducedMotion:row?.reducedMotion,at:performance.now()
         }));
       }
    }""")
    tried = set()
    for _ in range(8):
        aims = R14.aimed_map_points(page)
        target = next((point for point in aims if (round(point['px']), round(point['py'])) not in tried), None)
        assert target, f'No fresh uncovered map target after {len(tried)} attempts: {R14.diagnostics(page)}'
        tried.add((round(target['px']), round(target['py'])))
        after_index = page.evaluate('() => window.__placementTrace.length')
        tap_build(page,target,allow_rejection=True)
        try:
            receipt = page.wait_for_function("""({index,id}) => window.__placementTrace.slice(index).find(row =>
              row.id === id && (row.event === 'placement:confirmed' || row.event === 'placement:rejected'))
            """, arg={'index': after_index, 'id': building}, polling=50, timeout=10000).json_value()
        except PlaywrightTimeoutError as exc:
            trace = page.evaluate('() => window.__placementTrace')
            raise AssertionError(f'Map tap at {target} produced no {building} receipt: {trace}') from exc
        if receipt['event'] == 'placement:confirmed':
            break
        expect(instruction).to_be_visible()
        expect(placement_prompt.locator('[data-placement-status]')).to_contain_text(receipt['reason'])
    if not starter_resume and not check_reopen:
        starter_price_matches_purchase(page, building, starter_prices, viewport)
    expect(placement_prompt).not_to_be_visible()
    if map_entry_check:
        page.wait_for_function("""()=>{const layer=Codeopolis.phaserCity?.game?.scene?.getScene('CodeopolisCity')?.systemVenueLayer;
          return layer?.active&&layer.visible===true}""",timeout=8000)
    print(f'Starter placement prompt {building} {viewport}: visible step, map pass-through, 44px Cancel, dismissed on successful placement: OK', flush=True)
    final = snapshot(page)
    assert final['placed'] == 1 and final['structures'][0]['id'] == building, final
    assert final['resources']['materials'] < after['resources']['materials'], final
    check_surround_backing(page,phase='after paid placement')
    if viewport in ((320,390),(390,500)):
        check_venue_geometry(page,final['structures'][0],out)
    placed_card = page.locator(f'.r4-start-panel[data-starter-building="{building}"]')
    expect(placed_card.locator('[data-r4-title]')).to_contain_text(f'{building_name} placed')
    expect(placed_card).to_contain_text('Next job (optional)')
    expect(placed_card.get_by_role('button', name='Start next coding job', exact=True)).to_be_visible()
    expect(placed_card.locator('.r4-goal-art')).not_to_be_visible()
    if starter_resume:
        assert page.evaluate('() => window.__resumeSpends') == []
        for key in ('cash','resources','solved','xp','starterGrants'):
            assert final[key] == paid[key], (key,paid,final)
        if map_entry_check:
            print(f'City direct paid placement {building} {viewport[0]}x{viewport[1]}: one Resume tap, no catalog, both drafts, Cancel and reload, one plot and no second charge: OK', flush=True)
        if check_reopen:
            check_placement_reopen(page, shell, placed_card, editor, final, source, True, 'learning',
                                   preview_url=url if preview_entry else None)
            if map_entry_check:
                print(f'Map starter supplies {building} {viewport[0]}x{viewport[1]}: real City tap, same draft, no example/wrong rewards, paid resume and exact placed plot after reload: OK', flush=True)
            context.close()
            return
        print(f'Starter paid placement resume {building} {viewport[0]}x{viewport[1]}: real Python, original choices, Cancel, actual alternative shortfall, cold reload, one exact plot and no second debit: OK',flush=True)
        R14.switch_view(page,'challenge')
        expect(shortcut).not_to_be_visible()
        expect(editor).to_have_value(source)
        switcher.get_by_role('button', name='Assemble', exact=True).tap()
        expect(panel.locator('[data-pp-piece="no"]')).to_be_visible()
        print(f'Paid starter Code shortcut {building} {viewport[0]}x{viewport[1]}: cold Code, both drafts, named 44px direct placement, reachable Cancel, one exact lot and no second debit or stale shortcut: OK',flush=True)
        context.close()
        return
    if check_reopen:
        check_placement_reopen(page, shell, placed_card, editor, final, source, False, 'challenge')
        context.close()
        return
    if after_first_placement:
        after_first_placement(page, placed_card, editor)
        context.close()
        return
    if find_last_job:
        job_brief = ('Check the bracket pairs in the new address records.' if building == 'house'
                     else 'Check the bracket pairs in the park route signs.')
        find_last_neighborhood_job(page, final['structures'][0], placed_card, editor, submit, viewport, out, job_brief)
        page.locator('#p1BuildingManager').get_by_role('button', name='Close', exact=True).tap()
        page.locator('#p1BuildFab').tap()
        expect(catalog).to_be_visible()
        expect(catalog.locator('.p1-starter-job-preview')).to_have_count(0)
        print(f'Starter job preview {building} {viewport[0]}x{viewport[1]}: both choices before payment, one paid plot, matched real Python job and saved exact receipt, no ordinary catalog teaser: OK',flush=True)
        context.close()
        return
    if first_placement:
        check_first_paid_placement(page,final,after,placed_card,reduced_motion=='reduce' or saved_reduced_motion,out)
        if saved_reduced_motion:
            page.wait_for_function("()=>!!Codeopolis.game?.phase11?.onboarding")
            assert page.evaluate("()=>!matchMedia('(prefers-reduced-motion: reduce)').matches && Codeopolis.game.state.quality.reducedMotion===true && Codeopolis.CityPayoff.reducedMotion()")
            print('Saved Comfort remains enabled after actual paid placement and cold reload: OK',flush=True)
        context.close()
        return
    page.wait_for_function("""id=>window.__placementTrace.some(r=>r.event==='city-payoff:played'&&r.type==='complete'&&r.id===id)""", arg=building, timeout=42000)
    page.locator('.city-payoff-complete').wait_for(state='detached', timeout=8000)
    page.wait_for_function("""({id,x,y})=>{
      const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      return scene.buildingRefs.get(x+','+y)?.image?.frame?.name==='bld-'+id+'-1';
    }""", arg=final['structures'][0], timeout=8000)
    trace=page.evaluate("() => window.__placementTrace")
    print(entry, building, trace, flush=True)
    assert all(r.get('view') == 'city' and r.get('old','city') == 'city' for r in trace), trace
    if road_planner:
        check_road_planner(page,final['structures'][0],out,reduced_motion=='reduce' or saved_reduced_motion)
        context.close()
        return
    if followup_assemble:
        check_followup_assemble_chain(page,final['structures'][0],placed_card,editor,submit,entry,out)
        context.close()
        return
    if catalog_only:
        check_placed_building_count(page, 1, 'after real placement')
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    restored = snapshot(page)
    assert restored['structures'] == final['structures'] and restored['solved'] == final['solved'], restored
    assert restored['cash'] >= final['cash'] and restored['resources'] == final['resources'], (final, restored)
    if catalog_only:
        check_placed_building_count(page, 1, 'after reload')
    expect(placed_card.locator('[data-r4-title]')).to_contain_text(f'{building_name} placed')
    offer = page.locator(f'.r4-start-panel[data-starter-building="{building}"]')
    compact_park_route = check_next_move and building=='park' and viewport==(320,390)
    # The extra shortest-phone probe follows the neighborhood job straight
    # from its receipt; reopening ordinary Build is not part of that route.
    # The existing ordinary catalog probes still run unchanged.
    if not compact_park_route:
        page.locator('#p1BuildFab').tap()
        expect(catalog.get_by_role('heading', name=re.compile('Build in Codeopolis'))).to_be_visible()
        expect(choices).to_have_count(0)
        expect(catalog.locator('.p1-starter-job-preview')).to_have_count(0)
        expect(catalog).not_to_contain_text('Starter supplies cover either build')
        ordinary_prices = catalog.locator('article').evaluate_all('''cards => ['house','park'].map(id => {
          const card=cards.find(c=>c.querySelector(`[data-build-id="${id}"]`));
          const C=Codeopolis, world=C.game.world, state=C.game.state;
          const status=C.BuildingRegistry.status(world,state,id),cost=status.economyCost;
          return [card.querySelector('[data-catalog-cost]').textContent,
            status.owned?'Already paid · No second payment':[
              cost.money+' Coins',...Object.entries(cost.resources).map(([k,v])=>v+' '+C.ConceptResources.RESOURCE_DEFS[k].name)
            ].join(' · ')];
        })''')
        assert all(actual == expected for actual, expected in ordinary_prices), ordinary_prices
        print(f'Starter price {building} {viewport}: reload keeps one paid plot and ordinary prices unchanged: OK', flush=True)
        expect(catalog.locator('canvas[data-starter-frame]')).to_have_count(0)
        assert catalog.locator('[data-build-id]').evaluate_all(
            "buttons => buttons.slice(0, 2).map(b => b.dataset.buildId)"
        ) == ['house', 'market']
        if viewport[1] <= 550:
            expect(placed_card).not_to_be_visible()
        assert_ordinary_catalog_art(page, catalog, inspect_fallback=catalog_only)
        check_ordinary_catalog_close(page, catalog, offer, out)
        expect(offer).to_contain_text('Room for neighbors' if building == 'house' else 'A green place to gather')
        if catalog_only:
            check_ordinary_catalog_motion(page, catalog, offer, reduced_motion == 'reduce')
            assert snapshot(page) == restored, 'Opening and closing Build must not change the saved city or rewards'
            context.close()
            return
    placed = final['structures'][0]
    expected_toast = 'Address records checked' if building == 'house' else 'Park route signs checked'
    def plot_job():
        return page.evaluate("""({x,y}) => {
            const {state,world} = Codeopolis.game;
            const plot = world.placedBuildings().find(b => b.x === x && b.y === y);
            return Codeopolis.WorldInteractions.buildingModel(state,world,plot).completedJob || null;
        }""", placed)
    assert plot_job() is None
    marker_texture = 'job-address-plaque' if building == 'house' else 'job-wayfinding-sign'
    marker_state = """({x,y,texture,slot='neighborhoodJobMarker'}) => {
      const scene = Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      const mark = scene?.[slot];
      if (!mark?.active || !mark.visible || mark.texture?.key !== texture || mark.input || !scene.children.exists(mark)) return false;
      const p = scene.toWorld(x,y);
      return Math.abs(mark.x-p.x) <= 24 && Math.abs(mark.y-p.y) <= 16;
    }"""
    marked = {**placed, 'texture': marker_texture}
    depot_marked = {**placed, 'texture': 'job-depot-crate', 'slot': 'neighborhoodDepotMarker'}
    assert not page.evaluate(marker_state, marked), 'placement alone cannot earn a sign'
    start = offer.get_by_role('button', name='Start next coding job', exact=True)
    # The game stays in the city and never starts the second job automatically.
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out))
    start.tap()
    expect(editor).to_be_visible(timeout=12000)
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    expect(submit).to_be_enabled(timeout=60000)
    if second_assemble or copied_stack_lesson:
        job_text = ('Check the bracket pairs in the new address records.' if building == 'house'
                    else 'Check the bracket pairs in the park route signs.')
        typed_brief = page.locator('#challengeTab [data-code-city-job]')
        expect(typed_brief).to_have_text('City job: ' + job_text, timeout=4000)
        expect(typed_brief).to_be_in_viewport()
        if out:
            page.screenshot(path=str(out.with_name(f'{out.stem}-city-brief-python{out.suffix}')))
    first_draft = (BALANCE_ONLY if stack_recall else
                   'def is_valid(s):\n    return False  # working on the local job\n')
    editor.fill(first_draft)
    editor.blur()
    if second_assemble or copied_stack_lesson:
        assemble_neighborhood_job(page, placed, first_draft, editor, offer, plot_job, expected_toast, out, copied_stack_lesson)
        context.close()
        return
    if stack_recall:
        stack_job_recall(page, editor, placed, stack_recall, first_draft, out)
        expect(submit).to_be_enabled(timeout=60000)
    before_reject = snapshot(page)
    submit.tap()
    rejected = '1 hidden test(s) failed' if stack_recall else 'Visible tests failed'
    expect(page.locator('#challengeTab #feedback')).to_contain_text(rejected, timeout=20000)
    after_reject = snapshot(page)
    assert 'valid-parens' not in after_reject['solved']
    assert plot_job() is None, 'a wrong submission cannot mark the plot complete'
    if stack_recall:
        for key in ('solved', 'xp', 'starterGrants', 'resources'):
            assert after_reject[key] == before_reject[key], (key, before_reject[key], after_reject[key])
        print('Real judge rejects crossed-order balance-only Python without payout: OK', flush=True)
    assert not page.evaluate(marker_state, marked), 'a wrong submission cannot earn a sign'
    R14.switch_view(page, 'city')
    expect(offer.get_by_role('button', name='Continue: Valid Parentheses', exact=True)).to_be_visible()
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    expect(start).not_to_be_visible()
    offer.get_by_role('button', name='Continue: Valid Parentheses', exact=True).tap()
    expect(editor).to_have_value(first_draft)
    expect(submit).to_be_enabled(timeout=60000)
    editor.fill(SECOND_SOLUTION)
    before_growth = growth_ledger(page)
    track_growth_cost(page)
    submit.tap()
    page.wait_for_function("() => Codeopolis.game.state.solved.includes('valid-parens')", timeout=25000)
    if stack_recall:
        answered = page.evaluate("""() => {
          const s = Codeopolis.game.state;
          return {choice:s.approachPractice?.['valid-parens'],
            assisted:!!s.history.find(e => e.id === 'valid-parens' && e.passed)?.approachAssisted,
            hints:s.codingRewards?.history.at(-1)?.hintsUsed};
        }""")
        assert answered == {'choice': stack_recall, 'assisted': True, 'hints': 0}, answered
    expect(offer).not_to_be_attached(timeout=12000)
    back = page.locator('#rewardOverlay').get_by_role('button', name='Back to your block →', exact=True)
    expect(back).to_be_visible(timeout=8000)
    expect(page.locator('#rewardOverlay [data-stack-guard-explanation]')).to_have_count(0)
    assert plot_job() == expected_toast, 'the completed local job should be recorded before tapping Back'
    assert_neighborhood_bonus(page, placed, before_growth, out)
    if return_motion:
        return_motion_probe(page,back,placed,expected_toast,out,return_motion)
        context.close()
        return
    # This is a transient toast. Observe it during the tap and camera motion
    # rather than demanding it still be visible after waiting for the plot.
    page.evaluate("""expected => {
      window.__sawNeighborhoodToast = false;
      const watcher = new MutationObserver(() => {
        const toast = document.querySelector('#gameToast.show');
        if (toast?.textContent.includes(expected)) {
          window.__sawNeighborhoodToast = true;
          watcher.disconnect();
        }
      });
      watcher.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    }""", expected_toast)
    back.tap()
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    placed = final['structures'][0]
    page.wait_for_function(
        """({x,y}) => {
          const selected = Codeopolis.game.world.world.selected;
          return selected?.x === x && selected?.y === y;
        }""", arg=placed, timeout=10000)
    page.wait_for_function('() => window.__sawNeighborhoodToast === true', timeout=8000)
    page.wait_for_function(marker_state, arg=marked, timeout=8000)
    shown = """expected => {
      const scene = Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      return scene?.worldInteractionPanel?.list?.some(o => o.text === 'Job complete: ' + expected);
    }"""
    page.wait_for_function(shown, arg=expected_toast, timeout=8000)
    expect(page.locator('#p1BuildingManager').get_by_role('region',name='Neighborhood jobs',exact=True)).to_be_visible()
    expect(page.locator('#p1BuildingManager').get_by_role('button',name='Why it worked',exact=True)).to_have_count(0)
    print(f"City stack lesson {building} typed: first plot receipt is present without the direct Assemble lesson: OK",flush=True)

    if check_next_move:
        starter_next_move(page,placed,viewport,out)
        context.close()
        return

    if viewport[1] <= 550:
        markers = ['neighborhoodJobMarker']
        inspect_visible_plot(page, placed, markers, out, 'neighborhood')
        sheet = page.locator('#p1BuildingManager')
        details = sheet.get_by_role('button', name='Details', exact=True)
        expect(details).to_have_attribute('aria-expanded', 'false')
        expect(sheet.locator('.p1-manager-actions')).not_to_be_visible()
        details.tap()
        less = sheet.get_by_role('button', name='Less', exact=True)
        expect(less).to_have_attribute('aria-expanded', 'true')
        expect(sheet.get_by_role('button', name=re.compile('Move'))).to_be_visible()
        less.tap()
        expect(details).to_have_attribute('aria-expanded', 'false')
        expect(sheet.locator('.p1-manager-actions')).not_to_be_visible()
        # Reopen with a real tap on the original plot, not an injected selection.
        point = inspect_visible_plot(page, placed, markers, None, 'collapsed')['targets']['tile']
        sheet.get_by_role('button', name='Close', exact=True).tap()
        expect(sheet).not_to_be_visible()
        page.touchscreen.tap(point['x'], point['y'])
        inspect_visible_plot(page, placed, markers, None, 'retapped')
        expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view','city')
    # Clear the bottom inspector and wait for the map camera, so evidence
    # shows the earned prop on the board rather than behind the job sheet.
    page.evaluate("() => Codeopolis.game.world.select(-1,-1)")
    expect(page.locator('#p1BuildingManager')).not_to_be_visible()
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      return !!s && !s.cameras.main.panEffect?.isRunning;
    }""", timeout=6000)
    # Let the scene render the prop once after the inspector/camera update.
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-payoff{out.suffix}')))
    point = page.evaluate("""({x,y}) => {
      const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const box=scene.game.canvas.getBoundingClientRect(), view=scene.cameras.main.worldView;
      const p=scene.toWorld(x,y);
      const px=box.left+(p.x-view.x)*box.width/view.width, py=box.top+(p.y-view.y)*box.height/view.height;
      const job=scene.neighborhoodJobMarker;
      const mx=box.left+(job.x-view.x)*box.width/view.width, my=box.top+(job.y-view.y)*box.height/view.height;
      return {px,py,mx,my,reachable:document.elementFromPoint(px,py)===scene.game.canvas,
        markerOnMap:document.elementFromPoint(mx,my)===scene.game.canvas};
    }""", placed)
    assert point['reachable'] and point['markerOnMap'], f'plot or prop covered after closing inspector: {point}'
    print(f'Visible {marker_texture}: {point}', flush=True)
    inspect_earned_marker(page, placed, 'neighborhoodJobMarker', (18.5,4.5),
                          [expected_toast], out, 'plaque' if building == 'house' else 'sign')
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    assert plot_job() == expected_toast, 'the restored plot should remember the completed job'
    page.wait_for_function(marker_state, arg=marked, timeout=8000)
    # Construction completion deliberately closes plot inspection for its
    # animation. Check a new selection after that ceremony, not during it.
    expect(page.locator('#p1BuildingManager')).to_be_attached(timeout=12000)
    page.wait_for_function("""({x,y}) => {
        const world = Codeopolis.game.world;
        return world.constructionProgress(world.tile(x,y)) >= 1;
    }""", arg=placed, timeout=30000)
    R14.wait_city(page)
    page.evaluate("({x,y}) => Codeopolis.game.world.select(x,y)", placed)
    page.wait_for_function(shown, arg=expected_toast, timeout=8000)
    assert page.evaluate("() => Codeopolis.game.state.current") == 'valid-parens', 'nothing starts automatically'
    next_button = page.get_by_role('region', name='Next neighborhood job', exact=True).get_by_role(
        'button', name='Start: Best Time to Buy and Sell Stock', exact=True
    )
    expect(next_button).to_be_visible()
    assert next_button.bounding_box()['height'] >= 44
    page.evaluate("() => Codeopolis.game.world.select(-1,-1)")
    expect(next_button).not_to_be_attached()
    page.evaluate("({x,y}) => Codeopolis.game.world.select(x,y)", placed)
    # Re-check the real hit target after a delayed construction moment plays.
    # The earned plot is real; replay only the normal notification so the
    # test controls its arrival without editing building timers or the save.
    page.evaluate("""plot => {
        window.__constructionReplayShown = false;
        Codeopolis.events.on('city-payoff:played', e => {
            if (e.type === 'complete' && e.x === plot.x && e.y === plot.y) window.__constructionReplayShown = true;
        });
        Codeopolis.events.emit('world:construction-complete', plot);
    }""", placed)
    page.wait_for_function("() => window.__constructionReplayShown", timeout=10000)
    expect(next_button).to_be_visible(timeout=3000)
    # Selecting a challenge from the ordinary Code library must not give its
    # draft a city origin, even when the challenge ID happens to be the same.
    page.evaluate("() => selectChallenge('max-profit')")
    expect(editor).to_be_visible()
    unrelated = 'def max_profit(prices):\n    return 0  # ordinary Code draft\n'
    editor.fill(unrelated)
    editor.blur()
    R14.switch_view(page, 'city')
    page.evaluate("({x,y}) => Codeopolis.game.world.select(x,y)", placed)
    expect(next_button).to_be_visible()
    next_button.tap()
    expect(editor).to_have_value(unrelated)
    draft = 'def max_profit(prices):\n    # This draft belongs to the depot job.\n    pass\n'
    editor.fill(draft)
    editor.blur()
    R14.switch_view(page, 'city')
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    page.evaluate("({x,y}) => Codeopolis.game.world.select(x,y)", placed)
    continued = page.get_by_role('region', name='Next neighborhood job', exact=True).get_by_role(
        'button', name='Continue: Best Time to Buy and Sell Stock', exact=True
    )
    expect(next_button).not_to_be_visible()
    expect(continued).to_be_visible()
    expect(continued).to_be_enabled()
    continued.tap()
    expect(editor).to_have_value(draft)
    expect(submit).to_be_enabled(timeout=60000)
    if stack_recall:
        stock_running_minimum(page, editor, placed, draft, out, skip=building == 'house')
    submit.tap()
    expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=20000)
    assert 'max-profit' not in snapshot(page)['solved']
    assert not page.evaluate(marker_state, depot_marked), 'a wrong depot check cannot earn the crate'
    expect(back).not_to_be_visible()
    editor.fill('def max_profit(prices):\n    low, profit = float("inf"), 0\n    for p in prices:\n        low = min(low, p)\n        profit = max(profit, p - low)\n    return profit\n')
    if stack_recall:
        watch_pattern_bonus(page)
    submit.tap()
    page.wait_for_function("() => Codeopolis.game.state.solved.includes('max-profit')", timeout=25000)
    expect(back).to_be_visible(timeout=8000)
    if stack_recall:
        coached = building == 'park'
        proof = page.evaluate("""() => {
          const state=Codeopolis.game.state;
          const rows=state.history.filter(r=>r.id==='max-profit' && r.passed);
          const reward=state.codingRewards.history.at(-1);
          return {passes:rows.length,coached:rows[0]?.approachAssisted===true,
            assembled:rows[0]?.assemblyAssisted===true,first:reward.firstSolve,
            assistedReward:reward.assisted===true,hints:reward.hintsUsed,amount:reward.granted,
            variety:Codeopolis.game.phase27?.tuning?.meta?.grants?.includes('variety:max-profit')};
        }""")
        assert proof == {**proof,'passes':1,'coached':coached,'assembled':False,'first':True,
                         'assistedReward':False,'hints':0,'variety':True} and proof['amount']>0, proof
        assert_solve_mentor(page, assisted=False, coached=coached)
        assert_pattern_bonus(page, 'max-profit', 'coached typed Stock' if coached else 'typed Stock')
        if out:
            page.screenshot(path=str(out.with_name(f'{out.stem}-depot-typed-receipt{out.suffix}')))
        print(f'Typed depot receipt {building} {page.viewport_size}: {"coached" if coached else "skipped before reveal"}, one real payout and family variety bonus: OK',flush=True)
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'challenge')
    reward_before_return = snapshot(page)
    if viewport[1] <= 550:
        page.evaluate("""() => {
          window.__depotPayoffPlayed = [];
          Codeopolis.events.on('city-payoff:played', e => {
            if(e.type==='solve' && e.challenge==='max-profit') window.__depotPayoffPlayed.push(e);
          });
        }""")
    back.tap()
    expect(page.locator('#codeopolisIonicShell')).to_have_attribute('data-view', 'city')
    page.wait_for_function(
        "({x,y}) => Codeopolis.game.world.world.selected?.x === x && Codeopolis.game.world.world.selected?.y === y",
        arg=placed, timeout=10000)
    expect(page.locator('#gameToast')).to_contain_text('Depot supply prices checked')
    assert plot_job() == expected_toast
    after_return = snapshot(page)
    for key in ('xp', 'resources', 'starterGrants', 'structures', 'solved'):
        assert after_return[key] == reward_before_return[key], (key, after_return, reward_before_return)
    expect(continued).not_to_be_attached()
    assert page.evaluate(marker_state, marked), 'the second job cannot remove the first sign'
    page.wait_for_function(marker_state, arg=depot_marked, timeout=8000)
    if viewport[1] <= 550:
        page.wait_for_function("() => window.__depotPayoffPlayed.length > 0", timeout=12000)
        page.locator('.city-payoff-banner').wait_for(state='detached', timeout=8500)
        page.locator('#gameToast.show').wait_for(state='detached', timeout=6500)
        paid=page.evaluate('() => window.__depotPayoffPlayed')
        assert len(paid)==1 and paid[0].get('presentation')=='neighborhood-return',paid
        assert [paid[0]['x'],paid[0]['y']]==[placed['x'],placed['y']],paid
    inspect_visible_plot(page, placed, ['neighborhoodJobMarker','neighborhoodDepotMarker'], out, 'depot',
                         wait_for_arrival=True)
    if viewport[1] <= 550:
        print('Short-phone depot payoff: one visible return signal at the exact paid plot, no generic replay: OK',flush=True)
    # Closing the inspector via its real control does not deselect the plot.
    # Synthetic deselection here can cancel the still-pending return focus.
    manager = page.locator('#p1BuildingManager')
    manager.get_by_role('button',name='Close',exact=True).tap()
    expect(manager).not_to_be_visible()
    assert page.evaluate("() => Codeopolis.game.world.world.selected") == {'x':placed['x'],'y':placed['y']}
    page.wait_for_function("""() => {
      const s=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      return !!s && !s.cameras.main.panEffect?.isRunning;
    }""", timeout=6000)
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    depot_point = page.evaluate("""({x,y}) => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'), canvas=s.game.canvas;
      const box=canvas.getBoundingClientRect(), view=s.cameras.main.worldView;
      const screen=(p)=>({x:box.left+(p.x-view.x)*box.width/view.width,y:box.top+(p.y-view.y)*box.height/view.height});
      const tile=screen(s.toWorld(x,y)), crate=screen(s.neighborhoodDepotMarker);
      const plaque=screen(s.neighborhoodJobMarker);
      return {tile,crate,plaque,clear:[tile,crate,plaque].every(p=>document.elementFromPoint(p.x,p.y)===canvas)};
    }""",placed)
    assert depot_point['clear'] and abs(depot_point['crate']['x']-depot_point['plaque']['x']) > 25, depot_point
    print(f'Both props visible: {depot_point}', flush=True)
    inspect_earned_marker(page, placed, 'neighborhoodDepotMarker', (11.8,4.2),
                          [expected_toast, 'Depot supply prices checked'], out, 'crate')
    if out:
        page.screenshot(path=str(out.with_name(f'{out.stem}-depot{out.suffix}')))
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    R14.wait_city(page)
    page.wait_for_function(marker_state, arg=marked, timeout=8000)
    page.wait_for_function(marker_state, arg=depot_marked, timeout=8000)
    supply_shelf_job(page, placed, expected_toast, editor, submit, back, entry, out)
    # Negative fixture after the real player journey: rebuild the same tile and
    # verify it does not inherit the original building's victory prop.
    replaced = page.evaluate("""({x,y,id}) => {
      const w=Codeopolis.game.world;
      if(!w.unplaceBuilding(x,y).ok)return null;
      return w.placeBuilding(id,x,y,{construction:false});
    }""", placed)
    assert replaced and replaced['ok'], replaced
    page.wait_for_function("""() => {
      const scene=Codeopolis.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      return !!scene && !scene.neighborhoodJobMarker?.active && !scene.neighborhoodDepotMarker?.active;
    }""", timeout=8000)
    page.evaluate("({x,y}) => Codeopolis.game.world.select(x,y)", placed)
    expect(page.locator('#p1BuildingManager').get_by_role('region', name='Neighborhood jobs', exact=True)).not_to_be_attached()
    expect(page.locator('#p1BuildingManager').get_by_role('region', name='Next neighborhood job', exact=True)).not_to_be_attached()
    expect(page.locator('#p1BuildingManager .p1-earned-compare')).not_to_be_attached()
    print(f'{entry}: earned {building} → real second job → saved plot → reload, real third win and optional exact-plot return: OK', flush=True)
    context.close()


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--url', required=True)
    cli.add_argument('--runtime-cache', type=Path)
    cli.add_argument('--chromium-path')
    cli.add_argument('--out', type=Path)
    cli.add_argument('--catalog-only', action='store_true', help='Finish after the real reload and ordinary Build checks')
    cli.add_argument('--stack-recall', choices=['stack', 'totals'], help='Use optional recall on the first local job')
    cli.add_argument('--copied-stack-lesson',action='store_true',help='Verify copied code submitted in Write Python does not earn the City lesson')
    cli.add_argument('--second-assemble', action='store_true', help='Finish the real Valid Parentheses job using its Assemble board')
    cli.add_argument('--first-placement-payoff', action='store_true', help='Check the real first paid plot cue and tap the next job without waiting')
    cli.add_argument('--starter-resume', action='store_true', help='Cancel a real paid first choice and resume it after reload')
    cli.add_argument('--starter-city-reopen', action='store_true', help='Cold reopen after a real confirmed starter placement')
    cli.add_argument('--starter-next-move', action='store_true', help='Check each starter plot’s real outcome and optional follow-up')
    cli.add_argument('--followup-assemble', action='store_true', help='Solve both real depot and shelf jobs in Assemble')
    cli.add_argument('--road-planner', action='store_true', help='Check Done, real road painting and Undo after the starter build')
    cli.add_argument('--find-last-job', action='store_true', help='Find a real completed plot after cold reload')
    cli.add_argument('--return-motion', choices=['baseline','measure','verify'])
    cli.add_argument('--reduced-motion', action='store_true')
    cli.add_argument('--saved-reduced-motion', action='store_true', help='Test saved Comfort reduced motion with OS normal motion')
    cli.add_argument('--viewport', nargs=2, type=int, metavar=('WIDTH','HEIGHT'), default=(390,844))
    cli.add_argument('--building', choices=['house', 'park'], default='house')
    cli.add_argument('--map-entry-check', action='store_true')
    cli.add_argument('--entry', choices=['map', 'code', 'assemble'], default='map')
    args = cli.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium_path,
                                              args=['--no-sandbox', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        run(browser, args.url, args.runtime_cache, args.out, args.building, args.entry,
            'reduce' if args.reduced_motion else 'no-preference', tuple(args.viewport), args.catalog_only, args.stack_recall, args.return_motion, args.second_assemble, args.first_placement_payoff, args.followup_assemble, args.road_planner, args.copied_stack_lesson, args.find_last_job, starter_resume=args.starter_resume, check_next_move=args.starter_next_move, check_reopen=args.starter_city_reopen, map_entry_check=args.map_entry_check, saved_reduced_motion=args.saved_reduced_motion)
        browser.close()
