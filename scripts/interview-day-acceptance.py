#!/usr/bin/env python3
"""Real Interview Day coding round, optional city reward and same-session resume."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse, importlib.util, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright, TimeoutError as PlaywrightTimeout

spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)
R14=move.starter.R14
SOLUTION=move.starter.SOLUTION+"\n# My interview draft\n"

def tab(page,view):
    shell=page.locator('#codeopolisIonicShell')
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=15000)
    expect(shell).to_have_attribute('data-view',view)

def snap(page,out,name):
    if out:page.screenshot(path=out/name,timeout=10000)

def read_city(page):
    return page.evaluate("()=>({solved:[...state.solved],buildings:[...state.buildings],resources:Codeopolis.ConceptResources.balances(state),stage:state.r4Construction?.stage})")

def round_two(page,company='Vector Security'):
    panel=page.locator('#phase29InterviewDay')
    expect(panel.get_by_role('heading',name=f'🎧 {company} Interview Day',exact=True)).to_be_visible(timeout=10000)
    expect(panel).to_contain_text('Round 2/4')
    expect(panel.locator('.p29-rounds .done')).to_contain_text('100/100')
    expect(panel.locator('.p29-current')).to_contain_text('Technical Deep Dive')
    expect(panel.get_by_role('button',name='Begin round',exact=True)).to_be_visible()
    expect(panel.locator('.p29-rounds .active')).to_have_count(1)
    return panel

def route(browser,args,width,height,place=False):
    with browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
        page=ctx.new_page();page.goto(args.url,wait_until='domcontentloaded')
        shell=page.locator('#codeopolisIonicShell');expect(shell).to_be_visible(timeout=35000)
        expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
        welcome=page.get_by_role('button',name='Start building',exact=True)
        if welcome.is_visible():
            try:welcome.tap(timeout=6000)
            except PlaywrightTimeout:expect(welcome).not_to_be_visible(timeout=5000)
        tab(page,'mock')
        panel=page.locator('#phase29InterviewDay')
        company='Nova Robotics' if place else 'Vector Security'
        card=panel.locator('.p29-card').filter(has=page.get_by_role('heading',name=company,exact=True))
        expect(card).to_be_visible(timeout=40000)
        card.get_by_role('button',name='Untimed practice',exact=True).tap()
        expect(panel).to_contain_text('Round 1/4')
        panel.get_by_role('button',name='Begin round',exact=True).tap()
        expect(shell).to_have_attribute('data-view','challenge')
        code=page.locator('#challengeTab')
        expect(code.get_by_role('heading',name='Two Sum',exact=True)).to_be_visible()
        editor=code.locator('#editor');editor.fill(SOLUTION);editor.blur()
        before=read_city(page)
        # Record actual player-visible status changes, not synthetic scorer events.
        page.evaluate("""()=>{window.__interviewToastTexts=[];const read=()=>{const el=document.getElementById('gameToast');if(el?.textContent&&!window.__interviewToastTexts.includes(el.textContent))window.__interviewToastTexts.push(el.textContent)};new MutationObserver(read).observe(document.body,{subtree:true,childList:true,characterData:true});read()}""")
        submit=code.get_by_role('button',name='Submit mission',exact=True);expect(submit).to_be_enabled(timeout=65000);submit.tap()
        reward=page.locator('#rewardOverlay.show')
        expect(reward).to_contain_text('MISSION SOLVED',timeout=35000)
        choose=reward.get_by_role('button',name=re.compile('^Choose your first building'))
        expect(choose).to_be_visible()
        after=read_city(page);assert after['solved']==['two-sum'] and after['stage']=='build' and after['buildings']==before['buildings'],after
        print('First actual accepted coding round, earned starter choice, no auto purchase:',after,flush=True)
        if place:
            choose.tap();expect(shell).to_have_attribute('data-view','city')
            catalog=page.locator('#p1BuildingCatalog')
            catalog.locator('[data-build-id="park"]').tap()
            hud=page.locator('.p1-placement-hud');expect(hud).to_contain_text('Tap an empty tile to place Recovery Park')
            R14.wait_city(page);points=R14.aimed_map_points(page);assert points
            site=points[0];tap_build(page,site);expect(hud).to_be_hidden()
            page.wait_for_function("({x,y})=>Codeopolis.game.world.tile(x,y)?.buildingId==='park'",arg=site,timeout=40000)
            after=read_city(page);assert after['buildings'].count('park')==1,after
        else:
            reward.get_by_role('button',name='Close',exact=True).tap()
        tab(page,'mock')
        if place:
            # The floating placement receipt belongs to City, not the next
            # interview round. Check the immediate tab transition before any
            # waiting or reload can hide an overlay on its timer.
            assert not page.locator('.r4-start-panel').is_visible(), 'City placement receipt covered Interview'
        snap(page,args.out,f'interview-{width}-resume.png')
        info=page.evaluate("""()=>({root:!!document.getElementById('phase29InterviewDay'),parent:document.getElementById('phase29InterviewDay')?.parentElement?.id,active:Codeopolis.game.phase29.day.current()?.round,stored:JSON.parse(localStorage.getItem('codeopolis-phase29-interview-day-v1')||'{}').active?.round,toasts:window.__interviewToastTexts})""")
        print('Post-grade Interview state:',info,flush=True)
        panel=round_two(page,company)
        assert not any('Momentum undefined' in t for t in info['toasts']),info
        assert any('Coding: 100/100' in t for t in info['toasts']),info
        assert panel.locator('.p29-current .btn.primary').bounding_box()['height']>=44
        # Actual round navigation: the player can return to the next round,
        # without an automatic award, duplicate solve or code loss.
        tab(page,'challenge');expect(editor).to_have_value(SOLUTION)
        tab(page,'mock');round_two(page,company)
        before_reload=read_city(page)
        page.reload(wait_until='domcontentloaded')
        expect(shell).to_be_visible(timeout=35000)
        tab(page,'mock');panel=round_two(page,company)
        assert read_city(page)==before_reload
        snap(page,args.out,f'interview-{width}-cold.png')
        saved=ctx.storage_state()
        # The direct next-round button must actually open the evaluator, not
        # just show a round card. Its answer field belongs to the real scorer.
        print('Before direct next round:',page.evaluate("()=>({phase9:!!Codeopolis.game.phase9,phase16:!!Codeopolis.game.phase16,engineering:!!document.getElementById('engineeringTab'),reasoning:Codeopolis.game.phase29.day.round(),shell:document.getElementById('codeopolisIonicShell').dataset.view})"),flush=True)
        page.on('dialog',lambda d:(print('Launch dialog:',d.message,flush=True),d.dismiss()))
        panel.get_by_role('button',name='Begin round',exact=True).tap()
        print('After direct next round:',page.evaluate("()=>({phase9:!!Codeopolis.game.phase9,phase16:!!Codeopolis.game.phase16,engineering:document.getElementById('engineeringTab')?.parentElement?.className,active:Codeopolis.game.phase9?.interviewer?.active(),shell:document.getElementById('codeopolisIonicShell').dataset.view})"),flush=True)
        expect(page.locator('#reasoningAnswer')).to_be_visible(timeout=15000)
        expect(page.locator('#codeopolisIonicTitle')).to_have_text('Technical round')
        expect(page.locator('#reasoningAnswer')).to_be_in_viewport()
        snap(page,args.out,f'interview-{width}-reasoning.png')
        # The ordinary interviewer can be used separately and must not score this round.
        focus=page.locator('#engineeringTab .p29-practice');expect(focus).to_contain_text('ROUND 2/4')
        answer=page.locator('#reasoningAnswer');expect(answer).to_be_visible()
        high='I use a hash map to store previous indices, iterate through input, and search for target minus the current value. Assume duplicate or negative numbers and empty input. The invariant always holds that the map contains prior indices only, so no reuse. As an edge case test duplicate 3 and 3. Time O(n), space O(n) memory; alternative nested search has quadratic time but less space, a tradeoff.'
        focus.get_by_role('button',name='Open separate practice',exact=True).tap()
        page.get_by_role('button',name='Interview current problem',exact=True).tap()
        answer.fill(high);page.get_by_role('button',name='Submit reasoning',exact=True).tap()
        tab(page,'mock');expect(panel).to_contain_text('Round 2/4');expect(panel.get_by_role('button',name='Return to round',exact=True)).to_be_visible()
        panel.get_by_role('button',name='Return to round',exact=True).tap();expect(focus).to_be_visible()
        # A genuine weak answer earns one follow-up, not an invented passing score.
        answer.fill('Use a map.');focus.get_by_role('button',name='Submit reasoning',exact=True).tap();expect(focus).to_contain_text('One follow-up remains.')
        expect(focus).to_contain_text('Response 1:');answer.fill(high)
        snap(page,args.out,f'interview-{width}-partial.png')
        tab(page,'mock');page.reload(wait_until='domcontentloaded');expect(shell).to_be_visible(timeout=35000);tab(page,'mock')
        expect(panel).to_contain_text('Round 2/4');panel.get_by_role('button',name='Return to round',exact=True).tap()
        expect(answer).to_have_value(high);expect(focus).to_contain_text('One follow-up remains.')
        focus.get_by_role('button',name='Submit reasoning',exact=True).tap();expect(focus).to_contain_text('ROUND COMPLETE');expect(focus).to_contain_text('Response scores:')
        snap(page,args.out,f'interview-{width}-deep-dive-complete.png');focus.get_by_role('button',name='Return to next round',exact=True).tap()
        expect(panel).to_contain_text('Round 3/4');assert panel.locator('.p29-rounds .done').count()==2
        if place:
            # Real Nova architecture and behavioral graders, including partial design reload.
            expect(panel.locator('.p29-current')).to_contain_text('System Design');panel.get_by_role('button',name='Begin round',exact=True).tap();expect(focus).to_contain_text('Design a Distributed Job Runner')
            for component in ['Scheduler','Durable Queue','Worker Pool','Database','Dead Letter Queue','Metrics']:
                focus.get_by_role('button',name=component,exact=True).tap()
            design_text='Durable queue and retry with idempotent workers, backpressure, dead letter failures and metrics. Scheduler writes job state in database.'
            page.locator('#designExplanation').fill(design_text);tab(page,'mock');page.reload(wait_until='domcontentloaded');expect(shell).to_be_visible(timeout=35000);tab(page,'mock');panel.get_by_role('button',name='Return to round',exact=True).tap()
            expect(page.locator('#designExplanation')).to_have_value(design_text);expect(focus.locator('[aria-pressed="true"]')).to_have_count(6)
            focus.get_by_role('button',name='Submit design',exact=True).tap();expect(focus).to_contain_text('System Design · 100/100');focus.get_by_role('button',name='Return to next round',exact=True).tap();expect(panel).to_contain_text('Round 4/4')
            panel.get_by_role('button',name='Begin round',exact=True).tap();expect(focus).to_contain_text('technical disagreement');page.locator('#behavioralAnswer').fill('In a project team I was responsible for a goal. I proposed a test and I implemented the fix. The result reduced latency 35 percent. I learned next time to validate assumptions.')
            focus.get_by_role('button',name='Score answer',exact=True).tap();expect(focus).to_contain_text('ROUND COMPLETE');focus.get_by_role('button',name='View calibration scorecard',exact=True).tap()
            expect(panel).to_contain_text('Recent calibration');expect(panel.locator('.p29-history').first).to_be_in_viewport();expect(panel).to_contain_text('System Design 100/100');expect(panel).to_contain_text('Behavioral');snap(page,args.out,f'interview-{width}-scorecard.png')
            page.reload(wait_until='domcontentloaded');expect(shell).to_be_visible(timeout=35000);tab(page,'mock');expect(panel).to_contain_text('System Design 100/100');expect(panel).to_contain_text('Recent calibration');expect(panel.locator('.p29-history').first).to_be_in_viewport();panel.get_by_role('button',name='Done reviewing scorecard',exact=True).tap()
            print('Actual Nova reasoning, system design and behavioral scores completed and cold persisted; no duplicate round:',panel.locator('.p29-history').inner_text(),flush=True)
        else:
            expect(panel.locator('.p29-current')).to_contain_text('Debugging');panel.get_by_role('button',name='End mock',exact=True).tap()
        expect(panel.get_by_role('heading',name='🎧 Interview Day',exact=True)).to_be_visible()
        expect(page.locator('#timedMockContent')).to_be_visible()
        assert page.locator('#mockTab').evaluate("el=>el.firstElementChild.id")=='timedMockContent'
        print(f'{width}×{height} actual independent Two Sum, {"paid Park" if place else "optional deferred starter"}, immediate round 2 and cold persistence; no duplicate rewards or undefined momentum: OK',flush=True)
    if not place:
        with browser.new_context(viewport={'width':1280,'height':800},service_workers='block',storage_state=saved,reduced_motion='reduce') as desktop:
            page=desktop.new_page();page.goto(args.url,wait_until='domcontentloaded')
            button=page.locator('.tabs button[data-tab="mock"]').filter(visible=True)
            expect(button).to_be_visible(timeout=35000);button.click()
            round_two(page);snap(page,args.out,'interview-desktop-resume.png')
            print('1280×800 desktop same earned session: next round and score survive: OK',flush=True)

if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('--url',required=True);cli.add_argument('--chromium-path');cli.add_argument('--canvas-runtime',action='store_true');cli.add_argument('--out',type=Path);cli.add_argument('--first-only',action='store_true');cli.add_argument('--short-only',action='store_true');args=cli.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        launch=['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(executable_path=args.chromium_path,args=launch)
        if not args.short_only:route(browser,args,390,500)
        if not args.first_only:route(browser,args,320,390,True)
        browser.close()
