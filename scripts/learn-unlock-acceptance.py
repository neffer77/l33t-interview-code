#!/usr/bin/env python3
"""Follow an actual locked Learn mix to its current Town Center requirements."""
import argparse
import importlib.util
import json
import os
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + '.py'))
    helper = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helper)
    return helper


CITY = load('r14-browser-acceptance')
STARTER = load('code-to-city-probe')
DRAFT = 'def two_sum(nums, target):\n    pass  # keep my draft\n'
SUMMARY = """() => {
    const s=Codeopolis.game.state;
    return {active:s.current, draft:s.attempts['two-sum'], age:s.eraLevel, experience:s.xp,
      solved:s.solved, history:s.ageProgression?.history,
      townPractice:s.townCenterAdvancement?.practiceId, earned:s.learningResources?.earned};
}"""


def touch(page, button):
    # Ionic can still be finishing its scroll restoration after a tab switch.
    # Tap only once the live center belongs to this control.
    for _ in range(12):
        button.scroll_into_view_if_needed()
        hit = button.evaluate("""el=>{
          const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          const hit=document.elementFromPoint(x,y);
          return {x,y,w:r.width,h:r.height,owned:el.contains(hit),hit:hit?.tagName, id:hit?.id};
        }""")
        if hit['owned']:
            break
        page.wait_for_timeout(130)
    assert hit['owned'] and min(hit['w'],hit['h'])>=44, hit
    page.touchscreen.tap(hit['x'],hit['y'])


def run(browser, args, width, height, age, solves, protected=False):
    with browser.new_context(viewport={'width':width,'height':height}, device_scale_factor=1,
                             is_mobile=True, has_touch=True, reduced_motion='reduce',
                             ignore_https_errors=bool(args.proxy)) as context:
        page = context.new_page()
        seed={'quality':{'onboardingDone':True},'xp':200,'eraLevel':age,'current':'two-sum',
              'solved':solves,'attempts':{'two-sum':DRAFT}}
        if protected:
            seed['townCenterAdvancement']={'practiceId':'two-sum','history':[]}
        page.add_init_script("if(!localStorage.getItem('codeopolis-save')) localStorage.setItem('codeopolis-save', JSON.stringify("+json.dumps(seed)+"));")
        page.goto(args.url,wait_until='domcontentloaded')
        CITY.wait_city(page)
        page.wait_for_function("()=>!!Codeopolis.phaserCity?.ages")
        shell=page.locator('#codeopolisIonicShell')
        learn=shell.locator('ion-tab-button[data-tab="learning"]')
        code=shell.locator('ion-tab-button[data-tab="challenge"]')
        learn.tap()
        expect(shell).to_have_attribute('data-view','learning')
        playlist=page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
        select=playlist.get_by_role('combobox')
        choices=playlist.locator('#learningPlaylistChoices')
        action=choices.get_by_role('button',name='See Town Center requirements',exact=True)
        panel=page.get_by_role('dialog',name='Town Center',exact=True)
        for mix,needed in [('Graphs & Traversal','II'),('Dynamic Programming','III')]:
            select.select_option(label=mix)
            if age == 3 or (mix.startswith('Graphs') and 'three-sum' in solves):
                expect(action).to_have_count(0)
                expect(choices.get_by_role('button',name='Number of Islands' if mix.startswith('Graphs') else 'Decode Ways',exact=True)).to_be_visible()
                continue
            if args.observe_old:
                expect(choices).to_have_text('Advance your era to unlock this mix.')
                expect(action).to_have_count(0)
                print(f'Old {width}x{height}: generic {mix} lock, no action: reproduced',flush=True)
                continue
            expect(choices).to_contain_text(re.compile(r'\bAge '+needed+r'\b'))
            if mix.startswith('Graphs'):
                expect(choices).to_contain_text('3Sum')
            original=page.evaluate(SUMMARY)
            if protected:
                assert original['townPractice']=='two-sum',original
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                action.scroll_into_view_if_needed()
                page.screenshot(path=str(args.out/f'learn-{age}-{mix.split()[0]}-{width}x{height}.png'))
            touch(page,action)
            expect(panel).to_be_visible()
            if age==1:
                expect(panel.get_by_text('Your path to Age II',exact=True)).to_be_visible()
                expect(panel.locator('[data-township-row="introduced"]')).to_contain_text('0/3')
            else:
                expect(panel.get_by_text('Advance to Algorithms',exact=False).first).to_be_visible()
                # Later ages expose the same authoritative requirement as a named
                # row, exact count and accessible progress value instead of prose.
                practicing=panel.locator('[data-age-requirement="practicing"]')
                expect(practicing.get_by_text('Practicing concepts or higher',exact=True)).to_be_visible()
                expect(practicing.locator('[data-age-count]')).to_have_text('0/5')
                expect(practicing).to_have_attribute('data-complete','false')
                progress=practicing.get_by_role('progressbar',name='Practicing concepts or higher')
                expect(progress).to_have_attribute('value','0')
                expect(progress).to_have_attribute('max','5')
                expect(progress).to_have_attribute('aria-valuetext','0 of 5 required')
            expect(panel.locator('[data-advance-age]')).to_be_disabled()
            assert page.evaluate(SUMMARY)==original,(original,page.evaluate(SUMMARY))
            panel.get_by_role('button',name='Close',exact=True).tap()
            expect(panel).not_to_be_visible()
            learn.tap()
            expect(select).to_have_value('graphs' if mix.startswith('Graphs') else 'dp')
        code.tap()
        expect(page.locator('#challengeTab #editor')).to_have_value(DRAFT)
        if not args.observe_old:
            print(f'Learn unlock {width}x{height} Age {age}, protected={protected}, first Graph solve={bool(solves)}: actual requirements, saved draft, no advancement or rewards: OK',flush=True)


def starter_gate(browser, args):
    mixes = [('Graphs & Traversal', 'II'), ('Dynamic Programming', 'III')]

    def controls(page):
        shell = page.locator('#codeopolisIonicShell')
        learn = shell.locator('ion-tab-button[data-tab="learning"]')
        select = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist').get_by_role('combobox')
        return shell, learn, select, page.locator('#learningPlaylistChoices')

    def choose(page, mix, age):
        shell, learn, select, choices = controls(page)
        learn.tap()
        expect(shell).to_have_attribute('data-view', 'learning')
        select.select_option(label=mix)
        expect(choices).to_contain_text(re.compile(r'\bAge '+age+r'\b'))
        if age == 'II':
            expect(choices).to_contain_text('3Sum')
        return shell, choices

    def before_solve(page, editor):
        expect(page.locator('#challengeTab')).to_contain_text('Attempts 0 · passes 0')
        editor.fill(DRAFT)
        body = page.locator('body')
        modal = page.locator('#phase44TownCenter')
        baseline = page.evaluate(SUMMARY)
        money = STARTER.snapshot(page)['cash']
        old_failures = []
        for index, (mix, age) in enumerate(mixes):
            shell, choices = choose(page, mix, age)
            # On the old build, still tap what a real player is offered.
            touch(page, choices.locator('[data-playlist-town]'))
            expect(shell).to_have_attribute('data-view', 'city')
            if modal.evaluate("el=>el.matches(':modal') && el.getBoundingClientRect().height===0"):
                results = page.evaluate("""() => ['[data-codeopolis-home]', 'ion-tab-button[data-tab="learning"]', '[data-r4-earn]'].map(selector=>{
                    const node=document.querySelector(selector),r=node.getBoundingClientRect();
                    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.tagName;
                })""")
                old_failures.append((mix,results))
                page.reload(wait_until='domcontentloaded')
                CITY.wait_city(page)
                page.locator('#codeopolisIonicShell ion-tab-button[data-tab="challenge"]').tap()
                expect(editor).to_have_value(DRAFT)
                continue
            expect(body.locator('dialog:modal')).to_have_count(0)
            starter = page.locator('[data-r4-earn]')
            expect(starter).to_have_text(re.compile('Earn supplies for your first building'))
            # Footer and header must do more than exist: both actually navigate.
            shell.locator('ion-tab-button[data-tab="learning"]').tap()
            expect(shell).to_have_attribute('data-view','learning')
            select = controls(page)[2]
            expect(select).to_have_value('graphs' if age == 'II' else 'dp')
            expect(choices).to_contain_text('Place your first building')
            action = choices.get_by_role('button',name='Go to starter City',exact=True)
            touch(page, action)
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True)
                page.screenshot(path=str(args.out/f'learn-starter-{age}-320x390.png'))
            assert page.evaluate(SUMMARY)==baseline
            assert STARTER.snapshot(page)['cash']==money
            if index==0:
                shell.locator('[data-codeopolis-home]').tap()
            else:
                touch(page,starter)
            expect(shell).to_have_attribute('data-view', 'challenge')
            expect(editor).to_have_value(DRAFT)
        assert not old_failures, f'Hidden Town Center modal steals fresh City taps: {old_failures}'
        expect(page.locator('#challengeTab')).to_contain_text('Attempts 0 · passes 0')
        assert page.evaluate(SUMMARY)==baseline
        print('Fresh Learn requirements 320x390: both mixes leave no modal, header/footer/starter touch, draft and zero credit: OK',flush=True)

    def after_placement(page, placed_card, editor):
        modal = page.get_by_role('dialog',name='Town Center',exact=True)
        for mix, age in mixes:
            shell, choices = choose(page,mix,age)
            touch(page,choices.get_by_role('button',name='See Town Center requirements',exact=True))
            expect(shell).to_have_attribute('data-view','city')
            expect(modal.get_by_text('Your path to Age II',exact=True)).to_be_visible()
            expect(modal.locator('[data-advance-age]')).to_be_disabled()
            button=modal.get_by_role('button',name='Close',exact=True)
            touch(page,button)
            expect(modal).not_to_be_visible()
            expect(placed_card).to_be_visible()
        shell.locator('[data-codeopolis-home]').tap()
        expect(editor).to_have_value(STARTER.SOLUTION)
        assert STARTER.snapshot(page)['placed']==1
        assert page.evaluate(SUMMARY)['age']==1
        print('Built Learn requirements 320x390: real judged pass and paid House, both dialogs visible and dismissible, no age advancement: OK',flush=True)

    STARTER.run(browser,args.url,None,None,'house',entry='code',reduced_motion='reduce',
                viewport=(320,390),before_first_solve=before_solve,after_first_placement=after_placement)


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--url',required=True)
    ap.add_argument('--browser')
    ap.add_argument('--out',type=Path)
    ap.add_argument('--observe-old',action='store_true')
    ap.add_argument('--proxy',action='store_true')
    ap.add_argument('--starter-only',action='store_true')
    args=ap.parse_args()
    with sync_playwright() as p:
        proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if args.proxy else None
        browser=p.chromium.launch(executable_path=args.browser,proxy=proxy,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        if args.starter_only:
            starter_gate(browser,args)
        elif args.observe_old:
            run(browser,args,320,390,1,[])
        else:
            run(browser,args,320,390,1,[],True)
            run(browser,args,390,500,2,[])
            run(browser,args,390,500,2,['three-sum'])
            run(browser,args,390,500,3,['three-sum'])
            starter_gate(browser,args)
        browser.close()
