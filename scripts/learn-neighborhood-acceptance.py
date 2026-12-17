#!/usr/bin/env python3
"""A paid Park's playlist problem offers regular practice and the named city job."""
import argparse
import importlib.util
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

spec = importlib.util.spec_from_file_location('city_probe', Path(__file__).with_name('code-to-city-probe.py'))
PROBE = importlib.util.module_from_spec(spec)
spec.loader.exec_module(PROBE)
ACTION = 'Start Recovery Park job'
DRAFT = 'def is_valid(s):\n    # my stack draft\n    return False\n'


def check(page, _placed_card, editor, viewport, out, regular_only, slow_shell=False):
    shell = page.locator('#codeopolisIonicShell')
    playlist = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
    card = playlist.locator('.playlist-city-choice')
    job = card.get_by_role('button', name=ACTION, exact=True)
    normal = card.get_by_role('button', name='Practice: Valid Parentheses', exact=True)
    brief = page.locator('#challengeTab').get_by_text('City job: Check the bracket pairs in the park route signs.', exact=True)
    submit = page.locator('#challengeTab').get_by_role('button', name=re.compile('^(Submit mission|Re-submit)$'))
    reward = page.locator('#rewardOverlay')
    back = reward.get_by_role('button', name='Back to your block →', exact=True)

    def open_learn():
        PROBE.R14.switch_view(page, 'learning')
        expect(shell).to_have_attribute('data-view', 'learning')
        playlist.get_by_role('combobox').select_option(label='Foundations Mix')
        expect(job).to_be_visible()

    def touch_44(button):
        button.scroll_into_view_if_needed()
        box = button.evaluate("""el=>{
          const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          return {x,y,w:r.width,h:r.height,owned:el.contains(document.elementFromPoint(x,y))};
        }""")
        assert box['owned'] and min(box['w'],box['h'])>=44,box
        page.touchscreen.tap(box['x'],box['y'])

    open_learn()
    expect(card).to_contain_text('Regular practice does not complete this city job')
    key = '-'.join(map(str,viewport))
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
    # Delay only the second load of the shell's custom elements. The same
    # production CSS, paid plot, and judge result must work before hydration.
    held=[]
    ionic_module=re.compile(r"/(?:dist/ionic/)?ionic\.esm\.js$")
    if slow_shell:
        page.route(ionic_module, lambda route: held.append(route))
    page.reload(wait_until='domcontentloaded')
    expect(editor).to_have_value(PROBE.SECOND_SOLUTION,timeout=23000)
    PROBE.R14.switch_view(page,'city')
    find=page.get_by_role('button',name='Find my last job',exact=True)
    expect(find).to_be_visible(timeout=12000)
    if slow_shell:
        # Allow the lazy loader to dispatch its request, but never release it
        # before the first tap. There is no wait for the viewport to hydrate.
        for _ in range(60):
            if held: break
            page.wait_for_timeout(50)
        assert held, 'the Ionic module must actually be delayed for the cold-reload check'
        assert not shell.locator('ion-tab-bar').evaluate("bar=>bar.classList.contains('hydrated')")
        position=find.evaluate('''el=>{
          const r=el.getBoundingClientRect(),tabs=document.querySelector('#codeopolisIonicTabs').getBoundingClientRect();
          return {top:r.top,bottom:r.bottom,tabsTop:tabs.top,tabsBottom:tabs.bottom,height:innerHeight};
        }''')
        assert 0<=position['top']<position['bottom']<=position['tabsTop']<=position['tabsBottom']<=position['height']+1,position
    touch_44(find)
    receipt=page.locator('#p1BuildingManager').get_by_role('region',name='Neighborhood jobs',exact=True)
    expect(receipt).to_contain_text('Park route signs checked')
    if slow_shell:
        for request in held: request.continue_()
        page.unroute(ionic_module)
        expect(shell.locator('ion-tab-bar')).to_have_class(re.compile(r'\bhydrated\b'),timeout=15000)
        expect(receipt).to_contain_text('Park route signs checked')
        print(f'Learn Park cold shell {key}: first tap before Ionic hydration opened receipt; same after hydration: OK',flush=True)
    now=PROBE.snapshot(page)
    for name in ('resources','solved','xp','placed'):
        assert now[name]==after[name],(name,now,after)
    PROBE.R14.switch_view(page,'learning')
    expect(job).not_to_be_attached()
    print(f'Learn Park city job {key}: 44px choices, same draft, real wrong/correct judge, exact receipt after reload and no extra reward: OK',flush=True)


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--url',required=True)
    ap.add_argument('--out',type=Path)
    ap.add_argument('--browser')
    ap.add_argument('--viewport',nargs=2,type=int)
    ap.add_argument('--regular-only',action='store_true')
    ap.add_argument('--slow-shell-reload',action='store_true')
    args=ap.parse_args()
    sizes=[tuple(args.viewport)] if args.viewport else [(320,390),(390,500)]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.browser,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for size in sizes:
            PROBE.run(browser,args.url,None,None,'park',entry='code',reduced_motion='reduce',
                      viewport=size,after_first_placement=lambda pg,card,editor:check(pg,card,editor,size,args.out,args.regular_only,args.slow_shell_reload))
        browser.close()
