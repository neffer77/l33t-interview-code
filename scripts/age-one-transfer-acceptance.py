#!/usr/bin/env python3
"""Earn Age I transfer mastery on fresh real city, without time or save injection."""
import argparse, importlib.util, json, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def load(name):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(name))
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    return mod
MOVE=load('move-integrity-acceptance.py')
PHONE=load('phone-practice-acceptance.py')
R14=MOVE.starter.R14
SOLUTIONS={
 'Group Anagrams':"""def group_anagrams(strs):
    groups={}
    for s in strs:
        key=''.join(sorted(s))
        groups.setdefault(key,[]).append(s)
    return list(groups.values())
""",
 'Search Insert Position':"""def search_insert(nums,target):
    lo,hi=0,len(nums)
    while lo<hi:
        mid=(lo+hi)//2
        if nums[mid]<target:
            lo=mid+1
        else:
            hi=mid
    return lo
"""
}
IDS={'Group Anagrams':'group-anagrams','Search Insert Position':'search-insert'}
BAD={'Group Anagrams':'def group_anagrams(strs): return []','Search Insert Position':'def search_insert(nums,target): return -1'}
def tab(page,view):
    shell=page.locator('#codeopolisIonicShell')
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=15000)
    expect(shell).to_have_attribute('data-view',view)
def state(page):
    return page.evaluate("""()=>{const C=Codeopolis,s=C.game.state,a=C.AgeProgression.snapshot(s,C.game.world),r=a.readiness;return {
        age:a.current.level,solved:[...s.solved],history:s.history.length,rewards:s.codingRewards?.solves||0,
        independent:Object.keys(s.skillGraphEvidence?.challenges||{}).sort(),
        mastery:r.mastery.rows.map(x=>({name:x.concept.name,xp:x.concept.xp,solves:x.concept.solves,level:x.level.id})),
        practicing:r.mastery.practicing,districts:r.districts.count,
        latest:s.history[0]?{id:s.history[0].id,passed:s.history[0].passed,skillEvidence:s.history[0].skillEvidence}:null,
        binaryDraft:s.attempts['binary-search']};}""")
def shot(page,args,name):
    if args.out:page.screenshot(path=str(args.out/name),timeout=15000)
def dismiss(page):
    d=page.locator('#discoveryOverlay')
    for _ in range(8):
        if not d.evaluate("el=>el.classList.contains('show')"): break
        d.locator('button.btn.primary').tap(timeout=10000)
    reward=page.locator('#rewardOverlay')
    expect(reward).to_have_class(re.compile(r'\bshow\b'),timeout=25000)
    expect(reward.locator('.reward-title')).to_have_text('MISSION SOLVED')
    reward.get_by_role('button',name='Close',exact=True).tap(timeout=10000)

def town(page):
    tab(page,'learning')
    page.locator('#learningTab select').first.select_option(label='Graphs & Traversal')
    page.get_by_role('button',name='See Town Center requirements',exact=True).tap(timeout=15000)
    panel=page.get_by_role('dialog',name='Town Center')
    expect(panel).to_be_visible(timeout=20000)
    return panel

def route(browser,args,width,height):
    with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce') as ctx:
        page=ctx.new_page()
        MOVE.build_actual_park(page,args.url)
        manager=page.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap(timeout=10000)
        base=state(page)
        assert base['age']==1 and set(base['solved'])=={'two-sum','valid-parens','max-profit','binary-search'} and base['practicing']==0,base
        # Main sequential Next Mission should not point to an irrelevant Era Boss.
        tab(page,'learning')
        page.locator('#learningTab select').first.select_option(label='Adaptive Coach')
        expect(page.locator('#learningTab .adaptive-row').filter(has_text='Contains Duplicate')).to_have_count(1)
        tab(page,'challenge')
        code=page.locator('#challengeTab')
        expect(code.get_by_role('heading',name='Binary Search',exact=True)).to_be_visible()
        code.get_by_role('button',name='Next Mission',exact=True).tap(timeout=12000)
        feedback=code.locator('#feedback')
        expect(feedback).to_contain_text('Longest Substring Without Repeating Characters opens at Age II',timeout=5000)
        expect(feedback).not_to_contain_text('Beat the era boss')
        gate=feedback.get_by_role('button',name='See Town Center requirements')
        expect(gate).to_be_visible()
        # Simulate the real ordinary render replacing the challenge card,
        # not a mission change or a save mutation. Require the new real
        # action to remain visible and touchable.
        page.evaluate('window.renderChallenge()')
        expect(gate).to_be_visible()
        gate.tap(timeout=12000)
        panel=page.get_by_role('dialog',name='Town Center')
        expect(panel).to_be_visible(timeout=20000)
        shot(page,args,f'age-one-gate-{width}.png')
        if args.only_gate:return
        # Both novel choices must be reachable and preferred by Town Center.
        remaining=set(SOLUTIONS)
        for ix in range(2):
            action=panel.locator('[data-town-next="practicing"]')
            expect(action).to_be_visible(timeout=15000)
            label=action.inner_text()
            assert label.startswith('Practice: '),label
            title=label.removeprefix('Practice: ')
            assert title in remaining,(remaining,label)
            remaining.remove(title)
            before=state(page)
            action.tap(timeout=12000)
            expect(panel).not_to_be_visible()
            expect(code.get_by_role('heading',name=title,exact=True)).to_be_visible(timeout=15000)
            expect(code.get_by_role('button',name='Assemble',exact=True)).to_be_visible()
            ed=code.locator('#editor')
            submit=code.get_by_role('button',name='Submit mission',exact=True)
            if ix==0:
                ed.fill(BAD[title]);ed.blur();expect(submit).to_be_enabled(timeout=60000);submit.tap()
                expect(feedback).to_contain_text('Visible tests failed',timeout=22000)
                failed=state(page)
                for k in ('solved','mastery','rewards','independent','practicing'):
                    assert failed[k]==before[k],(k,before,failed)
            ed.fill(SOLUTIONS[title]);ed.blur();expect(submit).to_be_enabled(timeout=60000);submit.tap()
            expect(feedback).to_contain_text('✅ Mission cleared',timeout=45000)
            accepted=state(page)
            assert set(accepted['solved'])==set(before['solved'])|{IDS[title]},accepted
            assert accepted['rewards']==before['rewards']+1 and accepted['latest']['passed'],accepted
            assert accepted['latest']['skillEvidence']=='independent',accepted
            assert accepted['practicing']==before['practicing']+1,(title,before,accepted)
            dismiss(page)
            print(f'{width}x{height}: actual {title} passed and new concept practicing credit, no replay or time manipulation',json.dumps(accepted),flush=True)
            panel=town(page)
        final=state(page)
        assert final['practicing']==2 and len(final['solved'])==6,final
        if final['districts']<2:
            action=panel.get_by_role('button',name='Practice: Contains Duplicate',exact=True)
            expect(action).to_be_visible(timeout=12000)
            expect(panel.get_by_role('button',name='Open Districts',exact=True)).to_be_visible()
            shot(page,args,f'age-one-district-{width}.png')
            action.tap(timeout=12000)
            expect(code.get_by_role('heading',name='Contains Duplicate',exact=True)).to_be_visible(timeout=15000)
            expect(code.get_by_role('button',name='Assemble',exact=True)).to_be_visible()
            ed=code.locator('#editor');ed.fill('def contains_duplicate(nums):\n    seen=set()\n    for n in nums:\n        if n in seen: return True\n        seen.add(n)\n    return False');ed.blur()
            submit=code.get_by_role('button',name='Submit mission',exact=True)
            expect(submit).to_be_enabled(timeout=60000);submit.tap()
            expect(feedback).to_contain_text('✅ Mission cleared',timeout=45000)
            earned=state(page)
            assert earned['districts']>=2 and earned['practicing']==2 and earned['latest']['id']=='contains-duplicate' and earned['latest']['skillEvidence']=='independent',earned
            dismiss(page)
            # A side-job's Next Mission returns to the main Age II gate, not
            # the neighboring unrelated late-game item in the bank.
            tab(page,'learning');page.locator('#learningTab select').first.select_option(label='Adaptive Coach')
            tab(page,'challenge');code.get_by_role('button',name='Next Mission',exact=True).tap(timeout=12000)
            expect(feedback).to_contain_text('Longest Substring Without Repeating Characters opens at Age II')
            page.evaluate('window.renderChallenge()')
            gate=feedback.get_by_role('button',name='See Town Center requirements')
            expect(gate).to_be_visible()
            gate.tap(timeout=12000)
            panel=page.get_by_role('dialog',name='Town Center');expect(panel).to_be_visible(timeout=20000)
            final=state(page)
            print(f'{width}x{height}: novel set job grew the actual district gate: OK',json.dumps(final),flush=True)
        assert final['practicing']==2 and final['districts']>=2 and len(final['solved']) in (6,7),final
        advance=panel.get_by_role('button',name='Advance Town Center to Age 2',exact=True)
        expect(advance).to_be_enabled(timeout=15000)
        shot(page,args,f'age-one-ready-{width}.png')
        # Real earned state must survive closing and reopening the browser.
        # No constructed save, simulated clock or injected progress.
        earned_storage=ctx.storage_state()
        if args.ready_save:ctx.storage_state(path=str(args.ready_save))
        if args.only_ready:return
        if args.same_session:
            advance_age(page,args,width,height,base,final,panel)
            return
    with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce',storage_state=earned_storage) as restored:
        page=restored.new_page()
        page.goto(args.url,wait_until='domcontentloaded');R14.wait_city(page)
        panel=town(page)
        reopened=state(page)
        for key in ('age','solved','history','rewards','mastery','independent','practicing','districts','binaryDraft'):
            assert reopened[key]==final[key],(key,reopened,final)
        advance_age(page,args,width,height,base,final,panel)

def advance_age(page,args,width,height,base,final,panel):
    code=page.locator('#challengeTab')
    advance=panel.get_by_role('button',name='Advance Town Center to Age 2',exact=True)
    expect(advance).to_be_enabled(timeout=15000)
    print(f'{width}x{height}: genuinely earned ready gate; {"same-session" if args.same_session else "cold"} tapping Advance Town Center',flush=True)
    if args.measure_visual_burst:
        page.evaluate("""()=>{const C=Codeopolis,s=C.phaserCity.game.scene.getScene('CodeopolisCity'),original=s.refresh,emit=C.events.emit;
          window.__agePerf={inTown:false,seenTown:false,inside:0,total:0,resourceEvents:0,elapsed:0};
          s.refresh=function(...args){const p=window.__agePerf;if(p.seenTown){p.total++;if(p.inTown)p.inside++}return original.apply(this,args)};
          C.events.emit=function(name,...args){const p=window.__agePerf;if(name==='learning:resource-earned'&&p.inTown)p.resourceEvents++;
            if(name!=='town-center:advanced')return emit.call(this,name,...args);
            p.inTown=true;p.seenTown=true;const t=performance.now();try{return emit.call(this,name,...args)}finally{p.elapsed=performance.now()-t;p.inTown=false}}
        }""")
    advance.scroll_into_view_if_needed()
    hit=advance.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,h:r.height,owned:b.contains(document.elementFromPoint(x,y))}}""")
    assert hit['h']>=44 and hit['owned'],hit
    page.touchscreen.tap(hit['x'],hit['y'])
    expect(panel).not_to_be_visible(timeout=30000)
    page.wait_for_function('()=>state.eraLevel===2',timeout=30000)
    ceremony=page.locator('#p4AgeCeremony')
    expect(ceremony).to_be_visible(timeout=20000)
    if args.measure_visual_burst:
        page.wait_for_function('()=>window.__agePerf?.total>0',timeout=15000)
        perf=page.evaluate('()=>window.__agePerf')
        assert perf['resourceEvents']==2 and perf['inside']==0,perf
        print(f'{width}x{height} Age transition visual counts:',perf,flush=True)
        assert page.evaluate("()=>state.ageTransitionReveal.claimed.filter(x=>x===2).length===1"),'age milestone paid once'
    ceremony.get_by_role('button',name='Enter the new age',exact=True).tap(timeout=20000)
    page.reload(wait_until='domcontentloaded')
    R14.wait_city(page)
    tab(page,'learning');page.locator('#learningTab select').first.select_option(label='Arrays & Windows')
    page.locator('#learningTab').get_by_role('button',name='Longest Substring Without Repeating Characters',exact=True).tap(timeout=12000)
    expect(code.get_by_role('heading',name='Longest Substring Without Repeating Characters',exact=True)).to_be_visible(timeout=15000)
    cold=state(page)
    assert cold['age']==2 and cold['solved']==final['solved'] and cold['binaryDraft']==base['binaryDraft'],cold
    shot(page,args,f'age-two-next-{width}.png')
    if args.final_save:page.context.storage_state(path=str(args.final_save))
    print(f'{width}x{height}: fresh actual city, {len(final['solved'])} unique solves, 2 Practicing, district gate, explicit Age II advance, cold main challenge: OK',flush=True)
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--url',required=True)
    cli.add_argument('--executable')
    cli.add_argument('--runtime-cache',type=Path)
    cli.add_argument('--out',type=Path)
    cli.add_argument('--only-gate',action='store_true')
    cli.add_argument('--same-session',action='store_true')
    cli.add_argument('--measure-visual-burst',action='store_true')
    cli.add_argument('--only-ready',action='store_true',help='Local diagnosis only, stop before actual age advancement')
    cli.add_argument('--ready-save',type=Path,help='Local diagnostic export of genuinely earned test context only')
    cli.add_argument('--final-save',type=Path,help='Local-only export of genuinely earned completed test context')
    cli.add_argument('--width',type=int,choices=[320,390])
    args=cli.parse_args()
    if (args.ready_save or args.final_save) and not args.width:cli.error('Use --width when exporting one test context')
    if args.out: args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.executable)
        for w,h in [(390,500),(320,390)]:
            if not args.width or args.width==w:route(b,args,w,h)
        b.close()
