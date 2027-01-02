#!/usr/bin/env python3
"""Take short approach reps on a touch viewport and submit a real city job."""
import argparse
import importlib.util
import json
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

P = Path(__file__).with_name('phone-practice-acceptance.py')
SPEC = importlib.util.spec_from_file_location('phone', P)
PHONE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PHONE)

DRAFT = 'def two_sum(nums, target):\n    # Keep my own draft\n    pass\n'
SOLUTION = """def two_sum(nums, target):
    prior = {}
    for i, n in enumerate(nums):
        if target - n in prior:
            return [prior[target - n], i]
        prior[n] = i
    return []
"""


def progress(page):
    return page.evaluate("""() => ({
      xp: state.xp,
      solved: [...state.solved],
      attempts: {...state.attempts},
      history: [...state.history],
      mastery: {...state.mastery},
      grants: (state.learningResources?.history || []).filter(x => x.concept === 'Starter construction').length
    })""")


def boot(page, url):
    page.goto(url, wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    PHONE.show_challenge(page)
    expect(page.locator('#challengeTab #editor')).to_be_visible(timeout=18000)


def open_mixed(page):
    page.get_by_role('button', name='Think first', exact=True).tap()
    panel = page.locator('[data-approach-practice]')
    mixed = panel.get_by_role('button', name='Mixed review', exact=True)
    if mixed.count():
        mixed.tap()
    expect(panel.locator('[data-think-prompt]')).to_be_visible()


def verify(browser, args, use_approach):
    with PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality: {onboardingDone: true}}));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        entry = page.get_by_role('button', name='Think first', exact=True)
        expect(entry).to_be_visible(timeout=10000)
        expect(page.locator('#challengeTab .challenge')).not_to_contain_text('Hash Map')
        editor.fill(DRAFT)
        editor.blur()
        if use_approach:
            before = progress(page)
            entry.tap()
            panel = page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
            expect(editor).not_to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            assert not page.evaluate("() => Object.hasOwn(state.approachPractice || {}, 'two-sum')")
            expect(panel.get_by_role('button', name='Write Python', exact=True)).to_be_visible()
            panel.get_by_role('button', name='Show choices', exact=True).tap()
            expect(panel.locator('[data-approach-choice]')).to_have_count(3)
            expect(panel.get_by_role('status')).to_be_empty()
            write = panel.get_by_role('button', name='Write Python', exact=True)
            assemble = panel.get_by_role('button', name='Assemble', exact=True)
            expect(write).to_be_visible()
            expect(assemble).to_have_count(0)
            panel.get_by_role('button', name='A set of earlier values', exact=True).tap()
            expect(panel.get_by_role('status')).to_contain_text('cannot give you its index')
            expect(panel.locator('[data-approach-choice="map"]')).to_be_disabled()
            expect(write).to_be_visible()
            expect(assemble).to_be_visible()
            disclosure = panel.locator('details.pp-more-approaches')
            panel.get_by_text('More approach examples', exact=True).tap()
            expect(disclosure).to_have_js_property('open', True)
            # Python readiness can redraw the entire Code card while this exact
            # disclosure is open. Exercise the real redraw before touching it.
            old_panel = panel.element_handle()
            page.evaluate('() => renderChallenge()')
            assert not old_panel.evaluate('node => node.isConnected')
            expect(disclosure).to_have_js_property('open', True)
            panel.get_by_role('button', name='Contains Duplicate', exact=True).tap()
            expect(panel.get_by_role('heading', name='Contains Duplicate', exact=True)).to_be_visible()
            expect(disclosure).to_have_js_property('open', False)
            print('390x500 touch: open approach examples survive the same-job redraw, and close after choosing a new example: OK', flush=True)
            panel.get_by_role('button', name='Show choices', exact=True).tap()
            panel.get_by_role('button', name='A set of values already seen', exact=True).tap()
            expect(panel.get_by_role('status')).to_contain_text('Membership is all you need')
            expect(write).to_have_count(0)
            expect(assemble).to_have_count(0)
            panel.get_by_text('More approach examples', exact=True).tap()
            panel.get_by_role('button', name='Number of Islands', exact=True).tap()
            panel.get_by_role('button', name='Show choices', exact=True).tap()
            expect(panel.get_by_role('heading', name='Number of Islands', exact=True)).to_be_visible()
            panel.locator('[data-approach-choice="stop"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('already visited')
            if args.out:
                args.out.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(args.out / 'approach-390x500.png'))
            assert progress(page) == before, 'Picking approaches must not change either rewards or coding progress'
            panel.get_by_role('button', name='Back to Two Sum', exact=True).tap()
            expect(editor).to_have_value(DRAFT)
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
            PHONE.show_challenge(page)
            expect(editor).to_have_value(DRAFT)
            entry.tap()
            expect(panel.get_by_role('status')).to_contain_text('cannot give you its index')
            write.tap()
            expect(panel).not_to_be_visible()
            expect(editor).to_be_focused()
            expect(editor).to_have_value(DRAFT)
        submit = page.get_by_role('button', name='Submit mission', exact=True)
        expect(submit).to_be_enabled(timeout=60000)
        editor.fill(SOLUTION)
        submit.tap()
        page.wait_for_function("() => state.solved.includes('two-sum') && state.r4Construction?.starterSuppliesIssued", timeout=30000)
        assert progress(page)['grants'] == 1, progress(page)
        evidence = page.evaluate("""() => ({
          history: !!state.history[0]?.approachAssisted,
          hints: state.codingRewards?.history.at(-1)?.hintsUsed
        })""")
        assert evidence['history'] == use_approach and evidence['hints'] == int(use_approach), evidence
        print(f'390x500 touch: {"set/map/recursion, persisted feedback, supported" if use_approach else "direct"} Two Sum, one real starter grant: OK', flush=True)


def verify_think_first(browser, args):
    with PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality: {onboardingDone: true}}));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        editor.fill(DRAFT)
        editor.blur()
        before = progress(page)
        open_round = page.get_by_role('button', name='Think first', exact=True)
        expect(open_round).to_be_visible(timeout=10000)
        expect(open_round).to_have_count(1)
        open_round.tap()
        panel = page.locator('[data-approach-practice]')
        prompt = panel.locator('[data-think-prompt]')
        choices = panel.locator('[data-think-choice]')
        reveal = panel.get_by_role('button', name='Show choices', exact=True)
        skip = panel.get_by_role('button', name='Skip', exact=True)
        back = panel.get_by_role('button', name='Back to Two Sum', exact=True)
        status = panel.get_by_role('status')
        expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
        expect(panel.locator('[data-approach-choice]')).to_have_count(0)
        expect(panel.get_by_role('button', name='Write Python', exact=True)).to_be_visible()
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(prompt).to_contain_text('delivery ID')
        panel.get_by_role('button', name='This job', exact=True).tap()
        page.set_viewport_size({'width': 320, 'height': 335})
        page.evaluate('() => renderChallenge()')
        expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
        expect(prompt).to_have_count(0)
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
        expect(panel.locator('[data-approach-choice]')).to_have_count(0)
        expect(prompt).to_have_count(0)
        assert page.evaluate('() => Object.keys(state.approachPractice || {})') == []
        assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
        page.set_viewport_size({'width': 390, 'height': 500})
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(editor).not_to_be_visible()
        expect(choices).to_have_count(0)
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'think-first-before-390x500.png'))

        skip.tap()
        expect(prompt).to_contain_text('station code')
        expect(choices).to_have_count(0)
        reveal.tap()
        expect(choices).to_have_count(3)
        choices.filter(has_text='A set').tap()
        expect(status).to_contain_text('not its bay')
        panel.get_by_role('button', name='Next scenario', exact=True).tap()

        expect(prompt).to_contain_text('smaller rooms')
        expect(choices).to_have_count(0)
        # Real app redraw, as happens when the runtime or game refreshes Code.
        page.evaluate('() => renderChallenge()')
        expect(prompt).to_contain_text('smaller rooms')
        expect(choices).to_have_count(0)
        reveal.tap()
        choices.filter(has_text='Call the same count').tap()
        expect(status).to_contain_text('base case')
        if args.out:
            page.screenshot(path=str(args.out / 'think-first-answer-390x500.png'))
        panel.get_by_role('button', name='Next scenario', exact=True).tap()
        expect(prompt).to_contain_text('dispatch desk')
        reveal.tap()
        panel.locator('[data-think-choice="park-depot"]').tap()
        panel.get_by_role('button', name='Finish round', exact=True).tap()
        expect(panel.get_by_role('heading', name='Round complete', exact=True)).to_be_visible()
        back.tap()
        expect(editor).to_have_value(DRAFT)
        expect(open_round).to_be_focused()
        # A runtime-readiness render can replace the card after Back closes
        # the round. A keyboard user must still be at the same entry.
        old_entry = open_round.element_handle()
        page.evaluate('() => renderChallenge()')
        assert not old_entry.evaluate('node => node.isConnected')
        expect(open_round, 'Keep Think first focused after the same-job card redraw').to_be_focused()
        print('390×500 touch: Think first keeps its return focus across the same-job card redraw: OK', flush=True)

        # The separate round never records a hint or answer against a real coding job.
        assert progress(page) == before, 'Think first changed coding progress or starter grants'
        assert page.evaluate('() => Object.keys(state.approachPractice || {})') == []
        open_mixed(page)
        expect(prompt).to_contain_text('delivery ID')
        reveal.tap()
        choices.filter(has_text='A set').tap()
        expect(status).to_contain_text('Membership is enough')
        back.tap()
        expect(editor).to_have_value(DRAFT)
        assert progress(page) == before
        # Ordinary Binary Search has no live shelf brief. Exercise the same UI
        # with this ordinary mission selected; no City/learning data is seeded.
        open_round.focus()
        page.evaluate("() => { state.current = 'binary-search'; renderChallenge(); }")
        expect(open_round, 'Do not transfer Think first focus to a different job').not_to_be_focused()
        open_round.tap()
        expect(prompt).to_contain_text('delivery ID')
        expect(panel.get_by_role('button', name='This job', exact=True)).to_have_count(0)
        expect(panel.get_by_role('button', name='Back to Binary Search', exact=True)).to_be_visible()
        assert page.evaluate('() => Object.keys(state.approachPractice || {})') == []
        print('390x500 touch: one Think first entry, direct This job, mixed fallback, skip, feedback, redraw, and return with no game writes: OK', flush=True)


def verify_dispatch(browser, args):
    with PHONE.mobile_context(browser, 320, 390, args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.emulate_media(reduced_motion='reduce')
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality: {onboardingDone: true}}));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        editor.fill(DRAFT)
        editor.blur()
        board = page.locator('[data-phone-practice]')
        assemble = page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True)
        assemble.tap()
        board.locator('[data-pp-tile]').first.tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
        piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        before = progress(page)
        rewards = lambda: page.evaluate("() => JSON.stringify([state.codingRewards, state.learningResources, state.approachPractice])")
        initial_rewards = rewards()
        timer = lambda: page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')")
        assert timer() is None

        open_mixed(page)
        panel = page.locator('[data-approach-practice]')
        skip = panel.get_by_role('button', name='Skip', exact=True)
        for _ in range(3):
            skip.tap()
        prompt = panel.locator('[data-think-prompt]')
        expect(prompt, 'An optional dispatch prediction follows the original three scenarios').to_contain_text('dispatch desk', timeout=5000)
        source = panel.locator('[data-think-source]')
        trace = panel.locator('[data-think-trace]')
        choices = panel.locator('[data-think-choice]')
        status = panel.get_by_role('status')
        retry = panel.get_by_role('button', name='Try this scenario again', exact=True)
        expect(source).to_contain_text('print(a.pop())')
        expect(source).to_contain_text('print(b.popleft())')
        assert source.evaluate('node => node.scrollWidth <= node.clientWidth + 1')
        expect(trace).to_have_count(0)
        expect(choices).to_have_count(0)
        reveal = panel.get_by_role('button', name='Show choices', exact=True)
        reveal.tap()
        expect(choices).to_have_count(4)
        expect(status).to_be_empty()
        expect(trace).to_have_count(0)
        wrong = panel.locator('[data-think-choice="depot-park"]')
        assert wrong.bounding_box()['height'] >= 44
        wrong.tap()
        expect(status).to_contain_text('reversed')
        expect(trace).to_contain_text('A prints Park; Depot remains')
        expect(trace).to_contain_text('B prints Depot; Park remains')
        expect(retry).to_be_visible()
        first_answer = timer()
        assert first_answer is not None

        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(trace).to_contain_text('B prints Depot; Park remains')
        retry.tap()
        expect(choices.first).to_be_focused()
        expect(trace).to_have_count(0)
        expect(status).to_be_empty()
        panel.locator('[data-think-choice="park-depot"]').tap()
        expect(status).to_contain_text('Right')
        expect(trace).to_contain_text('FIFO')
        expect(retry).to_have_count(0)
        assert timer() == first_answer
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'mixed-dispatch-320x390.png'))
        panel.get_by_role('button', name='Finish round', exact=True).tap()
        expect(panel.get_by_role('heading', name='Round complete')).to_be_visible()
        due_label = panel.locator('[data-dispatch-due] time')
        expect(due_label).to_be_visible(timeout=2500)
        due_at = page.evaluate("() => JSON.parse(localStorage.getItem('codeopolis.dispatchTransfer.v1')).began + 86400000")
        assert due_label.evaluate("(time, due) => Date.parse(time.dateTime) === due && time.textContent === new Intl.DateTimeFormat(undefined, {weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}).format(due)", due_at)
        expect(panel.locator('[data-dispatch-due]')).to_contain_text('Think first')
        expect(panel.get_by_text('Try it from scratch opens in Code two days', exact=False)).to_be_visible()
        panel.get_by_role('button', name='Back to Two Sum', exact=True).tap()
        expect(editor).to_have_value(DRAFT)
        assemble.tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        assert progress(page) == before and rewards() == initial_rewards
        print('Mixed dispatch prediction 320x390: uncued code, wrong/retry/correct, exact trace, first-answer timer, both drafts and no city rewards: OK', flush=True)

        # The new case must wait for first dispatch feedback, not another
        # scenario or repeat. Move only the browser clock, never the saved date.
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        dispatch_record = lambda: page.evaluate("() => JSON.parse(localStorage.getItem('codeopolis.dispatchTransfer.v1'))")
        first_dispatch = dispatch_record()
        assert first_dispatch['began'] and first_dispatch['answer'] is None
        due = first_dispatch['began'] + 24 * 60 * 60 * 1000
        delayed = panel.get_by_role('button', name='Review stack and queue', exact=True)
        page.clock.set_fixed_time((due - 60_000) / 1000)
        assert page.evaluate("() => Date.now()") < due
        entry = page.locator('#challengeTab').get_by_role('button', name='Think first', exact=True)
        entry.tap()
        expect(delayed).to_have_count(0)
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(delayed).to_have_count(0)
        panel.get_by_role('button', name='Back to Two Sum', exact=True).tap()
        page.clock.set_fixed_time(due / 1000)
        assert page.evaluate("() => Date.now()") == due
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        entry.tap()
        expect(panel.locator('[data-think-prompt]')).to_have_count(0)
        expect(panel.get_by_role('button', name='Mixed review', exact=True)).to_be_visible()
        expect(delayed).to_be_visible()
        point = delayed.evaluate("b => {const r=b.getBoundingClientRect();return {height:r.height,owned:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}}")
        assert point['height'] >= 44 and point['owned'], point
        delayed.focus()
        delayed.press('Enter')
        expect(panel.locator('[data-dispatch-prompt]')).to_contain_text('Bridge, then Clinic')
        expect(panel.locator('[data-dispatch-choice]')).to_have_count(0)
        expect(panel.locator('[data-dispatch-trace], [data-dispatch-python]')).to_have_count(0)
        expect(panel.get_by_text('Predict both outputs', exact=False)).to_be_visible()
        panel.get_by_role('button', name='Back to this job', exact=True).tap()
        expect(delayed).to_be_visible()
        delayed.tap()
        panel.get_by_role('button', name='Show choices', exact=True).tap()
        expect(panel.locator('[data-dispatch-choice]')).to_have_count(4)
        expect(panel.locator('[data-dispatch-trace], [data-dispatch-python]')).to_have_count(0)
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(panel.locator('[data-dispatch-choice]')).to_have_count(4)
        expect(panel.locator('[data-dispatch-trace], [data-dispatch-python]')).to_have_count(0)
        panel.locator('[data-dispatch-choice="clinic-pump"]').tap()
        expect(panel.get_by_role('status')).to_contain_text('Right.')
        trace2=panel.locator('[data-dispatch-trace]')
        expect(trace2).to_contain_text('B sends Clinic; A sends Pump')
        expect(trace2).to_contain_text('deque.popleft()')
        expect(trace2).to_contain_text('list.pop()')
        expect(panel.get_by_text('Show the Python', exact=True)).to_be_visible()
        panel.get_by_text('Show the Python', exact=True).tap()
        expect(panel.locator('[data-dispatch-python] code')).to_contain_text('print(b.popleft(), a.pop())')
        assert dispatch_record()=={**first_dispatch,'answer':'clinic-pump'}
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(trace2).to_contain_text('B sends Clinic; A sends Pump')
        panel.get_by_role('button', name='Write Python', exact=True).tap()
        expect(editor).to_have_value(DRAFT)
        assemble.tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        assert progress(page)==before and rewards()==initial_rewards and timer()==first_answer
        print('Delayed dispatch 320x390: local due time, exact next-day Think first shortcut, novel uncued prediction, Python after answer, reload and both drafts, no rewards: OK', flush=True)


def verify_anytime_python_practice(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            # Skip the preexisting welcome fixture only. No mission, solve,
            # resources, unlocks or missed evidence seeded.
            page.add_init_script("""if(!localStorage.getItem('codeopolis-save'))
               localStorage.setItem('codeopolis-save',JSON.stringify({quality:{onboardingDone:true}}));""")
            page.goto(args.url,wait_until='domcontentloaded')
            shell=page.locator('#codeopolisIonicShell')
            expect(shell).to_be_visible(timeout=20000)
            expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            expect(shell).to_have_attribute('data-view','city')
            card=page.locator('#anytimePythonPractice')
            grid=page.locator('#learningTab > .learning-grid')
            def tab(view):
                b=shell.locator(f'ion-tab-button[data-tab="{view}"]')
                expect(b).to_be_visible()
                target=b.evaluate("""b=>{const icon=b.querySelector('ion-icon'),r=(icon||b).getBoundingClientRect(),
                  x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert target['owned'],target
                page.touchscreen.tap(target['x'],target['y'])
                expect(shell).to_have_attribute('data-view',view)
            def touch(b):
                expect(b).to_be_visible(timeout=10000);expect(b).to_be_enabled()
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect();
                  return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
                    owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
                assert hit['owned'] and min(hit['w'],hit['h'])>=44,(width,b.inner_text(),hit)
                page.touchscreen.tap(hit['x'],hit['y'])
            def button(label):return card.get_by_role('button',name=label,exact=True)
            def ordinary():
                page.wait_for_function('()=>!!Codeopolis.ConceptResources?.balances&&!!Codeopolis.CodingRewardPipeline&&!!Codeopolis.KnowledgeRetention',timeout=30000)
                return page.evaluate("""()=>({current:state.current,solved:state.solved,xp:state.xp,money:state.money,research:state.research,
                  attempts:state.attempts,history:state.history,mastery:state.mastery,approach:state.approachPractice,
                  assembly:state.assemblyEditorSources||null,reward:state.codingRewards||null,retention:state.knowledgeRetention||null,
                  resources:Codeopolis.ConceptResources.balances(state),city:Codeopolis.game.world.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt]),
                  daily:state.daily.progress,recall:[state.learning.recallTotal,state.learning.recallCorrect],
                  timer:[state.learning.timerActive,state.learning.timerStartedAt,state.learning.timerProblemId],
                  buildGoal:state.learningCity?.purchaseGoal||null,learningGoal:state.learningCity?.goal||null,
                  transfer:['codeopolis.unaidedPython.v1','codeopolis.dispatchTransfer.v1','codeopolis.heldOutPython.v1','codeopolis.heldOutPython.twoSum.v1','codeopolis.heldOutPython.binarySearch.v1'].map(k=>localStorage.getItem(k))})""")
            def missed_bytes():
                return page.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).sort().map(k=>[k,localStorage.getItem(k)])""")
            tab('learning')
            expect(card).to_be_visible()
            expect(card).to_contain_text('Practice any time')
            expect(card).to_contain_text('Scheduled reviews and their results stay separate')
            expect(grid).to_be_visible()
            fresh=ordinary()
            assert fresh['current']=='two-sum' and fresh['solved']==[] and missed_bytes()==[]
            page.evaluate("""()=>{window.__freePracticeTouch=null;document.addEventListener('click',e=>{
              const b=e.target.closest('[data-free-python-action]');if(b)window.__freePracticeTouch={trusted:e.isTrusted,action:b.dataset.freePythonAction};
            },{once:true,capture:true})}""")
            touch(button('Mixed practice · 20 cards'))
            assert page.evaluate('()=>window.__freePracticeTouch')=={'trusted':True,'action':'start'}
            expect(card).to_have_attribute('data-screen','question')
            expect(grid).not_to_be_visible()
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','stack-push')
            expect(card.locator('[data-free-python-source]')).to_contain_text('values = [4]')
            expect(card.locator('[data-free-python-choice]')).to_have_count(0)
            touch(button('Show choices'))
            touch(card.locator('[data-free-python-choice="nine-nine"]'))
            feedback=card.locator('[data-free-python-feedback]')
            expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
            expect(feedback).to_contain_text('returns None')
            # Routine Learn redraw must retain the exact practice feedback,
            # controls and question (including any concurrent unrelated Recall).
            next_node=button('Next').element_handle()
            page.evaluate('()=>{renderLearning();renderLearning()}')
            assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
            expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','stack-push')
            touch(button('Retry'))
            expect(card.locator('[data-free-python-choice]')).to_have_count(0)
            touch(button('Show choices'))
            touch(card.locator('[data-free-python-choice="none-nine"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','stack-push')
            touch(button('Next'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','dictionary-lookup')
            touch(button('Choose a topic'))
            expect(card).to_have_attribute('data-screen','topics')
            touch(button('Heaps · 2 cards'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','lastStone-negate')
            expect(card.locator('[data-free-python-source]')).to_contain_text('weights = [4, 12, 7]')
            touch(button('Show choices'))
            touch(card.locator('[data-free-python-choice="twelve-seven-seven"]'))
            expect(feedback).to_contain_text('next root is -7')
            touch(button('Next'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','lastStone-heapify')
            touch(button('Show choices'))
            touch(card.locator('[data-free-python-choice="none-three"]'))
            touch(button('Finish round'))
            expect(card).to_contain_text('Round complete')
            touch(button('Back to Learn'))
            expect(grid).to_be_visible()
            assert ordinary()==fresh and missed_bytes()==[],'Free practice on untouched city created progress or due evidence'
            def complete_practice():
                touch(button('Complete the code'));expect(card).to_have_attribute('data-practice-mode','completion')
                touch(button('Mixed code completion · 20 cards'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','stack-push')
                expect(card).to_contain_text('stack = [2, 5]')
                field=card.locator('#freePythonCompletion')
                expect(field).to_have_value('')
                expect(button('Check code')).to_be_disabled()
                expect(card.locator('[data-free-python-completion-choice]')).to_have_count(0)
                touch(field);page.keyboard.type('stack = [11]')
                expect(field).to_have_value('stack = [11]')
                input_node=field.element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert input_node.evaluate("b=>b.isConnected&&b===document.getElementById('freePythonCompletion')")
                expect(field).to_have_value('stack = [11]')
                touch(button('Check code'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('loses the earlier items')
                expect(card).to_contain_text('stack.append(11)')
                next_node=button('Next').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                touch(button('Retry'));expect(field).to_have_value('')
                touch(field);page.keyboard.type('stack.append( 11 )')
                touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                expect(card).to_contain_text('[2, 5, 11]')
                touch(button('Next'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','dictionary-lookup')
                expect(field).to_have_value('')
                touch(button('Show choices'))
                choice=card.locator('[data-free-python-completion-choice]').filter(has_text='6 in counts.values()')
                touch(choice);expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('checks values instead of keys')
                touch(button('Retry'));touch(button('Show choices'))
                touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^6 in counts$')))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            complete_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Typed practice on untouched city changed progress or due evidence'
            def lookup_completion(full=True):
                touch(button('Complete the code'));expect(card).to_have_attribute('data-practice-mode','completion')
                touch(button('Build lookups from lists · 5 cards'))
                source=card.locator('[data-free-python-source]');field=card.locator('#freePythonCompletion')
                def typed(code,correct,reason,result):
                    expect(field).to_have_value('')
                    expect(card.locator('[data-free-python-completion-choice]')).to_have_count(0)
                    touch(field);page.keyboard.type(code);expect(field).to_have_value(code)
                    touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','correct' if correct else 'incorrect')
                    expect(feedback).to_contain_text(reason)
                    expect(card.locator('pre').last).to_have_text(result)
                expect(source).to_have_attribute('data-free-python-source','list-enumerate')
                expect(source).to_contain_text('for i, value in ___')
                typed('nums',False,'not pairs','0 8\n1 4\n2 8')
                touch(button('Retry'));typed('enumerate(nums)',True,'index first and value second','0 8\n1 4\n2 8')
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-index-map')
                expect(source).to_contain_text('positions = {}')
                touch(field);page.keyboard.type('positions[i] = value')
                input_node=field.element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert input_node.evaluate("b=>b.isConnected&&b===document.getElementById('freePythonCompletion')")
                expect(field).to_have_value('positions[i] = value')
                touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('index to value')
                expect(card.locator('pre').last).to_have_text('{4: 2, 8: 1} [4, 8, 4]')
                touch(button('Retry'));typed('positions[value] = i',True,'value to index','{4: 2, 8: 1} [4, 8, 4]')
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-prior-index')
                typed('prior.get(value, 0)',False,'actual earlier index zero','[None, None, 0] 2')
                touch(button('Retry'));typed('prior.get(value)',True,'index zero','[None, None, 0] 2')
                if not full:
                    touch(button('Back to Learn'));expect(grid).to_be_visible();return
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-seen-set')
                touch(button('Show choices'));touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^nums$')))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('original list')
                touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^set\(nums\)$')))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                expect(card.locator('pre').last).to_have_text('True 2 3')
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-frequency')
                typed('counts[value] = 1',False,'earlier occurrence','{5: 2, 4: 1} 0')
                touch(button('Retry'));typed('counts[value] = counts.get(value, 0) + 1',True,'count, not an index','{5: 2, 4: 1} 0')
                if args.out:
                    args.out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(args.out/f'lookup-build-complete-{width}x{height}.png'))
                touch(button('Finish round'));expect(card).to_contain_text('5 completions')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            def lookup_prediction(full=True):
                touch(button('Choose a topic'));touch(button('Build lookups from lists · 5 cards'))
                source=card.locator('[data-free-python-source]')
                def pick(key,result,correct=True,reason=None):
                    expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                    touch(button('Show choices'));touch(card.locator(f'[data-free-python-choice="{key}"]'))
                    expect(feedback).to_have_attribute('data-free-python-feedback','correct' if correct else 'incorrect')
                    expect(card.locator('pre').last).to_have_text(result)
                    if reason:expect(feedback).to_contain_text(reason)
                expect(source).to_have_attribute('data-free-python-source','list-enumerate')
                pick('value-index','[(0, 9), (1, 4), (2, 9)]',False,'index first')
                touch(button('Retry'));pick('index-value','[(0, 9), (1, 4), (2, 9)]')
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-index-map')
                pick('map-index','{6: 2, 2: 1} 6',False,'index to value')
                touch(button('Retry'));pick('map-latest','{6: 2, 2: 1} 6')
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-prior-index')
                pick('zero-default','[None, None, 0]',False,'confuse absence')
                touch(button('Retry'));pick('prior-none-zero','[None, None, 0]',True,'valid index')
                if not full:
                    touch(button('Back to Learn'));expect(grid).to_be_visible();return
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-seen-set')
                pick('exists-two-three','True 2 3',True,'not index or frequency')
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','list-frequency')
                pick('count-two-zero','2 0',True,'entry twice')
                touch(button('Finish round'));expect(card).to_contain_text('5 predictions')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            lookup_completion();lookup_prediction()
            assert ordinary()==fresh and missed_bytes()==[],'List-to-lookup practice changed fresh city or due evidence'
            def structure_practice():
                touch(button('Match a data structure'));expect(card).to_have_attribute('data-practice-mode','structure')
                touch(button('Mixed structure match · 9 cards'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','need-exists')
                expect(card).to_contain_text('whether each ID was already seen')
                expect(card.locator('pre')).to_have_count(0)
                expect(card.locator('[data-free-python-completion-choice]')).to_have_count(0)
                field=card.locator('#freePythonCompletion')
                touch(field);page.keyboard.type('list');touch(button('Check structure'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('must typically scan')
                expect(card).to_contain_text('"P9" in seen')
                expect(card).to_contain_text('True 2')
                next_node=button('Next').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                touch(button('Retry'));expect(field).to_have_value('');expect(card.locator('pre')).to_have_count(0)
                touch(field);page.keyboard.type('hash set');touch(button('Check structure'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','need-count')
                touch(button('Choose a topic'));touch(button('Location · 2 cards'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','need-index')
                touch(button('Show choices'));touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^list$')))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct');expect(card).to_contain_text('slots[2]')
                touch(button('Next'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','need-reverse-index')
                touch(button('Show choices'));touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^set$')))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect');expect(feedback).to_contain_text('cannot store')
                touch(button('Retry'));touch(field);page.keyboard.type('dictionary');touch(button('Check structure'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Finish round'));expect(card).to_contain_text('2 structure matches')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            structure_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Structure matching on fresh city changed progress or due evidence'
            def strategy_practice(full=True):
                touch(button('Match a data structure'));touch(button('Match an algorithm strategy'))
                expect(card).to_have_attribute('data-practice-mode','strategy')
                touch(button('Ranges and boundaries · 4 cards' if full else 'Routes and repeated states · 2 cards'))
                source=card.locator('[data-free-python-source]');marker=card.locator('[data-free-python-checkpoint]')
                def choose(id,correct=True):
                    touch(button('Show choices'))
                    touch(card.locator(f'[data-free-python-choice="{id}"]'))
                    expect(feedback).to_have_attribute('data-free-python-feedback','correct' if correct else 'incorrect')
                if full:
                    expect(source).to_have_attribute('data-free-python-source','strategy-sorted-pair')
                    expect(marker).to_have_text('Checkpoint 1 of 2 · Invariant')
                    expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                    expect(card).not_to_contain_text('Reference Python:')
                    choose('discard-right',False);expect(feedback).to_contain_text('reduces the sum')
                    next_node=button('Next checkpoint').element_handle()
                    page.evaluate('()=>{renderLearning();renderLearning()}')
                    assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                    touch(button('Retry'));choose('eliminate');touch(button('Next checkpoint'))
                    expect(marker).to_have_text('Checkpoint 2 of 2 · Counterexample')
                    expect(card).not_to_contain_text('Reference Python:')
                    choose('outer',False);expect(card).to_contain_text('2 4');expect(card).to_contain_text('Reference Python:')
                    touch(button('Retry'));choose('result');touch(button('Next'))
                    expect(source).to_have_attribute('data-free-python-source','strategy-positive-window')
                    choose('shrink');touch(button('Next checkpoint'));choose('result');touch(button('Next'))
                    expect(source).to_have_attribute('data-free-python-source','strategy-signed-window')
                    choose('shrink',False);expect(feedback).to_contain_text('negative amount')
                    touch(button('Retry'));choose('keep-prefix');touch(button('Next checkpoint'))
                    choose('result');expect(card).to_contain_text('4 + (−3)')
                    touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','strategy-monotone')
                    choose('first-true');touch(button('Next checkpoint'));choose('six',False)
                    touch(button('Retry'));choose('result');expect(card).to_contain_text('Capacity eight')
                    if args.out:page.screenshot(path=str(args.out/f'anytime-strategy-{width}x{height}.png'))
                    touch(button('Finish round'));expect(card).to_contain_text('4 strategy cards')
                else:
                    expect(source).to_have_attribute('data-free-python-source','strategy-shortest-road')
                    choose('dfs',False);expect(feedback).to_contain_text('long branch')
                    touch(button('Retry'));choose('fifo-layers');touch(button('Next checkpoint'));choose('result')
                    touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','strategy-reuse-state')
                    choose('visited',False);touch(button('Retry'));choose('reuse')
                    touch(button('Next checkpoint'));choose('result');expect(card).to_contain_text('ways(n−1)+ways(n−2)')
                    touch(button('Finish round'));expect(card).to_contain_text('2 strategy cards')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            strategy_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Strategy matching changed fresh city or due evidence'
            def debugging_practice():
                touch(button('Debug the code'));expect(card).to_have_attribute('data-practice-mode','debugging')
                touch(button('Mixed debugging · 8 cards'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','bug-zero-index')
                expect(card.locator('[data-free-python-source]')).to_contain_text('2  print(bool(positions.get("A")))')
                expect(card.locator('pre')).to_have_count(1)
                expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                expect(card.locator('#freePythonCompletion')).to_have_count(0)
                expect(card).not_to_contain_text('Corrected code:')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="value-test"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('numeric positions')
                expect(card.locator('pre').nth(1)).to_have_text('False')
                expect(card.locator('pre').nth(2)).to_contain_text('print("A" in positions)')
                expect(card.locator('pre').nth(3)).to_have_text('True')
                next_node=button('Next').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                touch(button('Retry'));expect(card.locator('pre')).to_have_count(1)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="membership"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','bug-reset-count')
                touch(button('Choose a topic'));touch(button('Queues and heaps · 2 cards'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','bug-fifo')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="peek"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('does not remove')
                touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="front"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                expect(card.locator('pre').nth(3)).to_have_text("A ['B', 'C']")
                touch(button('Next'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','bug-heap-sign')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="negate"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                expect(card.locator('pre').nth(3)).to_have_text('12 2')
                if args.out:
                    args.out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(args.out/f'anytime-debugging-{width}x{height}.png'))
                touch(button('Finish round'));expect(card).to_contain_text('2 bug repairs')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            debugging_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Debugging on fresh city changed progress or due evidence'
            def tracing_practice():
                touch(button('Trace the code'));expect(card).to_have_attribute('data-practice-mode','tracing')
                touch(button('Mixed tracing · 8 cards'))
                step=card.locator('[data-free-python-checkpoint]')
                source=card.locator('[data-free-python-source]')
                expect(source).to_have_attribute('data-free-python-source','trace-counts')
                expect(step).to_have_text('Checkpoint 1 of 3 · A')
                expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="empty"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('already inserted')
                expect(card.locator('pre').last).to_have_text("{'wood': 1}")
                next_node=button('Next checkpoint').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                touch(button('Retry'));expect(step).to_have_text('Checkpoint 1 of 3 · A')
                expect(card.locator('pre')).to_have_count(1)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="one"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next checkpoint'));expect(step).to_have_text('Checkpoint 2 of 3 · B')
                expect(source).to_have_attribute('data-free-python-source','trace-counts')
                expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="both"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next checkpoint'));expect(step).to_have_text('Checkpoint 3 of 3 · C')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="increment"]'))
                expect(card.locator('pre').last).to_have_text("{'wood': 2, 'stone': 1}")
                touch(button('Next'));expect(step).to_have_text('Checkpoint 1 of 3 · A')
                expect(source).to_have_attribute('data-free-python-source','trace-stack')
                touch(button('Choose a topic'));touch(button('Recursion and dynamic programming · 2 cards'))
                expect(source).to_have_attribute('data-free-python-source','trace-recursion')
                for marker,choice,result in [('A','base','(0, 0)'),('B','resume','(1, 0, 1)'),('C','return','(2, 1, 3)')]:
                    expect(step).to_contain_text(marker)
                    touch(button('Show choices'));touch(card.locator(f'[data-free-python-choice="{choice}"]'))
                    expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                    expect(card.locator('pre').last).to_have_text(result)
                    if marker!='C':touch(button('Next checkpoint'))
                if args.out:
                    args.out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(args.out/f'anytime-tracing-{width}x{height}.png'))
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','trace-dp')
                for marker,choice in [('A','first'),('B','second'),('C','third')]:
                    expect(step).to_contain_text(marker)
                    touch(button('Show choices'));touch(card.locator(f'[data-free-python-choice="{choice}"]'))
                    expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                    if marker!='C':touch(button('Next checkpoint'))
                touch(button('Finish round'));expect(card).to_contain_text('2 traces')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            tracing_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Tracing on fresh city changed progress or due evidence'
            def frontier_practice(full=True):
                page.evaluate("""()=>{window.__frontierNative=null;document.addEventListener('click',e=>{
                  const b=e.target.closest('[data-free-python-action]');if(b)window.__frontierNative={trusted:e.isTrusted,action:b.dataset.freePythonAction};
                },{once:true,capture:true})}""")
                touch(button('Trace the code'))
                assert page.evaluate('()=>window.__frontierNative')=={'trusted':True,'action':'tracing'}
                touch(button('BFS frontier and heap priority · 2 cards'))
                source=card.locator('[data-free-python-source]');step=card.locator('[data-free-python-checkpoint]')
                expect(source).to_have_attribute('data-free-python-source','trace-bfs')
                expect(source).to_contain_text('q.popleft()')
                expect(source).to_contain_text('seen.add(nxt)')
                def answer(marker,key,result,correct=True,reason=None):
                    expect(step).to_have_text(f'Checkpoint {"ABC".index(marker)+1} of 3 · {marker}')
                    expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                    touch(button('Show choices'))
                    choice=card.locator(f'[data-free-python-choice="{key}"]')
                    touch(choice)
                    expect(feedback).to_have_attribute('data-free-python-feedback','correct' if correct else 'incorrect')
                    expect(card.locator('pre').last).to_have_text(result)
                    if reason:expect(feedback).to_contain_text(reason)
                answer('A','reverse',"('A', ['B', 'C'])",False,'neighbor order')
                next_node=button('Next checkpoint').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                touch(button('Retry'))
                answer('A','fifo',"('A', ['B', 'C'])")
                touch(button('Next checkpoint'))
                answer('B','late-mark',"('B', ['C', 'D'], True)",False,'marked when it is enqueued')
                touch(button('Retry'))
                answer('B','mark-on-enqueue',"('B', ['C', 'D'], True)")
                touch(button('Next checkpoint'))
                answer('C','duplicate',"('C', ['D'])",False,'second edge cannot enqueue')
                touch(button('Retry'))
                answer('C','skip-duplicate',"('C', ['D'])")
                touch(button('Next'))
                expect(source).to_have_attribute('data-free-python-source','trace-heap')
                expect(source).to_contain_text('heap = [2, 7, 4]')
                answer('A','sorted-claim','(2, False)',False,'need not be in sorted order')
                touch(button('Retry'));answer('A','root-only','(2, False)')
                if not full:
                    touch(button('Back to Learn'));expect(grid).to_be_visible();return
                touch(button('Next checkpoint'))
                answer('B','replace-root','(1, 4)',False,'inserts rather than replaces')
                touch(button('Retry'));answer('B','new-min','(1, 4)')
                touch(button('Next checkpoint'))
                answer('C','peek','(1, 2, [2, 4, 7])',False,'rather than merely reading')
                touch(button('Retry'));answer('C','pop-min','(1, 2, [2, 4, 7])')
                if args.out:
                    args.out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(args.out/f'anytime-frontier-priority-{width}x{height}.png'))
                touch(button('Finish round'));expect(card).to_contain_text('2 traces')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            frontier_practice()
            assert ordinary()==fresh and missed_bytes()==[],'BFS/heap trace changed fresh city progress or due evidence'
            def scaling_practice():
                page.evaluate("""()=>{window.__scaleNative=null;document.addEventListener('click',e=>{
                  const b=e.target.closest('[data-free-python-action]');if(b)window.__scaleNative={trusted:e.isTrusted,action:b.dataset.freePythonAction};
                },{once:true,capture:true})}""")
                touch(button('Scale the code'))
                assert page.evaluate('()=>window.__scaleNative')=={'trusted':True,'action':'scaling'}
                expect(card).to_have_attribute('data-practice-mode','scaling')
                touch(button('Mixed scaling · 6 cards'))
                source=card.locator('[data-free-python-source]');marker=card.locator('[data-free-python-checkpoint]')
                expect(source).to_have_attribute('data-free-python-source','scale-scan')
                expect(marker).to_have_text('Checkpoint 1 of 2 · Count')
                expect(source).to_contain_text('print(work(4), work(8))')
                expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="sixteen-sixtyfour"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('one loop')
                expect(card.locator('pre').last).to_have_text('4 8')
                next_node=button('Next checkpoint').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                touch(button('Retry'));expect(marker).to_have_text('Checkpoint 1 of 2 · Count')
                expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="four-eight"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next checkpoint'))
                expect(marker).to_have_text('Checkpoint 2 of 2 · Growth')
                expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                expect(card).to_contain_text('counts are not milliseconds')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="constant"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('constant space')
                expect(card.locator('pre').last).to_have_text('O(n)')
                touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="linear"]'))
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','scale-sequential')
                # Same loop counts add; a nested loop's exact pairs multiply.
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="sixteen-sixtyfour"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(card.locator('pre').last).to_have_text('8 16')
                touch(button('Next checkpoint'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="linear"]'))
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','scale-nested')
                touch(button('Choose a topic'));touch(button('Halving and lookup · 2 cards'))
                expect(source).to_have_attribute('data-free-python-source','scale-halving')
                for choice,result in [('two-three','2 3'),('logarithmic','O(log n)')]:
                    touch(button('Show choices'));touch(card.locator(f'[data-free-python-choice="{choice}"]'))
                    expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                    expect(card.locator('pre').last).to_have_text(result)
                    if choice=='two-three':touch(button('Next checkpoint'))
                touch(button('Next'));expect(source).to_have_attribute('data-free-python-source','scale-dictionary')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="four-one-eight-one"]'))
                expect(card.locator('pre').last).to_have_text('(4, 1) (8, 1)')
                touch(button('Next checkpoint'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="constant-both"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                expect(feedback).to_contain_text('inserting n keys')
                expect(card.locator('pre').last).to_have_text('O(1) average lookup; O(n) average build')
                touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="average-lookup-linear-build"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                expect(feedback).to_contain_text('Collisions can worsen lookup')
                if args.out:page.screenshot(path=str(args.out/f'anytime-scaling-{width}x{height}.png'))
                touch(button('Finish round'));expect(card).to_contain_text('2 scaling cards')
                touch(button('Back to Learn'));expect(grid).to_be_visible()
            scaling_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Scaling changed fresh city progress or due evidence'
            def sampler_practice():
                touch(button('Practice sampler · 5 cards'))
                expect(card).to_have_attribute('data-practice-session','sampler')
                source=card.locator('[data-free-python-source]')
                def step(mode,id,n):
                    expect(card).to_have_attribute('data-practice-mode',mode)
                    expect(source).to_have_attribute('data-free-python-source',id)
                    expect(card.locator('.pp-eyebrow').first).to_contain_text(f'{n} of 5')
                    expect(card.locator('[data-free-python-choice]')).to_have_count(0)
                    expect(card.locator('[data-free-python-completion-choice]')).to_have_count(0)
                    expect(card.locator('[data-free-python-feedback]')).to_have_count(0)
                step('prediction','lastStone-heapify',1)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="true-three"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                touch(button('Retry'));step('prediction','lastStone-heapify',1)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="none-three"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next'));step('completion','dictionary-order',2)
                field=card.locator('#freePythonCompletion')
                touch(field);page.keyboard.type('positions[10]')
                input_node=field.element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert input_node.evaluate("b=>b.isConnected&&b===document.querySelector('#freePythonCompletion')")
                expect(field).to_have_value('positions[10]')
                touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next'));step('structure','need-graph',3)
                touch(field);page.keyboard.type('tree');touch(button('Check structure'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                touch(button('Retry'));step('structure','need-graph',3)
                touch(button('Show choices'))
                touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^graph$')))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next'));step('debugging','bug-single-bound',4)
                expect(card).not_to_contain_text('Corrected code:')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="inclusive"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next'));step('tracing','trace-recursion',5)
                marker=card.locator('[data-free-python-checkpoint]')
                expect(marker).to_have_text('Checkpoint 1 of 3 · A')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="base"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next checkpoint'));expect(marker).to_have_text('Checkpoint 2 of 3 · B')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="zero"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
                next_node=button('Next checkpoint').element_handle()
                page.evaluate('()=>{renderLearning();renderLearning()}')
                assert next_node.evaluate("b=>b.isConnected&&b===document.querySelector('#anytimePythonPractice [data-free-python-action=next]')")
                touch(button('Retry'));expect(marker).to_have_text('Checkpoint 2 of 3 · B')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="resume"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Next checkpoint'));expect(marker).to_have_text('Checkpoint 3 of 3 · C')
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="return"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Finish round'));expect(card).to_have_attribute('data-screen','done')
                summary=card.locator('[data-free-python-sample-summary]')
                expect(summary).to_contain_text('First responses correct: 4 of 7.')
                expect(summary).to_contain_text('Correct first responses typed before choices: 1.')
                expect(summary).to_contain_text('Steps using choices: 6 · Steps retried: 3.')
                expect(summary).to_contain_text('Latest responses correct: 7 of 7.')
                expect(summary).to_contain_text('not a mastery rating')
                if args.out:
                    args.out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(args.out/f'anytime-sampler-{width}x{height}.png'))
                touch(button('Try the other sampler'));step('prediction','set-remember',1)
                expect(summary).to_have_count(0)
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="true-two"]'))
                touch(button('Next'));step('completion','queue-dequeue',2)
                touch(button('Back to Learn'));expect(grid).to_be_visible()
                expect(card).to_have_attribute('data-practice-session','single')
            sampler_practice()
            assert ordinary()==fresh and missed_bytes()==[],'Sampler on fresh city changed progress or due evidence'
            # Deliberately create real same-job partial drafts and one genuine
            # old missed operation. Practice must not disturb either record.
            tab('challenge')
            editor=page.locator('#challengeTab #editor')
            expect(editor).to_be_visible(timeout=20000)
            editor.fill(DRAFT);editor.blur()
            board=page.locator('[data-phone-practice]')
            panel=page.locator('[data-approach-practice]')
            touch(page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True))
            touch(board.locator('[data-pp-tile]').first)
            touch(board.get_by_role('button',name='Add to end',exact=True))
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            touch(board.get_by_role('button',name='Keep typed draft',exact=True))
            name=lambda label:panel.get_by_role('button',name=label,exact=True)
            touch(page.get_by_role('button',name='Think first',exact=True))
            touch(name('Show choices'))
            touch(panel.locator('[data-approach-choice="map"]'))
            touch(name('Practice dictionary operations'))
            touch(panel.locator('[data-dictionary-choice="dict"]'));touch(name('Next operation'))
            touch(panel.locator('[data-dictionary-choice="earlier-index"]'));touch(name('Next operation'))
            touch(panel.locator('[data-dictionary-choice="store-first"]'))
            saved=missed_bytes()
            assert len(saved)==1 and saved[0][0]=='codeopolis.missedOperation.v1.dictionary-order',saved
            due=json.loads(saved[0][1])['sourceAt']+86400000
            touch(name('Try this step again'));touch(panel.locator('[data-dictionary-choice="check-first"]'))
            touch(name('Done with practice'))
            touch(name('Write Python'));expect(editor).to_have_value(DRAFT)
            baseline=ordinary()
            tab('learning')
            def dictionary_practice():
                touch(button('Choose a topic'));touch(button('Dictionaries and sets · 3 cards'))
                touch(button('Show choices'));touch(card.locator('[data-free-python-choice="false-true-false"]'))
                touch(button('Next'))
                expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','dictionary-order')
                expect(card.locator('[data-free-python-source]')).to_contain_text('prior = {4: 5}')
                expect(card.locator('[data-free-python-source]')).not_to_contain_text('prior = {7: 0}')
                touch(button('Show choices'))
                touch(card.locator('[data-free-python-choice="five-zero"]'))
                expect(feedback).to_have_attribute('data-free-python-feedback','correct')
                touch(button('Back to Learn'))
            dictionary_practice()
            assert missed_bytes()==saved and ordinary()==baseline
            page.clock.set_fixed_time((due-1000)/1000)
            page.reload(wait_until='domcontentloaded')
            expect(shell).to_be_visible(timeout=20000);expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            if shell.get_attribute('data-view')!='learning':tab('learning')
            expect(card).to_have_attribute('data-screen','home')
            expect(button('Mixed practice · 20 cards')).to_be_visible()
            expect(button('Match a data structure')).to_be_visible()
            expect(button('Debug the code')).to_be_visible()
            expect(button('Trace the code')).to_be_visible()
            expect(button('Scale the code')).to_be_visible()
            expect(button('Practice sampler · 5 cards')).to_be_visible()
            expect(card.locator('[data-free-python-sample-summary]')).to_have_count(0)
            assert missed_bytes()==saved
            tab('stats')
            due_card=page.locator('#missedOperationProgress')
            expect(due_card).to_contain_text('No operations due yet')
            expect(due_card.get_by_role('button',name='Recall next operation',exact=True)).not_to_be_visible()
            page.clock.set_fixed_time(due/1000)
            page.reload(wait_until='domcontentloaded')
            expect(shell).to_be_visible(timeout=20000);expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            if shell.get_attribute('data-view')!='stats':tab('stats')
            expect(due_card).to_contain_text('1 operation due')
            expect(due_card.locator('[data-missed-progress-open]')).to_have_attribute('data-operation-id','dictionary-order')
            assert page.evaluate('()=>Date.now()')==due and missed_bytes()==saved
            tab('learning')
            dictionary_practice()
            # At the exact due boundary, independent completion practice of
            # the same family does not answer or retire the scheduled recall.
            touch(button('Complete the code'));touch(button('Dictionaries and sets · 3 cards'))
            touch(card.locator('#freePythonCompletion'));page.keyboard.type('6 in counts')
            touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            touch(button('Next'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','dictionary-order')
            expect(card).to_contain_text('positions = {10: 2}')
            touch(card.locator('#freePythonCompletion'));page.keyboard.type('positions[10]')
            touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            touch(button('Back to Learn'))
            assert missed_bytes()==saved and ordinary()==baseline
            # The same focused list-lookup topic remains independently
            # available after cold boot at the real scheduled deadline.
            lookup_completion(full=False);lookup_prediction(full=False)
            assert missed_bytes()==saved and ordinary()==baseline
            # The new structure practice also stays entirely separate at the
            # exact deadline with an existing typed and Assemble draft.
            touch(button('Match a data structure'));touch(button('Order · 2 cards'))
            touch(card.locator('#freePythonCompletion'));page.keyboard.type('queue');touch(button('Check structure'))
            expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
            touch(button('Retry'));touch(card.locator('#freePythonCompletion'));page.keyboard.type('stack');touch(button('Check structure'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct');touch(button('Next'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','need-fifo')
            touch(button('Show choices'));touch(card.locator('[data-free-python-completion-choice]').filter(has_text=re.compile(r'^deque$')))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct');touch(button('Back to Learn'))
            assert missed_bytes()==saved and ordinary()==baseline
            # Cold reopen with the genuine due operation: a new algorithm
            # selection cannot settle that review or mutate ordinary drafts.
            strategy_practice(full=False)
            assert missed_bytes()==saved and ordinary()==baseline
            # Debugging practice remains unscored even with an exact due
            # operation and two existing same-mission drafts.
            touch(button('Debug the code'));touch(button('Loop and search bounds · 2 cards'))
            touch(button('Show choices'));touch(card.locator('[data-free-python-choice="skip-first"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
            touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="whole"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct');touch(button('Next'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','bug-single-bound')
            touch(button('Show choices'));touch(card.locator('[data-free-python-choice="inclusive"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct');touch(button('Back to Learn'))
            assert missed_bytes()==saved and ordinary()==baseline
            # Trace a distinct dictionary example at the exact due boundary;
            # neither a wrong checkpoint nor its correction settles due recall.
            touch(button('Trace the code'));touch(button('Dictionaries and stacks · 2 cards'))
            expect(card.locator('[data-free-python-checkpoint]')).to_have_text('Checkpoint 1 of 3 · A')
            touch(button('Show choices'));touch(card.locator('[data-free-python-choice="zero"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
            touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="one"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            touch(button('Next checkpoint'))
            expect(card.locator('[data-free-python-checkpoint]')).to_have_text('Checkpoint 2 of 3 · B')
            touch(button('Back to Learn'))
            assert missed_bytes()==saved and ordinary()==baseline
            # Cold reopened BFS/heap trace is independent of a real,
            # simultaneously due operation and both existing coding drafts.
            frontier_practice(full=False)
            assert ordinary()==baseline and missed_bytes()==saved
            # Cold due boundary: a distinct growth answer cannot consume
            # the exact scheduled operation or mutate the two saved drafts.
            touch(button('Scale the code'));touch(button('Nested and triangular pairs · 2 cards'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','scale-nested')
            touch(button('Show choices'));touch(card.locator('[data-free-python-choice="sixteen-sixtyfour"]'))
            touch(button('Next checkpoint'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="quadratic"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            touch(button('Next'));expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','scale-triangular')
            touch(button('Show choices'));touch(card.locator('[data-free-python-choice="ten-thirtysix"]'))
            touch(button('Next checkpoint'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="linear"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','incorrect')
            expect(card.locator('pre').last).to_have_text('O(n²)')
            touch(button('Retry'));touch(button('Show choices'));touch(card.locator('[data-free-python-choice="quadratic"]'))
            expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            touch(button('Finish round'));touch(button('Back to Learn'))
            assert missed_bytes()==saved and ordinary()==baseline
            # At the due boundary even the sampler's exact family remains
            # independent. Open fresh after cold reload and use no due API.
            touch(button('Practice sampler · 5 cards'))
            expect(card).to_have_attribute('data-practice-session','sampler')
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','lastStone-heapify')
            touch(button('Show choices'));touch(card.locator('[data-free-python-choice="none-three"]'))
            touch(button('Next'))
            expect(card.locator('[data-free-python-source]')).to_have_attribute('data-free-python-source','dictionary-order')
            touch(card.locator('#freePythonCompletion'));page.keyboard.type('positions[10]')
            touch(button('Check code'));expect(feedback).to_have_attribute('data-free-python-feedback','correct')
            touch(button('Back to Learn'))
            assert missed_bytes()==saved and ordinary()==baseline
            tab('stats')
            expect(due_card).to_contain_text('1 operation due')
            expect(due_card.locator('[data-missed-progress-open]')).to_have_attribute('data-operation-id','dictionary-order')
            tab('challenge')
            expect(editor).to_have_value(DRAFT)
            touch(page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True))
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            touch(board.get_by_role('button',name='Keep typed draft',exact=True));expect(editor).to_have_value(DRAFT)
            assert ordinary()==baseline and missed_bytes()==saved
            if args.out:
                tab('learning');touch(button('Mixed practice · 20 cards'))
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'anytime-python-practice-{width}x{height}.png'))
            print(f'{width}x{height}: fresh City → Learn anytime mixed/topic native prediction, typed completion, list→lookup construction/prediction, structure matching, debugging, sequential checkpoint tracing including BFS frontier/heap priority, concrete Count/Growth scaling and interleaved sampler, optional choices, wrong/right Retry/Next, same input/feedback across real Learn redraw, cold reopen, actual old due bytes before/at deadline, current job/drafts and ordinary ledger unchanged: OK',flush=True)


def verify_dictionary_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        verify_dictionary_layout(browser,args,width,height)
        verify_missed_operation_recall(browser,args,width,height)


def verify_missed_operation_recall(browser,args,width,height):
    # No synthetic miss, no game unlock or balance fixture: actual Two Sum
    # Think first and native wrong dictionary-order answer. Advance only clock.
    with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
        page=ctx.new_page()
        page.add_init_script('''if(!localStorage.getItem('codeopolis-save'))
          localStorage.setItem('codeopolis-save',JSON.stringify({quality:{onboardingDone:true}}));''')
        boot(page,args.url)
        editor=page.locator('#challengeTab #editor')
        panel=page.locator('[data-approach-practice]')
        board=page.locator('[data-phone-practice]')
        key='codeopolis.missedOperation.v1.dictionary-order'
        def touch(button):
            expect(button).to_be_visible(timeout=10000)
            expect(button).to_be_enabled()
            button.scroll_into_view_if_needed()
            hit=button.evaluate('''b=>{
              const r=b.getBoundingClientRect();
              return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
                owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))};
            }''')
            assert min(hit['w'],hit['h'])>=44 and hit['owned'],(width,button.inner_text(),hit)
            page.touchscreen.tap(hit['x'],hit['y'])
        def record():
            return page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
        def ledger():
            page.wait_for_function('''()=>!!Codeopolis.ConceptResources?.balances&&!!Codeopolis.CodingRewardPipeline&&!!Codeopolis.KnowledgeRetention''',timeout=30000)
            return page.evaluate('''()=>({
              xp:state.xp,money:state.money,research:state.research,solved:state.solved,
              attempts:state.attempts,history:state.history,mastery:state.mastery,
              resources:Codeopolis.ConceptResources.balances(state),
              reward:state.codingRewards||null,retention:state.knowledgeRetention||null,
              approach:state.approachPractice,assembly:state.assemblyEditorSources||null,
              scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),
              mixed:localStorage.getItem('codeopolis.dispatchTransfer.v1'),
              held: ['codeopolis.heldOutPython.v1','codeopolis.heldOutPython.twoSum.v1','codeopolis.heldOutPython.binarySearch.v1'].map(k=>localStorage.getItem(k))
            })''')
        def reopen():
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
        shell=page.locator('#codeopolisIonicShell')
        progress_card=page.locator('#missedOperationProgress')
        progress_action=progress_card.get_by_role('button',name='Recall next operation',exact=True)
        def progress_tab():
            expect(shell).to_be_visible(timeout=20000)
            expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            if shell.get_attribute('data-view')!='stats':
                tab=shell.locator('ion-tab-button[data-tab="stats"]')
                expect(tab).to_be_visible()
                point=tab.evaluate('''b=>{const icon=b.querySelector('ion-icon'),r=(icon||b).getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                   return {x,y,owned:b.contains(document.elementFromPoint(x,y))}}''')
                assert point['owned'],point
                page.touchscreen.tap(point['x'],point['y'])
            expect(shell).to_have_attribute('data-view','stats')
            expect(progress_card).to_be_visible(timeout=25000)
        name=lambda label:panel.get_by_role('button',name=label,exact=True)
        editor.fill(DRAFT);editor.blur()
        touch(page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True))
        touch(board.locator('[data-pp-tile]').first)
        touch(board.get_by_role('button',name='Add to end',exact=True))
        piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
        touch(board.get_by_role('button',name='Keep typed draft',exact=True))
        expect(editor).to_have_value(DRAFT)
        touch(page.get_by_role('button',name='Think first',exact=True))
        expect(name('Missed operations')).to_have_count(0)
        touch(name('Show choices'));touch(panel.locator('[data-approach-choice="map"]'))
        touch(name('Practice dictionary operations'))
        before=ledger()
        touch(panel.locator('[data-dictionary-choice="dict"]'));touch(name('Next operation'))
        touch(panel.locator('[data-dictionary-choice="earlier-index"]'));touch(name('Next operation'))
        assert record() is None
        touch(panel.locator('[data-dictionary-choice="store-first"]'))
        expect(panel.get_by_role('status')).to_contain_text('same item')
        source=record()
        assert source and source['sourceAnswer']=='store-first' and source['first'] is None and source['latest'] is None,source
        due=source['sourceAt']+86400000
        touch(name('Try this step again'))
        touch(panel.locator('[data-dictionary-choice="check-first"]'))
        assert record()==source,'Immediate correction must not erase or move an earlier miss'
        touch(name('Done with practice'))
        touch(name('Missed operations'))
        row=panel.locator('[data-missed-card="dictionary-order"]')
        expect(row).to_contain_text('Opens')
        expect(row.locator('button')).to_have_count(0)
        expect(panel.locator('[data-missed-source]')).to_have_count(0)
        page.clock.set_fixed_time((due-1000)/1000)
        reopen()
        expect(row).to_contain_text('Opens')
        expect(row.locator('button')).to_have_count(0)
        assert record()==source
        progress_tab()
        expect(progress_card).to_contain_text('No operations due yet')
        expect(progress_card).to_contain_text('Next opens')
        expect(progress_action).not_to_be_visible()
        expect(progress_card).not_to_contain_text('Read an old index before updating')
        assert record()==source and ledger()==before
        page.clock.set_fixed_time(due/1000)
        assert page.evaluate('()=>Date.now()')==due
        # Cold direct discovery without reopening Think first or choosing another mission.
        page.reload(wait_until='domcontentloaded')
        progress_tab()
        expect(progress_card).to_contain_text('1 operation due')
        expect(progress_card).to_contain_text('Read an old index before updating')
        expect(progress_action).to_have_attribute('data-operation-id','dictionary-order')
        progress_action.scroll_into_view_if_needed()
        page.evaluate('''()=>{window.__missedProgressNode=document.querySelector('[data-missed-progress-open]');
          window.__missedProgressTouch=null;document.addEventListener('click',e=>{
            if(e.target.closest('[data-missed-progress-open]'))window.__missedProgressTouch={trusted:e.isTrusted};
          },{once:true,capture:true})}''')
        assert page.evaluate('''()=>{renderStats();const b=document.querySelector('[data-missed-progress-open]');return b===window.__missedProgressNode&&b.isConnected}''')
        touch(progress_action)
        expect(shell).to_have_attribute('data-view','challenge')
        assert page.evaluate('()=>window.__missedProgressTouch')=={'trusted':True}
        assert record()==source and ledger()==before
        expect(panel.locator('[data-missed-source]')).to_contain_text('old = prior[n]')
        expect(panel.locator('[data-missed-choice]')).to_have_count(0)
        touch(name('Show choices'))
        touch(panel.locator('[data-missed-choice="two-two"]'))
        expect(panel.get_by_role('status')).to_contain_text('old integer 0')
        expect(panel.locator('[data-missed-result]')).to_contain_text('First delayed answer: Not yet correct')
        failed=record()
        assert failed['first']==failed['latest']=={'at':due,'answer':'two-two'},failed
        assert ledger()==before,(before,ledger())
        reopen()
        expect(panel.locator('[data-missed-result]')).to_contain_text('First delayed answer: Not yet correct')
        assert record()==failed
        # The protected 390x500 failure left all three choices visible
        # after this actual cold Retry. Prove the native Retry itself across
        # the same real Challenge remount already known to detach Write.
        # No synthetic click or replacement target: the original physical
        # point must still own the exact Retry and first/latest record.
        retry_button=name('Try again for practice');retry_button.scroll_into_view_if_needed()
        page.evaluate("""()=>{
          window.__missedRetryEvents=[];window.__missedRetryFrames={key:null,count:0};
          for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
            const b=e.target.closest?.('button'),hit=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('button');
            window.__missedRetryEvents.push({type,trusted:e.isTrusted,pointer:e.pointerType,target:b?.dataset.ppAction||null,
              same:b===window.__missedRetryNode,hit:hit?.dataset.ppAction||null,x:e.clientX,y:e.clientY});},true);
        }""")
        page.wait_for_function("""()=>{
          const panel=document.querySelector('[data-approach-practice][data-pp-section="missed-card"]'),
            b=panel?.querySelector('[data-pp-action="missed-retry"]');
          if(!b?.isConnected||b.disabled||document.fonts?.status==='loading')return false;
          const r=b.getBoundingClientRect(),owned=r.width>=44&&r.height>=44&&[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y))));
          const f=window.__missedRetryFrames,key=JSON.stringify([r.x,r.y,r.width,r.height,visualViewport?.width,visualViewport?.height]);
          f.count=owned&&f.key===key&&f.node===b?f.count+1:0;f.key=key;f.node=b;return f.count>=6;
        }""",timeout=8000)
        retry_hit=page.evaluate("""()=>{const b=window.__missedRetryFrames.node,r=b.getBoundingClientRect();window.__missedRetryNode=b;
          return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,scroll:document.querySelector('#challengeTab').scrollTop,top:r.top,owned:[.15,.5,.85].every(a=>[.15,.5,.85].every(z=>b.contains(document.elementFromPoint(r.left+a*r.width,r.top+z*r.height))))}}""")
        assert retry_hit['owned'] and min(retry_hit['w'],retry_hit['h'])>=44,retry_hit
        retry_device=ctx.new_cdp_session(page)
        retry_ended=False;retry_changed=None
        try:
            retry_device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':retry_hit['x'],'y':retry_hit['y']}]})
            page.wait_for_function("()=>window.__missedRetryEvents.some(e=>e.type==='pointerdown')",timeout=5000)
            press=page.evaluate("()=>window.__missedRetryEvents.find(e=>e.type==='pointerdown')")
            assert press['trusted'] and press['pointer']=='touch' and press['same'] and press['target']==press['hit']=='missed-retry',(retry_hit,press)
            page.evaluate('()=>renderChallenge()')
            page.wait_for_function("""()=>!window.__missedRetryNode.isConnected&&!!document.querySelector('[data-approach-practice] [data-pp-action="missed-retry"]')""",timeout=5000)
            retry_changed=page.evaluate("""p=>{const b=document.elementFromPoint(p.x,p.y)?.closest?.('button'),live=document.querySelector('[data-approach-practice] [data-pp-action=\"missed-retry\"]'),s=document.querySelector('#challengeTab');
              return {detached:!window.__missedRetryNode.isConnected,hit:b?.dataset.ppAction||null,current:state.current,scroll:s.scrollTop,top:live?.getBoundingClientRect().top,scrollHeight:s.scrollHeight,clientHeight:s.clientHeight,
                route:document.querySelector('[data-approach-practice]')?.dataset.ppSection,events:window.__missedRetryEvents};}""",retry_hit)
            assert retry_changed['detached'] and retry_changed['hit']=='missed-retry' and retry_changed['current']=='two-sum' and retry_changed['route']=='missed-card' and abs(retry_changed['top']-retry_hit['top'])<=1,(retry_hit,retry_changed)
            assert record()==failed and ledger()==before
            retry_device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});retry_ended=True
            expect(panel.locator('[data-missed-choice]')).to_have_count(0)
            expect(name('Show choices')).to_be_visible()
            assert record()==failed and ledger()==before
            after_retry=page.evaluate("""()=>({route:JSON.parse(sessionStorage.getItem('codeopolis.phonePractice.route')),events:window.__missedRetryEvents})""")
            assert after_retry['route']['prep']['retry'] is True and after_retry['route']['prep']['revealed'] is False,after_retry
            print(f'{width}x{height} actual native delayed Retry across detached same card, choices still hidden:',retry_hit,retry_changed,after_retry,flush=True)
        except Exception:
            print('Missed operation Retry native route diagnostic',width,retry_hit,retry_changed,page.evaluate("""()=>({current:state.current,events:window.__missedRetryEvents,
              route:sessionStorage.getItem('codeopolis.phonePractice.route'),choices:document.querySelectorAll('[data-missed-choice]').length})"""),flush=True)
            if args.out:page.screenshot(path=str(args.out/f'missed-retry-failure-{width}x{height}.png'))
            if not retry_ended:retry_device.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
            raise
        finally:retry_device.detach()
        touch(name('Show choices'))
        touch(panel.locator('[data-missed-choice="zero-two"]'))
        expect(panel.get_by_role('status')).to_contain_text('Read index 0')
        expect(panel.locator('[data-missed-result]')).to_contain_text('Latest: Correct')
        final=record()
        assert final['first']==failed['first'] and final['latest']['answer']=='zero-two' and final['sourceAt']==source['sourceAt'],final
        if args.out:
            args.out.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(args.out/f'missed-dictionary-recall-{width}x{height}.png'))
        reopen()
        expect(panel.locator('[data-missed-result]')).to_contain_text('Latest: Correct')
        assert record()==final
        # The previous normal failed here, with the hidden typed editor value
        # passing even though Assemble never became discoverable. Prove the
        # actual native return across one deliberate real same-route redraw,
        # while keeping the same pointer location and exact due evidence.
        write=name('Write Python');write.scroll_into_view_if_needed()
        device=ctx.new_cdp_session(page)
        # Cold reload can still lay out the real flex/scroll navigation after
        # a one-frame hit check. Establish settled live identity and all nine
        # physical hit points, then observe the actual trusted down BEFORE
        # deliberately replacing the card. No touch retry or target switching.
        page.evaluate("""()=>{
          window.__missedWriteTrace=[];window.__missedWriteFrames={key:null,count:0,recent:[]};
          for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
            const nav=document.querySelector('[data-approach-practice] .pp-prep-nav'),b=document.querySelector('[data-approach-practice] [data-pp-action="approach-write"]');
            window.__missedWriteTrace.push({type,trusted:e.isTrusted,pointer:e.pointerType,
              target:e.target.closest?.('button')?.dataset.ppAction||null,x:e.clientX,y:e.clientY,
              same:e.target.closest?.('button')===window.__missedWriteNode,
              targetBox:e.target.closest?.('button')?.getBoundingClientRect().toJSON()||null,
              writeBox:b?.getBoundingClientRect().toJSON()||null,navBox:nav?.getBoundingClientRect().toJSON()||null,
              hit:document.elementFromPoint(e.clientX,e.clientY)?.closest?.('button')?.dataset.ppAction||null});},true);
        }""")
        page.wait_for_function("""()=>{
          const section=document.querySelector('[data-approach-practice][data-pp-section="missed-card"]'),
            b=section?.querySelector('button[data-pp-action="approach-write"]');
          if(!b||!b.isConnected||b.disabled||document.fonts?.status==='loading')return false;
          const r=b.getBoundingClientRect(),scroll=[];
          for(let p=b.parentElement;p;p=p.parentElement)if(p.scrollHeight>p.clientHeight||p.scrollWidth>p.clientWidth)scroll.push([p.tagName,p.id,p.scrollTop,p.scrollLeft,p.clientWidth,p.clientHeight]);
          const targets=[...section.querySelectorAll('.pp-prep-nav button')].map(n=>[n.dataset.ppAction,...['x','y','width','height'].map(k=>n.getBoundingClientRect()[k])]);
          const owned=r.width>=44&&r.height>=44&&[.15,.5,.85].every(a=>[.15,.5,.85].every(z=>b.contains(document.elementFromPoint(r.left+a*r.width,r.top+z*r.height))));
          const frame=window.__missedWriteFrames,key=JSON.stringify([targets,scroll,visualViewport?.width,visualViewport?.height]);
          frame.count=owned&&key===frame.key&&frame.node===b?frame.count+1:0;
          frame.key=key;frame.node=b;frame.recent.push({owned,targets,scroll});if(frame.recent.length>12)frame.recent.shift();
          return frame.count>=6;
        }""",timeout=8000)
        trace=page.evaluate("""()=>{const b=window.__missedWriteFrames.node,r=b.getBoundingClientRect();
          window.__missedWriteNode=b;
          return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
            owned:b.isConnected&&[.15,.5,.85].every(a=>[.15,.5,.85].every(z=>b.contains(document.elementFromPoint(r.left+a*r.width,r.top+z*r.height)))),
            geometry:window.__missedWriteFrames.recent.at(-1)};
        }""")
        assert trace['owned'] and min(trace['w'],trace['h'])>=44,trace
        changed=None;ended=False
        try:
            device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':trace['x'],'y':trace['y']}]})
            page.wait_for_function("()=>window.__missedWriteTrace.some(e=>e.type==='pointerdown')",timeout=5000)
            down=page.evaluate("()=>window.__missedWriteTrace.find(e=>e.type==='pointerdown')")
            assert down['trusted'] and down['pointer']=='touch' and down['same'] and down['target']==down['hit']=='approach-write', (trace,down)
            page.evaluate('()=>renderChallenge()')
            page.wait_for_function("""()=>!window.__missedWriteNode.isConnected&&!!document.querySelector('[data-approach-practice] [data-pp-action="approach-write"]')""",timeout=5000)
            changed=page.evaluate("""p=>{const button=document.elementFromPoint(p.x,p.y)?.closest?.('button');
              return {detached:!window.__missedWriteNode.isConnected,hit:button?.dataset.ppAction||null,
                route:document.querySelector('[data-approach-practice]')?.dataset.ppSection,current:state.current,events:window.__missedWriteTrace};}""",trace)
            assert changed['detached'] and changed['hit']=='approach-write' and changed['route']=='missed-card' and changed['current']=='two-sum',changed
            assert any(e['type']=='pointerdown' and e['trusted'] and e['pointer']=='touch' and e['target']=='approach-write' for e in changed['events']),changed
            device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});ended=True
            expect(editor).to_be_visible(timeout=10000)
            expect(page.locator('#challengeTab .pp-switch')).to_be_visible()
        except Exception:
            print('Missed operation Write Python native route diagnostic',width,trace,changed,page.evaluate("""()=>({current:state.current,view:document.querySelector('#codeopolisIonicShell')?.dataset.view,
              events:window.__missedWriteTrace,route:document.querySelector('[data-approach-practice]')?.dataset.ppSection,
              active:document.activeElement?.id,buttons:[...document.querySelectorAll('#challengeTab .pp-switch button')].map(b=>[b.textContent,b.getClientRects().length]),
              routeStorage:sessionStorage.getItem('codeopolis.phonePractice.route')})"""),flush=True)
            if args.out:page.screenshot(path=str(args.out/f'missed-write-return-failure-{width}x{height}.png'))
            if not ended:device.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
            raise
        finally:
            device.detach()
        result=page.evaluate('()=>window.__missedWriteTrace')
        print(f'{width}x{height} actual native Write Python return across detached same missed card:',trace,changed,result,flush=True)
        expect(editor).to_have_value(DRAFT)
        assert record()==final and ledger()==before
        touch(page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True))
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
        touch(board.get_by_role('button',name='Keep typed draft',exact=True))
        expect(editor).to_have_value(DRAFT)
        assert ledger()==before and record()==final,(before,ledger(),final,record())
        tab=shell.locator('ion-tab-button[data-tab="stats"]')
        point=tab.evaluate('''b=>{const icon=b.querySelector('ion-icon'),r=(icon||b).getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,owned:b.contains(document.elementFromPoint(x,y))}}''')
        assert point['owned'],point
        page.touchscreen.tap(point['x'],point['y'])
        expect(shell).to_have_attribute('data-view','stats')
        expect(progress_card).not_to_be_visible()
        expect(progress_action).not_to_be_visible()
        assert ledger()==before and record()==final
        print(f'{width}x{height} actual missed dictionary operation: immediate retry retained first miss, one-day clock-only gate, distinct prediction, immutable first and correct retry after reload, exact drafts/ledger: OK',flush=True)


def verify_dictionary_layout(browser,args,width,height):
    with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality:{onboardingDone:true}}));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        entry = page.get_by_role('button', name='Think first', exact=True)
        board = page.locator('[data-phone-practice]')
        panel = page.locator('[data-approach-practice]')
        assemble = page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True)
        editor.fill(DRAFT)
        editor.blur()
        assemble.tap()
        board.locator('[data-pp-tile]').first.tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
        piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(DRAFT)
        baseline = progress(page)
        entry.tap()
        drill = panel.get_by_role('button', name='Practice dictionary operations', exact=True)
        expect(drill).to_have_count(0)
        panel.get_by_role('button', name='Show choices', exact=True).tap()
        panel.get_by_role('button', name='A dictionary from weight to original index', exact=True).tap()
        expect(drill).to_be_visible()
        drill.tap()
        expect(panel.get_by_role('heading', name='Dictionary operations', exact=True)).to_be_visible()
        retry = panel.get_by_role('button', name='Try this step again', exact=True)
        choices = panel.locator('[data-dictionary-choice]')
        expect(choices).to_have_count(3)
        def choices_are_ready():
            page.wait_for_function("""() => {
              const choices=[...document.querySelectorAll('[data-approach-practice] [data-dictionary-choice]')];
              return choices.length===3 && choices.every(b => b.getBoundingClientRect().height>=44
                && b.getBoundingClientRect().width>=44 && !b.disabled);
            }""")
        choices_are_ready()
        choice = lambda key: panel.locator(f'[data-dictionary-choice="{key}"]')
        status = panel.get_by_role('status')
        trace = panel.locator('[data-dictionary-trace]')
        expect(trace).to_have_count(0)
        choice('set').tap()
        expect(status).to_contain_text('does not store an index')
        expect(trace).to_contain_text('set()')
        expect(status).to_be_focused()
        expect(choice('dict')).to_be_disabled()
        # Wrong answers don't force a retry; the ordinary advance still works.
        panel.get_by_role('button', name='Next operation', exact=True).tap()
        choice('earlier-index').tap()
        expect(trace).to_contain_text('returns 0')
        expect(retry).to_have_count(0)
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(trace).to_contain_text('returns 0')
        panel.get_by_role('button', name='Next operation', exact=True).tap()
        choice('store-first').tap()
        expect(trace).to_contain_text('[1, 1]')
        expect(status).to_contain_text('same item')
        expected_before = panel.locator('.pp-stack-before').inner_text()
        exposure = page.evaluate("() => state.approachPractice['two-sum']")
        done = panel.get_by_role('button', name='Done with practice', exact=True)
        def check_retry_group(restored=False):
            group=panel.locator('[data-dictionary-retry-result]')
            expect(group).to_be_visible(timeout=2200)
            expect(group.get_by_role('status')).to_contain_text('same item')
            expect(group.locator('[data-dictionary-trace]')).to_contain_text('[1, 1]')
            expect(group.get_by_role('button')).to_have_text(['Try this step again','Done with practice'])
            expect(retry).to_have_class('pp-button pp-primary')
            expect(done).to_have_class('pp-button')
            expect(done).to_be_enabled()
            if restored:
                # After reopening a saved screen, a player may scroll down to its result.
                group.evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
            hit=group.evaluate("""group => {
              const trace=group.querySelector('[data-dictionary-trace]').getBoundingClientRect();
              const status=group.querySelector('[role=status]').getBoundingClientRect();
              const buttons=[...group.querySelectorAll('button')];
              const [retry,done]=buttons.map(b=>b.getBoundingClientRect());
              const floor=document.querySelector('ion-tab-bar')?.getBoundingClientRect().top||innerHeight;
              const header=document.querySelector('#codeopolisIonicShell ion-header')?.getBoundingClientRect().bottom||0;
              return {gap:retry.top-trace.bottom, onScreen:status.top>=header&&done.bottom<=floor,
                size:buttons.every(b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44}),
                controls:buttons.every(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})};
            }""")
            assert 0<=hit['gap']<=12 and hit['size'] and hit['onScreen'] and hit['controls'],(width,hit)
        expect(status).to_be_focused()
        check_retry_group()
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        check_retry_group(restored=True)
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / f'two-sum-dictionary-retry-choice-{width}x{height}.png'))
        if width==390:
            status.focus()
            status.press('Tab')
            expect(retry).to_be_focused()
            retry.press('Enter')
        else:
            retry.tap()
        expect(panel).to_contain_text('Two Sum · 3 of 3')
        expect(panel.locator('.pp-stack-before')).to_have_text(expected_before)
        expect(choices.first).to_be_focused()
        expect(trace).to_have_count(0)
        expect(retry).to_have_count(0)
        expect(choice('store-first')).to_be_enabled()
        choices_are_ready()
        assert progress(page) == baseline
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(panel).to_contain_text('Two Sum · 3 of 3')
        expect(panel.locator('.pp-stack-before')).to_have_text(expected_before)
        expect(trace).to_have_count(0)
        choice('check-first').tap()
        expect(status).to_be_focused()
        expect(trace).to_contain_text('[0, 1]')
        expect(retry).to_have_count(0)
        assert page.evaluate("() => state.approachPractice['two-sum']") == exposure
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / f'two-sum-dictionary-{width}x{height}.png'))
        assert progress(page) == baseline, 'Optional practice cannot spend or award city resources, change the draft, or submit a solve'
        assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
        done.tap()
        expect(drill).to_be_visible()
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(panel.locator('[data-think-prompt]')).to_be_visible()
        panel.get_by_role('button', name='This job', exact=True).tap()
        drill.tap()
        # A new run starts at the first card, and Assemble still opens the same draft.
        expect(trace).to_have_count(0)
        choice('dict').tap()
        expect(trace).to_contain_text('seen = {}')
        panel.get_by_role('button', name='Next operation', exact=True).tap()
        choice('earlier-index').tap()
        panel.get_by_role('button', name='Next operation', exact=True).tap()
        choice('store-first').tap()
        check_retry_group()
        done.tap()
        expect(drill).to_be_visible()
        assert progress(page) == baseline
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(DRAFT)
        submit = page.get_by_role('button', name='Submit mission', exact=True)
        expect(submit).to_be_enabled(timeout=60000)
        # The canonical judge must not accept reusing one index, including the
        # duplicate case. The first real pass, not the drill, still grants the lot.
        editor.fill(SOLUTION.replace('        if target', '        prior[n] = i\n        if target'))
        submit.tap()
        page.wait_for_function("() => state.history[0]?.id==='two-sum' && state.history[0]?.passed===false")
        assert progress(page)['grants']==0
        editor.fill(SOLUTION)
        submit.tap()
        page.wait_for_function("() => state.solved.includes('two-sum') && state.r4Construction?.starterSuppliesIssued", timeout=30000)
        assert progress(page)['grants']==1
        assert page.evaluate("() => state.history[0]?.approachAssisted === true")
        expect(page.get_by_role('button', name='Choose your first building →', exact=True)).to_be_visible(timeout=12000)
        print(f'{width}x{height} Two Sum dictionary retry: adjacent [1,1] reason and primary retry, secondary Done, 44px owner/keyboard, reload, [0,1] retry, both drafts and real judge-only grant: OK',flush=True)


def verify_set_operations(browser, args):
    with PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        # Focus this test on the unlocked mission's normal entry surface, not
        # on replaying the era gates. No attempted or solved rows are seeded.
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({
            current:'contains-duplicate', quality:{onboardingDone:true}
          }));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        board = page.locator('[data-phone-practice]')
        panel = page.locator('[data-approach-practice]')
        think = page.get_by_role('button', name='Think first', exact=True)
        typed = PHONE.TYPED_DRAFT
        editor.fill(typed)
        editor.blur()
        page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
        board.locator('[data-pp-tile]').first.tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
        piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)

        def score():
            return [progress(page), page.evaluate("() => state.codingRewards?.solves || 0")]
        baseline = score()
        assert baseline[0]['solved'] == [] and baseline[0]['history'] == []
        think.tap()
        expect(panel.get_by_role('heading', name='Contains Duplicate', exact=True)).to_be_visible()
        start = panel.get_by_role('button', name='Practice set operations', exact=True)
        write = panel.get_by_role('button', name='Write Python', exact=True)
        expect(start).to_have_count(0)
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(panel.locator('[data-think-prompt]')).to_be_visible()
        panel.get_by_role('button', name='This job', exact=True).tap()
        write.tap()
        assert not page.evaluate("() => Object.hasOwn(state.approachPractice || {}, 'contains-duplicate')")
        assert score() == baseline
        think.tap()
        panel.get_by_role('button', name='Show choices', exact=True).tap()
        panel.get_by_role('button', name='A set of values already seen', exact=True).tap()
        expect(start).to_be_visible()
        start.tap()
        choices = panel.locator('[data-set-choice]')
        status = panel.get_by_role('status')
        trace = panel.locator('[data-set-trace]')
        next_op = panel.get_by_role('button', name='Next operation', exact=True)
        retry = panel.get_by_role('button', name='Try this step again', exact=True)
        choose = lambda key: panel.locator(f'[data-set-choice="{key}"]').tap()
        expect(choices).to_have_count(3)
        assert all(y >= 44 for y in choices.evaluate_all("bs => bs.map(b => b.getBoundingClientRect().height)"))
        choose('dict')
        expect(trace).to_contain_text('dict')
        expect(status).to_contain_text('empty dictionary')
        retry.tap()
        expect(choices.first).to_be_focused()
        choose('set')
        expect(trace).to_contain_text('empty set')
        next_op.tap()
        choose('nonempty')
        expect(trace).to_contain_text('True')
        expect(status).to_contain_text('not whether it contains 8')
        retry.tap()
        choose('membership')
        expect(trace).to_contain_text('False')
        next_op.tap()
        choose('add-first')
        expect(trace).to_contain_text('8 in seen is True')
        expect(status).to_contain_text('new ID')
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'contains-duplicate-add-first-390x500.png'))
        retry.tap()
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(panel).to_contain_text('Contains Duplicate · 3 of 3')
        choose('check-first')
        expect(trace).to_contain_text('False')
        expect(trace).to_contain_text('{4, 8}')
        expect(retry).to_have_count(0)
        assert score() == baseline
        assert page.evaluate("() => state.approachPractice['contains-duplicate'] === 'set'")
        assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
        if args.out:
            page.screenshot(path=str(args.out / 'contains-duplicate-set-operations-390x500.png'))
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)

        solution = "def contains_duplicate(nums):\n    seen = set()\n    for n in nums:\n        if n in seen:\n            return True\n        seen.add(n)\n    return False"
        submit = page.get_by_role('button', name='Submit mission', exact=True)
        expect(submit).to_be_enabled(timeout=60000)
        editor.fill(solution.replace("        if n in seen:", "        seen.add(n)\n        if n in seen:", 1))
        submit.tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=20000)
        expect(page.locator('#challengeTab #feedback')).to_contain_text('[1,2,3,4]')
        assert score()[0]['solved'] == [] and score()[1] == baseline[1]
        editor.fill(solution)
        submit.tap()
        page.wait_for_function("() => state.solved.includes('contains-duplicate') && state.codingRewards?.solves > 0", timeout=30000)
        assert score()[0]['solved'] == ['contains-duplicate'] and score()[1] == baseline[1] + 1
        assert page.evaluate("() => state.history[0].approachAssisted && !state.history[0].assemblyAssisted")
        expect(page.locator('#rewardCard .reward-kicker')).to_have_text('COACHED SOLVE')
        print('390x500 touch: Contains Duplicate set(), membership and add after checking, retry/reload, both drafts, real reject and one judged payout: OK', flush=True)


def verify_queue_operations(browser, args):
    with PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        # Select the already-authored mission without seeding attempts, rewards, or a solution.
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({
            current:'level-order', quality:{onboardingDone:true}
          }));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        board = page.locator('[data-phone-practice]')
        panel = page.locator('[data-approach-practice]')
        think = page.get_by_role('button', name='Think first', exact=True)
        typed = 'def level_order(root):\n    # My separate draft\n    pass\n'
        editor.fill(typed)
        editor.blur()
        page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
        board.locator('[data-pp-tile]').first.tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
        piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)

        def score():
            return progress(page), page.evaluate("() => state.codingRewards?.solves || 0")
        baseline = score()
        assert baseline[0]['solved'] == [] and baseline[0]['history'] == []
        think.tap()
        expect(panel.get_by_role('heading', name='Binary Tree Level Order Traversal', exact=True)).to_be_visible(timeout=5000)
        start = panel.get_by_role('button', name='Practice queue operations', exact=True)
        expect(start).to_have_count(0)
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(panel.locator('[data-think-prompt]')).to_be_visible()
        panel.get_by_role('button', name='This job', exact=True).tap()
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)
        assert not page.evaluate("() => Object.hasOwn(state.approachPractice || {}, 'level-order')")
        assert score() == baseline
        think.tap()
        panel.get_by_role('button', name='Show choices', exact=True).tap()
        panel.get_by_role('button', name='The oldest queued node', exact=True).tap()
        expect(start).to_be_visible()
        start.tap()
        choices = panel.locator('[data-queue-choice]')
        trace = panel.locator('[data-queue-trace]')
        retry = panel.get_by_role('button', name='Try this step again', exact=True)
        step_next = panel.get_by_role('button', name='Next operation', exact=True)
        def choose(key):
            panel.locator(f'[data-queue-choice="{key}"]').tap()
        expect(choices).to_have_count(3)
        expect(choices.get_by_text('from collections import deque', exact=False).first).to_be_visible()
        assert all(y >= 44 for y in choices.evaluate_all("bs => bs.map(b => b.getBoundingClientRect().height)"))
        choose('empty')
        expect(trace).to_contain_text('[]')
        retry.tap()
        expect(choices.first).to_be_focused()
        choose('deque')
        expect(trace).to_contain_text('[3]')
        step_next.tap()
        choose('appendleft')
        expect(trace).to_contain_text('[20, 9]')
        retry.tap()
        choose('append')
        expect(trace).to_contain_text('[9, 20]')
        step_next.tap()
        choose('pop')
        expect(trace).to_contain_text('returns 20')
        expect(trace).to_contain_text('[9]')
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'level-order-wrong-pop-390x500.png'))
        retry.tap()
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(panel).to_contain_text('Binary Tree Level Order Traversal · 3 of 3')
        choose('popleft')
        expect(trace).to_contain_text('returns 9')
        expect(trace).to_contain_text('[20]')
        expect(retry).to_have_count(0)
        assert score() == baseline
        assert page.evaluate("() => state.approachPractice['level-order'] === 'fifo'")
        assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
        if args.out:
            page.screenshot(path=str(args.out / 'level-order-queue-390x500.png'))
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)
        solution = """def level_order(root):
    from collections import deque
    if root is None:
        return []
    queue = deque([root])
    levels = []
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        levels.append(level)
    return levels"""
        submit = page.get_by_role('button', name='Submit mission', exact=True)
        expect(submit).to_be_enabled(timeout=60000)
        editor.fill(solution.replace('queue.popleft()', 'queue.pop()'))
        submit.tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=20000)
        failure = page.locator('#challengeTab #feedback')
        expect(failure).to_contain_text('expected [[3], [9, 20], [15, 7]]')
        expect(failure).to_contain_text('got [[3], [20, 7], [15, 9]]')
        assert score()[0]['solved'] == [] and score()[1] == baseline[1]
        editor.fill(solution)
        submit.tap()
        page.wait_for_function("() => state.solved.includes('level-order') && state.codingRewards?.solves > 0", timeout=30000)
        assert score()[0]['solved'] == ['level-order'] and score()[1] == baseline[1] + 1
        assert page.evaluate("() => state.history[0].approachAssisted && !state.history[0].assemblyAssisted")
        expect(page.locator('#rewardCard .reward-kicker')).to_have_text('COACHED SOLVE')
        print('390x500 touch: Level Order deque, append, popleft versus pop, retry/reload, both drafts, real LIFO rejection and one judged payout: OK', flush=True)


def verify_recursion_operations(browser, args):
    with PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        # Select the already-authored mission without seeding attempts, rewards, or a solution.
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({
            current:'max-depth-tree', quality:{onboardingDone:true}
          }));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        board = page.locator('[data-phone-practice]')
        panel = page.locator('[data-approach-practice]')
        think = page.get_by_role('button', name='Think first', exact=True)
        typed = 'def max_depth(root):\n    # My separate draft\n    pass\n'
        editor.fill(typed)
        editor.blur()
        page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
        board.locator('[data-pp-tile]').first.tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
        piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)

        def score():
            return progress(page), page.evaluate("() => state.codingRewards?.solves || 0")
        baseline = score()
        assert baseline[0]['solved'] == [] and baseline[0]['history'] == []
        think.tap()
        expect(panel.get_by_role('heading', name='Maximum Depth of Binary Tree', exact=True)).to_be_visible(timeout=5000)
        start = panel.get_by_role('button', name='Practice recursive calls', exact=True)
        expect(start).to_have_count(0)
        panel.get_by_role('button', name='Mixed review', exact=True).tap()
        expect(panel.locator('[data-think-prompt]')).to_be_visible()
        panel.get_by_role('button', name='This job', exact=True).tap()
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)
        assert not page.evaluate("() => Object.hasOwn(state.approachPractice || {}, 'max-depth-tree')")
        assert score() == baseline
        think.tap()
        panel.get_by_role('button', name='Show choices', exact=True).tap()
        panel.get_by_role('button', name='Ask both children for their depth', exact=True).tap()
        expect(start).to_be_visible()
        start.tap()
        choices = panel.locator('[data-recursion-choice]')
        trace = panel.locator('[data-recursion-trace]')
        retry = panel.get_by_role('button', name='Try this step again', exact=True)
        step_next = panel.get_by_role('button', name='Next operation', exact=True)
        def choose(key):
            panel.locator(f'[data-recursion-choice="{key}"]').tap()
        expect(choices).to_have_count(3)
        expect(choices.get_by_text('if root is None:', exact=False).first).to_be_visible()
        assert all(y >= 44 for y in choices.evaluate_all("bs => bs.map(b => b.getBoundingClientRect().height)"))
        choose('one')
        expect(trace).to_contain_text('returns 1')
        retry.tap()
        expect(choices.first).to_be_focused()
        choose('zero')
        expect(trace).to_contain_text('returns 0')
        step_next.tap()
        choose('right-first')
        expect(trace).to_contain_text('right_depth = 1')
        expect(trace).to_contain_text('left branch skipped')
        retry.tap()
        choose('both')
        expect(trace).to_contain_text('left_depth = 3')
        expect(trace).to_contain_text('right_depth = 1')
        step_next.tap()
        choose('sum')
        expect(trace).to_contain_text('returns 5')
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'max-depth-wrong-sum-390x500.png'))
        retry.tap()
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        PHONE.show_challenge(page)
        expect(panel).to_contain_text('Maximum Depth of Binary Tree · 3 of 3')
        choose('max-plus-one')
        expect(trace).to_contain_text('1 + max(3, 1)')
        expect(trace).to_contain_text('returns 4')
        expect(retry).to_have_count(0)
        assert score() == baseline
        assert page.evaluate("() => state.approachPractice['max-depth-tree'] === 'both-subtrees'")
        assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
        if args.out:
            page.screenshot(path=str(args.out / 'max-depth-recursion-390x500.png'))
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)
        solution = """def max_depth(root):
    if root is None:
        return 0
    left_depth = max_depth(root.left)
    right_depth = max_depth(root.right)
    return 1 + max(left_depth, right_depth)"""
        submit = page.get_by_role('button', name='Submit mission', exact=True)
        expect(submit).to_be_enabled(timeout=60000)
        # Prefer the right child when it exists. This matches both visible cases
        # but misses the longer left branch of the real hidden case.
        editor.fill("""def max_depth(root):
    if root is None:
        return 0
    return 1 + max_depth(root.right if root.right is not None else root.left)""")
        submit.tap()
        expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests passed, but 1 hidden test(s) failed.', timeout=20000)
        assert score()[0]['solved'] == [] and score()[1] == baseline[1]
        editor.fill(solution)
        submit.tap()
        page.wait_for_function("() => state.solved.includes('max-depth-tree') && state.codingRewards?.solves > 0", timeout=30000)
        assert score()[0]['solved'] == ['max-depth-tree'] and score()[1] == baseline[1] + 1
        assert page.evaluate("() => state.history[0].approachAssisted && !state.history[0].assemblyAssisted")
        expect(page.locator('#rewardCard .reward-kicker')).to_have_text('COACHED SOLVE')
        print('390x500 touch: Maximum Depth zero base case, both recursive calls, max plus one, retry/reload, both drafts, real one-branch rejection and one judged payout: OK', flush=True)


def island_diagram(panel,phase,grid,seen=None,queue=None,probes=None,accepted=None,current=None,neighbor=None,counts=None):
    figure=panel.locator(f'[data-island-grid-figure="{phase}"]')
    expect(figure).to_be_visible();figure.scroll_into_view_if_needed()
    rendered=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),s=document.querySelector('#challengeTab'),sr=s.getBoundingClientRect();
      const cells=[...f.querySelectorAll('[data-island-cell]')],q=[...f.querySelectorAll('[data-island-queue-value]')],probes=[...f.querySelectorAll('[data-island-probe]')];
      const fit=n=>{const b=n.getBoundingClientRect();return b.width>20&&b.height>16&&n.scrollWidth<=n.clientWidth+1&&b.left>=r.left-1&&b.right<=r.right+1;};
      const read=k=>{const n=f.querySelector('[data-island-'+k+']');return n?JSON.parse(n.getAttribute('data-island-'+k)):null};
      return {coords:cells.map(n=>n.dataset.islandCell),values:cells.map(n=>n.dataset.islandValue),marks:cells.map(n=>n.dataset.islandMark),
        seen:read('seen-set'),queue:read('queue'),queueItems:q.map(n=>JSON.parse(n.dataset.islandQueueValue)),front:q[0]?.textContent||null,
        probes:read('probes'),accepted:probes.map(n=>n.dataset.islandAccepted===undefined?null:n.dataset.islandAccepted==='true'),
        current:read('current-pair'),neighbor:read('neighbor-pair'),counts:read('counts'),fit:cells.every(fit)&&q.every(fit)&&probes.every(fit)&&r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
        overflow:s.scrollWidth>s.clientWidth+1||f.scrollWidth>f.clientWidth+1,interactive:!!f.querySelector('button,input,select,a'),text:f.textContent};}""")
    coords=[[r,c] for r,row in enumerate(grid) for c in range(len(row))]
    assert rendered['coords']==[f'{r},{c}' for r,c in coords] and rendered['values']==[grid[r][c] for r,c in coords],rendered
    assert rendered['marks']==['unknown' if seen is None else 'seen' if pair in seen else 'unseen' for pair in coords],rendered
    assert (rendered['seen'],rendered['queue'],rendered['probes'],rendered['current'],rendered['neighbor'],rendered['counts'])==(seen,queue,probes,current,neighbor,counts),rendered
    assert rendered['accepted']==(accepted if accepted is not None else [None]*len(probes or [])) and rendered['queueItems']==(queue or []),rendered
    assert rendered['fit'] and not rendered['overflow'] and not rendered['interactive'],rendered
    if queue:assert rendered['front']==f'({queue[0][0]}, {queue[0][1]}) ← front',rendered
    if phase=='before':
        assert 'Correct operation' not in rendered['text']
        expect(panel.locator('[data-island-grid-figure="after"]')).to_have_count(0)
    return rendered


def island_boundary(page):
    return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,daily:state.daily.progress,
      rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
      scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),
      due:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).map(k=>[k,localStorage.getItem(k)]))})""")


def verify_island_guards(browser, args):
    solution = """def num_islands(grid):
    if not grid or not grid[0]:
        return 0
    rows, cols = len(grid), len(grid[0])
    seen = set()

    def visit(r, c):
        if not (0 <= r < rows and 0 <= c < cols):
            return
        if grid[r][c] == '0' or (r, c) in seen:
            return
        seen.add((r, c))
        visit(r - 1, c)
        visit(r + 1, c)
        visit(r, c - 1)
        visit(r, c + 1)

    islands = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == '1' and (r, c) not in seen:
                islands += 1
                visit(r, c)
    return islands
"""
    for width, height in [(320, 390), (390, 500)]:
        with PHONE.mobile_context(browser, width, height, args.runtime_cache) as ctx:
            page = ctx.new_page()
            # Select the existing mission only; no preloaded solve or draft.
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'num-islands', quality:{onboardingDone:true}
              }));
            }""")
            # Delay delivery of the real worker's readiness event only. Use
            # the real execution and grading worker for all submitted code.
            page.add_init_script("""(() => {
              if (sessionStorage.getItem('island-worker-ready-tested')) return;
              const handler = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage');
              Object.defineProperty(Worker.prototype, 'onmessage', {
                ...handler,
                set(callback) {
                  handler.set.call(this, event => {
                    if (event.data?.type === 'ready' && !window.releaseIslandPython) {
                      window.releaseIslandPython = () => {
                        sessionStorage.setItem('island-worker-ready-tested', '1');
                        callback.call(this, event);
                      };
                    } else {
                      callback.call(this, event);
                    }
                  });
                }
              });
            })()""")
            boot(page, args.url)
            editor = page.locator('#challengeTab #editor')
            panel = page.locator('[data-approach-practice]')
            board = page.locator('[data-phone-practice]')
            typed = 'def num_islands(grid):\n    # My independent draft\n    pass\n'
            first_part = typed[:-len(' draft\n    pass\n')]
            page.wait_for_function("typeof window.releaseIslandPython === 'function'", timeout=45000)
            editor.fill(first_part)
            expect(editor).to_be_focused()
            page.evaluate("window.releaseIslandPython()")
            expect(page.locator('#pythonStatus')).to_have_text('Python worker ready')
            expect(page.get_by_role('button', name='Run tests', exact=False)).to_be_enabled()
            expect(editor, 'Python becoming ready must not steal focus while the player types').to_be_focused()
            expect(editor).to_have_value(first_part)
            page.keyboard.insert_text(typed[len(first_part):])
            expect(editor).to_have_value(typed)
            editor.blur()
            print(f'{width}x{height} touch: real Python readiness kept the active editor and accepted more typing: OK', flush=True)
            page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button', name='Add to end', exact=True).tap()
            piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button', name='Keep typed draft', exact=True).tap()
            expect(editor).to_have_value(typed)

            def score():
                return (progress(page), page.evaluate("() => state.codingRewards?.solves || 0"))

            baseline = score(); ledger=island_boundary(page)
            assert baseline[0]['solved'] == [] and baseline[0]['history'] == []
            page.get_by_role('button', name='Think first', exact=True).tap()
            start = panel.get_by_role('button', name='Practice Python guards', exact=True)
            expect(start).to_have_count(0)
            panel.get_by_role('button', name='Show choices', exact=True).tap()
            panel.get_by_role('button', name='Outside the grid, on water, or already visited', exact=True).tap()
            expect(start).to_be_visible(timeout=3500)
            start.tap()
            choices = panel.locator('[data-island-choice]')
            trace = panel.locator('[data-island-trace]')
            retry = panel.get_by_role('button', name='Try this step again', exact=True)
            next_step = panel.get_by_role('button', name='Next operation', exact=True)

            def choose(key):
                expect(choices).to_have_count(3)
                assert min(choices.evaluate_all("bs => bs.map(b => Math.min(b.clientHeight, b.clientWidth))")) >= 44
                b=panel.locator(f'[data-island-choice="{key}"]')
                b.scroll_into_view_if_needed();hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,owned:b.contains(document.elementFromPoint(x,y)),size:Math.min(r.width,r.height)}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__islandTouch=null;document.addEventListener('click',e=>{window.__islandTouch={trusted:e.isTrusted,key:e.target.closest?.('[data-island-choice]')?.dataset.islandChoice};},{once:true,capture:true})}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__islandTouch')=={'trusted':True,'key':key}

            island_diagram(panel,'before',[['1','0','1']],probes=[[0,-1],[0,3]])
            choose('upper-only')
            island_diagram(panel,'after',[['1','0','1']],probes=[[0,-1],[0,3]],accepted=[False,False])
            expect(trace).to_contain_text('last column')
            expect(retry).to_have_class('pp-button pp-primary')
            expect(next_step).to_have_class('pp-button')
            assert retry.bounding_box()['height'] >= 44
            retry.tap()
            expect(choices.first).to_be_focused()
            choose('index-first')
            expect(trace).to_contain_text('IndexError')
            retry.tap()
            choose('bounds')
            expect(trace).to_contain_text('no indexing')
            next_step.tap()
            island_diagram(panel,'before',[['1','0','1']],seen=[[0,0]],probes=[[0,0],[0,1],[0,2]])
            choose('both')
            island_diagram(panel,'after',[['1','0','1']],seen=[[0,0]],probes=[[0,0],[0,1],[0,2]],accepted=[False,False,True])
            expect(trace).to_contain_text('revisited land')
            retry.tap()
            choose('water-or-seen')
            expect(trace).to_contain_text('stop for either')
            next_step.tap()
            island_diagram(panel,'before',[['1','1']],seen=[],current=[0,0])
            choose('mark-last')
            island_diagram(panel,'after',[['1','1']],seen=[[0,0],[0,1]],current=[0,0])
            expect(trace).to_contain_text('RecursionError')
            if args.out:
                args.out.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(args.out / f'islands-retry-{width}x{height}.png'))
            retry.tap()
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
            PHONE.show_challenge(page)
            expect(panel).to_contain_text('Number of Islands · 3 of 3')
            island_diagram(panel,'before',[['1','1']],seen=[],current=[0,0])
            choose('mark-first')
            island_diagram(panel,'after',[['1','1']],seen=[[0,0],[0,1]],current=[0,0])
            expect(trace).to_contain_text('already in seen')
            expect(retry).to_have_count(0)
            assert score() == baseline and island_boundary(page)==ledger
            assert page.evaluate("() => state.approachPractice['num-islands'] === 'stop'")
            assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
            panel.get_by_role('button', name='Assemble', exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
            board.get_by_role('button', name='Keep typed draft', exact=True).tap()
            expect(editor).to_have_value(typed)

            if width == 390:
                submit = page.get_by_role('button', name='Submit mission', exact=True)
                feedback = page.locator('#challengeTab #feedback')
                expect(submit).to_be_enabled(timeout=60000)
                for bad, message in [
                    (solution.replace("        if not (0 <= r < rows and 0 <= c < cols):\n            return\n", ''), 'IndexError'),
                    (solution.replace("        seen.add((r, c))\n", '').replace("        visit(r, c + 1)\n",
                     "        visit(r, c + 1)\n        seen.add((r, c))\n"), 'RecursionError'),
                ]:
                    editor.fill(bad)
                    submit.tap()
                    expect(feedback).to_contain_text('Visible tests failed', timeout=20000)
                    expect(feedback).to_contain_text(message)
                    assert score()[0]['solved'] == [] and score()[1] == baseline[1]
                editor.fill(solution)
                submit.tap()
                page.wait_for_function("() => state.solved.includes('num-islands') && state.codingRewards?.solves > 0", timeout=30000)
                assert score()[0]['solved'] == ['num-islands'] and score()[1] == baseline[1] + 1
                assert page.evaluate("() => state.history[0].approachAssisted && !state.history[0].assemblyAssisted")
                expect(page.locator('#rewardCard .reward-kicker')).to_have_text('COACHED SOLVE')
            print(f'{width}x{height} touch: Number of Islands guards, clue-first retry, reload and both drafts'
                  + (', real edge/cycle rejections and one judged payout' if width == 390 else '') + ': OK', flush=True)


def verify_final_stack(browser, args):
    solution = """def is_valid(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False
    return not stack
"""
    typed = 'def is_valid(s):\n    # Keep my typed draft\n    pass\n'
    with PHONE.mobile_context(browser, 320, 390, args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({
            current:'valid-parens', quality:{onboardingDone:true}
          }));
        }""")
        boot(page, args.url)
        tab = page.locator('#challengeTab')
        panel = tab.locator('[data-approach-practice]')
        board = tab.locator('[data-phone-practice]')
        editor = tab.locator('#editor')
        editor.fill(typed)
        editor.blur()
        tab.locator('.pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
        board.locator('[data-pp-tile="pairs"]').tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)
        editor.blur()

        def score():
            return (progress(page), page.evaluate("() => ({ money: state.money, solves: state.codingRewards?.solves || 0, balances: Codeopolis.ConceptResources.balances(state) })"))

        baseline = score()
        booted = tab.get_by_role('button', name='Think first', exact=True)
        booted.tap()
        start = panel.get_by_role('button', name='Predict the final stack check', exact=True)
        expect(start).to_have_count(0)
        panel.get_by_role('button', name='Show choices', exact=True).tap()
        panel.locator('[data-approach-choice="stack"]').tap()
        old = panel.get_by_role('button', name='Practice stack operations', exact=True)
        expect(old).to_be_visible()
        old.tap()
        expect(panel).to_contain_text('Valid Parentheses · 1 of 3')
        pick = lambda key: panel.locator(f'[data-stack-choice="{key}"]')
        stack_retry = panel.get_by_role('button', name='Try this step again', exact=True)
        advance = panel.get_by_role('button', name='Next operation', exact=True)
        finish = panel.get_by_role('button', name='Done with practice', exact=True)
        pick('dict').tap()
        expect(panel.get_by_role('status')).to_contain_text('dictionary')
        expect(advance).to_be_visible()
        expect(stack_retry).to_be_visible(timeout=2500)
        stack_retry.tap()
        expect(pick('dict')).to_be_focused()
        pick('list').tap()
        expect(panel.locator('[data-stack-trace]')).to_have_text('stack = [] (list)')
        expect(stack_retry).to_have_count(0)
        advance.tap()
        pick('push').tap()
        expect(stack_retry).to_be_visible()
        stack_retry.tap()
        pick('add').tap()
        expect(panel.get_by_role('status')).to_contain_text('set method')
        expect(stack_retry).to_have_count(0)
        advance.tap()
        pick('oldest').tap()
        expect(stack_retry).to_be_visible()
        expect(finish).to_be_visible()
        stack_retry.tap()
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=25000)
        PHONE.show_challenge(page)
        expect(pick('oldest')).to_be_enabled()
        pick('peek').tap()
        expect(panel.get_by_role('status')).to_contain_text('leaves it in the list')
        expect(stack_retry).to_have_count(0)
        finish.tap()
        old.tap()
        pick('dict').tap()
        advance.tap()  # No retry required.
        pick('append').tap()
        expect(stack_retry).to_have_count(0)
        advance.tap()
        pick('pop').tap()
        expect(panel.locator('[data-stack-trace]')).to_contain_text("returns '['")
        expect(stack_retry).to_have_count(0)
        finish.tap()
        assert score() == baseline, 'Stack retries must not change progress or city rewards'
        print('320x390 stack operation retry: optional and bounded per step, touch, no rewards, reload: OK', flush=True)
        start.tap()
        expect(panel.locator('.pp-stack-before')).to_contain_text("stack = ['(']")
        expect(panel.locator('.pp-stack-before')).to_contain_text('return not stack')
        answer = lambda key: panel.locator(f'[data-final-stack-choice="{key}"]')
        answer('true').tap()
        trace = panel.locator('[data-final-stack-trace]')
        status = panel.get_by_role('status')
        expect(trace).to_have_text('returns False')
        expect(status).to_be_focused()
        expect(status).to_contain_text('before stack.pop()')
        retry = panel.get_by_role('button', name='Try this step again', exact=True)
        done = panel.get_by_role('button', name='Done with practice', exact=True)
        assert retry.evaluate("""b => {
          const r=b.getBoundingClientRect();
          return Math.min(r.width,r.height)>=44 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }"""), 'Retry must be tappable immediately on the short viewport'
        assert score() == baseline
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=25000)
        PHONE.show_challenge(page)
        expect(trace).to_have_text('returns False')
        retry.tap()
        expect(answer('true')).to_be_focused()
        expect(trace).to_have_count(0)
        answer('false').tap()
        expect(status).to_contain_text('unmatched opener')
        expect(trace).to_have_text('returns False')
        expect(retry).to_have_count(0)
        assert score() == baseline
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'final-stack-320x390.png'), timeout=15000)
        done.tap()
        start.tap()
        expect(trace).to_have_count(0)
        panel.get_by_role('button', name='Assemble', exact=True).tap()
        expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', 'pairs')
        board.get_by_role('button', name='Keep typed draft', exact=True).tap()
        expect(editor).to_have_value(typed)
        editor.blur()
        booted.tap()
        start.tap()
        panel.get_by_role('button', name='Write Python', exact=True).tap()
        expect(editor).to_be_focused()
        expect(editor).to_have_value(typed)
        assert score() == baseline

        submit = tab.get_by_role('button', name='Submit mission', exact=True)
        expect(submit).to_be_enabled(timeout=60000)
        editor.fill(solution.replace('return not stack', 'return True'))
        tab.get_by_role('button', name='Run tests', exact=False).tap()
        expect(tab.locator('#feedback')).to_contain_text('Visible tests passed', timeout=20000)
        submit.tap()
        page.wait_for_function("() => state.history[0]?.id==='valid-parens' && state.history[0]?.passed===false", timeout=20000)
        expect(tab.locator('#feedback')).to_contain_text('1 hidden test(s) failed')
        assert page.evaluate("() => state.history[0]?.stage") == 'hidden'
        assert progress(page)['solved'] == baseline[0]['solved']
        assert score()[1] == baseline[1]
        editor.fill(solution)
        submit.tap()
        page.wait_for_function("() => state.solved.includes('valid-parens') && state.codingRewards?.solves > 0", timeout=30000)
        assert score()[1]['solves'] == baseline[1]['solves'] + 1
        print('320x390 final-stack prediction: optional, old stack drill intact, retry after reload, both drafts and no quiz rewards; real hidden judge rejects return True and accepts return not stack: OK', flush=True)

def verify_three_sum(browser, args):
    typed = 'def three_sum(nums):\n    # My 3Sum draft\n    pass\n'
    solution = """def three_sum(nums):
    nums.sort()
    out = []
    for i, a in enumerate(nums):
        if i and a == nums[i-1]:
            continue
        lo, hi = i+1, len(nums)-1
        while lo < hi:
            total = a + nums[lo] + nums[hi]
            if total < 0:
                lo += 1
            elif total > 0:
                hi -= 1
            else:
                out.append([a, nums[lo], nums[hi]])
                lo += 1
                hi -= 1
                while lo < hi and nums[lo] == nums[lo-1]:
                    lo += 1
                while lo < hi and nums[hi] == nums[hi+1]:
                    hi -= 1
    return out
"""
    for width,height in [(390,500),(320,390)]:
        with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce') as ctx:
            page=ctx.new_page()
            # Select the mission for coverage without inventing a solve or rewards. Real judge below.
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
                localStorage.setItem('codeopolis-save', JSON.stringify({current:'three-sum',quality:{onboardingDone:true}}));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            panel=page.locator('[data-approach-practice]')
            board=page.locator('[data-phone-practice]')
            expect(page.locator('#challengeTab')).to_contain_text('3Sum')
            editor.fill(typed);editor.blur()
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile="setup"]').tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(typed)
            def score():
                return (progress(page),page.evaluate("() => ({solves:state.codingRewards?.solves||0, resources:state.learningResources?.balances, money:state.money})"))
            base=score()
            page.get_by_role('button',name='Think first',exact=True).tap()
            expect(panel.get_by_role('heading',name='3Sum',exact=True)).to_be_visible(timeout=4000)
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            expect(panel.locator('[data-think-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Mixed review',exact=True).tap()
            expect(panel.locator('[data-think-prompt]')).to_contain_text('delivery ID')
            panel.get_by_role('button',name='This job',exact=True).tap()
            expect(panel.get_by_role('heading',name='3Sum',exact=True)).to_be_visible()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="fix-and-sweep"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('sorted')
            panel.get_by_role('button',name='Practice pointer operations',exact=True).tap()
            choice=panel.locator('[data-three-sum-choice]')
            trace=panel.locator('[data-three-sum-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            next_step=panel.get_by_role('button',name='Next operation',exact=True)
            for i,key in enumerate(['sort-and-fix','raise-low','lower-high','take-and-skip','skip-anchor']):
                expect(choice).to_have_count(0)
                reveal.tap()
                expect(choice).to_have_count(3)
                sizes=choice.evaluate_all("bs => bs.map(b => {const r=b.getBoundingClientRect();return {width:r.width,height:r.height,clientHeight:b.clientHeight}})")
                assert all(min(b['width'],b['height'])>=44 for b in sizes),sizes
                def tap_choice(key):
                    button=panel.locator(f'[data-three-sum-choice="{key}"]')
                    button.scroll_into_view_if_needed()
                    hit=button.evaluate("""b => {const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                        return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                    assert hit['owned'] and hit['size']>=44,hit
                    page.touchscreen.tap(hit['x'],hit['y'])
                if i==1:
                    tap_choice("lower-high")
                    expect(trace).to_contain_text('smaller')
                    page.reload(wait_until='domcontentloaded')
                    page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
                    PHONE.show_challenge(page)
                    expect(trace).to_contain_text('smaller')
                    panel.get_by_role('button',name='Try this step again',exact=True).tap()
                    expect(choice).to_have_count(3)
                tap_choice(key)
                expect(trace).to_be_visible()
                if i==3:
                    expect(trace).to_contain_text('[-2, 0, 2]')
                    if args.out:
                        args.out.mkdir(parents=True,exist_ok=True)
                        page.screenshot(path=str(args.out/f'three-sum-{width}-trace.png'))
                if i<4:next_step.tap()
            assert score()==base,'Warmup must not issue city progress or credit'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece="setup"]')).to_have_count(1)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(typed)
            editor.fill(solution);editor.blur()
            submit=page.get_by_role('button',name='Submit mission',exact=True)
            expect(submit).to_be_enabled(timeout=60000);submit.tap()
            reward=page.locator('#rewardOverlay.show')
            expect(reward.locator('.reward-kicker')).to_have_text('COACHED SOLVE',timeout=35000)
            expect(page.locator('#challengeTab')).to_contain_text('Hidden test 4 passed')
            assert page.evaluate("() => state.history[0].id==='three-sum' && state.history[0].passed && state.history[0].approachAssisted===true")
            assert score()[1]['solves']==base[1]['solves']+1
            if args.out:
                page.screenshot(path=str(args.out/f'three-sum-{width}-reward.png'))
            print(f'{width}x{height} 3Sum: current job vs mixed, five answer-first Python operations, cold retry, both drafts, no quiz reward, real Python 6/6 and coached credit: OK',flush=True)

def verify_island_bfs(browser, args):
    solution = """def num_islands(grid):
    from collections import deque
    if not grid or not grid[0]:
        return 0
    rows, cols = len(grid), len(grid[0])
    seen = set()
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == '0' or (r,c) in seen:
                continue
            count += 1
            q = deque([(r,c)])
            seen.add((r,c))
            while q:
                a,b = q.popleft()
                for nr,nc in [(a-1,b),(a+1,b),(a,b-1),(a,b+1)]:
                    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == '1' and (nr,nc) not in seen:
                        seen.add((nr,nc))
                        q.append((nr,nc))
    return count
"""
    for width,height in [(390,500),(320,390),(1280,800)]:
        with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce') as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
                localStorage.setItem('codeopolis-save', JSON.stringify({current:'num-islands',quality:{onboardingDone:true}}));
            }""")
            late_highlighter=[]
            if width < 900:
                boot(page,args.url)
            else:
                # Hold the real lazy syntax module until after the actual Write
                # Python touch. Its former DOM reparent blurred the editor.
                page.route('**/phase43-p0-highlighter.js',lambda route: late_highlighter.append(route),times=1)
                page.goto(args.url,wait_until='domcontentloaded')
                PHONE.show_challenge(page)
                expect(page.locator('#challengeTab #editor')).to_be_visible(timeout=20000)
            editor=page.locator('#challengeTab #editor')
            panel=page.locator('[data-approach-practice]')
            board=page.locator('[data-phone-practice]')
            typed='def num_islands(grid):\n    # My alternate draft\n    pass\n'
            editor.fill(typed); editor.blur()
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            page.evaluate('''()=>{
              const trace=window.__bfsViewTrace=[];const ids=new WeakMap();let serial=0;
              const snap=(kind,e)=>{const tab=document.querySelector('#challengeTab'),s=tab?.querySelector('.pp-switch'),p=tab?.querySelector('[data-phone-practice]'),a=tab?.querySelector('[data-approach-practice]'),editor=tab?.querySelector('#editor');
                if(editor&&!ids.has(editor))ids.set(editor,++serial);
                const row={kind,t:performance.now(),current:state.current,view:document.querySelector('#codeopolisIonicShell')?.dataset.view,card:editor?.closest('.challenge')?.className,
                  editor:editor&&[ids.get(editor),editor.isConnected,editor.getClientRects().length,getComputedStyle(editor).visibility,document.activeElement===editor],
                  switcher:s&&[s.hidden,s.isConnected,s.innerText],board:p&&[p.hidden,p.isConnected],approach:a&&[a.hidden,a.innerText.slice(0,150)],active:document.activeElement?.outerHTML.slice(0,200),event:e&&[e.type,e.target?.outerHTML?.slice(0,250),e.isTrusted]};
                trace.push(row);if(trace.length>50)trace.shift();
              };
              const listeners=new AbortController();
              for(const type of ['pointerdown','pointerup','click','focusin','focusout'])document.addEventListener(type,e=>snap(type,e),{capture:true,signal:listeners.signal});
              const observer=new MutationObserver(()=>snap('mutation'));observer.observe(document.querySelector('#challengeTab'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
              window.__bfsViewStop=()=>{listeners.abort();observer.disconnect()};
              snap('before-write');
            }''')
            if width >= 900:
                # Simulate the observed lost compatibility click on desktop
                # touch, not a fake Python answer/score: the real trusted press
                # and release still land on Write Python. The added native
                # click handler models a browser retarget outside that button.
                page.evaluate('''()=>{
                  window.addEventListener('click',event=>{
                    if(event.isTrusted&&event.target.closest?.('button[data-pp-action="write-no-copy"]')){
                      event.preventDefault();event.stopImmediatePropagation();
                    }
                  },{once:true,capture:true});
                }''')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            try:
                expect(board).not_to_be_visible(timeout=3000)
                expect(editor).to_be_visible()
                expect(editor).to_be_focused()
            except Exception:
                print('Write Python touch retarget diagnostic:',width,height,page.evaluate('()=>window.__bfsViewTrace'),flush=True)
                raise
            expect(editor).to_have_value(typed)
            if width >= 900:
                for _ in range(100):
                    if late_highlighter:break
                    page.wait_for_timeout(100)
                assert len(late_highlighter)==1,'must hold the actual lazy highlighter request'
                editor.evaluate('(el)=>el.setSelectionRange(4,7)')
                late_highlighter.pop().continue_()
                page.wait_for_function('()=>!!window.Codeopolis?.phase43Syntax',timeout=12000)
                expect(editor).to_be_focused()
                assert editor.evaluate('el=>el.selectionStart===4&&el.selectionEnd===7&&!el.dataset.phase43Highlight')
                expect(editor).to_have_value(typed)
                editor.blur()
                expect(editor).to_have_attribute('data-phase43-highlight','1',timeout=5000)
                assert editor.evaluate('el=>document.activeElement!==el&&el.selectionStart===4&&el.selectionEnd===7')
                editor.focus()
                print('Actual late syntax highlighter preserves Write Python focus and selection, decorates on blur: OK',flush=True)
                # A cold boot may rebuild the current card while its owner is
                # temporarily not visible. Only change the view, not game state.
                page.evaluate("""()=>{renderChallenge();const tab=document.querySelector('#challengeTab');
                  tab.style.visibility='hidden';setTimeout(()=>tab.style.visibility='',150)}""")
                expect(editor).to_be_visible(timeout=3000)
                expect(editor).to_be_focused(timeout=3000)
                expect(editor).to_have_value(typed)
                print('Write Python retains focus through same-mission hidden redraw: OK',flush=True)
            def score():
                return progress(page),page.evaluate("() => ({solves:state.codingRewards?.solves||0, resources:state.learningResources?.balances, money:state.money})")
            base=score(); ledger=island_boundary(page)
            try:
                page.get_by_role('button',name='Think first',exact=True).tap()
            except Exception:
                print('BFS Think first entry missing:',width,height,page.evaluate('()=>window.__bfsViewTrace'),flush=True)
                print('BFS visible snapshot:',page.locator('#challengeTab').aria_snapshot(),flush=True)
                raise
            finally:
                page.evaluate('()=>window.__bfsViewStop?.()')
            try:
                panel.get_by_role('button',name='Show choices',exact=True).tap()
            except Exception:
                # Failure-only context: the desktop route has intermittently lost
                # this control after the same trusted Think first tap.
                print('BFS entry diagnostics',page.evaluate('''()=>({current:state.current,
                    view:document.querySelector('#codeopolisIonicShell')?.dataset.view,
                    panel:document.querySelector('[data-approach-practice]')?.outerHTML.slice(0,3000),
                    switcher:document.querySelector('#challengeTab .pp-switch')?.outerHTML,
                    viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY]})'''),flush=True)
                raise
            panel.locator('[data-approach-choice="stop"]').tap()
            expect(panel.get_by_role('button',name='Practice Python guards',exact=True)).to_be_visible()
            panel.get_by_role('button',name='Practice alternate BFS',exact=True).tap(timeout=4000)
            choice=panel.locator('[data-island-bfs-choice]')
            trace=panel.locator('[data-island-bfs-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            square=[['1','1'],['1','1']];mixed=[['1','1'],['1','0']]
            before_fig=[dict(grid=square,seen=[],current=[0,0]),dict(grid=square,seen=[[0,0],[0,1],[1,0]],queue=[[1,0],[0,1]]),
              dict(grid=mixed,seen=[[0,0]],probes=[[-1,0],[0,0],[1,1],[0,1]]),dict(grid=square,seen=[[0,0],[0,1],[1,0]],queue=[[0,1]],neighbor=[1,1]),dict(grid=square)]
            after_fig=[dict(grid=square,seen=[[0,0]],queue=[[0,0]],current=[0,0]),dict(grid=square,seen=[[0,0],[0,1],[1,0]],queue=[[0,1]],current=[1,0]),
              dict(grid=mixed,seen=[[0,0]],probes=[[-1,0],[0,0],[1,1],[0,1]],accepted=[False,False,False,True]),
              dict(grid=square,seen=[[0,0],[0,1],[1,0],[1,1]],queue=[[0,1],[1,1]],neighbor=[1,1]),
              dict(grid=square,seen=[[0,0],[0,1],[1,0],[1,1]],queue=[],counts=[4,4,16])]
            for i,key in enumerate(['init-queue','fifo','eligible','mark-enqueue','linear']):
                island_diagram(panel,'before',**before_fig[i])
                expect(choice).to_have_count(0)
                reveal.tap()
                expect(choice).to_have_count(3)
                assert choice.evaluate_all("bs=>bs.every(b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=44})")
                def tap_key(k):
                    btn=panel.locator(f'[data-island-bfs-choice="{k}"]')
                    btn.scroll_into_view_if_needed()
                    hit=btn.evaluate('''b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);
                        return {owned:b.contains(t),rect:r.toJSON(),hit:t?.outerHTML.slice(0,600),
                          stack:document.elementsFromPoint(x,y).slice(0,7).map(n=>[n.tagName,n.id,n.className]),
                          scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]}}''')
                    assert hit['owned'],(k,hit)
                    page.evaluate("""()=>{window.__islandBfsTouch=null;document.addEventListener('click',e=>{window.__islandBfsTouch={trusted:e.isTrusted,key:e.target.closest?.('[data-island-bfs-choice]')?.dataset.islandBfsChoice};},{once:true,capture:true})}""")
                    r=hit['rect']
                    page.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
                    assert page.evaluate('()=>window.__islandBfsTouch')=={'trusted':True,'key':k}
                if i==3:
                    tap_key('mark-late')
                    expect(trace).to_contain_text('twice')
                    page.reload(wait_until='domcontentloaded')
                    PHONE.show_challenge(page)
                    expect(trace).to_contain_text('twice',timeout=20000)
                    island_diagram(panel,'after',**after_fig[i])
                    panel.get_by_role('button',name='Try this step again',exact=True).tap()
                tap_key(key)
                expect(trace).to_be_visible()
                island_diagram(panel,'after',**after_fig[i])
                if i<4: panel.get_by_role('button',name='Next operation',exact=True).tap()
            assert score()==base and island_boundary(page)==ledger
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(typed)
            editor.fill(solution);editor.blur()
            submit=page.get_by_role('button',name='Submit mission',exact=True)
            expect(submit).to_be_enabled(timeout=60000);submit.tap()
            expect(page.locator('#rewardOverlay.show .reward-kicker')).to_have_text('COACHED SOLVE',timeout=35000)
            expect(page.locator('#challengeTab')).to_contain_text('Hidden test 5 passed')
            expect(page.locator('#challengeTab')).to_contain_text('each cell')
            expect(page.locator('#challengeTab')).to_contain_text('prior practice')
            assert page.evaluate("() => state.history[0].id==='num-islands' && state.history[0].passed && state.history[0].approachAssisted===true")
            assert score()[1]['solves']==base[1]['solves']+1
            print(f'{width}x{height}: alternate BFS answer-first, retry, drafts, real Python 7/7, one coached reward: OK',flush=True)

def verify_heap_operations(browser, args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            # Exercise this authored Code mission without fake accepted solves.
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'k-closest', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def k_closest(points, k):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='K Closest Points to Origin',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="bounded-heap"]').tap()
            panel.get_by_role('button',name='Practice heap operations',exact=True).tap()
            choices=panel.locator('[data-heap-choice]')
            trace=panel.locator('[data-heap-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-heap-choice="dict"]').tap()
            expect(trace).to_contain_text('TypeError')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('TypeError')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-heap-choice="make-list"]').tap()
            expect(trace).to_contain_text('heap = []')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            for key,result in [('negative','(-9, -3, 0)'),('trim','retained keys: -4, -1'),('coordinates','[[2, 0], [1, 0]]')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-heap-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                if key!='coordinates':
                    panel.get_by_role('button',name='Next operation',exact=True).tap()
            assert progress(page)==before,'Heap operation practice must not earn a payout or Python mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: K Closest heap operations clue-first, wrong retry, real redraw, four concrete Python operations and both drafts with no coding rewards: OK',flush=True)


def verify_linked_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'remove-nth', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def remove_nth_from_end(head, n):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Remove Nth Node From End',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="gap"]').tap()
            panel.get_by_role('button',name='Practice linked list operations',exact=True).tap()
            choices=panel.locator('[data-linked-choice]')
            trace=panel.locator('[data-linked-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('dummy','dummy(0)'),('gap','fast at 3'),('walk','slow at 3')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-linked-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-linked-choice="old-head"]').tap()
            expect(trace).to_contain_text('1 → 2 → 3')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('1 → 2 → 3')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-linked-choice="return-dummy"]').tap()
            expect(trace).to_contain_text('2 → 3')
            assert progress(page)==before,'Linked-list practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Remove Nth four concrete pointer operations, head-removal correction and both drafts without coding reward: OK',flush=True)


def verify_schedule_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'task-scheduler', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def least_interval(tasks, n):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Task Scheduler',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="frequency"]').tap()
            panel.get_by_role('button',name='Practice frequency operations',exact=True).tap()
            choices=panel.locator('[data-schedule-choice]')
            trace=panel.locator('[data-schedule-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('counter',"'A': 2"),('max-default','empty: 0'),('all-ties','ties = 3')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-schedule-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-schedule-choice="span-only"]').tap()
            expect(trace).to_contain_text('full: 7')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('full: 7')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-schedule-choice="max-span"]').tap()
            expect(trace).to_contain_text('full: 10')
            assert progress(page)==before,'Task Scheduler practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Task Scheduler four concrete frequency operations, span-only correction and both drafts without coding reward: OK',flush=True)


def verify_trie_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'trie-operations', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def trie_operations(operations, values):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Implement Trie',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="prefix-tree"]').tap()
            panel.get_by_role('button',name='Practice trie operations',exact=True).tap()
            choices=panel.locator('[data-trie-choice]')
            trace=panel.locator('[data-trie-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('insert-path','both apple and apricot paths exist'),('terminal',"'#': True"),('read-path','False; trie unchanged')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-trie-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-trie-choice="prefix-only"]').tap()
            expect(trace).to_contain_text('search: True (wrong)')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('search: True (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-trie-choice="exact"]').tap()
            expect(trace).to_contain_text('search: False; startsWith: True')
            assert progress(page)==before,'Implement Trie practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Implement Trie four concrete trie operations, prefix-only correction and both drafts without coding reward: OK',flush=True)


def verify_wildcard_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'word-dictionary', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def word_dictionary(operations, values):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Design Add and Search Words',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="wildcard-dfs"]').tap()
            panel.get_by_role('button',name='Practice wildcard dfs',exact=True).tap()
            choices=panel.locator('[data-wildcard-choice]')
            trace=panel.locator('[data-wildcard-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-wildcard-choice="base-terminal"]').tap()
            expect(trace).to_contain_text('False; ba was not stored')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-wildcard-choice="first-child"]').tap()
            expect(trace).to_contain_text('False on .og')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('False on .og')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-wildcard-choice="all-children"]').tap()
            expect(trace).to_contain_text('b fails; d succeeds')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-wildcard-choice="literal-child"]').tap()
            expect(trace).to_contain_text('moves to o, then g')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-wildcard-choice="root-start"]').tap()
            expect(trace).to_contain_text('True; dog matches .og')
            assert progress(page)==before,'Design Add and Search Words practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Design Add and Search Words four concrete DFS operations, first-sibling correction and both drafts without coding reward: OK',flush=True)


def verify_median_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'median-stream', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def median_stream(nums):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Find Median from Data Stream',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="two-heaps"]').tap()
            panel.get_by_role('button',name='Practice two heap operations',exact=True).tap()
            choices=panel.locator('[data-median-choice]')
            trace=panel.locator('[data-median-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('lower-negative','decoded root = -3'),('move-largest','hi = [-3]'),('balance-size','hi = [1]')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-median-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-median-choice="abs"]').tap()
            expect(trace).to_contain_text('odd: 3.0; even: 1.0')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('odd: 3.0; even: 1.0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-median-choice="median-sign"]').tap()
            expect(trace).to_contain_text('odd: -3.0; even: -4.0')
            assert progress(page)==before,'Find Median from Data Stream practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Find Median from Data Stream four concrete heap operations, sign correction and both drafts without coding reward: OK',flush=True)


def verify_temperatures_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'daily-temperatures', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def daily_temperatures(temperatures):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Daily Temperatures',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="waiting-indices"]').tap()
            panel.get_by_role('button',name='Practice monotonic stack operations',exact=True).tap()
            choices=panel.locator('[data-temperatures-choice]')
            trace=panel.locator('[data-temperatures-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-temperatures-choice="initialize"]').tap()
            expect(trace).to_contain_text('out = [0, 0, 0]; stack = []')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-temperatures-choice="equal-warmer"]').tap()
            expect(trace).to_contain_text('day 0 incorrectly resolved after 1 day')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('day 0 incorrectly resolved after 1 day')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-temperatures-choice="strict-warmer"]').tap()
            expect(trace).to_contain_text('day 0 remains unresolved')
            for key,result in [('distance','out[2] = 1; stack = [0, 1]'),('remember-index','stack = [0, 3]')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-temperatures-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Daily Temperatures practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Daily Temperatures four concrete monotonic stack operations, equal-temperature correction and both drafts without coding reward: OK',flush=True)


def verify_course_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'course-schedule', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def can_finish(num_courses, prerequisites):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Course Schedule',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="indegree-queue"]').tap()
            panel.get_by_role('button',name='Practice topological sort operations',exact=True).tap()
            choices=panel.locator('[data-course-choice]')
            trace=panel.locator('[data-course-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-course-choice="independent-lists"]').tap()
            expect(trace).to_contain_text('[[2], [], []]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-course-choice="reversed-edge"]').tap()
            expect(trace).to_contain_text('would start with 2 before 0 and 1')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('would start with 2 before 0 and 1')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-course-choice="forward-edge"]').tap()
            expect(trace).to_contain_text('indegree = [0, 0, 2]')
            for key,result in [('zero-ready','ready = deque([0, 1])'),('decrement','after 1: zero, queue 2'),('all-finished','False; two permits remain blocked')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-course-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Course Schedule practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Course Schedule five concrete topological operations, reversed-edge correction and both drafts without coding reward: OK',flush=True)


def verify_coin_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'coin-change', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def coin_change(coins, amount):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Coin Change',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="best-smaller"]').tap()
            panel.get_by_role('button',name='Practice DP table operations',exact=True).tap()
            choices=panel.locator('[data-coin-choice]')
            trace=panel.locator('[data-coin-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('zero-base','best = [0, 7, 7, 7, 7, 7, 7]'),('inclusive-totals','totals = 1, 2, 3, 4, 5, 6')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-coin-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-coin-choice="negative-index"]').tap()
            expect(trace).to_contain_text('coin 3 reads best[-1]')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('coin 3 reads best[-1]')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-coin-choice="guard-coin"]').tap()
            expect(trace).to_contain_text('only coin 1 fits total 2')
            for key,result in [('minimum','best[6] = 2'),('unreachable-result','amount 3: -1; amount 0: 0')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-coin-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Coin Change practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Coin Change five concrete dynamic programming operations, Python negative-index correction and both drafts without coding reward: OK',flush=True)


def verify_window_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'longest-substring', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def length_of_longest_substring(s):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Longest Substring Without Repeating Characters',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="shrink-window"]').tap()
            panel.get_by_role('button',name='Practice sliding window operations',exact=True).tap()
            choices=panel.locator('[data-window-choice]')
            trace=panel.locator('[data-window-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('init-window','seen = set(); left = 0; best = 0'),('enumerate-right','(0, "a"), (1, "b"), (2, "b"), (3, "a")')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-window-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-window-choice="shrink-if"]').tap()
            expect(trace).to_contain_text('left = 1; previous b still present')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('left = 1; previous b still present')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-window-choice="shrink-while"]').tap()
            expect(trace).to_contain_text('left = 2; seen = set()')
            for key,result in [('add-char','seen = {"b"}'),('longest','window length = 2; best = 2')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-window-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Sliding window practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Longest Substring five concrete sliding-window operations, while-versus-if correction and both drafts without coding reward: OK',flush=True)
            # The same existing mission board uses a different valid
            # dictionary technique. Prove the new optional practice, including
            # the stale repeat that would move left backwards.
            def ledger():
                return page.evaluate("""()=>({current:state.current,reward:state.codingRewards||null,daily:state.daily.progress,
                  sources:state.assemblyEditorSources||null,due:Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).sort().map(k=>[k,localStorage.getItem(k)])})""")
            independent=ledger()
            def touch(button):
                expect(button).to_be_visible();expect(button).to_be_enabled()
                button.scroll_into_view_if_needed()
                hit=button.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  const target=document.elementFromPoint(x,y),action=b.dataset.ppAction,key=b.dataset.ppId||null;
                  const trace=window.__lastWindowTouch={events:[],action,key,mission:state.current};
                  // Write/Keep typed draft consumes the native click at
                  // document capture. Window capture observes the true
                  // contact first, even if it never reaches the button.
                  const record=e=>{const t=e.target.closest?.('button'),physical=document.elementFromPoint(e.clientX,e.clientY);
                    const row={type:e.type,trusted:e.isTrusted,pointer:e.pointerType,id:e.pointerId,x:e.clientX,y:e.clientY,
                      same:t===b,action:t?.dataset.ppAction||null,key:t?.dataset.ppId||null,physical:b.contains(physical),
                      mission:state.current};trace.events.push(row);queueMicrotask(()=>row.prevented=e.defaultPrevented)};
                  for(const type of ['pointerdown','pointerup','pointercancel','click'])window.addEventListener(type,record,true);
                  trace.cleanup=()=>{for(const type of ['pointerdown','pointerup','pointercancel','click'])window.removeEventListener(type,record,true)};
                  return {x,y,w:r.width,h:r.height,owned:b.contains(target),action,key};}""")
                assert hit['owned'] and min(hit['w'],hit['h'])>=44,hit
                try:
                    page.touchscreen.tap(hit['x'],hit['y'])
                    keep=hit['action']=='write-no-copy'
                    if keep:
                        expect(editor).to_be_visible(timeout=5000)
                    else:
                        page.wait_for_function("()=>window.__lastWindowTouch.events.some(e=>e.type==='click')")
                    trace=page.evaluate('()=>{const {cleanup,...v}=window.__lastWindowTouch;return v}')
                    events=trace['events'];down=[e for e in events if e['type']=='pointerdown'];up=[e for e in events if e['type']=='pointerup'];click=[e for e in events if e['type']=='click']
                    assert len(down)==len(up)==1 and not any(e['type']=='pointercancel' for e in events), (hit,trace)
                    for e in down+up:
                        assert e['trusted'] and e['pointer']=='touch' and e['same'] and e['physical'] and e['action']==hit['action'] and e['key']==hit['key'] and e['mission']==trace['mission'] and abs(e['x']-hit['x'])<=2 and abs(e['y']-hit['y'])<=2,(hit,trace)
                    assert down[0]['id']==up[0]['id'],(hit,trace)
                    if keep:
                        # A real same-target release may be completed by
                        # the existing 100ms no-click fallback or consumed
                        # compatibility click. Require exact editor outcome
                        # above, and any actual click must be genuine.
                        assert len(click)<=1 and all(e['trusted'] and abs(e['x']-hit['x'])<=2 and abs(e['y']-hit['y'])<=2 and e['mission']==trace['mission'] for e in click),(hit,trace)
                        print('Native Keep typed draft exact gesture and editor transition (document capture owns compatibility click)',width,hit,trace,flush=True)
                    else:
                        assert len(click)==1 and click[0]['trusted'] and click[0]['same'] and click[0]['action']==hit['action'] and click[0]['key']==hit['key'],(hit,trace)
                finally:
                    page.evaluate('()=>window.__lastWindowTouch.cleanup()')
            def action(name):return panel.get_by_role('button',name=name,exact=True)
            def check_graphic(roles,left,right,previous):
                fig=panel.locator('[data-window-boundary]');expect(fig).to_be_visible()
                fig.scroll_into_view_if_needed()
                geometry=fig.evaluate("""f=>{const r=f.getBoundingClientRect(),cells=[...f.querySelectorAll('[data-window-index]')];
                  return {fit:r.width<=innerWidth&&r.left>=0&&r.right<=innerWidth,states:cells.map(c=>c.dataset.windowState),
                    left:cells.find(c=>c.hasAttribute('data-window-left'))?.dataset.windowIndex,
                    right:cells.find(c=>c.hasAttribute('data-window-right'))?.dataset.windowIndex,
                    previous:cells.find(c=>c.hasAttribute('data-window-previous'))?.dataset.windowIndex,
                    cells:cells.every(c=>{const b=c.getBoundingClientRect();return b.left>=r.left&&b.right<=r.right&&c.scrollWidth<=c.clientWidth+1&&b.width>28}),
                    text:f.textContent};}""")
                assert geometry['fit'] and geometry['cells'] and geometry['states']==roles and [geometry[k] for k in ('left','right','previous')]==[str(left),str(right),str(previous)],geometry
                assert 'max(' not in geometry['text'],geometry
                expect(panel.locator('[data-last-index-window-choice]')).to_have_count(0)
                expect(panel.locator('[data-last-index-window-trace]')).to_have_count(0)
                return geometry
            touch(page.get_by_role('button',name='Think first',exact=True))
            touch(action('Practice last-index window operations'))
            touch(action('Show choices'));touch(panel.locator('[data-last-index-window-choice="empty-last"]'))
            touch(action('Next operation'))
            active=check_graphic(['active','active','incoming','future'],0,2,1)
            touch(action('Show choices'));touch(panel.locator('[data-last-index-window-choice="guarded-max"]'))
            expect(panel.locator('[data-last-index-window-trace]')).to_contain_text('left = max(0, 1 + 1) = 2')
            touch(action('Next operation'))
            stale=check_graphic(['outside','outside','active','incoming'],2,3,0)
            touch(action('Show choices'));touch(panel.locator('[data-last-index-window-choice="jump-back"]'))
            expect(panel.locator('[data-last-index-window-trace]')).to_contain_text('window "bba" is invalid')
            page.evaluate('window.renderChallenge()')
            expect(panel.locator('[data-last-index-window-trace]')).to_contain_text('window "bba" is invalid')
            page.reload(wait_until='domcontentloaded');PHONE.show_challenge(page)
            expect(panel.locator('[data-last-index-window-trace]')).to_contain_text('window "bba" is invalid')
            touch(action('Try this step again'));touch(panel.locator('[data-last-index-window-choice="keep-left"]'))
            expect(panel.locator('[data-last-index-window-trace]')).to_contain_text('left = max(2, 0 + 1) = 2; window "ba"')
            touch(action('Next operation'));touch(action('Show choices'))
            touch(panel.locator('[data-last-index-window-choice="remember-measure"]'))
            expect(panel.locator('[data-last-index-window-trace]')).to_contain_text('best = 2')
            touch(action('Assemble'));expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            touch(board.get_by_role('button',name='Keep typed draft',exact=True));expect(editor).to_have_value(draft)
            assert progress(page)==before and ledger()==independent,(before,progress(page),independent,ledger())
            print(f'{width}x{height}: Actual last-index Assemble strategy, trusted physical correction after cold reload, active/stale indexed pictures, exact drafts/due/ledger unchanged. Active={active}; stale={stale}',flush=True)



def verify_min_window_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'min-window', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def min_window(s, t):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Minimum Window Substring',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="count-target"]').tap()
            panel.get_by_role('button',name='Practice minimum window operations',exact=True).tap()
            choices=panel.locator('[data-min-window-choice]')
            trace=panel.locator('[data-min-window-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('count-target',"need = {'A': 2, 'B': 1, 'C': 1}"),('expand','second B: have["B"] = 2')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-min-window-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-min-window-choice="meet-presence"]').tap()
            expect(trace).to_contain_text('first A: met = 1 (wrong)')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('first A: met = 1 (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-min-window-choice="meet-exact"]').tap()
            expect(trace).to_contain_text('first A: met = 0; second A: met = 1')
            for key,result in [('shrink-valid','candidate size = 6; exclusive stop = 6'),('release','met = 2; have["A"] = 1; left = 1'),('finish','ABBCBA')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-min-window-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Minimum Window practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Minimum Window six concrete multiset sliding-window operations, presence-only correction and both drafts without coding reward: OK',flush=True)


def verify_valid_anagram_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache,reduced_motion='reduce' if width==320 else 'no-preference') as ctx:
            page=ctx.new_page()
            # Explicit established late-age fixture; Age III is NOT claimed
            # earned. Prior Two Sum/Parentheses/Stock are fixture records only.
            # Binary Search and Contains Duplicate must BOTH pass the real
            # judge; no seeded reward, mastery or Valid Anagram unlock.
            page.add_init_script("""if(!localStorage.getItem('codeopolis-save')){
              localStorage.setItem('codeopolis-save',JSON.stringify({eraLevel:3,ageProgression:{level:3},
                solved:['two-sum','valid-parens','max-profit'],quality:{onboardingDone:true}}));}""")
            page.goto(args.url,wait_until='domcontentloaded')
            shell=page.locator('#codeopolisIonicShell');expect(shell).to_be_visible(timeout=30000)
            expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            page.wait_for_function('()=>!!Codeopolis.game?.world&&!!Codeopolis.ConceptResources')
            code=page.locator('#challengeTab');editor=code.locator('#editor')
            playlist=page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
            def touch(button,selector,key=None):
                button.scroll_into_view_if_needed()
                hit=button.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""selector=>{window.__anagramTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.(selector);
                    window.__anagramTouch={trusted:e.isTrusted,key:b?.dataset.anagramChoice||b?.textContent.trim(),before:state.money};},{once:true,capture:true});
                  document.addEventListener('click',()=>{window.__anagramTouch.after=state.money},{once:true})}""",selector)
                page.touchscreen.tap(hit['x'],hit['y'])
                proof=page.evaluate('()=>window.__anagramTouch')
                assert proof and proof['trusted'] and (key is None or proof['key']==key) and proof['before']==proof['after'],proof
            def go_learn():
                tab=shell.locator('ion-tab-button[data-tab="learning"]');expect(tab).to_be_visible()
                hit=tab.evaluate("""e=>{const icon=e.querySelector('ion-icon'),r=(icon||e).getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,p=document.elementFromPoint(x,y);
                  return {x,y,owned:e===p||e.contains(p)}}""")
                assert hit['owned'],hit;page.touchscreen.tap(hit['x'],hit['y'])
                expect(shell).to_have_attribute('data-view','learning')
                playlist.get_by_role('combobox').select_option(label='Foundations Mix')
            def eligibility():
                return page.evaluate("""()=>{const ids=['binary-search','contains-duplicate','valid-anagram'];
                  return {age:state.eraLevel,solved:[...state.solved],rewards:state.codingRewards?.solves||0,
                    gates:ids.map(id=>{const q=CHALLENGES.find(c=>c.id===id),g=challengeUnlockRequirements(q);
                      return {id,index:CHALLENGES.indexOf(q),eligible:unlocked(q),age:g.age,previous:g.previous?.id||null,
                        legacy:g.legacy?{age:g.legacy.age,previous:g.legacy.previous?.id||null}:null}})};}""")
            initial=eligibility()
            assert initial['age']==3 and set(initial['solved'])=={'two-sum','valid-parens','max-profit'},initial
            assert [(g['id'],g['eligible'],g['previous']) for g in initial['gates']]==[
              ('binary-search',True,'max-profit'),('contains-duplicate',False,'binary-search'),('valid-anagram',False,'contains-duplicate')],initial
            assert initial['gates'][1]['legacy']=={'age':3,'previous':'coin-change'},initial
            print(f'{width}x{height}: established age/prior chain fixture; canonical gate state before real prerequisites:',initial,flush=True)
            def earn(title,id,source,unlocks):
                go_learn()
                eligible=playlist.get_by_role('button',name=title,exact=True);expect(eligible).to_be_enabled()
                expect(playlist.get_by_role('button',name='Valid Anagram',exact=True)).to_have_count(0)
                if id=='binary-search':expect(playlist.get_by_role('button',name='Contains Duplicate',exact=True)).to_have_count(0)
                touch(eligible,'#learningPlaylistChoices button',title)
                expect(shell).to_have_attribute('data-view','challenge')
                expect(code.get_by_role('heading',name=title,exact=True)).to_be_visible()
                prior=eligibility();assert id not in prior['solved'],prior
                editor.fill(source);editor.blur()
                submit=code.get_by_role('button',name='Submit mission',exact=True);expect(submit).to_be_enabled(timeout=60000)
                submit.tap()
                expect(code.locator('#feedback')).to_contain_text('✅ Mission cleared',timeout=45000)
                earned=eligibility()
                assert set(earned['solved'])==set(prior['solved'])|{id} and earned['rewards']==prior['rewards']+1,earned
                assert next(g for g in earned['gates'] if g['id']==unlocks)['eligible'],earned
                assert page.evaluate("""id=>state.history.some(e=>e.id===id&&e.passed&&e.stage==='all'&&!e.assemblyAssisted)""",id),earned
                if id=='binary-search':assert not next(g for g in earned['gates'] if g['id']=='valid-anagram')['eligible'],earned
                print(f'{width}x{height}: actual judged {title} prerequisite unlocked {unlocks}:',earned,flush=True)
                discovery=page.locator('#discoveryOverlay')
                for _ in range(8):
                    if not discovery.evaluate("e=>e.classList.contains('show')"):break
                    discovery.locator('button.btn.primary').tap(timeout=10000)
                reward=page.locator('#rewardOverlay.show');expect(reward).to_be_visible(timeout=25000)
                reward.get_by_role('button',name='Close',exact=True).tap(timeout=10000)
            earn('Binary Search','binary-search','def search(nums, target):\n    lo, hi = 0, len(nums)-1\n    while lo <= hi:\n        mid = (lo+hi)//2\n        if nums[mid] == target: return mid\n        if nums[mid] < target: lo = mid+1\n        else: hi = mid-1\n    return -1','contains-duplicate')
            earn('Contains Duplicate','contains-duplicate','def contains_duplicate(nums):\n    seen = set()\n    for n in nums:\n        if n in seen:\n            return True\n        seen.add(n)\n    return False','valid-anagram')
            go_learn();eligible=playlist.get_by_role('button',name='Valid Anagram',exact=True);expect(eligible).to_be_enabled()
            touch(eligible,'#learningPlaylistChoices button','Valid Anagram')
            expect(shell).to_have_attribute('data-view','challenge')
            expect(code.get_by_role('heading',name='Valid Anagram',exact=True)).to_be_visible()
            draft='def is_anagram(s, t):\n    # Keep my own unfinished approach\n    pass'
            editor.fill(draft);editor.blur()
            entry=code.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]');board=page.locator('[data-phone-practice]')
            def boundary():
                return page.evaluate("""()=>{const C=Codeopolis,s=C.game.state,w=C.game.world,m=CodeopolisPhonePractice,e=m.get('valid-anagram');return {
                  current:s.current,age:s.eraLevel,solved:s.solved,xp:s.xp,attempts:s.attempts,history:s.history,mastery:s.mastery,conceptMastery:s.conceptMastery,
                  independent:s.skillGraphEvidence,transfer:s.transferGeneralization,resources:C.ConceptResources.balances(s),resourceHistory:s.learningResources?.history,
                  rewards:s.codingRewards,daily:s.daily,hints:s.hints,owned:s.buildings,plots:w.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt]),
                  origin:s.worldOriginMissions?.active,town:s.townCenterAdvancement?.practiceId,
                  board:m.load(localStorage,e,'mission'),library:m.load(localStorage,e,'library'),
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')};}""")
            baseline=boundary()
            code.get_by_role('button',name='Practice library',exact=True).tap()
            expect(board.get_by_role('heading',name='Valid Anagram',exact=True)).to_be_visible()
            expect(board.get_by_role('group',name='Practice challenges')).to_be_visible()
            board.locator('[data-pp-tile="count-t"]').tap();board.get_by_role('button',name='Add to end',exact=True).tap()
            board.get_by_role('button',name='Back to Code',exact=True).tap();expect(editor).to_have_value(draft)
            before=boundary();assert before['library']['order']==['count-t'] and before['board']['order']==[]
            assert {k:v for k,v in before.items() if k!='library'}=={k:v for k,v in baseline.items() if k!='library'}
            entry.tap();expect(panel.get_by_role('heading',name='Valid Anagram',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0);expect(panel).to_contain_text('same set of letters')
            panel.get_by_role('button',name='Write Python',exact=True).tap();expect(editor).to_have_value(draft)
            assert boundary()==before and not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'valid-anagram')")
            entry.tap();panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Valid Anagram',exact=True)).to_be_visible()
            board.locator('[data-pp-tile="length"]').tap();board.get_by_role('button',name='Add to end',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece','length')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(draft)
            partial=boundary();assert partial['board']['order']==['length']
            assert {k:v for k,v in partial.items() if k!='board'}=={k:v for k,v in before.items() if k!='board'}
            entry.tap();panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="signed-frequencies"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Every individual count must finish at zero')
            launch=panel.get_by_role('button',name='Practice signed frequency operations',exact=True);expect(launch).to_have_attribute('data-pp-id','anagram');launch.tap()
            choices=panel.locator('[data-anagram-choice]');trace=panel.locator('[data-anagram-trace]')
            steps=[
              ('equal-length','wrong: equal-length reorderings rejected','unequal-length','len(s) = 1; len(t) = 2'),
              ('set-init','wrong: membership only','empty-dict','counts = {} (dict)'),
              ('overwrite-s','wrong: {"a":1, "b":1}','increment-s','counts = {"a":2, "b":1}'),
              ('unsafe-t','wrong: unseen c can raise KeyError','decrement-t','counts = {"a":1, "b":-1}'),
              ('zero-total','wrong: returns True for aab/abb','zero-balances','returns False for {"a":1, "b":-1}'),
            ]
            for i,(wrong,negative,correct,positive) in enumerate(steps):
                expect(choices).to_have_count(0);panel.get_by_role('button',name='Show choices',exact=True).tap()
                touch(panel.locator(f'[data-anagram-choice="{wrong}"]'),'[data-anagram-choice]',wrong)
                expect(trace).to_contain_text(negative)
                if wrong=='zero-total':
                    page.reload(wait_until='domcontentloaded');expect(shell).to_be_visible(timeout=30000)
                    expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
                    PHONE.show_challenge(page);expect(trace).to_contain_text(negative,timeout=15000)
                    expect(panel.get_by_role('status')).to_contain_text('Each character must balance independently')
                panel.get_by_role('button',name='Try this step again',exact=True).tap()
                touch(panel.locator(f'[data-anagram-choice="{correct}"]'),'[data-anagram-choice]',correct)
                expect(trace).to_contain_text(positive)
                if i<len(steps)-1:panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(panel.get_by_role('status')).to_contain_text('O(len(s) + len(t)) time and O(k) extra space')
            assert boundary()==partial,'Optional frequency operations changed typed/Assemble/library drafts, learning evidence, progress or reward ledger'
            if args.out:page.screenshot(path=str(args.out/f'valid-anagram-{width}-trace.png'))
            panel.get_by_role('button',name='Assemble',exact=True).tap();expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece','length')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap();expect(editor).to_have_value(draft)
            assert boundary()==partial and page.evaluate("()=>!state.solved.includes('valid-anagram')")
            print(f'{width}x{height}: established Age III fixture (not earned age), actual judges earned Binary Search and Contains Duplicate prerequisites, genuine eligible Valid Anagram and trusted signed-frequency correction/reload; all drafts, skill and reward ledger unchanged: OK',flush=True)


def verify_minimum_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'find-min-rotated', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def find_min(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Find Minimum in Rotated Sorted Array',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'find-min-rotated')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Find Minimum in Rotated Sorted Array',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="minimum-boundary"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('midpoint can itself be the minimum')
            launch=panel.get_by_role('button',name='Practice minimum-boundary binary search operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','minimum')
            launch.tap()
            expect(panel.get_by_text('Start with inclusive valid index bounds',exact=True)).to_be_visible()
            choices=panel.locator('[data-minimum-choice]')
            trace=panel.locator('[data-minimum-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-minimum-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__minimumChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-minimum-choice]');
                    window.__minimumChoiceTouch={trusted:e.isTrusted,key:b?.dataset.minimumChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__minimumChoiceTouch')=={'trusted':True,'key':key}
            steps=[
              ('past-end','wrong: right = 5, outside the array','last-index','left = 0; right = 4'),
              ('inclusive-loop','wrong: repeats the singleton','distinct-bounds','left == right; stop'),
              ('round-up','wrong: mid = right = 4','floor-mid','mid = 3'),
              ('left-edge','wrong: can discard the minimum in a sorted array','right-edge','left = 4; right = 6'),
              ('discard-mid','wrong: right = 1; loses minimum 1','keep-mid','right = 2; index 2 retained'),
              ('return-index','wrong: returns 2','return-value','returns 1'),
            ]
            for pos,(wrong,negative,correct,positive) in enumerate(steps):
                expect(choices).to_have_count(0);reveal.tap();choose(wrong)
                expect(trace).to_contain_text(negative)
                if wrong=='discard-mid':
                    page.reload(wait_until='domcontentloaded')
                    page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
                    PHONE.show_challenge(page)
                    expect(trace).to_contain_text(negative)
                    expect(panel.get_by_role('status')).to_contain_text('excludes it')
                panel.get_by_role('button',name='Try this step again',exact=True).tap()
                choose(correct);expect(trace).to_contain_text(positive)
                if pos<len(steps)-1:panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(panel.get_by_role('status')).to_contain_text('O(log n) time and O(1) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'find-min-rotated-{width}-trace.png'))
            assert progress(page)==before,'Find Minimum in Rotated Sorted Array operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Find Minimum in Rotated Sorted Array operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Find Minimum in Rotated Sorted Array six optional minimum-boundary operations, trusted strict guard, midpoint retention and value return correction and reload, both draft modes and no rewards: OK',flush=True)



def histogram_diagram(panel,phase,heights,stack=None,right=None,start=None,height=None,top=None,best=None,popped=None,rectangle=None,returned=None,sentinel=None,top_only=False):
    figure=panel.locator(f'[data-histogram-figure="{phase}"]')
    expect(figure).to_be_visible();figure.scroll_into_view_if_needed()
    rendered=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),s=document.querySelector('#challengeTab'),sr=s.getBoundingClientRect();
      const bars=[...f.querySelectorAll('[data-histogram-index]')],items=[...f.querySelectorAll('[data-histogram-stack-pair]')];
      const fit=n=>{const b=n.getBoundingClientRect();return b.width>=20&&b.height>16&&n.scrollWidth<=n.clientWidth+1&&b.left>=r.left-1&&b.right<=r.right+1};
      const read=k=>{const n=f.querySelector('[data-histogram-'+k+']');return n?JSON.parse(n.getAttribute('data-histogram-'+k)):null};
      return {indices:bars.map(b=>Number(b.dataset.histogramIndex)),heights:bars.map(b=>b.dataset.histogramValue==='unknown'?null:Number(b.dataset.histogramValue)),
        heightsPx:bars.map(b=>b.querySelector('.pp-histogram-column').getBoundingClientRect().height),
        sentinel:bars.filter(b=>Object.hasOwn(b.dataset,'histogramSentinel')).map(b=>Number(b.dataset.histogramIndex)),
        current:bars.filter(b=>Object.hasOwn(b.dataset,'histogramRight')).map(b=>Number(b.dataset.histogramIndex)),
        starts:bars.filter(b=>Object.hasOwn(b.dataset,'histogramStart')).map(b=>Number(b.dataset.histogramIndex)),
        filled:bars.filter(b=>Object.hasOwn(b.dataset,'histogramInRectangle')).map(b=>({index:Number(b.dataset.histogramIndex),height:b.querySelector('.pp-histogram-finalized').getBoundingClientRect().height})),
        stack:read('stack'),items:items.map(n=>JSON.parse(n.dataset.histogramStackPair)),stackTop:items.at(-1)?.textContent||null,
        right:read('var-right'),start:read('var-start'),height:read('var-height'),top:read('var-top'),best:read('var-best'),popped:read('popped'),rectangle:read('rectangle'),returned:read('returned'),
        fit:bars.every(fit)&&items.every(fit)&&r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
        overflow:s.scrollWidth>s.clientWidth+1||f.scrollWidth>f.clientWidth+1,interactive:!!f.querySelector('button,input,select,a'),text:f.textContent};}""")
    assert rendered['indices']==list(range(len(heights))) and rendered['heights']==heights,rendered
    assert rendered['sentinel']==([] if sentinel is None else [sentinel]),rendered
    assert rendered['current']==([] if right is None else [right]) and rendered['starts']==([] if start is None else [start]),rendered
    assert (rendered['stack'],rendered['right'],rendered['start'],rendered['height'],rendered['top'],rendered['best'],rendered['popped'],rendered['rectangle'],rendered['returned'])==(stack,right,start,height,top,best,popped,rectangle,returned),rendered
    assert rendered['items']==(stack or []) and rendered['fit'] and not rendered['overflow'] and not rendered['interactive'],rendered
    for v,px in zip(heights,rendered['heightsPx']):assert abs(px-(24 if v is None else max(2,8*v+1)))<=2,rendered
    if stack:assert rendered['stackTop']==f'({stack[-1][0]}, {stack[-1][1]}) ↑ top',rendered
    if top_only:assert 'shown top pair only' in rendered['text'],rendered
    if any(v is None for v in heights):assert 'not supplied' in rendered['text'],rendered
    if rectangle:
        assert [b['index'] for b in rendered['filled']]==list(range(rectangle['start'],rectangle['end'])),rendered
        assert all(abs(b['height']-rectangle['height']*8)<=1 for b in rendered['filled']),rendered
        assert 'Right 4 is excluded' in rendered['text']
    else:assert not rendered['filled']
    if phase=='before':
        assert 'Correct operation' not in rendered['text']
        expect(panel.locator('[data-histogram-figure="after"]')).to_have_count(0)


def verify_histogram_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'largest-rectangle', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def largest_rectangle_area(heights):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Largest Rectangle in Histogram',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'largest-rectangle')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Largest Rectangle in Histogram',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),due:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).map(k=>[k,localStorage.getItem(k)]))})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="monotonic-start-stack"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('inherits the leftmost popped start')
            launch=panel.get_by_role('button',name='Practice monotonic histogram stack operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','histogram')
            launch.tap()
            expect(panel.get_by_text('Create an empty stack and a zero best area',exact=True)).to_be_visible()
            choices=panel.locator('[data-histogram-choice]')
            trace=panel.locator('[data-histogram-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-histogram-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__histogramChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-histogram-choice]');
                    window.__histogramChoiceTouch={trusted:e.isTrusted,key:b?.dataset.histogramChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__histogramChoiceTouch')=={'trusted':True,'key':key}
            histogram_diagram(panel,'before',[])
            expect(choices).to_have_count(0); reveal.tap(); choose('dict-stack')
            histogram_diagram(panel,'after',[],stack=[],best=0)
            expect(trace).to_contain_text('wrong: dictionary has no append')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('empty-stack-best');expect(trace).to_contain_text('stack = []; best = 0')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[2,4,4])
            expect(choices).to_have_count(0); reveal.tap(); choose('no-sentinel')
            histogram_diagram(panel,'after',[2,4,4,0],sentinel=3)
            expect(trace).to_contain_text('wrong: final tall rectangles remain open')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('sentinel-copy');expect(trace).to_contain_text('scan (0,2),(1,4),(2,4),(3,0); input unchanged')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[1,None,3],stack=[[0,1]],right=2,height=3)
            expect(choices).to_have_count(0); reveal.tap(); choose('start-zero')
            histogram_diagram(panel,'after',[1,None,3],stack=[[0,1]],right=2,height=3,start=2)
            expect(trace).to_contain_text('wrong: start = 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('start-right');expect(trace).to_contain_text('start = 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[1,None,5,6,2],stack=[[0,1],[2,5],[3,6]],right=4,height=2)
            expect(choices).to_have_count(0); reveal.tap(); choose('pop-once')
            histogram_diagram(panel,'after',[1,None,5,6,2],stack=[[0,1]],right=4,height=2,popped=[[3,6],[2,5]])
            expect(trace).to_contain_text('wrong: height 5 remains open')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('pop-taller');expect(trace).to_contain_text('pop 6, then 5; stop at height 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[None,None,None,6,2],stack=[[3,6]],right=4,height=2,start=4,top_only=True)
            expect(choices).to_have_count(0); reveal.tap(); choose('discard-start')
            expect(trace).to_contain_text('wrong: start stays 4')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: start stays 4')
            expect(panel.get_by_role('status')).to_contain_text('can miss the answer')
            histogram_diagram(panel,'after',[None,None,None,6,2],stack=[],right=4,height=2,start=3,top=6,top_only=True)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('inherit-start');expect(trace).to_contain_text('start = 3; top = 6')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[None,None,5,6,2],right=4,height=2,start=2,top=5,best=6)
            expect(choices).to_have_count(0); reveal.tap(); choose('inclusive-width')
            rectangle={'start':2,'end':4,'height':5,'width':2,'area':10}
            histogram_diagram(panel,'after',[None,None,5,6,2],right=4,height=2,start=2,top=5,best=10,rectangle=rectangle)
            expect(trace).to_contain_text('wrong: area 15')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(panel.locator('[data-histogram-figure="after"]')).to_have_count(0)
            choose('exclusive-width');expect(trace).to_contain_text('best = max(6, 5*2) = 10')
            histogram_diagram(panel,'after',[None,None,5,6,2],right=4,height=2,start=2,top=5,best=10,rectangle=rectangle)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[2,1,2],stack=[],right=1,height=1,start=0)
            expect(choices).to_have_count(0); reveal.tap(); choose('push-right')
            histogram_diagram(panel,'after',[2,1,2],stack=[[0,1]],right=1,height=1,start=0)
            expect(trace).to_contain_text('wrong: pair (1,1) loses index 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('push-pair');expect(trace).to_contain_text('stack = [(0,1)]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            histogram_diagram(panel,'before',[2,1,5,6,2,3],best=10)
            expect(choices).to_have_count(0); reveal.tap(); choose('return-top-height')
            histogram_diagram(panel,'after',[2,1,5,6,2,3],best=10,returned=10)
            expect(trace).to_contain_text('wrong: last popped height, not area')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-best');expect(trace).to_contain_text('returns 10; empty returns 0')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(n) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'largest-rectangle-{width}-trace.png'))
            assert progress(page)==before,'Largest Rectangle in Histogram operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Largest Rectangle in Histogram operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Largest Rectangle in Histogram eight optional monotonic stack operations, trusted sentinel, repeated pops, inherited start and exclusive-width correction and reload, both draft modes and no rewards: OK',flush=True)



def verify_last_stone_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'last-stone', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def last_stone_weight(stones):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Last Stone Weight',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'last-stone')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Last Stone Weight',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            # This preexisting same-mission UI fixture selects Last Stone,
            # not an earned unlock. Only actual native wrong choices create
            # the two recall records; no synthetic record or reward.
            recall_keys=['codeopolis.missedOperation.v1.lastStone-negate','codeopolis.missedOperation.v1.lastStone-heapify']
            def recall_bytes():
                return page.evaluate('ks=>ks.map(k=>localStorage.getItem(k))',recall_keys)
            assert recall_bytes()==[None,None]
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="max-heap-smash"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('put back the negative')
            launch=panel.get_by_role('button',name='Practice heap smash operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','lastStone')
            launch.tap()
            expect(panel.get_by_text('Import the standard heap module',exact=True)).to_be_visible()
            choices=panel.locator('[data-last-stone-choice]')
            trace=panel.locator('[data-last-stone-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-last-stone-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__lastStoneChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-last-stone-choice]');
                    window.__lastStoneChoiceTouch={trusted:e.isTrusted,key:b?.dataset.lastStoneChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__lastStoneChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('import-deque')
            expect(trace).to_contain_text('wrong: heapq undefined')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('import-heapq');expect(trace).to_contain_text('heapq.heapify/heappop/heappush available')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('positive-copy')
            expect(trace).to_contain_text('wrong: keys [9,7,6] favor 6')
            first_raw=recall_bytes()[0]
            first_source=json.loads(first_raw)
            assert first_source['sourceAnswer']=='positive-copy' and first_source['first'] is None and first_source['latest'] is None
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('negative-copy');expect(trace).to_contain_text('heap = [-9,-7,-6]; stones unchanged')
            assert recall_bytes()==[first_raw,None]
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('assign-heapify')
            expect(trace).to_contain_text('wrong: heap = None')
            second_raw=recall_bytes()[1]
            second_source=json.loads(second_raw)
            assert second_source['sourceAnswer']=='assign-heapify' and second_source['first'] is None and second_source['latest'] is None
            assert first_source['sourceAt']<second_source['sourceAt'] and recall_bytes()==[first_raw,second_raw]
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: heap = None')
            expect(panel.get_by_role('status')).to_contain_text('returns None')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('heapify-copy');expect(trace).to_contain_text('heap[0] = -8')
            assert recall_bytes()==[first_raw,second_raw],'Immediate correction and reload retained both distinct first misses'
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('any-stone')
            expect(trace).to_contain_text('wrong: attempts two pops from one stone')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('two-stones');expect(trace).to_contain_text('0 or 1 stops; 2 or more continues')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('raw-pop')
            expect(trace).to_contain_text('wrong: heavier = -9, lighter = -7')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('decode-pop');expect(trace).to_contain_text('heavier = 9; lighter = 7; heap = [-6]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('positive-difference')
            expect(trace).to_contain_text('wrong: inserts +2 instead of -2')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('reinsert-negative');expect(trace).to_contain_text('heap keys [-6,-2]; next pair 6 and 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-raw')
            expect(trace).to_contain_text('wrong: returns -4')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-remainder');expect(trace).to_contain_text('returns 4 or 0')
            expect(panel.get_by_role('status')).to_contain_text('O(n log n) time and O(n) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'last-stone-{width}-trace.png'))
            assert progress(page)==before,'Last Stone Weight operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Last Stone Weight operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Last Stone Weight seven optional heap smash operations, trusted heapify-return, sign, two-pop guard and cancellation correction and reload, both draft modes and no rewards: OK',flush=True)
            # The recorded earlier miss is the first due item even when two
            # different operations from the same concrete drill are ready.
            shell=page.locator('#codeopolisIonicShell')
            progress_card=page.locator('#missedOperationProgress')
            action=progress_card.get_by_role('button',name='Recall next operation',exact=True)
            def touch(b):
                expect(b).to_be_visible(timeout=10000);expect(b).to_be_enabled()
                b.scroll_into_view_if_needed()
                hit=b.evaluate('''b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
                  owned:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}''')
                assert min(hit['w'],hit['h'])>=44 and hit['owned'],(width,b.inner_text(),hit)
                page.touchscreen.tap(hit['x'],hit['y'])
            def progress_tab():
                expect(shell).to_be_visible(timeout=20000)
                expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
                if shell.get_attribute('data-view')!='stats':
                    tab=shell.locator('ion-tab-button[data-tab="stats"]');expect(tab).to_be_visible()
                    point=tab.evaluate('''b=>{const icon=b.querySelector('ion-icon'),r=(icon||b).getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,owned:b.contains(document.elementFromPoint(x,y))}}''')
                    assert point['owned'],point
                    page.touchscreen.tap(point['x'],point['y'])
                expect(shell).to_have_attribute('data-view','stats')
                expect(progress_card).to_be_visible(timeout=25000)
            def cold():
                page.reload(wait_until='domcontentloaded')
                expect(shell).to_be_visible(timeout=20000)
                expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            def exact_ordinary():
                page.wait_for_function('()=>!!Codeopolis.ConceptResources?.balances&&!!Codeopolis.CodingRewardPipeline&&!!Codeopolis.KnowledgeRetention',timeout=30000)
                return page.evaluate('''()=>({current:state.current,xp:state.xp,money:state.money,research:state.research,solved:state.solved,
                  history:state.history,mastery:state.mastery,attempts:state.attempts,approach:state.approachPractice,
                  assembly:state.assemblyEditorSources||null,resources:Codeopolis.ConceptResources.balances(state),
                  reward:state.codingRewards||null,retention:state.knowledgeRetention||null,
                  other:Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')&&!k.startsWith('codeopolis.missedOperation.v1.lastStone-')).sort().map(k=>[k,localStorage.getItem(k)]),
                  transfer:['codeopolis.unaidedPython.v1','codeopolis.dispatchTransfer.v1','codeopolis.heldOutPython.v1','codeopolis.heldOutPython.twoSum.v1','codeopolis.heldOutPython.binarySearch.v1'].map(k=>localStorage.getItem(k))})''')
            exact_before=exact_ordinary()
            assert exact_before['other']==[] and exact_before['current']=='last-stone'
            due=first_source['sourceAt']+86400000
            second_due=second_source['sourceAt']+86400000
            page.clock.set_fixed_time((due-1000)/1000)
            cold();progress_tab()
            expect(progress_card).to_contain_text('No operations due yet')
            expect(action).not_to_be_visible()
            expect(progress_card).not_to_contain_text('Recover original max-heap weights')
            assert recall_bytes()==[first_raw,second_raw] and exact_ordinary()==exact_before
            page.clock.set_fixed_time(due/1000)
            cold();progress_tab()
            expect(progress_card).to_contain_text('1 operation due')
            expect(action).to_have_attribute('data-operation-id','lastStone-negate')
            assert page.evaluate('()=>Date.now()')==due
            page.clock.set_fixed_time(second_due/1000)
            cold();progress_tab()
            expect(progress_card).to_contain_text('2 operations due')
            expect(action).to_have_attribute('data-operation-id','lastStone-negate')
            expect(progress_card).to_contain_text('Recover original max-heap weights')
            page.evaluate('''()=>{window.__heapRecallTouch=null;document.addEventListener('click',e=>{
              const b=e.target.closest('[data-missed-progress-open]');if(b)window.__heapRecallTouch={trusted:e.isTrusted,id:b.dataset.operationId};
            },{once:true,capture:true})}''')
            touch(action)
            expect(shell).to_have_attribute('data-view','challenge')
            assert page.evaluate('()=>window.__heapRecallTouch')=={'trusted':True,'id':'lastStone-negate'}
            new_source=panel.locator('[data-missed-source]')
            expect(new_source).to_contain_text('stones = [3, 11, 8]')
            expect(new_source).to_contain_text('heapq.heappop(keys)')
            expect(panel.locator('[data-missed-choice]')).to_have_count(0)
            assert recall_bytes()==[first_raw,second_raw] and exact_ordinary()==exact_before
            touch(panel.get_by_role('button',name='Show choices',exact=True))
            touch(panel.locator('[data-missed-choice="three-eight-three"]'))
            expect(panel.get_by_role('status')).to_contain_text('ascending original weight order')
            expect(panel.locator('[data-missed-result]')).to_contain_text('First delayed answer: Not yet correct')
            failed_raw=recall_bytes()[0];failed=json.loads(failed_raw)
            assert failed['first']==failed['latest']=={'at':second_due,'answer':'three-eight-three'}
            assert recall_bytes()==[failed_raw,second_raw] and exact_ordinary()==exact_before
            cold();PHONE.show_challenge(page)
            expect(panel.locator('[data-missed-result]')).to_contain_text('First delayed answer: Not yet correct')
            touch(panel.get_by_role('button',name='Try again for practice',exact=True))
            expect(panel.locator('[data-missed-choice]')).to_have_count(0)
            touch(panel.get_by_role('button',name='Show choices',exact=True))
            touch(panel.locator('[data-missed-choice="eleven-eight-three"]'))
            expect(panel.locator('[data-missed-result]')).to_contain_text('Latest: Correct')
            final_raw=recall_bytes()[0];final=json.loads(final_raw)
            assert final['first']==failed['first'] and final['latest']=={'at':second_due,'answer':'eleven-eight-three'}
            assert final['sourceAt']==first_source['sourceAt'] and recall_bytes()==[final_raw,second_raw]
            cold();PHONE.show_challenge(page)
            expect(panel.locator('[data-missed-result]')).to_contain_text('Latest: Correct')
            if args.out:page.screenshot(path=str(args.out/f'last-stone-delayed-recall-{width}.png'))
            touch(panel.get_by_role('button',name='Write Python',exact=True));expect(editor).to_have_value(draft)
            touch(page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True))
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            touch(board.get_by_role('button',name='Keep typed draft',exact=True));expect(editor).to_have_value(draft)
            progress_tab()
            expect(progress_card).to_contain_text('1 operation due')
            expect(action).to_have_attribute('data-operation-id','lastStone-heapify')
            expect(progress_card).to_contain_text('Heapify mutates but returns None')
            assert recall_bytes()==[final_raw,second_raw] and exact_ordinary()==exact_before
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: actual Last Stone source choices, 24h exact oldest-first Progress, second operation still due, first wrong and cold correct retry, exact same job/drafts/ordinary ledger: OK',flush=True)



def verify_middle_list_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'middle-list', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def middle_node(head):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Middle of the Linked List',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'middle-list')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Middle of the Linked List',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),due:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).map(k=>[k,localStorage.getItem(k)]))})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="fast-slow"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('index floor(length/2)')
            launch=panel.get_by_role('button',name='Practice fast and slow pointer operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','middleList')
            launch.tap()
            expect(panel.get_by_text('Start both references at the same head',exact=True)).to_be_visible()
            choices=panel.locator('[data-middle-list-choice]')
            trace=panel.locator('[data-middle-list-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            after=panel.locator('[data-merge-list-figure="after"]')
            def diagram(phase,refs,links,values=None,example=None):
                figure=panel.locator(f'[data-merge-list-figure="{phase}"]'+(f'[data-list-example="{example}"]' if example else ':not([data-list-example])'))
                expect(figure).to_be_visible()
                figure.scroll_into_view_if_needed()
                info=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),s=document.querySelector('#challengeTab'),sr=s.getBoundingClientRect();
                  const check=n=>{const b=n.getBoundingClientRect();return b.width>25&&b.height>16&&n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1&&b.left>=r.left&&b.right<=r.right;};
                  const ns=[...f.querySelectorAll('[data-merge-list-node]')],ps=[...f.querySelectorAll('[data-merge-list-ref]')];
                  return {links:Object.fromEntries(ns.map(n=>[n.dataset.mergeListNode,n.dataset.mergeListNext])),values:Object.fromEntries(ns.map(n=>[n.dataset.mergeListNode,n.dataset.mergeListValue])),
                    refs:Object.fromEntries(ps.map(n=>[n.dataset.mergeListRef,n.dataset.mergeListTarget])),unique:new Set(ns.map(n=>n.dataset.mergeListNode)).size===ns.length,
                    fit:ns.every(check)&&ps.every(check)&&r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
                    overflow:s.scrollWidth>s.clientWidth+1||f.scrollWidth>f.clientWidth+1,controls:!!f.querySelector('button,input,select,a'),text:f.textContent};}""")
                assert info['refs']==refs and info['links']==links and info['unique'] and info['fit'] and not info['overflow'] and not info['controls'],info
                if values is not None:assert info['values']==values,info
                if phase=='before':
                    assert 'Correct operation' not in info['text'],info
                    expect(after).to_have_count(0)
                return info
            def choose(key):
                b=panel.locator(f'[data-middle-list-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__middleListChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-middle-list-choice]');
                    window.__middleListChoiceTouch={trusted:e.isTrusted,key:b?.dataset.middleListChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__middleListChoiceTouch')=={'trusted':True,'key':key}
            links={'A':'B','B':'C','C':'D','D':'None'}
            values={'A':'0','B':'4','C':'0','D':'2'}
            diagram('before',{'head':'A'},links,values)
            expect(choices).to_have_count(0); reveal.tap(); choose('both-next')
            expect(trace).to_contain_text('wrong: starts at B instead of A')
            diagram('after',{'head':'A','slow':'A','fast':'A'},links,values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('both-head');expect(trace).to_contain_text('slow → A; fast → A')
            diagram('after',{'head':'A','slow':'A','fast':'A'},links,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',{'slow':'None','fast':'None'},{},{},example='Empty chain')
            diagram('before',{'slow':'A','fast':'A'},{'A':'None'},{'A':'0'},example='One node')
            expect(choices).to_have_count(0); reveal.tap(); choose('unsafe-order')
            expect(trace).to_contain_text('wrong: reads None.next')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: reads None.next')
            expect(panel.get_by_role('status')).to_contain_text('raises AttributeError')
            diagram('after',{'slow':'None','fast':'None'},{},{},example='Empty chain')
            diagram('after',{'slow':'A','fast':'A'},{'A':'None'},{'A':'0'},example='One node')
            expect(after).to_have_count(2)
            for fig in [after.nth(0),after.nth(1)]:expect(fig.locator('[data-merge-list-condition]')).to_have_attribute('data-merge-list-condition','false')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('safe-two-step');expect(trace).to_contain_text('empty or one node: loop skipped')
            expect(after).to_have_count(2)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',{'slow':'A','fast':'A'},links,values)
            expect(choices).to_have_count(0); reveal.tap(); choose('mutate-slow')
            expect(trace).to_contain_text('wrong: A.next bypasses B')
            diagram('after',{'slow':'B','fast':'A'},links,values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('slow-one');expect(trace).to_contain_text('slow → B; original links unchanged')
            diagram('after',{'slow':'B','fast':'A'},links,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',{'slow':'B','fast':'A'},links,values)
            expect(choices).to_have_count(0); reveal.tap(); choose('fast-from-slow')
            expect(trace).to_contain_text('wrong: fast → D, slow → B')
            diagram('after',{'slow':'B','fast':'C'},links,values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('fast-two');expect(trace).to_contain_text('next step slow → C, fast = None')
            diagram('after',{'slow':'B','fast':'C'},links,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-value')
            expect(trace).to_contain_text('wrong: returns integer 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-node');expect(trace).to_contain_text('empty returns None')
            diagram('after',{'slow':'C','fast':'None'},links,values)
            expect(after.locator('[data-merge-list-returned]')).to_have_attribute('data-merge-list-returned','C')
            expect(panel.get_by_role('status')).to_contain_text('one node returns that same node')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(1) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'middle-list-{width}-trace.png'))
            assert progress(page)==before,'Middle of the Linked List operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Middle of the Linked List operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Middle of the Linked List five optional fast/slow pointer operations, trusted unsafe guard, mutation and second-middle correction and reload, both draft modes and no rewards: OK',flush=True)



def verify_reverse_list_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'reverse-list', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def reverse_list(head):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Reverse Linked List',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'reverse-list')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Reverse Linked List',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),due:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).map(k=>[k,localStorage.getItem(k)]))})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="reverse-links"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Save the original next node')
            launch=panel.get_by_role('button',name='Practice linked list reversal operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','reverseList')
            launch.tap()
            expect(panel.get_by_text('Start with an empty reversed prefix',exact=True)).to_be_visible()
            choices=panel.locator('[data-reverse-list-choice]')
            trace=panel.locator('[data-reverse-list-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            after=panel.locator('[data-merge-list-figure="after"]')
            def diagram(phase,refs,links,values=None):
                figure=panel.locator(f'[data-merge-list-figure="{phase}"]')
                expect(figure).to_be_visible()
                figure.scroll_into_view_if_needed()
                info=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),s=document.querySelector('#challengeTab'),sr=s.getBoundingClientRect();
                  const check=n=>{const b=n.getBoundingClientRect();return b.width>25&&b.height>16&&n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1&&b.left>=r.left&&b.right<=r.right;};
                  const ns=[...f.querySelectorAll('[data-merge-list-node]')],ps=[...f.querySelectorAll('[data-merge-list-ref]')];
                  return {links:Object.fromEntries(ns.map(n=>[n.dataset.mergeListNode,n.dataset.mergeListNext])),values:Object.fromEntries(ns.map(n=>[n.dataset.mergeListNode,n.dataset.mergeListValue])),
                    refs:Object.fromEntries(ps.map(n=>[n.dataset.mergeListRef,n.dataset.mergeListTarget])),unique:new Set(ns.map(n=>n.dataset.mergeListNode)).size===ns.length,
                    fit:ns.every(check)&&ps.every(check)&&r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
                    overflow:s.scrollWidth>s.clientWidth+1||f.scrollWidth>f.clientWidth+1,controls:!!f.querySelector('button,input,select,a'),text:f.textContent};}""")
                assert info['refs']==refs and info['links']==links and info['unique'] and info['fit'] and not info['overflow'] and not info['controls'],info
                if values is not None:assert info['values']==values,info
                if phase=='before':
                    assert 'Correct operation' not in info['text'],info
                    expect(after).to_have_count(0)
                return info
            def choose(key):
                b=panel.locator(f'[data-reverse-list-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__reverseListChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-reverse-list-choice]');
                    window.__reverseListChoiceTouch={trusted:e.isTrusted,key:b?.dataset.reverseListChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__reverseListChoiceTouch')=={'trusted':True,'key':key}
            chain={'A':'B','B':'C','C':'None'}
            values={'A':'0','B':'2','C':'0'}
            diagram('before',{'head':'A'},chain,values)
            expect(choices).to_have_count(0); reveal.tap(); choose('prefix-head')
            expect(trace).to_contain_text('wrong: A.next would point to A')
            diagram('after',{'head':'A','previous':'None'},chain,values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('empty-prefix');expect(trace).to_contain_text('previous = None; head → A')
            diagram('after',{'head':'A','previous':'None'},chain,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('value-guard')
            expect(trace).to_contain_text('wrong: stops at A(0)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('node-guard');expect(trace).to_contain_text('loop enters for A(0)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',{'previous':'None','head':'A'},chain,values)
            expect(choices).to_have_count(0); reveal.tap(); choose('save-value')
            expect(trace).to_contain_text('wrong: saves integer 2')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: saves integer 2')
            expect(panel.get_by_role('status')).to_contain_text('not a node')
            diagram('after',{'previous':'None','head':'A','next_node':'B'},chain,values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('save-next');expect(trace).to_contain_text('next_node → B → C')
            diagram('after',{'previous':'None','head':'A','next_node':'B'},chain,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            refs={'previous':'A','head':'B','next_node':'C'}
            diagram('before',refs,{'A':'None','B':'C','C':'None'},values)
            expect(choices).to_have_count(0); reveal.tap(); choose('forward-link')
            expect(trace).to_contain_text('wrong: B.next still C')
            reversed_links={'A':'None','B':'A','C':'None'}
            diagram('after',refs,reversed_links,values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('reverse-link');expect(trace).to_contain_text('B → A → None; next_node → C')
            diagram('after',refs,reversed_links,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('prefix-suffix')
            expect(trace).to_contain_text('wrong: previous → unprocessed C')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('advance-prefix');expect(trace).to_contain_text('previous → B → A → None')
            diagram('after',{'previous':'B','head':'B','next_node':'C'},reversed_links,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('follow-edited-link')
            expect(trace).to_contain_text('wrong: head → A')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('advance-suffix');expect(trace).to_contain_text('head → C; previous → B → A → None')
            diagram('after',{'previous':'B','head':'C','next_node':'C'},reversed_links,values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-head')
            expect(trace).to_contain_text('wrong: returns None')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-prefix');expect(trace).to_contain_text('empty input returns None')
            diagram('after',{'head':'None','previous':'C'},{'A':'None','B':'A','C':'B'},values)
            expect(after.locator('[data-merge-list-returned]')).to_have_attribute('data-merge-list-returned','C')
            expect(panel.get_by_role('status')).to_contain_text('one node it returns that same node')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(1) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'reverse-list-{width}-trace.png'))
            assert progress(page)==before,'Reverse Linked List operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Reverse Linked List operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Reverse Linked List seven optional linked-list reversal operations, trusted prefix/None/saved-link/rewire/advance/return correction and reload, both draft modes and no rewards: OK',flush=True)



def verify_merge_lists_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'merge-two-lists', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def merge_two_lists(list1, list2):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Merge Two Sorted Lists',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'merge-two-lists')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Merge Two Sorted Lists',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),due:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).map(k=>[k,localStorage.getItem(k)]))})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="compare-current"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Advance only the list you took from')
            launch=panel.get_by_role('button',name='Practice linked list merge operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','mergeLists')
            launch.tap()
            expect(panel.get_by_text('Create one dummy node and share it with the tail',exact=True)).to_be_visible()
            choices=panel.locator('[data-merge-lists-choice]')
            trace=panel.locator('[data-merge-lists-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            after=panel.locator('[data-merge-list-figure="after"]')
            def diagram(phase,refs,links,values=None):
                figure=panel.locator(f'[data-merge-list-figure="{phase}"]')
                expect(figure).to_be_visible()
                figure.scroll_into_view_if_needed()
                info=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),s=document.querySelector('#challengeTab'),sr=s.getBoundingClientRect();
                  const check=n=>{const b=n.getBoundingClientRect();return b.width>25&&b.height>16&&n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1&&b.left>=r.left&&b.right<=r.right;};
                  const ns=[...f.querySelectorAll('[data-merge-list-node]')],ps=[...f.querySelectorAll('[data-merge-list-ref]')];
                  return {links:Object.fromEntries(ns.map(n=>[n.dataset.mergeListNode,n.dataset.mergeListNext])),values:Object.fromEntries(ns.map(n=>[n.dataset.mergeListNode,n.dataset.mergeListValue])),
                    refs:Object.fromEntries(ps.map(n=>[n.dataset.mergeListRef,n.dataset.mergeListTarget])),unique:new Set(ns.map(n=>n.dataset.mergeListNode)).size===ns.length,
                    fit:ns.every(check)&&ps.every(check)&&r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
                    overflow:s.scrollWidth>s.clientWidth+1||f.scrollWidth>f.clientWidth+1,controls:!!f.querySelector('button,input,select,a'),text:f.textContent};}""")
                assert info['refs']==refs and info['links']==links and info['unique'] and info['fit'] and not info['overflow'] and not info['controls'],info
                if values is not None:assert info['values']==values,info
                if phase=='before':
                    assert 'Correct operation' not in info['text'],info
                    expect(after).to_have_count(0)
                return info
            chain={'A':'C','C':'None','B':'D','D':'None'}
            left_values={'S':'sentinel','A':'1','C':'4','B':'1','D':'3'}
            diagram('before',{'list1':'A','list2':'B'},chain,{'A':'1','C':'4','B':'2','D':'3'})
            def choose(key):
                b=panel.locator(f'[data-merge-lists-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__mergeListsChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-merge-lists-choice]');
                    window.__mergeListsChoiceTouch={trusted:e.isTrusted,key:b?.dataset.mergeListsChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__mergeListsChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('two-sentinels')
            expect(trace).to_contain_text('wrong: two disconnected sentinel nodes')
            diagram('after',{'list1':'A','list2':'B','dummy':'S','tail':'S'},{'S':'None',**chain})
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('shared-sentinel');expect(trace).to_contain_text('dummy = tail → sentinel → None')
            diagram('after',{'list1':'A','list2':'B','dummy':'S','tail':'S'},{'S':'None',**chain})
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('either-head')
            expect(trace).to_contain_text('wrong: tries to read None.val')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: tries to read None.val')
            expect(panel.get_by_role('status')).to_contain_text('raises AttributeError')
            diagram('after',{'list1':'None','list2':'B'},{'B':'D','D':'None'})
            expect(after.locator('[data-merge-list-condition]')).to_have_attribute('data-merge-list-condition','false')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('both-heads');expect(trace).to_contain_text('loop stops; right chain remains intact')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',{'dummy':'S','tail':'S','list1':'A','list2':'B'},{'S':'None',**chain},left_values)
            expect(choices).to_have_count(0); reveal.tap(); choose('advance-before-link')
            expect(trace).to_contain_text('wrong: attaches C(4); loses A(1)')
            diagram('after',{'dummy':'S','tail':'S','list1':'C','list2':'B'},{'S':'A',**chain},left_values)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('take-left');expect(trace).to_contain_text('dummy.next → A; list1 → C; list2 → B')
            diagram('after',{'dummy':'S','tail':'S','list1':'C','list2':'B'},{'S':'A',**chain},left_values)
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'merge-linked-nodes-{width}-splice.png'))
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('advance-both')
            expect(trace).to_contain_text('wrong: C is skipped')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('take-right');expect(trace).to_contain_text('A.next → B; list1 → C; list2 → D')
            diagram('after',{'dummy':'S','tail':'A','list1':'C','list2':'D'},{'S':'A',**chain,'A':'B'},left_values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',{'dummy':'S','tail':'S','list1':'C','list2':'B'},{'S':'A',**chain},left_values)
            expect(choices).to_have_count(0); reveal.tap(); choose('tail-stays')
            expect(trace).to_contain_text('wrong: tail stays at dummy')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('advance-tail');expect(trace).to_contain_text('tail → A')
            diagram('after',{'dummy':'S','tail':'A','list1':'C','list2':'B'},{'S':'A',**chain},left_values)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('remaining-and')
            expect(trace).to_contain_text('wrong: tail.next = None')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('attach-chain');expect(trace).to_contain_text('B.next → D → E → None')
            diagram('after',{'tail':'B','list1':'None','list2':'D'},{'B':'D','D':'E','E':'None'})
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-dummy')
            expect(trace).to_contain_text('wrong: returns sentinel then real nodes')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-head');expect(trace).to_contain_text('empty inputs return None')
            expect(panel.get_by_role('status')).to_contain_text('O(n+m) time, O(1) extra space')
            diagram('after',{'dummy':'S','tail':'D','list1':'C','list2':'None'},{'S':'A','A':'B','B':'D','D':'C','C':'None'},left_values)
            expect(after.locator('[data-merge-list-returned]')).to_have_attribute('data-merge-list-returned','A')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'merge-two-lists-{width}-trace.png'))
            assert progress(page)==before,'Merge Two Sorted Lists operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Merge Two Sorted Lists operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Merge Two Sorted Lists seven optional linked-list merge operations, trusted sentinel/None/link/tail/remainder correction and reload, both draft modes and no rewards: OK',flush=True)



def verify_redundant_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'redundant-connection', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def find_redundant_connection(edges):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Redundant Connection',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'redundant-connection')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Redundant Connection',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="compare-representatives"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Different roots mean the road safely joins groups')
            launch=panel.get_by_role('button',name='Practice Union Find operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','redundant')
            launch.tap()
            expect(panel.get_by_text('Give every vertex its own parent and size one',exact=True)).to_be_visible()
            choices=panel.locator('[data-redundant-choice]')
            trace=panel.locator('[data-redundant-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-redundant-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__redundantChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-redundant-choice]');
                    window.__redundantChoiceTouch={trusted:e.isTrusted,key:b?.dataset.redundantChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__redundantChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('all-zero-parents')
            expect(trace).to_contain_text('wrong: all roots are 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('identity-parent');expect(trace).to_contain_text('parent = [0,1,2,3,4]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('find-definition')
            expect(trace).to_contain_text('node = 3 in the helper')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('reset-root')
            expect(trace).to_contain_text('wrong: 4 becomes a separate root')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: 4 becomes a separate root')
            expect(panel.get_by_role('status')).to_contain_text('Finding a root must preserve connectivity')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('path-halving');expect(trace).to_contain_text('node = 1; parent[4] = 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-inside')
            expect(trace).to_contain_text('wrong: may return 2 or None')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-root');expect(trace).to_contain_text('returns 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('edge-roots')
            expect(trace).to_contain_text('ra = 1; rb = 3')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-roots')
            expect(trace).to_contain_text('wrong: returns [1,1]')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('same-root-cycle');expect(trace).to_contain_text('returns [1,4]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite-root')
            expect(trace).to_contain_text('wrong: both ra and rb become 3')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('swap-roots');expect(trace).to_contain_text('ra = 3; rb = 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('size-wrong-root')
            expect(trace).to_contain_text('wrong: sizes[3] remains 3')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('attach-smaller');expect(trace).to_contain_text('parent[1] = 3; sizes[3] = 4')
            expect(panel.get_by_role('status')).to_contain_text('O(n α(n)) time')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'redundant-connection-{width}-trace.png'))
            assert progress(page)==before,'Redundant Connection operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Redundant Connection operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Redundant Connection eight optional Union Find operations, trusted setup/path/representative/size correction and reload, both draft modes and no rewards: OK',flush=True)


def verify_components_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'connected-components', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def count_components(n, edges):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Number of Connected Components',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'connected-components')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Number of Connected Components',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),due:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).map(k=>[k,localStorage.getItem(k)]))})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="all-unseen-components"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Isolated intersections each count once')
            launch=panel.get_by_role('button',name='Practice connected component DFS operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','components')
            launch.tap()
            expect(panel.get_by_text('Create an independent neighbor list for every vertex',exact=True)).to_be_visible()
            choices=panel.locator('[data-components-choice]')
            trace=panel.locator('[data-components-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            after=panel.locator('[data-component-figure="after"]')
            def diagram(phase,graph,seen=None,stack=None,count=None,start=None,node=None,eligible=None,returned=None,independent=False):
                figure=panel.locator(f'[data-component-figure="{phase}"]')
                expect(figure).to_be_visible()
                figure.scroll_into_view_if_needed()
                info=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),s=document.querySelector('#challengeTab'),sr=s.getBoundingClientRect();
                  const fit=n=>{const b=n.getBoundingClientRect();return b.width>20&&b.height>16&&n.scrollWidth<=n.clientWidth+1&&b.left>=r.left-1&&b.right<=r.right+1;};
                  const nodes=[...f.querySelectorAll('[data-component-vertex]')],stack=[...f.querySelectorAll('[data-component-stack-value]')];
                  const read=k=>{const n=f.querySelector('[data-component-'+k+']');return n?JSON.parse(n.getAttribute('data-component-'+k)):null};
                  return {vertices:nodes.map(n=>Number(n.dataset.componentVertex)),graph:nodes.map(n=>n.dataset.componentNeighbors==='uncreated'?null:JSON.parse(n.dataset.componentNeighbors)),
                    marks:nodes.map(n=>n.dataset.componentSeen),seen:read('seen-set'),stack:read('stack'),stackItems:stack.map(n=>Number(n.dataset.componentStackValue)),
                    top:stack.at(-1)?.textContent||null,count:read('count'),start:read('start'),node:read('current'),eligible:read('eligible'),returned:read('returned'),
                    fit:nodes.every(fit)&&stack.every(fit)&&r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
                    overflow:s.scrollWidth>s.clientWidth+1||f.scrollWidth>f.clientWidth+1,controls:!!f.querySelector('button,input,select,a'),text:f.textContent};}""")
                assert info['vertices']==list(range(len(graph))) and info['graph']==graph and info['fit'] and not info['overflow'] and not info['controls'],info
                assert info['marks']==['unknown' if seen is None else 'seen' if i in seen else 'unseen' for i in range(len(graph))],info
                assert (info['seen'],info['stack'],info['count'],info['start'],info['node'],info['eligible'],info['returned'])==(seen,stack,count,start,node,eligible,returned),info
                assert info['stackItems']==(stack or []),info
                if stack:assert info['top']==f'{stack[-1]} ↑ top',info
                if independent:assert 'own list object' in info['text'],info
                if phase=='before':
                    assert 'Correct operation' not in info['text'],info
                    expect(after).to_have_count(0)
                return info
            def choose(key):
                b=panel.locator(f'[data-components-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__componentsChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-components-choice]');
                    window.__componentsChoiceTouch={trusted:e.isTrusted,key:b?.dataset.componentsChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__componentsChoiceTouch')=={'trusted':True,'key':key}
            diagram('before',[None]*4)
            expect(choices).to_have_count(0); reveal.tap(); choose('aliased-lists')
            expect(trace).to_contain_text('wrong: all four rows share one list')
            diagram('after',[[],[],[],[]],independent=True)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('separate-lists');expect(trace).to_contain_text('independent lists')
            diagram('after',[[],[],[],[]],independent=True)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',[[],[]],independent=True)
            expect(choices).to_have_count(0); reveal.tap(); choose('one-direction')
            expect(trace).to_contain_text('wrong graph = [[], [0]]')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('undirected-edges');expect(trace).to_contain_text('graph = [[1], [0]]')
            diagram('after',[[1],[0]],independent=True)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('dict-seen')
            expect(trace).to_contain_text('wrong: empty dictionary')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('seen-count');expect(trace).to_contain_text('count = 0')
            diagram('after',[[1],[0],[]],seen=[],count=0)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            pairs=[[1],[0],[3],[2],[]]
            diagram('before',pairs,seen=[0,1],count=1)
            expect(choices).to_have_count(0); reveal.tap(); choose('scan-edges')
            expect(trace).to_contain_text('wrong: scans 0 and 1 only')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('all-starts');expect(trace).to_contain_text('scans 0 through 4')
            diagram('after',pairs,seen=[0,1],count=1,start=4,eligible=[2,3,4])
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('new-component')
            expect(trace).to_contain_text('count = 2; seen = {0,1,2}; stack = [2]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            triangle=[[1,2],[0,2],[1,0]]
            diagram('before',triangle,seen=[0,1,2],stack=[1,2],count=1)
            expect(choices).to_have_count(0); reveal.tap(); choose('stack-pop')
            expect(trace).to_contain_text('node = 2; stack = [1]')
            diagram('after',triangle,seen=[0,1,2],stack=[1],count=1,node=2)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            diagram('before',triangle,seen=[0,1],stack=[1],count=1,node=0)
            expect(choices).to_have_count(0); reveal.tap(); choose('push-without-seen')
            expect(trace).to_contain_text('wrong: pushes 2 but seen remains {0,1}')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: pushes 2 but seen remains {0,1}')
            expect(panel.get_by_role('status')).to_contain_text('a cycle can make the work repeat indefinitely')
            diagram('after',triangle,seen=[0,1,2],stack=[1,2],count=1,node=0)
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            expect(after).to_have_count(0)
            choose('mark-before-push');expect(trace).to_contain_text('seen = {0,1,2}; stack = [1,2]')
            diagram('after',triangle,seen=[0,1,2],stack=[1,2],count=1,node=0)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-seen-size')
            expect(trace).to_contain_text('wrong: returns 5')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-count');expect(trace).to_contain_text('returns 3 components')
            diagram('after',pairs,seen=[0,1,2,3,4],stack=[],count=3,returned=3)
            expect(panel.get_by_role('status')).to_contain_text('O(V+E) time and O(V+E) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'connected-components-{width}-trace.png'))
            assert progress(page)==before,'Number of Connected Components operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Number of Connected Components operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Number of Connected Components eight optional adjacency/DFS operations, trusted list/direction/isolate/seen correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_same_tree_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'same-tree', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def is_same_tree(p, q):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Same Tree',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'same-tree')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Same Tree',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="matching-positions"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('entire shape and every value must match')
            launch=panel.get_by_role('button',name='Practice tree equality operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','sameTree')
            launch.tap()
            expect(panel.get_by_text('Handle either absent node before reading values',exact=True)).to_be_visible()
            choices=panel.locator('[data-same-tree-choice]')
            trace=panel.locator('[data-same-tree-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-same-tree-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__sameTreeChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-same-tree-choice]');
                    window.__sameTreeChoiceTouch={trusted:e.isTrusted,key:b?.dataset.sameTreeChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__sameTreeChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('none-and')
            expect(trace).to_contain_text('wrong: case B reaches p.val on None')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('none-or-identity');expect(trace).to_contain_text('case A True; case B False')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('object-identity')
            expect(trace).to_contain_text('wrong: separate equal nodes rejected')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('compare-values');expect(trace).to_contain_text('0 == 0: continue comparing children')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('left-cross')
            expect(trace).to_contain_text('wrong: compares two key-2 nodes')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: compares two key-2 nodes')
            expect(panel.get_by_role('status')).to_contain_text('matching positions, not reversed shape')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('left-pair');expect(trace).to_contain_text('left_matches = False')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('right-root-only')
            expect(trace).to_contain_text('wrong: returns True for both key 3')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('right-pair');expect(trace).to_contain_text('right_matches = False')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('either-matches')
            expect(trace).to_contain_text('wrong: True or False gives True')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('both-match');expect(trace).to_contain_text('True and False gives False')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time for n nodes in the smaller tree')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'same-tree-{width}-trace.png'))
            assert progress(page)==before,'Same Tree operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Same Tree operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Same Tree five optional recursive equality operations, trusted None/value/shape/AND correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_invert_tree_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'invert-tree', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def invert_tree(root):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Invert Binary Tree',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'invert-tree')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Invert Binary Tree',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="mirror-recursively"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('save both results')
            launch=panel.get_by_role('button',name='Practice tree mirror operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','invertTree')
            launch.tap()
            expect(panel.get_by_text('Stop at a missing child',exact=True)).to_be_visible()
            choices=panel.locator('[data-invert-tree-choice]')
            trace=panel.locator('[data-invert-tree-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-invert-tree-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__invertTreeChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-invert-tree-choice]');
                    window.__invertTreeChoiceTouch={trusted:e.isTrusted,key:b?.dataset.invertTreeChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__invertTreeChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('empty-zero')
            expect(trace).to_contain_text('wrong: returns integer 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('empty-none');expect(trace).to_contain_text('empty tree returns None')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('right-direct')
            expect(trace).to_contain_text('wrong: 7 still has left 6, right 9')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('right-to-left');expect(trace).to_contain_text('new_left is node 7 with left 9, right 6')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('left-to-right')
            expect(trace).to_contain_text('new_right is node 2 with left 3, right 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite-left')
            expect(trace).to_contain_text('wrong: left and right both reference node 7')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: left and right both reference node 7')
            expect(panel.get_by_role('status')).to_contain_text('already overwritten left link')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('swap-saved');expect(trace).to_contain_text('root.left = 7; root.right = 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-key')
            expect(trace).to_contain_text('wrong: returns integer 4')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-root');expect(trace).to_contain_text('returns original node 4, now mirrored')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time; O(h) auxiliary recursive stack space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'invert-tree-{width}-trace.png'))
            assert progress(page)==before,'Invert Binary Tree operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Invert Binary Tree operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Invert Binary Tree five optional recursive mirror operations, trusted None/descendant/alias/return correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_validate_bst_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'validate-bst', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def is_valid_bst(root):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            def ancestor_diagram(values,branches,frame,attempted=False):
                figure=panel.locator('[data-bst-path]');expect(figure).to_be_visible()
                figure.scroll_into_view_if_needed()
                geometry=figure.evaluate("""f=>{const r=f.getBoundingClientRect(),g=f.querySelector('.pp-bst-diagram'),scroller=document.querySelector('#challengeTab'),sr=scroller.getBoundingClientRect();
                  const nodes=[...f.querySelectorAll('[data-bst-node]')].map(n=>{const b=n.getBoundingClientRect();return {value:n.dataset.bstValue,kind:n.dataset.bstNode,
                    frame:n.hasAttribute('data-bst-frame'),x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height,
                    fit:n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1&&b.left>=r.left&&b.right<=r.right}});
                  return {nodes,branches:[...f.querySelectorAll('[data-bst-branch]')].map(n=>n.dataset.bstBranch),aria:g.getAttribute('aria-label'),
                    noOverflow:scroller.scrollWidth<=scroller.clientWidth+1&&f.scrollWidth<=f.clientWidth+1,
                    fit:r.left>=Math.max(0,sr.left)-1&&r.right<=Math.min(innerWidth,sr.right)+1,
                    noControls:!f.querySelector('button,input,select,a'),text:f.textContent};}""")
                rows=geometry['nodes']
                assert geometry['fit'] and geometry['noOverflow'] and geometry['noControls'] and geometry['branches']==branches,geometry
                assert [r['value'] for r in rows]==[str(v) for v in values] and [r['kind'] for r in rows]==['root','parent','child'],geometry
                assert all(r['fit'] and r['w']>28 and r['h']>20 for r in rows) and rows[0]['y']<rows[1]['y']<rows[2]['y'],geometry
                assert ((rows[1]['x']>rows[0]['x'] and rows[2]['x']<rows[1]['x']) if branches[0]=='right' else
                        (rows[1]['x']<rows[0]['x'] and rows[2]['x']>rows[1]['x'])),geometry
                assert [r['kind'] for r in rows if r['frame']]==[frame] and all(str(v) in geometry['aria'] for v in values),geometry
                assert 'reject' not in geometry['text'].lower() and 'valid(child' not in geometry['text'],geometry
                outcome=panel.locator('[data-bst-path-outcome]')
                if attempted:expect(outcome).to_be_visible()
                else:expect(outcome).to_have_count(0)
                return geometry
            def evaluated(lo,hi,why):
                outcome=panel.locator('[data-bst-path-outcome]')
                expect(outcome).to_have_attribute('data-bst-lo',str(lo));expect(outcome).to_have_attribute('data-bst-hi',str(hi))
                expect(outcome).to_have_attribute('data-bst-valid','false')
                expect(outcome).to_contain_text(why)
            entry.tap()
            expect(panel.get_by_role('heading',name='Validate Binary Search Tree',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            initial_path=ancestor_diagram([10,15,6],['right','left'],'parent')
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'validate-bst')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Validate Binary Search Tree',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1'),
                  due:Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.missedOperation.v1.')).sort().map(k=>[k,localStorage.getItem(k)])})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="ancestor-bounds"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('preserves the other')
            ancestor_diagram([10,15,6],['right','left'],'parent',True)
            evaluated(10,15,'6 ≤ 10 violates the inherited lower bound')
            launch=panel.get_by_role('button',name='Practice BST inherited-bound operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','validateBst')
            launch.tap()
            expect(panel.get_by_text('Carry both inherited limits in the recursive helper',exact=True)).to_be_visible()
            choices=panel.locator('[data-validate-bst-choice]')
            trace=panel.locator('[data-validate-bst-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-validate-bst-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__validateBstChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-validate-bst-choice]');
                    window.__validateBstChoiceTouch={trusted:e.isTrusted,key:b?.dataset.validateBstChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__validateBstChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('carry-bounds')
            expect(trace).to_contain_text('node=6; lo=10; hi=15')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('empty-valid')
            expect(trace).to_contain_text('empty subtree is valid')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            duplicate_path=ancestor_diagram([10,15,10],['right','left'],'child')
            expect(choices).to_have_count(0); reveal.tap(); choose('lower-equality')
            expect(trace).to_contain_text('wrong: duplicate lower key accepted')
            evaluated(10,15,'10 ≤ 10 violates the inherited lower bound')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            ancestor_diagram([10,15,10],['right','left'],'child')
            choose('strict-lower');expect(trace).to_contain_text('10 <= 10: reject')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            ancestor_diagram([10,15,15],['right','left'],'child')
            expect(choices).to_have_count(0); reveal.tap(); choose('strict-upper')
            expect(trace).to_contain_text('15 >= 15: reject')
            evaluated(10,15,'15 ≥ 15 violates the inherited upper bound')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            left_path=ancestor_diagram([10,15,6],['right','left'],'parent')
            expect(choices).to_have_count(0); reveal.tap(); choose('drop-lower')
            expect(trace).to_contain_text('wrong interval (None,15)')
            evaluated(10,15,'6 ≤ 10 violates the inherited lower bound')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong interval (None,15)')
            expect(panel.get_by_role('status')).to_contain_text('Both ancestor constraints must survive recursion')
            ancestor_diagram([10,15,6],['right','left'],'parent',True)
            evaluated(10,15,'6 ≤ 10 violates the inherited lower bound')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            ancestor_diagram([10,15,6],['right','left'],'parent')
            choose('left-tighten');expect(trace).to_contain_text('left interval (10,15); 6 rejected')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            right_path=ancestor_diagram([10,5,12],['left','right'],'parent')
            expect(choices).to_have_count(0); reveal.tap(); choose('drop-upper')
            expect(trace).to_contain_text('wrong interval (5,None)')
            evaluated(5,10,'12 ≥ 10 violates the inherited upper bound')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('right-tighten');expect(trace).to_contain_text('right interval (5,10); 12 rejected')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('root-unbounded')
            expect(trace).to_contain_text('root interval (None,None)')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time (each node once) and O(h) auxiliary recursive stack space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'validate-bst-{width}-trace.png'))
            assert progress(page)==before,'Validate BST operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Validate BST operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Validate BST seven existing recursive bound operations, actual ancestor diagrams before response, strict duplicate and mirrored bounds feedback, cold retry, both drafts and ledger unchanged. {initial_path} {duplicate_path} {left_path} {right_path}',flush=True)

def verify_kth_bst_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'kth-smallest-bst', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def kth_smallest(root, k):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Kth Smallest Element in a BST',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'kth-smallest-bst')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Kth Smallest Element in a BST',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="inorder-stack"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('stop at the kth pop')
            launch=panel.get_by_role('button',name='Practice BST inorder stack operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','kthBst')
            launch.tap()
            expect(panel.get_by_text('Start a Python stack of pending nodes',exact=True)).to_be_visible()
            choices=panel.locator('[data-kth-bst-choice]')
            trace=panel.locator('[data-kth-bst-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-kth-bst-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__kthBstChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-kth-bst-choice]');
                    window.__kthBstChoiceTouch={trusted:e.isTrusted,key:b?.dataset.kthBstChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__kthBstChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('empty-stack')
            expect(trace).to_contain_text('stack = []')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('walk-valid-rank')
            expect(trace).to_contain_text('keeps walking until kth visit')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('push-value')
            expect(trace).to_contain_text('not node references')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('push-left');expect(trace).to_contain_text('stack nodes [8,3,1]; root = None')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('pop-first')
            expect(trace).to_contain_text('wrong first visit: node 8')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong first visit: node 8')
            expect(panel.get_by_role('status')).to_contain_text('needs LIFO')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('pop-last');expect(trace).to_contain_text('visit node 1; stack nodes [8,3]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('count-pending')
            expect(trace).to_contain_text('wrong k = 1')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('decrement-visit');expect(trace).to_contain_text('k = 2 after visiting 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-node')
            expect(trace).to_contain_text('TreeNode object, not integer 4')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-value');expect(trace).to_contain_text('returns integer 4 at rank 3')
            expect(panel.get_by_role('status')).to_contain_text('O(h+k) time and O(h) auxiliary stack space')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-right')
            expect(trace).to_contain_text('wrong: returns 6 instead of 4')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('right-next');expect(trace).to_contain_text('root references 6; next left descent reaches 4')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'kth-bst-{width}-trace.png'))
            assert progress(page)==before,'Kth Smallest BST operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Kth Smallest BST operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Kth Smallest BST seven optional inorder operations, trusted node/FIFO/rank/return correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_lca_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'lca-bst', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def lowest_common_ancestor(root, p, q):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Lowest Common Ancestor of a BST',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'lca-bst')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Lowest Common Ancestor of a BST',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="directed-walk"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('one equals the current node')
            launch=panel.get_by_role('button',name='Practice BST ancestor node-walk operations',exact=True)
            expect(launch).to_be_visible()
            expect(launch).to_have_attribute('data-pp-action','operation-open')
            expect(launch).to_have_attribute('data-pp-id','lca')
            launch.tap()
            expect(panel.get_by_text('Walk actual tree nodes',exact=True)).to_be_visible()
            choices=panel.locator('[data-lca-choice]')
            trace=panel.locator('[data-lca-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-lca-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__lcaChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-lca-choice]');
                    window.__lcaChoiceTouch={trusted:e.isTrusted,key:b?.dataset.lcaChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__lcaChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('while-value')
            expect(trace).to_contain_text('stops incorrectly at a node with value 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('while-node');expect(trace).to_contain_text('current node 6 is present')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('either-smaller')
            expect(trace).to_contain_text('wrong for split targets 2 and 8')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('both-smaller');expect(trace).to_contain_text('both 2 and 4 lie left of 6')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('move-left')
            expect(trace).to_contain_text('root now references node 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('right-equality')
            expect(trace).to_contain_text('wrong: descends past target node 8')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('wrong: descends past target node 8')
            expect(panel.get_by_role('status')).to_contain_text('p = 8 equals the current node')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('both-greater');expect(trace).to_contain_text('both 8 and 9 lie right of 6')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('move-right')
            expect(trace).to_contain_text('root now references node 8')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-key')
            expect(trace).to_contain_text('returns integer 8, not node 8')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-node');expect(trace).to_contain_text('returns actual node 8 (or node 6 at split)')
            expect(panel.get_by_role('status')).to_contain_text('O(h) time, O(1) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'lca-{width}-trace.png'))
            assert progress(page)==before,'LCA operations must not edit coding progress or the draft'
            assert boundary()==ledger,'LCA operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: LCA six optional node-walk operations, trusted OR/equality/node-reference correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_subsets_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'subsets', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def subsets(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Subsets',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'subsets')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Subsets',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="include-exclude"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('two disjoint groups double the number of subsets')
            panel.get_by_role('button',name='Practice subsets include/exclude operations',exact=True).tap()
            choices=panel.locator('[data-subsets-choice]')
            trace=panel.locator('[data-subsets-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-subsets-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__subsetsChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-subsets-choice]');
                    window.__subsetsChoiceTouch={trusted:e.isTrusted,key:b?.dataset.subsetsChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__subsetsChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('empty-output')
            expect(trace).to_contain_text('out = [] (no subsets)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('empty-subset');expect(trace).to_contain_text('out = [[]] (one subset)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('loop-values')
            expect(trace).to_contain_text('value = 4,-2,0')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('alias-old')
            expect(trace).to_contain_text('old aliases')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('old aliases')
            expect(panel.get_by_role('status')).to_contain_text('references to the same old inner lists')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('independent-copies');expect(trace).to_contain_text('with_value = [[-2],[4,-2]]; out unchanged')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite-old')
            expect(trace).to_contain_text('only includes')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('extend-old');expect(trace).to_contain_text('out = [[],[4],[-2],[4,-2]]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-all')
            expect(trace).to_contain_text('returns all 8 subsets, including []')
            expect(panel.get_by_role('status')).to_contain_text('O(n·2^n) time and output space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'subsets-{width}-trace.png'))
            assert progress(page)==before,'Subsets operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Subsets operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Subsets five optional include/exclude operations, trusted seed/alias/overwrite correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_palindrome_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'valid-palindrome', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def is_palindrome(s):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Valid Palindrome',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'valid-palindrome')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Valid Palindrome',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="skip-compare-inward"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('compare only meaningful mirrored characters')
            panel.get_by_role('button',name='Practice valid palindrome pointer operations',exact=True).tap()
            choices=panel.locator('[data-palindrome-choice]')
            trace=panel.locator('[data-palindrome-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-palindrome-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__palindromeChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-palindrome-choice]');
                    window.__palindromeChoiceTouch={trusted:e.isTrusted,key:b?.dataset.palindromeChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__palindromeChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('endpoint-bounds','left = 0; right = 2'),('while-distinct','0 < -1 is False; 1 < 1 is False')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('alpha-only')
            expect(trace).to_contain_text('skips 0 (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('skips 0 (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('isalpha() excludes digits')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('skip-left-alnum');expect(trace).to_contain_text('left = 2 (A); digits retained')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('skip-right-alnum')
            expect(trace).to_contain_text('right = 2 (a)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('raw-compare')
            expect(trace).to_contain_text('A != a')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('lower-mismatch');expect(trace).to_contain_text('A/a matches; 0/P rejects')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('move-both')
            expect(trace).to_contain_text('left = 1; right = 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('early-true')
            expect(trace).to_contain_text('abca accepted too early')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('return-after');expect(trace).to_contain_text('abca rejects; empty')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(1) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'valid-palindrome-{width}-trace.png'))
            assert progress(page)==before,'Palindrome operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Palindrome operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Valid Palindrome seven optional two-pointer operations, trusted digit/case/early-return correction and reload, both draft modes and no rewards: OK',flush=True)

def verify_top_k_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'top-k-frequent', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def top_k_frequent(nums, k):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Top K Frequent Elements',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'top-k-frequent')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Top K Frequent Elements',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="count-then-retain"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('retain the k most frequent distinct values')
            panel.get_by_role('button',name='Practice top k frequent heap operations',exact=True).tap()
            choices=panel.locator('[data-top-k-choice]')
            trace=panel.locator('[data-top-k-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-top-k-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__topKChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-top-k-choice]');
                    window.__topKChoiceTouch={trusted:e.isTrusted,key:b?.dataset.topKChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__topKChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('imports','Counter and heapq available'),('count-all','counts = {9:1, 1:3, 2:2}'),('empty-heap','heap = []'),('items-value-count','v = 1; n = 3')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('value-first')
            expect(trace).to_contain_text('priority = ID (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('priority = ID (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('Putting the ID first ranks numeric IDs')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('count-first');expect(trace).to_contain_text('root stays (1,9)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('at-cap')
            expect(trace).to_contain_text('pops even at size 2')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('strict-cap');expect(trace).to_contain_text('3 > 2; trim one pair')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('pop-min')
            expect(trace).to_contain_text('removed (1,9); retain (2,2), (3,1)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-values')
            expect(trace).to_contain_text('returns [2,1]')
            expect(panel.get_by_role('status')).to_contain_text('Frequency buckets indexed 0 through n offer O(n)')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'top-k-frequent-{width}-trace.png'))
            assert progress(page)==before,'Top K operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Top K operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Top K Frequent eight optional Counter/min-heap operations, trusted priority correction/reload and strict cap, both draft modes and no rewards: OK',flush=True)

def verify_combo_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'combination-sum', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def combination_sum(candidates, target):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Combination Sum',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'combination-sum')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Combination Sum',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="take-or-skip"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('fixed index order makes each combination unique')
            panel.get_by_role('button',name='Practice combination sum backtracking operations',exact=True).tap()
            choices=panel.locator('[data-combo-choice]')
            trace=panel.locator('[data-combo-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-combo-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__comboChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-combo-choice]');
                    window.__comboChoiceTouch={trusted:e.isTrusted,key:b?.dataset.comboChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__comboChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('empty-lists','out = []; path = []'),('index-remaining','dfs(1, 5); path = [2]')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('save-alias')
            expect(trace).to_contain_text('saved answer changes when path is popped')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('save-copy');expect(trace).to_contain_text('independent copy')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('stop-oversized')
            expect(trace).to_contain_text('stops at 9; misses [2,2]')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('exhausted-negative');expect(trace).to_contain_text('later skip can reach 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('append-value')
            expect(trace).to_contain_text('path = [2,2]; value = 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('advance-on-take')
            expect(trace).to_contain_text('dfs(1, 2); 2 cannot be reused')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('dfs(1, 2); 2 cannot be reused')
            expect(panel.get_by_role('status')).to_contain_text('makes each candidate usable only once')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('reuse-index');expect(trace).to_contain_text('dfs(0, 2); 2 still available')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('leave-choice')
            expect(trace).to_contain_text('path = [2,3] (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('pop-path');expect(trace).to_contain_text('path = [2]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('skip-next')
            expect(trace).to_contain_text('dfs(1, 4); path unchanged')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('start-return')
            expect(trace).to_contain_text('out = [[2,2,3],[7]]')
            expect(panel.get_by_role('status')).to_contain_text('Search can be exponential')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'combination-sum-{width}-trace.png'))
            assert progress(page)==before,'Combination Sum operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Combination Sum operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Combination Sum nine optional backtracking operations, trusted touch correction, reload, copy-not-alias, unsorted skip, repeated use and undo before skip, both draft modes and no rewards: OK',flush=True)


def verify_kth_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'kth-largest', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def find_kth_largest(nums, k):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Kth Largest Element',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'kth-largest')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Kth Largest Element',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="retain-largest"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('smallest one is exactly kth largest')
            panel.get_by_role('button',name='Practice kth largest heap operations',exact=True).tap()
            choices=panel.locator('[data-kth-choice]')
            trace=panel.locator('[data-kth-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-kth-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__kthChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-kth-choice]');
                    window.__kthChoiceTouch={trusted:e.isTrusted,key:b?.dataset.kthChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__kthChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('import-heapq')
            expect(trace).to_contain_text('heapq.heappush and heapq.heappop available')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('fake-zeros')
            expect(trace).to_contain_text('heap = [0] (fake score)')
            expect(panel.get_by_role('status')).to_contain_text('not in the input')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('empty-list');expect(trace).to_contain_text('heap = []')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            for key,result in [
                ('scan-original','visits -2, -2, -5'),
                ('push-value','heap[0] = 1; len(heap) = 3'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('pop-at-k')
            expect(trace).to_contain_text('True at size 2 (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('True at size 2 (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('at most k-1 scores')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('strict-cap');expect(trace).to_contain_text('False at size 2; True at size 3')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('tail-pop')
            expect(trace).to_contain_text('keeps [1,5] (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('pop-smallest');expect(trace).to_contain_text('removes 1; heap = [2,5]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-root')
            expect(trace).to_contain_text('duplicate negative example')
            expect(panel.get_by_role('status')).to_contain_text('O(n) for k=1')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'kth-largest-{width}-trace.png'))
            assert progress(page)==before,'Kth Largest Element operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Kth Largest Element operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Kth Largest Element seven optional bounded min-heap operations, trusted touch correction, reload, fake zeros, strict capacity and root removal, duplicate negative ranks, both draft modes and no rewards: OK',flush=True)


def verify_meeting_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'meeting-rooms', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def can_attend_meetings(intervals):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Meeting Rooms',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'meeting-rooms')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Meeting Rooms',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="sorted-neighbors"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('strict overlap means')
            panel.get_by_role('button',name='Practice meeting rooms interval operations',exact=True).tap()
            choices=panel.locator('[data-meeting-choice]')
            trace=panel.locator('[data-meeting-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-meeting-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__meetingChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-meeting-choice]');
                    window.__meetingChoiceTouch={trusted:e.isTrusted,key:b?.dataset.meetingChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__meetingChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('sorted-copy','ordered = [[2,4],[7,10]]'),
                ('adjacent-range','i = 1, 2; empty/single'),
                ('read-endpoints','previous_end = 30; next_start = 5'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('touch-reject')
            expect(trace).to_contain_text('A: True (wrong); B: True')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('A: True (wrong); B: True')
            expect(panel.get_by_role('status')).to_contain_text('incorrectly treats equality as overlap')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('strict-overlap');expect(trace).to_contain_text('A: False (touching); B: True (conflict)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('reject-inside')
            expect(trace).to_contain_text('returns False')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('accept-early')
            expect(trace).to_contain_text('returns early; empty')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('accept-after');expect(trace).to_contain_text('all pairs clear')
            expect(panel.get_by_role('status')).to_contain_text('O(n) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'meeting-rooms-{width}-trace.png'))
            assert progress(page)==before,'Meeting Rooms operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Meeting Rooms operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Meeting Rooms six optional interval operations, trusted touch correction, reload, touching boundaries and early acceptance, empty/single, both draft modes and no rewards: OK',flush=True)


def verify_oranges_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'rotting-oranges', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def oranges_rotting(grid):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Rotting Oranges',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'rotting-oranges')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Rotting Oranges',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="simultaneous-waves"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Newly infected oranges wait')
            panel.get_by_role('button',name='Practice rotting oranges bfs wave operations',exact=True).tap()
            choices=panel.locator('[data-oranges-choice]')
            trace=panel.locator('[data-oranges-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-oranges-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__orangesChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-oranges-choice]');
                    window.__orangesChoiceTouch={trusted:e.isTrusted,key:b?.dataset.orangesChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__orangesChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('init-deque','ready = deque([]); fresh = 0'),
                ('scan-grid','visits (0,0)…(1,2)'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('seed-one')
            expect(trace).to_contain_text('ready = [(0,0)] (missing second source)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('seed-sources');expect(trace).to_contain_text('ready = [(0,0),(1,2)]; fresh = 2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('clock-fresh')
            expect(trace).to_contain_text('no fresh → 0 iterations')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('unbounded-wave')
            expect(trace).to_contain_text('same-minute chain (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('same-minute chain (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('need two minutes')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('fixed-wave');expect(trace).to_contain_text('minute one consumes one original source')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('orthogonal')
            expect(trace).to_contain_text('neighbors = (0,1),(2,1),(1,0),(1,2)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('negative-wrap')
            expect(trace).to_contain_text('inside = True for row=-1 (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('fresh-bounds');expect(trace).to_contain_text('inside = False')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('queue-before-mark')
            expect(trace).to_contain_text('same cell queued twice; fresh can become -1')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('mark-enqueue');expect(trace).to_contain_text('grid = [[2,2,2]]; fresh = 0; one enqueue')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-time')
            expect(trace).to_contain_text('A: -1; B: 3; empty → 0')
            expect(panel.get_by_role('status')).to_contain_text('O(rows·cols) time and O(rows·cols) queue space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'rotting-oranges-{width}-trace.png'))
            assert progress(page)==before,'Rotting Oranges operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Rotting Oranges operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Rotting Oranges nine optional multi-source BFS operations, trusted touch correction, reload, wrong source, unbounded wave, negative wrap and duplicate enqueue, empty/unreachable, both draft modes and no rewards: OK',flush=True)


def verify_min_path_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'min-path-sum', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def min_path_sum(grid):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Minimum Path Sum',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'min-path-sum')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Minimum Path Sum',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="cheapest-prefix"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('cheaper accumulated total')
            panel.get_by_role('button',name='Practice minimum path rolling cost operations',exact=True).tap()
            choices=panel.locator('[data-min-path-choice]')
            trace=panel.locator('[data-min-path-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-min-path-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__minPathChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-min-path-choice]');
                    window.__minPathChoiceTouch={trusted:e.isTrusted,key:b?.dataset.minPathChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__minPathChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0); reveal.tap(); choose('init-zero')
            expect(trace).to_contain_text('costs = [0,0,0] (free nonexistent routes)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('init-inf'); expect(trace).to_contain_text('costs = [inf,inf,inf]')
            for key,result in [
                ('seed-start','costs = [0,inf,inf]'),
                ('scan-rows','scan [1,2,3], then [4,5,6]'),
            ]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('reverse-cells')
            expect(trace).to_contain_text('col order = 2,1,0 (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('enumerate-cells');expect(trace).to_contain_text('col order = 0,1,2')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('old-above')
            expect(trace).to_contain_text('above = 4')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('raw-left')
            expect(trace).to_contain_text('left = 0 (raw weight, wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('left = 0 (raw weight, wrong)')
            expect(panel.get_by_role('status')).to_contain_text('not its path total 3')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('new-left');expect(trace).to_contain_text('left = 3; col=0 → inf')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('skip-weight')
            expect(trace).to_contain_text('costs[col] = 3 (missing weight)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('add-minimum');expect(trace).to_contain_text('costs = [3,8,8]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-last')
            expect(trace).to_contain_text('returns 9; [[0],[2],[0]] → 2')
            expect(panel.get_by_role('status')).to_contain_text('O(R·C) time and O(C) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'min-path-sum-{width}-trace.png'))
            assert progress(page)==before,'Minimum Path Sum operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Minimum Path Sum operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Minimum Path Sum eight optional minimum-path operations, trusted touch correction, reload, wrong boundary, reverse scan, raw neighbor and skipped weight, single-axis zero, both draft modes and no rewards: OK',flush=True)


def verify_partition_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'partition-subset', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def can_partition(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Partition Equal Subset Sum',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'partition-subset')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Partition Equal Subset Sum',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="half-reachable"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('all remaining crates')
            panel.get_by_role('button',name='Practice partition reachable sums operations',exact=True).tap()
            choices=panel.locator('[data-partition-choice]')
            trace=panel.locator('[data-partition-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-partition-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__partitionChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-partition-choice]');
                    window.__partitionChoiceTouch={trusted:e.isTrusted,key:b?.dataset.partitionChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__partitionChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('sum-all','total = 22'),
                ('odd-check','11 % 2 = 1; return False'),
                ('half-integer','target = 11 (int)'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('seed-empty')
            expect(trace).to_contain_text('reachable = set() (no starting sum)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('seed-zero'); expect(trace).to_contain_text('reachable = {0}')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('scan-items')
            expect(trace).to_contain_text('scan = 2, 2, 3, 5')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('reuse-item')
            expect(trace).to_contain_text('3 + 3 = 6 (same crate reused)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('3 + 3 = 6 (same crate reused)')
            expect(panel.get_by_role('status')).to_contain_text('only one crate of weight 3')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('snapshot-sums'); expect(trace).to_contain_text('new_totals = {3,5}; old reachable unchanged')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('merge-replace')
            expect(trace).to_contain_text('reachable = {3,5} (lost old sums)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('merge-union'); expect(trace).to_contain_text('reachable = {0,2,3,4,5}')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-membership')
            expect(trace).to_contain_text('A: False; B: True; empty → True')
            expect(panel.get_by_role('status')).to_contain_text('O(n(T+1)) time and O(T+1) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'partition-subset-{width}-trace.png'))
            assert progress(page)==before,'Partition Equal Subset Sum operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Partition Equal Subset Sum operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Partition Equal Subset Sum eight optional subset-sum operations, trusted touch correction, reload, wrong seed, reused item and overwritten old sums, odd totals and membership, both draft modes and no rewards: OK',flush=True)


def verify_lis_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'lis', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def length_of_lis(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Longest Increasing Subsequence',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'lis')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Longest Increasing Subsequence',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="smallest-tails"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('smaller ending leaves')
            panel.get_by_role('button',name='Practice lis smallest tails operations',exact=True).tap()
            choices=panel.locator('[data-lis-choice]')
            trace=panel.locator('[data-lis-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-lis-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__lisChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-lis-choice]');
                    window.__lisChoiceTouch={trusted:e.isTrusted,key:b?.dataset.lisChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__lisChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('import-left','bisect_left available'),
                ('empty-tails','tails = []'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('scan-sorted')
            expect(trace).to_contain_text('order becomes [1,2,3] (wrong)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('scan-original'); expect(trace).to_contain_text('scan = 3, 2, 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('find-right')
            expect(trace).to_contain_text('i = 2 (equal value extends)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('i = 2 (equal value extends)')
            expect(panel.get_by_role('status')).to_contain_text('four equal values')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('find-left'); expect(trace).to_contain_text('i = 1; equal tail replaces')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('append-end')
            expect(trace).to_contain_text('tails = [2,5,7,9]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('keep-tail')
            expect(trace).to_contain_text('tails = [2,5,7] (missed improvement)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('replace-tail'); expect(trace).to_contain_text('tails = [2,4,7]')
            for key,result in [
                ('minimal-tails','length 3; tails = [2,4,6]'),
                ('return-length','returns 3; empty → 0'),
            ]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            expect(panel.get_by_role('status')).to_contain_text('O(n log n) time and O(n) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'lis-{width}-trace.png'))
            assert progress(page)==before,'Longest Increasing Subsequence operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Longest Increasing Subsequence operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Longest Increasing Subsequence eight optional smallest tails operations, trusted touch correction, reload, wrong sort, duplicates and no-replace errors, minimal endings and empty input, both draft modes and no rewards: OK',flush=True)


def verify_paths_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'unique-paths', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def unique_paths(m, n):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Unique Paths',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'unique-paths')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Unique Paths',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="sum-entry"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('never both as its final move')
            panel.get_by_role('button',name='Practice unique paths rolling row operations',exact=True).tap()
            choices=panel.locator('[data-paths-choice]')
            trace=panel.locator('[data-paths-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-paths-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__pathsChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-paths-choice]');
                    window.__pathsChoiceTouch={trusted:e.isTrusted,key:b?.dataset.pathsChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__pathsChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('init-ones','row = [1, 1, 1, 1]'),
                ('rows-after-top','2 updates: rows 1 and 2'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('cols-reverse')
            expect(trace).to_contain_text('col = 3, 2, 1 (stale left)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('cols-left-right'); expect(trace).to_contain_text('col = 1, 2, 3')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite')
            expect(trace).to_contain_text('row = [1, 2, 2, 1] (lost above)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('row = [1, 2, 2, 1] (lost above)')
            expect(panel.get_by_role('status')).to_contain_text('loses the old above count')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('add-above-left'); expect(trace).to_contain_text('row = [1, 2, 3, 1]')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('reset-row')
            expect(trace).to_contain_text('reset erases paths from above')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('rolling-trace'); expect(trace).to_contain_text('row = [1, 3, 6, 10]')
            for key,result in [
                ('single-axis','1×5 → 1; 5×1 → 1'),
                ('return-last','returns 10'),
            ]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            expect(panel.get_by_role('status')).to_contain_text('O(mn) time and O(n) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'unique-paths-{width}-trace.png'))
            assert progress(page)==before,'Unique Paths operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Unique Paths operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Unique Paths seven optional rolling row operations, trusted touch correction, reload, reverse scan, overwrite and reset errors, single row/column boundary, both draft modes and no rewards: OK',flush=True)


def verify_decode_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'decode-ways', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def num_decodings(s):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Decode Ways',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'decode-ways')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Decode Ways',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="count-both"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('The two cases cannot overlap')
            panel.get_by_role('button',name='Practice decode ways rolling dp operations',exact=True).tap()
            choices=panel.locator('[data-decode-choice]')
            trace=panel.locator('[data-decode-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-decode-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__decodeChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-decode-choice]');
                    window.__decodeChoiceTouch={trusted:e.isTrusted,key:b?.dataset.decodeChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__decodeChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('guard-zero','06 → 0; empty → 0'),
                ('base-counts','two_back = 1; prev = 1'),
                ('scan-index','i = 1, 2'),
                ('reset-ways','ways = 0'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('allow-zero')
            expect(trace).to_contain_text('ways = 2 (invalid zero alone)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('ways = 2 (invalid zero alone)')
            expect(panel.get_by_role('status')).to_contain_text('23 + 0')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('single-nonzero'); expect(trace).to_contain_text('ways = 0 (zero cannot stand alone)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('pair-slice')
            expect(trace).to_contain_text('pair = 26')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('pair-zero')
            expect(trace).to_contain_text('06 incorrectly accepted as a pair')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('pair-valid'); expect(trace).to_contain_text('ways = 3; 27 → 1; 230 → 0')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite')
            expect(trace).to_contain_text('two_back = 3; prev = 3 (lost 2)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('swap'); expect(trace).to_contain_text('two_back = 2; prev = 3')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-prev')
            expect(trace).to_contain_text('226 → 3; 1 → 1; 230 → 0')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(1) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'decode-ways-{width}-trace.png'))
            assert progress(page)==before,'Decode Ways operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Decode Ways operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Decode Ways nine optional rolling DP operations, trusted touch correction, reload, zero/pair errors, simultaneous prefix counts, both draft modes and no rewards: OK',flush=True)


def verify_jump_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'jump-game', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def can_jump(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Jump Game',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'jump-game')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Jump Game',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="farthest-plan"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Every index up to that frontier')
            panel.get_by_role('button',name='Practice jump game reach operations',exact=True).tap()
            choices=panel.locator('[data-jump-choice]')
            trace=panel.locator('[data-jump-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-jump-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__jumpChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-jump-choice]');
                    window.__jumpChoiceTouch={trusted:e.isTrusted,key:b?.dataset.jumpChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__jumpChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('start-last','farthest = 0; last = 4'),
                ('enumerate','(i, step) = (0,2), (1,3), (2,1), ...'),
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('guard-reversed')
            expect(trace).to_contain_text('2 < 1 is False (wrong: station 2 gets used)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('2 < 1 is False (wrong: station 2 gets used)')
            expect(panel.get_by_role('status')).to_contain_text('unreachable station 2 may falsely extend reach')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('reachable-guard'); expect(trace).to_contain_text('1 > 1 is False; 2 > 1 is True → False')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite')
            expect(trace).to_contain_text('farthest = 1 (lost index 3)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('extend-max'); expect(trace).to_contain_text('farthest = 3; index 3 remains reachable')
            for key,result in [
                ('reach-last','5 >= 4 is True → True'),
                ('zero-can-skip','A: 0 → 2; True. B: stops at 1; False.'),
                ('return-false','return False (no success proved)')
            ]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            expect(panel.get_by_role('status')).to_contain_text('Empty input is outside this mission’s contract')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(1) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'jump-game-{width}-trace.png'))
            assert progress(page)==before,'Jump Game operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Jump Game operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Jump Game seven optional operations, native touch correction, reload, unreachable guard, max not overwrite, last threshold and contrasting zero cases, both draft modes and no rewards: OK',flush=True)


def verify_container_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'container-water', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def max_area(height):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Container With Most Water',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'container-water')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Container With Most Water',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="shorter-wall-plan"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Starting with the widest pair')
            panel.get_by_role('button',name='Practice container two-pointer operations',exact=True).tap()
            choices=panel.locator('[data-container-choice]')
            trace=panel.locator('[data-container-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-container-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__containerChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-container-choice]');
                    window.__containerChoiceTouch={trusted:e.isTrusted,key:b?.dataset.containerChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__containerChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [
                ('endpoints','left = 0; right = 4; best = 0'),
                ('distinct-walls','2 < 3 is True; 3 < 3 is False'),
                ('shorter-height','shorter = 1'),
                ('width-area','width = 4; area = 4'),
                ('keep-best','best = 6 (keeps maximum)')
            ]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('move-taller')
            expect(trace).to_contain_text('left = 1; right = 4; next area = 3 (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('left = 1; right = 4; next area = 3 (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('returns 4, not 6')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('move-shorter'); expect(trace).to_contain_text('left = 0; right = 3; next area = 6')
            expect(panel.get_by_role('status')).to_contain_text('With equal heights, either wall can safely move')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-best')
            expect(trace).to_contain_text('return 6; no pair → 0')
            expect(panel.get_by_role('status')).to_contain_text('O(n) time and O(1) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'container-water-{width}-trace.png'))
            assert progress(page)==before,'Container With Most Water operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Container With Most Water operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Container With Most Water seven optional operations, native touch correction, reload, width, shorter-wall bound, either tie move and no-pair cases, both draft modes and no rewards: OK',flush=True)


def verify_anagram_group_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'group-anagrams', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def group_anagrams(strs):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Group Anagrams',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'group-anagrams')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Group Anagrams',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="canonical-buckets"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('Sorting letters preserves counts')
            panel.get_by_role('button',name='Practice anagram dictionary bucket operations',exact=True).tap()
            choices=panel.locator('[data-anagram-group-choice]')
            trace=panel.locator('[data-anagram-group-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-anagram-group-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__anagramGroupChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-anagram-group-choice]');
                    window.__anagramGroupChoiceTouch={trusted:e.isTrusted,key:b?.dataset.anagramGroupChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__anagramGroupChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('dict-init','groups = {} (dictionary)'),('scan-original','word = "abb", "bab", "abb", ""')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('set-key')
            expect(trace).to_contain_text('abb, bab, aab → frozenset({a,b}) (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('abb, bab, aab → frozenset({a,b}) (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('loses duplicate letters')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('tuple-key'); expect(trace).to_contain_text('abb/bab → (a,b,b); aab → (a,a,b)')
            for key,result in [('append-original','group = ["abb", "bab"]'),('keep-duplicates','empty group = ["", ""]; abb group = ["abb", "abb"]'),('return-groups','[["abb", "bab"], ["aab"]]; empty input → []')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            expect(panel.get_by_role('status')).to_contain_text('O(N·K log K) time; K≤1 takes O(N)')
            expect(panel.get_by_role('status')).to_contain_text('O(N·max(1,K))')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'group-anagrams-{width}-trace.png'))
            assert progress(page)==before,'Group Anagrams operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Group Anagrams operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Group Anagrams six optional operations, native touch correction, reload, tuple hashability, repeated letters, duplicates and empty cases, both draft modes and no rewards: OK',flush=True)


def verify_rotated_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'search-rotated', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def search_rotated(nums, target):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Search in Rotated Sorted Array',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'search-rotated')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Search in Rotated Sorted Array',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="sorted-half"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('at least one half is normally sorted')
            panel.get_by_role('button',name='Practice rotated search interval operations',exact=True).tap()
            choices=panel.locator('[data-rotated-choice]')
            trace=panel.locator('[data-rotated-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-rotated-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__rotatedChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rotated-choice]');
                    window.__rotatedChoiceTouch={trusted:e.isTrusted,key:b?.dataset.rotatedChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__rotatedChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('inclusive-bounds','lo = 0; hi = 7; empty → hi = -1'),('scan-mid','mid = 3; singleton mid = 6'),('match-first','return 3'),('left-sorted','4 <= 7 is True'),('keep-left-range','target 0 → lo = 4; target 4 → hi = 2')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('wrong-half')
            expect(trace).to_contain_text('target 7 → lo = 4 (index 1 lost)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('target 7 → lo = 4 (index 1 lost)')
            expect(panel.get_by_role('status')).to_contain_text('discards its true index 1')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('keep-right-range'); expect(trace).to_contain_text('target 7 → hi = 2 (keep index 1); target 5 → lo = 4')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('absent')
            expect(trace).to_contain_text('[] → -1; [1], target 0 → -1; target 1 → 0')
            expect(panel.get_by_role('status')).to_contain_text('O(log n) time and O(1) auxiliary space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'search-rotated-{width}-trace.png'))
            assert progress(page)==before,'Search in Rotated Sorted Array operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Search in Rotated Sorted Array operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Search in Rotated Sorted Array seven optional operations, native touch correction, reload, left/right sorted boundaries, endpoints, singleton and absent cases, both draft modes and no rewards: OK',flush=True)


def verify_word_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'word-search', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def exist(board, word):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Word Search',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'word-search')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Word Search',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="current-path-dfs"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('undo temporary marks')
            panel.get_by_role('button',name='Practice word search backtracking operations',exact=True).tap()
            choices=panel.locator('[data-word-choice]')
            trace=panel.locator('[data-word-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-word-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__wordChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-word-choice]');
                    window.__wordChoiceTouch={trusted:e.isTrusted,key:b?.dataset.wordChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__wordChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('orthogonal','valid from (0, 0): (1, 0), (0, 1)'),('finished-first','i = 1; len(word) = 1 → True'),('ragged-bounds','len(board[1]) = 1; c = 1 → False'),('reject-path-letter','coordinate already in path → False'),('mark-and-recurse','right matches B → found = True')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('global-visited')
            expect(trace).to_contain_text('next start blocked')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('next start blocked')
            expect(panel.get_by_role('status')).to_contain_text('falsely rejects BBA')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('always-undo'); expect(trace).to_contain_text('BBA → True')
            expect(panel.get_by_role('status')).to_contain_text('Successful returns also restore')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('every-start')
            expect(trace).to_contain_text('ABCCED → True; SEE → True; ABCB → False; empty word → True')
            expect(panel.get_by_role('status')).to_contain_text('O(R·C·4^L)')
            expect(panel.get_by_role('status')).to_contain_text('O(L) extra space')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'word-search-{width}-trace.png'))
            assert progress(page)==before,'Word Search operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Word Search operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Word Search seven optional operations, native touch correction, reload, ragged bounds, minimal ABB/BBA backtracking and classic cases, both draft modes and no rewards: OK',flush=True)


def verify_robber_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'house-robber', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def rob(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='House Robber',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'house-robber')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='House Robber',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="rolling-dp"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('two rolling totals')
            panel.get_by_role('button',name='Practice rolling dp operations',exact=True).tap()
            choices=panel.locator('[data-robber-choice]')
            trace=panel.locator('[data-robber-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-robber-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__robberChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-robber-choice]');
                    window.__robberChoiceTouch={trusted:e.isTrusted,key:b?.dataset.robberChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__robberChoiceTouch')=={'trusted':True,'key':key}
            for key,result in [('init-zero','two_back = 0; prev = 0'),('skip-prev','skip = 3'),('take-two-back','take = 4'),('max-choice','best_here = 4')]:
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('overwrite-old')
            expect(trace).to_contain_text('two_back = 3; prev = 3 (wrong)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('two_back = 3; prev = 3 (wrong)')
            expect(panel.get_by_role('status')).to_contain_text('3 + 2 = 5')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('tuple-update'); expect(trace).to_contain_text('two_back = 2; prev = 3')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('return-prev')
            expect(trace).to_contain_text('[] → 0; [5] → 5; [0] → 0; [2, 1, 1, 2] → 4')
            expect(panel.get_by_role('status')).to_contain_text('constant number of running totals')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'house-robber-{width}-trace.png'))
            assert progress(page)==before,'House Robber operations must not edit coding progress or the draft'
            assert boundary()==ledger,'House Robber operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: House Robber six optional operations, native touch correction, reload, empty/zero/one and mixed-parity cases, both draft modes and no rewards: OK',flush=True)


def verify_merge_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'merge-intervals', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def merge_intervals(intervals):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Merge Intervals',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'merge-intervals')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Merge Intervals',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="sort-frontier"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('touching endpoints count as overlap')
            panel.get_by_role('button',name='Practice interval merge operations',exact=True).tap()
            choices=panel.locator('[data-merge-choice]')
            trace=panel.locator('[data-merge-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-merge-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.evaluate("""()=>{window.__mergeChoiceTouch=null;
                  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-merge-choice]');
                    window.__mergeChoiceTouch={trusted:e.isTrusted,key:b?.dataset.mergeChoice};},{once:true,capture:true});}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__mergeChoiceTouch')=={'trusted':True,'key':key}
            expect(choices).to_have_count(0)
            reveal.tap(); choose('empty-list')
            expect(trace).to_contain_text('merged = []')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('sorted-pairs')
            expect(trace).to_contain_text('first pair = (1, 4)')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('touch-separate')
            expect(trace).to_contain_text('4 >= 4 is True (wrongly separate)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('4 >= 4 is True (wrongly separate)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('strict-gap'); expect(trace).to_contain_text('4 > 4 is False')
            for key,result in [('fresh-pair','merged = [[1, 5], [8, 10]]'),('extend-max','merged = [[1, 10]]'),('finish-cost','[[0, 0], [2, 2]]; output O(n); sorted copy O(n)')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            expect(panel.get_by_role('status')).to_contain_text('sorted creates an O(n) copy even excluding output')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'merge-intervals-{width}-trace.png'))
            assert progress(page)==before,'Merge Intervals operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Merge Intervals operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Merge Intervals six optional operations, native touch correction, reload, touching, nested and zero-length cases, both draft modes and no rewards: OK',flush=True)


def verify_product_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'product-except-self', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def product_except_self(nums):\n    # keep my own draft\n    pass'
            editor.fill(draft); editor.blur()
            board=page.locator('[data-phone-practice]')
            entry=page.get_by_role('button',name='Think first',exact=True)
            panel=page.locator('[data-approach-practice]')
            entry.tap()
            expect(panel.get_by_role('heading',name='Product of Array Except Self',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            before=progress(page)
            # Skipping before any reveal must not count even as assisted exposure.
            panel.get_by_role('button',name='Write Python',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            assert not page.evaluate("()=>Object.hasOwn(state.approachPractice||{},'product-except-self')")
            entry.tap()
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.get_by_role('heading',name='Product of Array Except Self',exact=True)).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            page.wait_for_function('()=>!!Codeopolis.game?.state')
            def boundary():
                return page.evaluate("""()=>({current:state.current,money:state.money,research:state.research,hints:state.hints,
                  daily:state.daily.progress,rewards:state.codingRewards?.history||[],resources:Codeopolis.ConceptResources?.balances(state)||{},
                  scratch:localStorage.getItem('codeopolis.unaidedPython.v1'),dispatch:localStorage.getItem('codeopolis.dispatchTransfer.v1')})""")
            before=progress(page); ledger=boundary()
            entry.tap()
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="prefix-suffix"]').tap()
            expect(panel.get_by_role('status')).to_contain_text('O(1) extra space')
            panel.get_by_role('button',name='Practice prefix and suffix operations',exact=True).tap()
            choices=panel.locator('[data-product-choice]')
            trace=panel.locator('[data-product-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            def choose(key):
                b=panel.locator(f'[data-product-choice="{key}"]')
                b.scroll_into_view_if_needed()
                hit=b.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,size:Math.min(r.width,r.height),owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'] and hit['size']>=44,hit
                page.touchscreen.tap(hit['x'],hit['y'])
            expect(choices).to_have_count(0)
            reveal.tap(); choose('ones')
            expect(trace).to_contain_text('out = [1, 1, 1]; prefix = suffix = 1')
            panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0); reveal.tap(); choose('include-self')
            expect(trace).to_contain_text('out[1] = 6 (includes 3)')
            page.reload(wait_until='domcontentloaded')
            page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
            PHONE.show_challenge(page)
            expect(trace).to_contain_text('out[1] = 6 (includes 3)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            choose('store-prefix'); expect(trace).to_contain_text('out[1] = 2; prefix = 6')
            for key,result in [('reverse-range','indices: 2, 1, 0'),('combine-first','out[1] = 8; suffix = 12'),('zero-index','out = [0, 8, 0]'),('two-zeros','out = [0, 0, 0]')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0); reveal.tap(); choose(key)
                expect(trace).to_contain_text(result)
            expect(panel.get_by_role('status')).to_contain_text('Including the required n-element output list, space is O(n)')
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'product-except-self-{width}-trace.png'))
            assert progress(page)==before,'Product operations must not edit coding progress or the draft'
            assert boundary()==ledger,'Product operations must not change current job, resources, hint or scratch/dispatch unlocks'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before and boundary()==ledger
            print(f'{width}x{height}: Product of Array Except Self six optional operations, native touch correction, reload, one/two zero cases, both draft modes and no rewards: OK',flush=True)


def verify_subarray_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'min-subarray-len', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def min_subarray_len(target, nums):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Minimum Size Subarray Sum',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="positive-window"]').tap()
            panel.get_by_role('button',name='Practice positive sum window operations',exact=True).tap()
            choices=panel.locator('[data-subarray-choice]')
            trace=panel.locator('[data-subarray-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('setup','left = 0; total = 0; best = 5'),('expand','total = 11')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-subarray-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-subarray-choice="if-valid"]').tap()
            expect(trace).to_contain_text('left advances once; length 1 missed')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('left advances once; length 1 missed')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-subarray-choice="while-valid"]').tap()
            expect(trace).to_contain_text('valid lengths 4, 3, 2, 1')
            for key,result in [('measure','best = 1'),('drop-left','total = 10; left = 1'),('finish','0')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-subarray-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Minimum Size Subarray practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Minimum Size Subarray six concrete positive sum sliding-window operations, repeated shrink correction and both drafts without coding reward: OK',flush=True)


def verify_replacement_operations(browser,args):
    for width,height in ((320,390),(390,500)):
        with PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save', JSON.stringify({
                current:'character-replacement', quality:{onboardingDone:true}
              }));
            }""")
            boot(page,args.url)
            editor=page.locator('#challengeTab #editor')
            draft='def character_replacement(s, k):\n    # my independent draft\n    pass'
            editor.fill(draft);editor.blur()
            board=page.locator('[data-phone-practice]')
            page.locator('#challengeTab .pp-switch').get_by_role('button',name='Assemble',exact=True).tap()
            board.locator('[data-pp-tile]').first.tap()
            board.get_by_role('button',name='Add to end',exact=True).tap()
            piece=board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            before=progress(page)
            page.get_by_role('button',name='Think first',exact=True).tap()
            panel=page.locator('[data-approach-practice]')
            expect(panel.get_by_role('heading',name='Longest Repeating Character Replacement',exact=True)).to_be_visible()
            expect(panel.locator('[data-approach-choice]')).to_have_count(0)
            panel.get_by_role('button',name='Show choices',exact=True).tap()
            panel.locator('[data-approach-choice="frequency-budget"]').tap()
            panel.get_by_role('button',name='Practice replacement budget operations',exact=True).tap()
            choices=panel.locator('[data-replace-choice]')
            trace=panel.locator('[data-replace-trace]')
            reveal=panel.get_by_role('button',name='Show choices',exact=True)
            for key,result in [('setup','counts = {}; left = best = most_seen = 0'),('count','counts["A"] = 2'),('keep-bound','most_seen = 3')]:
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-replace-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
                panel.get_by_role('button',name='Next operation',exact=True).tap()
            expect(choices).to_have_count(0)
            reveal.tap()
            panel.locator('[data-replace-choice="budget-strict"]').tap()
            expect(trace).to_contain_text('2 >= 2 is True (wrong: budget is enough)')
            page.evaluate('window.renderChallenge()')
            expect(trace).to_contain_text('2 >= 2 is True (wrong: budget is enough)')
            panel.get_by_role('button',name='Try this step again',exact=True).tap()
            panel.locator('[data-replace-choice="budget"]').tap()
            expect(trace).to_contain_text('2 > 2 is False; with k=1 it is True')
            for key,result in [('drop','counts["A"] = 1; left = 1'),('best','best = 4')]:
                panel.get_by_role('button',name='Next operation',exact=True).tap()
                expect(choices).to_have_count(0)
                reveal.tap()
                panel.locator(f'[data-replace-choice="{key}"]').tap()
                expect(trace).to_contain_text(result)
            assert progress(page)==before,'Character Replacement practice must not pay coding rewards or count mastery'
            panel.get_by_role('button',name='Assemble',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece',piece)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(draft)
            assert progress(page)==before
            print(f'{width}x{height}: Character Replacement six concrete budget operations, equality guard correction and both drafts without coding reward: OK',flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--url', required=True)
    cli.add_argument('--runtime-cache', type=Path)
    cli.add_argument('--out', type=Path)
    cli.add_argument('--executable')
    cli.add_argument('--only-dispatch', action='store_true')
    cli.add_argument('--only-think', action='store_true')
    cli.add_argument('--only-anytime-python', action='store_true')
    cli.add_argument('--only-dictionary', action='store_true')
    cli.add_argument('--only-set', action='store_true')
    cli.add_argument('--only-queue', action='store_true')
    cli.add_argument('--only-recursion', action='store_true')
    cli.add_argument('--only-islands', action='store_true')
    cli.add_argument('--only-island-bfs', action='store_true')
    cli.add_argument('--only-three-sum', action='store_true')
    cli.add_argument('--only-final-stack', action='store_true')
    cli.add_argument('--only-heap', action='store_true')
    cli.add_argument('--only-linked', action='store_true')
    cli.add_argument('--only-schedule', action='store_true')
    cli.add_argument('--only-trie', action='store_true')
    cli.add_argument('--only-wildcard', action='store_true')
    cli.add_argument('--only-median', action='store_true')
    cli.add_argument('--only-temperatures', action='store_true')
    cli.add_argument('--only-course', action='store_true')
    cli.add_argument('--only-coin', action='store_true')
    cli.add_argument('--only-window', action='store_true')
    cli.add_argument('--only-min-window', action='store_true')
    cli.add_argument('--only-replacement', action='store_true')
    cli.add_argument('--only-valid-anagram', action='store_true')
    cli.add_argument('--only-minimum', action='store_true')
    cli.add_argument('--only-histogram', action='store_true')
    cli.add_argument('--only-last-stone', action='store_true')
    cli.add_argument('--only-middle-list', action='store_true')
    cli.add_argument('--only-reverse-list', action='store_true')
    cli.add_argument('--only-merge-lists', action='store_true')
    cli.add_argument('--only-redundant', action='store_true')
    cli.add_argument('--only-components', action='store_true')
    cli.add_argument('--only-same-tree', action='store_true')
    cli.add_argument('--only-invert-tree', action='store_true')
    cli.add_argument('--only-validate-bst', action='store_true')
    cli.add_argument('--only-kth-bst', action='store_true')
    cli.add_argument('--only-lca', action='store_true')
    cli.add_argument('--only-subsets', action='store_true')
    cli.add_argument('--only-valid-palindrome', action='store_true')
    cli.add_argument('--only-top-k-frequent', action='store_true')
    cli.add_argument('--only-combination-sum', action='store_true')
    cli.add_argument('--only-kth-largest', action='store_true')
    cli.add_argument('--only-meeting-rooms', action='store_true')
    cli.add_argument('--only-rotting-oranges', action='store_true')
    cli.add_argument('--only-min-path-sum', action='store_true')
    cli.add_argument('--only-partition-subset', action='store_true')
    cli.add_argument('--only-lis', action='store_true')
    cli.add_argument('--only-unique-paths', action='store_true')
    cli.add_argument('--only-decode-ways', action='store_true')
    cli.add_argument('--only-jump-game', action='store_true')
    cli.add_argument('--only-container-water', action='store_true')
    cli.add_argument('--only-group-anagrams', action='store_true')
    cli.add_argument('--only-search-rotated', action='store_true')
    cli.add_argument('--only-word-search', action='store_true')
    cli.add_argument('--only-robber', action='store_true')
    cli.add_argument('--only-merge', action='store_true')
    cli.add_argument('--only-product', action='store_true')
    cli.add_argument('--only-subarray', action='store_true')
    cli.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = getattr(p, args.engine).launch(executable_path=args.executable)
        if args.only_valid_anagram:
            verify_valid_anagram_operations(browser,args)
        elif args.only_minimum:
            verify_minimum_operations(browser,args)
        elif args.only_histogram:
            verify_histogram_operations(browser,args)
        elif args.only_last_stone:
            verify_last_stone_operations(browser,args)
        elif args.only_middle_list:
            verify_middle_list_operations(browser,args)
        elif args.only_reverse_list:
            verify_reverse_list_operations(browser,args)
        elif args.only_merge_lists:
            verify_merge_lists_operations(browser,args)
        elif args.only_redundant:
            verify_redundant_operations(browser,args)
        elif args.only_components:
            verify_components_operations(browser,args)
        elif args.only_same_tree:
            verify_same_tree_operations(browser,args)
        elif args.only_invert_tree:
            verify_invert_tree_operations(browser,args)
        elif args.only_validate_bst:
            verify_validate_bst_operations(browser,args)
        elif args.only_kth_bst:
            verify_kth_bst_operations(browser,args)
        elif args.only_lca:
            verify_lca_operations(browser,args)
        elif args.only_subsets:
            verify_subsets_operations(browser,args)
        elif args.only_valid_palindrome:
            verify_palindrome_operations(browser,args)
        elif args.only_top_k_frequent:
            verify_top_k_operations(browser,args)
        elif args.only_combination_sum:
            verify_combo_operations(browser,args)
        elif args.only_kth_largest:
            verify_kth_operations(browser,args)
        elif args.only_meeting_rooms:
            verify_meeting_operations(browser,args)
        elif args.only_rotting_oranges:
            verify_oranges_operations(browser,args)
        elif args.only_min_path_sum:
            verify_min_path_operations(browser,args)
        elif args.only_partition_subset:
            verify_partition_operations(browser,args)
        elif args.only_lis:
            verify_lis_operations(browser,args)
        elif args.only_unique_paths:
            verify_paths_operations(browser,args)
        elif args.only_decode_ways:
            verify_decode_operations(browser,args)
        elif args.only_jump_game:
            verify_jump_operations(browser,args)
        elif args.only_container_water:
            verify_container_operations(browser,args)
        elif args.only_group_anagrams:
            verify_anagram_group_operations(browser,args)
        elif args.only_search_rotated:
            verify_rotated_operations(browser,args)
        elif args.only_word_search:
            verify_word_operations(browser,args)
        elif args.only_robber:
            verify_robber_operations(browser,args)
        elif args.only_merge:
            verify_merge_operations(browser,args)
        elif args.only_product:
            verify_product_operations(browser,args)
        elif args.only_subarray:
            verify_subarray_operations(browser,args)
        elif args.only_replacement:
            verify_replacement_operations(browser,args)
        elif args.only_min_window:
            verify_min_window_operations(browser,args)
        elif args.only_window:
            verify_window_operations(browser,args)
        elif args.only_coin:
            verify_coin_operations(browser,args)
        elif args.only_course:
            verify_course_operations(browser,args)
        elif args.only_temperatures:
            verify_temperatures_operations(browser,args)
        elif args.only_median:
            verify_median_operations(browser,args)
        elif args.only_wildcard:
            verify_wildcard_operations(browser,args)
        elif args.only_trie:
            verify_trie_operations(browser,args)
        elif args.only_schedule:
            verify_schedule_operations(browser,args)
        elif args.only_linked:
            verify_linked_operations(browser,args)
        elif args.only_heap:
            verify_heap_operations(browser,args)
        elif args.only_dispatch:
            verify_dispatch(browser, args)
        elif args.only_final_stack:
            verify_final_stack(browser, args)
        elif args.only_anytime_python:
            verify_anytime_python_practice(browser,args)
        elif args.only_dictionary:
            verify_dictionary_operations(browser, args)
        elif args.only_three_sum:
            verify_three_sum(browser, args)
        elif args.only_island_bfs:
            verify_island_bfs(browser, args)
        elif args.only_islands:
            verify_island_guards(browser, args)
        elif args.only_recursion:
            verify_recursion_operations(browser, args)
        elif args.only_queue:
            verify_queue_operations(browser, args)
        elif args.only_set:
            verify_set_operations(browser, args)
        else:
            verify_think_first(browser, args)
            if not args.only_think:
                verify_dispatch(browser, args)
                verify(browser, args, True)
                verify(browser, args, False)
                verify_anytime_python_practice(browser, args)
                verify_dictionary_operations(browser, args)
                verify_set_operations(browser, args)
                verify_queue_operations(browser, args)
                verify_recursion_operations(browser, args)
                verify_island_guards(browser, args)
                verify_island_bfs(browser, args)
                verify_final_stack(browser, args)
                verify_three_sum(browser, args)
                verify_heap_operations(browser, args)
                verify_linked_operations(browser, args)
                verify_schedule_operations(browser, args)
                verify_trie_operations(browser, args)
                verify_wildcard_operations(browser, args)
                verify_median_operations(browser, args)
                verify_temperatures_operations(browser, args)
                verify_course_operations(browser, args)
                verify_coin_operations(browser, args)
                verify_window_operations(browser, args)
                verify_min_window_operations(browser, args)
                verify_replacement_operations(browser, args)
                verify_subarray_operations(browser, args)
                verify_product_operations(browser, args)
                verify_merge_operations(browser, args)
                verify_robber_operations(browser, args)
                verify_word_operations(browser, args)
                verify_rotated_operations(browser, args)
                verify_anagram_group_operations(browser, args)
                verify_container_operations(browser, args)
                verify_jump_operations(browser, args)
                verify_decode_operations(browser, args)
                verify_paths_operations(browser, args)
                verify_lis_operations(browser, args)
                verify_partition_operations(browser, args)
                verify_min_path_operations(browser, args)
                verify_oranges_operations(browser, args)
                verify_meeting_operations(browser, args)
                verify_kth_operations(browser, args)
                verify_combo_operations(browser, args)
                verify_top_k_operations(browser, args)
                verify_palindrome_operations(browser, args)
                verify_subsets_operations(browser, args)
                verify_lca_operations(browser, args)
                verify_kth_bst_operations(browser, args)
                verify_validate_bst_operations(browser, args)
                verify_invert_tree_operations(browser, args)
                verify_same_tree_operations(browser, args)
                verify_components_operations(browser, args)
                verify_redundant_operations(browser, args)
                verify_merge_lists_operations(browser, args)
                verify_reverse_list_operations(browser, args)
                verify_middle_list_operations(browser, args)
                verify_last_stone_operations(browser, args)
                verify_histogram_operations(browser, args)
                verify_minimum_operations(browser, args)
                verify_valid_anagram_operations(browser, args)
