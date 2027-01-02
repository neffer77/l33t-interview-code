#!/usr/bin/env python3
"""A paid starter must be cancellable on the real desktop map."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import importlib.util
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

spec = importlib.util.spec_from_file_location('starter', Path(__file__).with_name('code-to-city-probe.py'))
starter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(starter)


def run(browser, url, width, height, building, name):
    with browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce') as ctx:
        page = ctx.new_page()
        page.goto(url, wait_until='domcontentloaded')
        welcome = page.get_by_role('button', name='Start building', exact=True)
        if welcome.is_visible():
            welcome.click()
        editor = page.locator('#challengeTab #editor')
        submit = page.get_by_role('button', name='Submit mission', exact=True)
        editor.fill(starter.SOLUTION)
        expect(submit).to_be_enabled(timeout=65000)
        submit.click()
        reward = page.locator('#rewardOverlay')
        reward.get_by_role('button', name=re.compile('^Choose your first building')).click(timeout=35000)
        catalog = page.locator('#p1BuildingCatalog')
        choice = catalog.locator(f'[data-build-id="{building}"]')
        before = starter.snapshot(page)
        choice.click()
        hud = page.locator('.p1-placement-hud')
        cancel = hud.get_by_role('button', name='Cancel', exact=True)
        toolbar = page.locator('#cityToolbar')
        expect(hud).to_contain_text(f'Tap an empty tile to place {name}')
        expect(cancel).to_be_visible()
        expect(toolbar).to_be_visible()
        metrics = cancel.evaluate("""b => {
          const r=b.getBoundingClientRect(),t=document.querySelector('#cityToolbar').getBoundingClientRect();
          const owner=(x,y)=>document.elementFromPoint(x,y);
          const samples=[.1,.5,.9].flatMap(f=>[.1,.5,.9].map(g=>owner(r.x+f*r.width,r.y+g*r.height)));
          return {above:r.bottom<=t.top, height:r.height, owned:samples.every(e=>b.contains(e)),
            blockers:samples.map(e=>e?.className||e?.tagName||null)};
        }""")
        assert metrics['above'] and metrics['owned'] and metrics['height']>=44, ('Cancel must be above the toolbar and own its full button face', width, metrics)
        paid = starter.snapshot(page)
        assert before['cash']-paid['cash']=={'house':99, 'park':143}[building]
        assert paid['placed']==0 and before['starterGrants']==paid['starterGrants']==1
        zoom = toolbar.get_by_role('button', name='Zoom in', exact=True)
        camera_box = zoom.bounding_box()
        zoom.click()
        expect(cancel).to_be_visible()
        assert starter.snapshot(page)==paid, 'A camera click is not a map placement or spend'
        cancel.click()
        expect(cancel).to_be_hidden()
        assert zoom.bounding_box()==camera_box, 'The desktop camera controls must not move when placement ends'
        panel = page.locator('.r4-start-panel')
        expect(panel).to_contain_text(f'{name} is already paid for')
        assert starter.snapshot(page)==paid

        def resume():
            panel.get_by_role('button', name=re.compile('Open Build$')).click()
            expect(choice).to_have_accessible_name(f'Place your paid {name}')
            choice.click()
            expect(cancel).to_be_visible()
            assert starter.snapshot(page)==paid, 'Restoring the picker cannot buy the same choice twice'

        resume()
        cancel.focus()
        expect(cancel).to_be_focused()
        page.keyboard.press('Enter')
        expect(cancel).to_be_hidden()
        expect(panel).to_contain_text(f'{name} is already paid for')
        resume()
        starter.R14.wait_city(page)
        target=starter.R14.aimed_map_points(page)[0]
        tap_build(page,target,mouse=True)
        expect(cancel).to_be_hidden()
        placement=starter.snapshot(page)
        assert placement['structures']==[{'id':building,'x':target['x'],'y':target['y']}], placement
        assert placement['cash']==paid['cash'] and placement['resources']==paid['resources']
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("() => !!window.Codeopolis?.game?.world && Codeopolis.game.world.placedBuildings().length===1")
        restored=starter.snapshot(page)
        assert restored['structures']==placement['structures'] and restored['resources']==paid['resources']
        assert restored['cash']==paid['cash'] and restored['starterGrants']==1
        print(f'Desktop paid starter Cancel {width}x{height} {building}: mouse and keyboard, camera stays usable, paid resume, one placement and reload: OK', flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--chromium-path')
    args=parser.parse_args()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.chromium_path,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        run(b,args.url,1280,800,'park','Recovery Park')
        run(b,args.url,1440,900,'house','Housing Block')
        b.close()
