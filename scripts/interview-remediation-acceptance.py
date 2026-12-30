#!/usr/bin/env python3
"""Earn a real Interview Day, practice the measured round, and unlock a new retest."""
import argparse, importlib.util, json, re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
spec=importlib.util.spec_from_file_location('interview',Path(__file__).with_name('interview-day-acceptance.py'))
I=importlib.util.module_from_spec(spec);spec.loader.exec_module(I)
REASON='I maintain a sorted search interval and compare the midpoint against target. Assume sorted input; empty or single elements are edge cases. The invariant always holds that values outside the interval cannot match. Time O(log n), space O(1). Alternative linear search is slower but handles unsorted input, a tradeoff.'
STRONG='I maintain a sorted binary search interval and compare each midpoint against the target. Assume sorted input; empty, single and duplicate elements are edge cases. The invariant is always valid: values outside the interval cannot match. Time O(log n), space O(1). Moving the boundary eliminates a region. Alternative linear scan uses no sorted assumption but is slower, a tradeoff.'
INSERT="""def search_insert(nums, target):
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo
"""
def evidence(p):
    return p.evaluate("()=>({history:state.history.map(x=>({id:x.id,at:x.at,passed:x.passed})),solved:[...state.solved],research:state.research,resources:Codeopolis.ConceptResources.balances(state)})")
def submit(p,title,solution):
    code=p.locator('#challengeTab')
    expect(code.get_by_role('heading',name=title,exact=True)).to_be_visible(timeout=20000)
    code.locator('#editor').fill(solution);code.locator('#editor').blur()
    b=code.get_by_role('button',name=re.compile('^(Submit mission|Re-submit)$'))
    expect(b).to_be_enabled(timeout=65000);b.tap()
    reward=p.locator('#rewardOverlay.show')
    expect(reward).to_be_visible(timeout=35000)
    # Discoveries and accepted-code receipts use one foreground at a time.
    for _ in range(4):
        if not reward.is_visible(): break
        close=reward.get_by_role('button',name='Close',exact=True)
        if close.is_visible(): close.tap()
        else: break
    expect(reward).to_be_hidden(timeout=15000)
def tap_scope_through_tick(p, button, selector, out, name, expected):
    # The prior protected failure reached the score touch across the first
    # 30-second timer. Run that exact production callback at pointerdown,
    # rather than sleeping or replacing the scorer. Each action must still
    # get its native pointerup/click on the original physical control.
    button.scroll_into_view_if_needed()
    hit=button.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))))}}""")
    assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
    p.evaluate("""selector=>{
      const ui=Codeopolis.game.phase9.ui,day=Codeopolis.game.phase29.day;
      const button=document.querySelector(selector),editor=document.querySelector('#engineeringTab textarea'),
        card=document.querySelector('#engineeringTab .p29-practice');
      const trace=window.__scopedTick={events:[],before:null,after:null,errors:[]};
      const snap=()=>({buttonSame:button===document.querySelector(selector),
        editorSame:editor===document.querySelector('#engineeringTab textarea'),cardSame:card===document.querySelector('#engineeringTab .p29-practice'),
        draftMatches:!editor||editor.value===day.practiceAttempt()?.draft,scope:ui.practiceScope,
        active:day.current()?.id||null,round:day.current()?.round??null,history:day.data.history.length,
        scorecard:day.data.scorecardId||null,behavioral:Codeopolis.game.phase9.behavioral.data.history.length,
        evidence:{history:state.history.map(x=>({id:x.id,at:x.at,passed:x.passed})),solved:[...state.solved],
          research:state.research,resources:Codeopolis.ConceptResources.balances(state)}});
      const note=e=>{if(trace.events.length<12)trace.events.push({kind:e.type,same:e.target.closest?.('button')===button,
        trusted:e.isTrusted,pointer:e.pointerType||null,target:e.target.closest?.('button')?.textContent?.trim()||null})};
      for(const name of ['pointerdown','pointerup','click'])document.addEventListener(name,note,true);
      const error=e=>{if(trace.errors.length<5)trace.errors.push(String(e.message).slice(0,200))};
      window.addEventListener('error',error);
      const tick=e=>{if(e.target.closest?.('button')!==button)return;
        document.removeEventListener('pointerdown',tick,true);
        trace.before=snap();refreshEconomyTick();trace.after=snap()};
      document.addEventListener('pointerdown',tick,true);
      window.__scopedTickFinish=()=>{for(const name of ['pointerdown','pointerup','click'])document.removeEventListener(name,note,true);
        document.removeEventListener('pointerdown',tick,true);window.removeEventListener('error',error);
        return {...trace,final:snap()}};
    }""",selector)
    try:
        p.touchscreen.tap(hit['x'],hit['y'])
        expect(expected).to_be_visible(timeout=15000)
    except Exception:
        print('Scoped interview touch failure:',name,json.dumps(p.evaluate('()=>window.__scopedTickFinish()')),flush=True)
        if out:p.screenshot(path=out/f'{name}-failed.png',timeout=10000)
        raise
    proof=p.evaluate('()=>window.__scopedTickFinish()')
    assert proof['before'] and proof['after'],proof
    assert all(proof['after'][k] for k in ('buttonSame','editorSame','cardSame','draftMatches')),proof
    assert all(proof['before'][k]==proof['after'][k] for k in ('active','round','history','scorecard','behavioral','scope')),proof
    assert all(proof['before']['evidence'][k]==proof['after']['evidence'][k] for k in ('history','solved')),proof
    assert all(any(e['kind']==kind and e['same'] and e['trusted'] for e in proof['events']) for kind in ('pointerdown','pointerup','click')),proof
    assert any(e['kind']=='pointerdown' and e['pointer']=='touch' for e in proof['events']),proof
    assert not proof['errors'],proof
    print('Real scoped interview native touch through exact economy tick:',name,json.dumps(proof),flush=True)
    if out:p.screenshot(path=out/f'{name}.png',timeout=10000)
    return proof
def route(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block') as ctx:
        p=ctx.new_page()
        I.move.build_actual_park(p,args.url); I.tab(p,'mock')
        panel=p.locator('#phase29InterviewDay')
        panel.locator('.p29-card').filter(has=p.get_by_role('heading',name='Nova Robotics',exact=True)).get_by_role('button',name='Untimed practice',exact=True).tap()
        panel.get_by_role('button',name='Begin round',exact=True).tap()
        submit(p,'Search Insert Position',INSERT)
        I.tab(p,'mock');expect(panel).to_contain_text('Round 2/4')
        panel.get_by_role('button',name='Begin round',exact=True).tap()
        focus=p.locator('#engineeringTab .p29-practice');expect(focus).to_contain_text('Binary Search')
        p.locator('#reasoningAnswer').fill(REASON);focus.get_by_role('button',name='Submit reasoning',exact=True).tap()
        expect(focus).to_contain_text('Technical Deep Dive · 93/100');focus.get_by_role('button',name='Return to next round',exact=True).tap()
        panel.get_by_role('button',name='Begin round',exact=True).tap()
        for c in ['Scheduler','Durable Queue','Worker Pool','Database','Dead Letter Queue','Metrics']:focus.get_by_role('button',name=c,exact=True).tap()
        p.locator('#designExplanation').fill('Durable queue and retry with idempotent workers, backpressure, dead letter failures and metrics. Scheduler writes job state into database.')
        focus.get_by_role('button',name='Submit design',exact=True).tap();expect(focus).to_contain_text('System Design · 100/100')
        focus.get_by_role('button',name='Return to next round',exact=True).tap();panel.get_by_role('button',name='Begin round',exact=True).tap()
        p.locator('#behavioralAnswer').fill('In a fictional practice project our team needed to reduce queue latency. I was responsible for the rollout goal. I proposed a comparison test with baseline traces and I implemented the fix in a staged experiment. The result reduced latency by 35 percent. I learned to validate assumptions and communicate the tradeoffs.')
        score=focus.get_by_role('button',name='Score answer',exact=True)
        view=focus.get_by_role('button',name='View calibration scorecard',exact=True)
        scored=tap_scope_through_tick(p,score,'#engineeringTab .p29-practice [data-day-submit]',args.out,'behavioral-score',view)
        assert scored['before']['active'] and scored['before']['round']==3,scored
        assert scored['final']['active'] is None and scored['final']['history']==scored['before']['history']+1,scored
        assert scored['final']['scorecard']==scored['before']['active'] and scored['final']['behavioral']==scored['before']['behavioral']+1,scored
        expect(focus).to_contain_text('ROUND COMPLETE')
        expect(focus).to_contain_text('Behavioral · 98/100')
        assert scored['final']['evidence']==scored['after']['evidence'], 'Scoped behavioral scoring must not grant coding resources or duplicate solves after the actual economy tick'
        reviewed=tap_scope_through_tick(p,view,'#engineeringTab .p29-practice [data-day-back]',args.out,'behavioral-scorecard',panel.get_by_role('button',name='Done reviewing scorecard',exact=True))
        assert reviewed['final']['history']==scored['final']['history'] and reviewed['final']['behavioral']==scored['final']['behavioral'],reviewed
        assert reviewed['final']['evidence']==reviewed['after']['evidence'],reviewed
        expect(panel).to_contain_text('Strong Hire Calibration');expect(panel).to_contain_text('Technical Deep Dive 93/100')
        panel.get_by_role('button',name='Done reviewing scorecard',exact=True).tap()
        rem=p.locator('#phase30Remediation');rem.get_by_role('button',name='Build practice plan',exact=True).tap()
        expect(rem).to_contain_text('Maintaining');expect(rem).to_contain_text('from 93/100')
        reason=rem.locator('.p30-task').filter(has_text='Technical deep dive: Binary Search')
        code=rem.locator('.p30-task').filter(has_text='Validate implementation: Binary Search')
        retest=rem.locator('.p30-task').filter(has_text='Re-test: Nova Robotics')
        expect(reason).to_contain_text('target 93+');expect(retest.get_by_role('button',name='Start step')).to_be_disabled()
        before=evidence(p)
        reason.get_by_role('button',name='Start step').tap()
        reason.locator('textarea').fill('Use a map.');reason.get_by_role('button',name='Submit reasoning').tap()
        expect(reason).to_contain_text('One follow-up remains');reason.locator('textarea').fill(STRONG)
        p.reload(wait_until='domcontentloaded');expect(p.locator('#codeopolisIonicShell')).to_be_visible(timeout=35000);I.tab(p,'mock')
        expect(reason.locator('textarea')).to_have_value(STRONG);expect(reason).to_contain_text('One follow-up remains')
        reason.get_by_role('button',name='Submit reasoning').tap();expect(reason).to_contain_text('Not yet at target 93')
        assert evidence(p)==before, 'Reasoning must not award coding history or resources'
        expect(retest.get_by_role('button',name='Start step')).to_be_disabled()
        reason.get_by_role('button',name='Try reasoning again').tap()
        reason.locator('textarea').fill(STRONG);reason.get_by_role('button',name='Submit reasoning').tap()
        expect(reason).to_contain_text('COMPLETE');assert evidence(p)==before
        expect(retest.get_by_role('button',name='Start step')).to_be_disabled()
        code.get_by_role('button',name='Start step').tap()
        submit(p,'Binary Search',I.move.starter.SHELF_SOLUTION)
        I.tab(p,'mock');expect(code).to_contain_text('COMPLETE')
        expect(retest.get_by_role('button',name='Start step')).to_be_enabled()
        if args.out:p.screenshot(path=args.out/'measured-practice.png',timeout=10000)
        fresh_before=p.evaluate("()=>Codeopolis.game.phase29.day.data.history[0].id")
        retest.get_by_role('button',name='Start step').tap()
        expect(panel).to_contain_text('Round 1/4')
        actual=p.evaluate("()=>({day:Codeopolis.game.phase29.day.current(),plan:Codeopolis.game.phase30.remediation.active()})")
        assert actual['day']['id']!=fresh_before and actual['day']['profileId']=='nova' and actual['day']['round']==0,actual
        assert actual['plan']['tasks'][-1]['retestDayId']==actual['day']['id']
        print('Real Nova technical Binary Search 93/100 maintenance; cold draft, scoped scored retry, real independent code and fresh retest: OK',flush=True)
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--url',required=True);a.add_argument('--executable');a.add_argument('--out',type=Path);args=a.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.executable,args=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        route(b,args);b.close()
