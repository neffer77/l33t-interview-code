#!/usr/bin/env python3
"""A paid Park's playlist problem offers regular practice and the named city job."""
import argparse
import importlib.util
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from startup_diagnostics import watch_startup, startup_failure, watch_ionic_delivery
from ionic_hold_server import IonicHoldServer
from contextlib import nullcontext

spec = importlib.util.spec_from_file_location('city_probe', Path(__file__).with_name('code-to-city-probe.py'))
PROBE = importlib.util.module_from_spec(spec)
spec.loader.exec_module(PROBE)
ACTION = 'Start Recovery Park job'
DRAFT = 'def is_valid(s):\n    # my stack draft\n    return False\n'


def check(page, _placed_card, editor, viewport, out, regular_only, slow_shell=False, coach=False, ionic_gate=None):
    shell = page.locator('#codeopolisIonicShell')
    playlist = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
    section = page.locator('#learningTab .learning-card').filter(has_text='Adaptive Coach').first if coach else playlist
    card = section.locator('.playlist-city-choice')
    job = card.get_by_role('button', name=ACTION, exact=True)
    normal = card.get_by_role('button', name='Practice: Valid Parentheses', exact=True)
    brief = page.locator('#challengeTab').get_by_text('City job: Check the bracket pairs in the park route signs.', exact=True)
    submit = page.locator('#challengeTab').get_by_role('button', name=re.compile('^(Submit mission|Re-submit)$'))
    reward = page.locator('#rewardOverlay')
    back = reward.get_by_role('button', name='Back to your block →', exact=True)

    def open_learn():
        PROBE.R14.switch_view(page, 'learning')
        expect(shell).to_have_attribute('data-view', 'learning')
        if not coach:
            playlist.get_by_role('combobox').select_option(label='Foundations Mix')
        expect(job).to_be_visible(timeout=6000)

    def touch_44(button):
        # Wait for the visible control to be stable and receive pointer events.
        # The real touch still uses the center of the actual 44px target.
        button.tap(trial=True, timeout=5000)
        box = button.evaluate("""el=>{
          const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          const hit=document.elementFromPoint(x,y);
          return {x,y,w:r.width,h:r.height,owned:el.contains(hit),hit:hit?.id||hit?.className};
        }""")
        assert box['owned'] and min(box['w'],box['h'])>=44,box
        page.touchscreen.tap(box['x'],box['y'])

    open_learn()
    expect(card).to_contain_text('Regular practice does not complete this city job')
    key = ('coach-' if coach else '') + '-'.join(map(str,viewport))
    if out:
        out.mkdir(parents=True,exist_ok=True)
        job.scroll_into_view_if_needed()
        page.screenshot(path=str(out / f'learn-park-{key}.png'))
    touch_44(normal)
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    expect(brief).not_to_be_visible()
    if regular_only:
        editor.fill(PROBE.SECOND_SOLUTION)
        expect(submit).to_be_enabled(timeout=45000)
        submit.tap()
        expect(reward.get_by_text('Valid Parentheses',exact=True)).to_be_visible(timeout=14000)
        expect(back).not_to_be_visible()
        assert page.evaluate('()=>!Codeopolis.game.state.r4Construction.neighborhoodCompletion')
        PROBE.R14.switch_view(page,'learning')
        expect(job).not_to_be_attached()
        if coach:
            expect(section.get_by_role('button',name='Practice highest priority',exact=True)).to_be_visible()
        print(f'Learn Park regular {key}: genuine judge, ordinary reward, no named receipt or stale job: OK',flush=True)
        return

    editor.fill(DRAFT)
    open_learn()
    touch_44(job)
    expect(brief).to_be_visible()
    expect(editor).to_have_value(DRAFT)
    expect(submit).to_be_enabled(timeout=45000)
    submit.tap()
    expect(page.locator('#challengeTab').get_by_text('Visible tests failed',exact=False).first).to_be_visible(timeout=14000)
    assert 'valid-parens' not in PROBE.snapshot(page)['solved']
    expect(back).not_to_be_visible()
    editor.fill(PROBE.SECOND_SOLUTION)
    submit.tap()
    expect(back).to_be_visible(timeout=14000)
    expect(reward.get_by_text('Park route signs checked',exact=True)).to_be_visible()
    after=PROBE.snapshot(page)
    # Hold Ionic on the second load. The loading surface must own the
    # viewport rather than exposing legacy or unfinished game controls.
    startup=page.locator('#mobileStartup')
    failures=watch_startup(page)
    delivery=watch_ionic_delivery(page) if slow_shell else None
    if slow_shell:
        assert ionic_gate is not None, 'Slow shell requires a real loopback HTTP gate for the staged site'
        ionic_gate.arm()
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_attached(timeout=20000)
    if slow_shell:
        assert ionic_gate.wait_held(3), f'Exactly one real Ionic entry must reach the server: {ionic_gate.snapshot()}'
        try:
            expect(startup).to_be_visible()
            expect(page.locator('main.app > .top')).not_to_be_visible()
            assert not shell.locator('ion-tab-bar').evaluate("bar=>bar.classList.contains('hydrated')")
            assert page.evaluate('''() => [[.2,.2],[.5,.5],[.8,.8]].every(([x,y]) =>
                !!document.elementFromPoint(innerWidth*x,innerHeight*y)?.closest('#mobileStartup'))''')
            assert ionic_gate.snapshot()['stage']=='held',ionic_gate.snapshot()
            assert not delivery.completed_entry(),delivery.snapshot()
        finally:
            ionic_gate.release()
        try:
            expect(shell.locator('ion-tab-bar')).to_have_class(re.compile(r'\bhydrated\b'),timeout=15000)
            expect(shell.locator('ion-content')).to_have_class(re.compile(r'\bhydrated\b'),timeout=15000)
            assert ionic_gate.wait_finished(2), f'Server did not finish the held real entry: {ionic_gate.snapshot()}'
            assert delivery.completed_entry(), 'held entry did not finish with actual HTTP200 browser delivery'
            assert ionic_gate.snapshot()['heldCount']==1,ionic_gate.snapshot()
        except Exception as error:
            raise AssertionError(f'Learn cold Ionic hydration failed after releasing one held request: {startup_failure(page, failures)}; Ionic network lifecycle: {delivery.snapshot()}; server lifecycle: {ionic_gate.snapshot()}') from error
    try:
        expect(startup).not_to_be_visible(timeout=20000)
    except Exception as error:
        raise AssertionError(f'Learn reload startup failed: {startup_failure(page, failures)}') from error
    expect(editor).to_have_value(PROBE.SECOND_SOLUTION,timeout=23000)
    if slow_shell:
        expect(shell.get_by_role('tab', name='City', exact=True)).to_be_visible()
        # Ionic slots the icon beside the inner role=tab anchor. Tapping the
        # outer control lets either visible target receive a real touch.
        touch_44(shell.locator('ion-tab-button[data-tab="city"]'))
    else:
        PROBE.R14.switch_view(page,'city')
    expect(shell).to_have_attribute('data-view','city',timeout=12000)
    find=shell.get_by_role('button',name='Find my last job',exact=True)
    expect(find).to_be_visible(timeout=12000)
    if slow_shell:
        position=find.evaluate('''el=>{
          const r=el.getBoundingClientRect(),tabs=document.querySelector('#codeopolisIonicTabs').getBoundingClientRect();
          return {top:r.top,bottom:r.bottom,tabsTop:tabs.top,tabsBottom:tabs.bottom,height:innerHeight};
        }''')
        assert 0<=position['top']<position['bottom']<=position['tabsTop']<=position['tabsBottom']<=position['height']+1,position
    touch_44(find)
    receipt=page.locator('#p1BuildingManager').get_by_role('region',name='Neighborhood jobs',exact=True)
    expect(receipt).to_contain_text('Park route signs checked')
    if slow_shell:
        print(f'Learn Park cold shell {key}: actual entry delivery {delivery.snapshot()["entry"]}; server {ionic_gate.snapshot()}; loader owns touch while Ionic is held; first visible City tap opens original receipt: OK',flush=True)
    now=PROBE.snapshot(page)
    for name in ('resources','solved','xp','placed'):
        assert now[name]==after[name],(name,now,after)
    PROBE.R14.switch_view(page,'learning')
    expect(job).not_to_be_attached()
    print(f'Learn Park city job {key}: 44px choices, same draft, real wrong/correct judge, exact receipt after reload and no extra reward: OK',flush=True)


def check_depot(page, placed_card, editor, viewport, out, building, regular_only, coach=False):
    title = 'Best Time to Buy and Sell Stock'
    building_name = 'Recovery Park' if building == 'park' else 'Housing Block'
    first_receipt = 'Park route signs checked' if building == 'park' else 'Address records checked'
    depot_receipt = 'Depot supply prices checked'
    brief = page.locator('#challengeTab').get_by_text(
        'City job: Help the depot plan when to buy and sell supplies.', exact=True)
    origin = "() => Codeopolis.game.state.r4Construction.neighborhoodJob || null"
    completion = "() => Codeopolis.game.state.r4Construction.neighborhoodCompletion"
    grants = "() => Codeopolis.game.state.codingRewards?.solves || 0"
    selection = "() => Codeopolis.game.world.world.selected"
    reward = page.locator('#rewardOverlay')
    back = reward.get_by_role('button', name='Back to your block →', exact=True)
    submit = page.locator('#challengeTab').get_by_role('button', name=re.compile('^(Submit mission|Re-submit)$'))
    playlist = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
    section = page.locator('#learningCoachChoice') if coach else playlist
    card = section.locator('.playlist-city-choice').filter(has_text=title)
    named = card.get_by_role('button', name='Start supply depot job', exact=True)
    regular = card.get_by_role('button', name=f'Practice: {title}', exact=True)
    key = ('coach-' if coach else '') + '-'.join(map(str, viewport))
    draft = 'def max_profit(prices):\n    return 0  # my ordinary Stock draft\n'
    solution = ('def max_profit(prices):\n    low, best = float("inf"), 0\n    for p in prices:\n'
                '        best = max(best, p - low)\n        low = min(low, p)\n    return best\n')

    def open_learn():
        PROBE.R14.switch_view(page, 'learning')
        playlist.get_by_role('combobox').select_option(label='Foundations Mix')

    def tap_44(button):
        button.scroll_into_view_if_needed()
        box = button.evaluate("""el=>{
          const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          return {x,y,w:r.width,h:r.height,owned:el.contains(document.elementFromPoint(x,y))};
        }""")
        assert box['owned'] and min(box['w'], box['h']) >= 44, box
        page.touchscreen.tap(box['x'], box['y'])

    # Finish the first job from the genuine paid starter using the real judge.
    placed_card.get_by_role('button', name='Start next coding job', exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    editor.fill(PROBE.SECOND_SOLUTION)
    expect(submit).to_be_enabled(timeout=60000)
    submit.tap()
    expect(back).to_be_visible(timeout=22000)
    back.tap()
    original = page.evaluate(completion)
    assert original['buildingId'] == building and 'depotChecked' not in original
    receipt = page.locator('#p1BuildingManager').get_by_role('region', name='Neighborhood jobs', exact=True)
    expect(receipt).to_contain_text(first_receipt)
    assert page.evaluate(origin) is None
    PROBE.R14.switch_view(page, 'learning')
    playlist.get_by_role('combobox').select_option(label='Adaptive Coach')
    expect(named).to_be_visible(timeout=4500)
    expect(playlist.locator('#learningPlaylistChoices > :first-child')).to_have_class('playlist-city-choice')
    open_learn()
    expect(named).to_be_visible(timeout=4500)
    expect(card).to_contain_text(building_name)
    expect(card).to_contain_text('Regular practice does not complete this city job')
    if out:
        out.mkdir(parents=True, exist_ok=True)
        card.scroll_into_view_if_needed()
        page.screenshot(path=str(out / f'learn-depot-{building}-{key}.png'))
    tap_44(regular)
    expect(editor).to_have_value(re.compile(r'^def max_profit\('))
    expect(brief).not_to_be_visible()
    assert page.evaluate(origin) is None
    baseline_grants = page.evaluate(grants)
    if regular_only:
        editor.fill(solution)
        expect(submit).to_be_enabled(timeout=60000)
        submit.tap()
        expect(reward.get_by_text(title, exact=True)).to_be_visible(timeout=22000)
        expect(back).not_to_be_visible()
        assert page.evaluate(completion) == original
        assert page.evaluate(grants) == baseline_grants + 1
        open_learn()
        expect(named).not_to_be_attached()
        expect(playlist.get_by_role('button', name=title, exact=True)).to_be_visible()
        print(f'Learn depot regular {building} {key}: real accepted Stock, ordinary payout, no local receipt; completed offer gone: OK', flush=True)
        return

    editor.fill(draft)
    editor.blur()
    board = page.locator('[data-phone-practice]')
    page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
    board.locator('[data-pp-tile]').first.tap()
    board.get_by_role('button', name='Add to end', exact=True).tap()
    piece = board.locator('[data-pp-piece]').get_attribute('data-pp-piece')
    board.get_by_role('button', name='Keep typed draft', exact=True).tap()
    expect(editor).to_have_value(draft)
    before = PROBE.snapshot(page)
    selected = page.evaluate(selection)
    open_learn()
    tap_44(named)
    expect(brief).to_be_visible()
    expect(editor).to_have_value(draft)
    assert page.evaluate(origin) == {**original, 'challengeId': 'max-profit'}
    assert page.evaluate(completion) == original
    assert page.evaluate(selection) == selected
    assert page.evaluate(grants) == baseline_grants
    after = PROBE.snapshot(page)
    for k in ('resources', 'xp', 'solved', 'structures'):
        assert after[k] == before[k], (k, after, before)
    page.locator('#challengeTab .pp-switch').get_by_role('button', name='Assemble', exact=True).tap()
    expect(board.locator('[data-pp-piece]')).to_have_attribute('data-pp-piece', piece)
    board.get_by_role('button', name='Keep typed draft', exact=True).tap()
    expect(editor).to_have_value(draft)
    expect(submit).to_be_enabled(timeout=60000)
    submit.tap()
    expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=22000)
    assert page.evaluate(completion) == original and page.evaluate(grants) == baseline_grants
    expect(back).not_to_be_visible()
    editor.fill(solution)
    submit.tap()
    expect(back).to_be_visible(timeout=22000)
    assert page.evaluate(completion) == {**original, 'depotChecked': True}
    assert page.evaluate(grants) == baseline_grants + 1
    back.tap()
    expect(receipt).to_contain_text(first_receipt)
    expect(receipt).to_contain_text(depot_receipt)
    after_win = PROBE.snapshot(page)
    page.reload(wait_until='domcontentloaded')
    PROBE.R14.wait_city(page)
    PROBE.R14.switch_view(page, 'city')
    page.get_by_role('button', name='Find my last job', exact=True).tap()
    expect(receipt).to_contain_text(depot_receipt)
    assert page.evaluate(completion) == {**original, 'depotChecked': True}
    assert page.evaluate(grants) == baseline_grants + 1
    assert PROBE.snapshot(page)['resources'] == after_win['resources']
    open_learn()
    expect(named).not_to_be_attached()
    expect(playlist.get_by_role('button', name=title, exact=True)).to_be_visible()
    print(f'Learn depot city job {building} {key}: separate 44px choices, both drafts, real wrong/correct judge, original receipt and one payout after reload: OK', flush=True)


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--url',required=True)
    ap.add_argument('--out',type=Path)
    ap.add_argument('--browser')
    ap.add_argument('--viewport',nargs=2,type=int)
    ap.add_argument('--regular-only',action='store_true')
    ap.add_argument('--depot',action='store_true')
    ap.add_argument('--coach',action='store_true')
    ap.add_argument('--proxy-server')
    ap.add_argument('--slow-shell-reload',action='store_true')
    ap.add_argument('--slow-shell-site-dir',type=Path,help='Serve exact staged site through a test-only direct HTTP entry hold')
    args=ap.parse_args()
    if args.slow_shell_reload and args.slow_shell_site_dir is None:
        ap.error('--slow-shell-reload requires --slow-shell-site-dir with the exact staged site')
    sizes=[tuple(args.viewport)] if args.viewport else [(320,390),(390,500)]
    with sync_playwright() as p:
        launch_args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        if args.proxy_server:
            launch_args.extend([f'--proxy-server={args.proxy_server}','--proxy-bypass-list=localhost,127.0.0.1'])
        browser=p.chromium.launch(executable_path=args.browser,args=launch_args)
        for size in sizes:
            building = 'house' if args.depot and not args.regular_only and size[0] == 390 else 'park'
            server=IonicHoldServer(args.slow_shell_site_dir) if args.slow_shell_reload else nullcontext(None)
            with server as gate:
                def after_placement(page, card, editor):
                    if args.depot:
                        check_depot(page,card,editor,size,args.out,building,args.regular_only,args.coach)
                    else:
                        check(page,card,editor,size,args.out,args.regular_only,args.slow_shell_reload,args.coach,gate)
                PROBE.run(browser,gate.url if gate else args.url,None,None,building,entry='code',reduced_motion='reduce',
                          viewport=size,after_first_placement=after_placement)
        browser.close()
