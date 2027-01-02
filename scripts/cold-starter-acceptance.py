#!/usr/bin/env python3
"""A real typed Two Sum pass while the City renderer request is held."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import importlib.util
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

spec = importlib.util.spec_from_file_location('city_probe', Path(__file__).with_name('code-to-city-probe.py'))
CITY = importlib.util.module_from_spec(spec)
spec.loader.exec_module(CITY)
PHASER = re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$')
LEDGER = """() => {
  const {state:s,world:w}=Codeopolis.game;
  return {cash:s.money, xp:s.xp, solved:s.solved, quest:s.daily.progress,
    grants:s.codingRewards?.solves||0, supplies:!!s.r4Construction?.starterSuppliesIssued,
    funding:(s.learningResources?.history||[]).filter(r=>r.concept==='Starter construction').length,
    placed:w.placedBuildings().map(b=>[b.id,b.x,b.y]), attempts:s.mastery['two-sum']?.attempts||0};
}"""


def run(browser, url, mode):
    size = (320,390) if mode == 'delayed' else (390,500)
    with browser.new_context(viewport={'width':size[0],'height':size[1]},has_touch=True,is_mobile=True,
                             service_workers='block',reduced_motion='reduce') as ctx:
        held = []
        ctx.route(PHASER, lambda req: held.append(req), times=1)
        page = ctx.new_page()
        page.goto(url+('&' if '?' in url else '?')+'start=code',wait_until='domcontentloaded')
        shell = page.locator('#codeopolisIonicShell')
        expect(shell).to_be_visible(timeout=25000)
        editor = page.locator('#challengeTab #editor')
        expect(editor).to_be_visible(timeout=15000)
        intro=page.locator('#qualityOnboarding')
        expect(intro).to_be_visible(timeout=12000)
        intro.get_by_role('button',name='Start building',exact=True).tap()
        expect(intro).not_to_be_visible(timeout=8000)
        submit = page.locator('#challengeTab').get_by_role('button',name='Submit mission',exact=True)
        expect(submit).to_be_enabled(timeout=45000)
        assert len(held)==1, 'renderer request must still be held'
        before=page.evaluate(LEDGER)
        assert before['xp']==before['grants']==before['quest']==0 and not before['solved'], before
        editor.fill('def two_sum(nums, target):\n    return [-1, -1]\n')
        submit.tap()
        expect(page.locator('#feedback')).to_contain_text('Visible tests failed',timeout=15000)
        wrong=page.evaluate(LEDGER)
        assert all(wrong[k]==before[k] for k in set(before)-{'attempts'}), wrong
        editor.fill(CITY.SOLUTION)
        submit.tap()
        drawer=page.locator('#rewardOverlay.show')
        expect(drawer).to_be_visible(timeout=20000)
        expect(drawer).to_contain_text('Two Sum')
        status=drawer.locator('[data-starter-handoff-status]')
        expect(status).to_have_text('Python passed. City is still loading. Your starter supplies are saved.',timeout=3000)
        expect(drawer.get_by_role('button',name='Choose your first building',exact=True)).to_be_disabled()
        won=page.evaluate(LEDGER)
        assert won['solved']==['two-sum'] and won['xp']==100 and won['quest']==1 and won['grants']==1 and won['supplies'] and won['placed']==[] and won['attempts']==2,won
        expect(shell).to_have_attribute('data-view','challenge')
        drawer.get_by_role('button',name='Close',exact=True).tap()
        recovery=page.locator('#coldStarterHandoff')
        expect(recovery).to_be_visible()
        if mode=='delayed':
            held.pop().continue_()
        else:
            # Simulate a persistent failure, including the bounded retry.
            retry_errors=[]
            def fail_retry(route):
                retry_errors.append(route.request.url)
                route.abort()
            ctx.route(PHASER,fail_retry,times=1)
            held.pop().abort()
            retry=recovery.get_by_role('button',name='Reload City',exact=True)
            expect(retry).to_be_enabled(timeout=16000)
            expect(recovery.locator('[data-starter-handoff-status]')).to_have_text('City couldn’t open. Reload to choose your building. Your Python pass is saved.')
            assert len(retry_errors)==1, 'Both renderer attempts must fail before Reload City'
            ctx.unroute(PHASER,fail_retry)
            retry.tap()
            expect(shell).to_be_visible(timeout=24000)
            expect(editor).to_have_value(CITY.SOLUTION)
        choose=recovery.get_by_role('button',name='Choose your first building',exact=True)
        expect(choose).to_be_enabled(timeout=25000)
        assert page.evaluate(LEDGER)==won, 'loading or recovering City cannot fund the same win twice'
        choose.tap()
        catalog=page.locator('#p1BuildingCatalog:not(.hidden)')
        expect(catalog.get_by_role('heading',name='Choose your first building',exact=True)).to_be_visible()
        choices=catalog.get_by_role('region',name='First building options',exact=True)
        expect(choices.locator('.p1-starter-job-preview')).to_have_count(2)
        expect(choices).to_contain_text('address records')
        expect(choices).to_contain_text('route signs')
        assert page.evaluate(LEDGER)==won
        if mode=='delayed':
            choices.locator('[data-build-id="park"]').tap()
            expect(page.locator('.p1-placement-hud')).to_contain_text('Tap an empty tile to place Recovery Park')
            tried=set()
            for _ in range(8):
                aim=next((p for p in CITY.R14.aimed_map_points(page) if (p['px'],p['py']) not in tried),None)
                assert aim, 'no uncovered ground'
                tried.add((aim['px'],aim['py']))
                tap_build(page,aim,allow_rejection=True)
                if page.evaluate(LEDGER)['placed']:
                    break
            placed=page.evaluate(LEDGER)
            assert len(placed['placed'])==1 and placed['placed'][0][0]=='park' and placed['grants']==won['grants'] and placed['funding']==won['funding'] and placed['cash']==won['cash']-143,placed
            expect(page.locator('.r4-start-panel[data-starter-building="park"]')).to_contain_text('Recovery Park placed')
        print(f'Cold typed starter {size[0]}x{size[1]} {mode}: real pass preserved, one funding, no auto-build, both previews'+(', actual paid Park' if mode=='delayed' else ', retry with saved draft')+': OK',flush=True)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--url',required=True)
    ap.add_argument('--browser')
    ap.add_argument('--mode',choices=('delayed','unavailable'))
    args=ap.parse_args()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.browser,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for condition in ([args.mode] if args.mode else ['delayed','unavailable']):
            run(b,args.url,condition)
        b.close()
