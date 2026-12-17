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
DRAFT = 'def two_sum(nums, target):\n    pass  # keep my draft\n'
SUMMARY = """() => {
    const s=Codeopolis.game.state;
    return {active:s.current, draft:s.attempts['two-sum'], age:s.eraLevel, experience:s.xp,
      solved:s.solved, history:s.ageProgression?.history,
      townPractice:s.townCenterAdvancement?.practiceId, earned:s.learningResources?.earned};
}"""


def touch(page, button):
    button.scroll_into_view_if_needed()
    hit = button.evaluate("""el=>{
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,w:r.width,h:r.height,owned:el.contains(document.elementFromPoint(x,y))};
    }""")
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
                expect(panel.get_by_text('5 concepts practicing+ (0/5)',exact=True)).to_be_visible()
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


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--url',required=True)
    ap.add_argument('--browser')
    ap.add_argument('--out',type=Path)
    ap.add_argument('--observe-old',action='store_true')
    ap.add_argument('--proxy',action='store_true')
    args=ap.parse_args()
    with sync_playwright() as p:
        proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if args.proxy else None
        browser=p.chromium.launch(executable_path=args.browser,proxy=proxy,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        if args.observe_old:
            run(browser,args,320,390,1,[])
        else:
            run(browser,args,320,390,1,[],True)
            run(browser,args,390,500,2,[])
            run(browser,args,390,500,2,['three-sum'])
            run(browser,args,390,500,3,['three-sum'])
        browser.close()
