#!/usr/bin/env python3
"""Fresh real judged city progression, truthful Skill Graph and mobile/desktop navigation."""
import argparse
import importlib.util
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
import re

spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)

def capture(page,out,name):
    if out:
        page.screenshot(path=str(out/name),timeout=10000)

def mobile_tab(page,view):
    shell=page.locator('#codeopolisIonicShell')
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap()
    expect(shell).to_have_attribute('data-view',view)

def skill_row(root,name):
    return root.locator(f'.p26-skill:has(> div > span:text-is("{name}"))')

def check_skills(root):
    for name in ('Dictionary lookup','Stack semantics','Linear scan','Binary search'):
        row=skill_row(root,name)
        expect(row).to_contain_text('Solved')
        expect(row).to_contain_text('accepted')
    expect(skill_row(root,'Set membership')).to_contain_text('Unseen')
    expect(skill_row(root,'Time complexity')).to_contain_text('Unseen')
    expect(root).to_contain_text('not proof of interview readiness')

def route(browser,args):
    with browser.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block') as ctx:
        page=ctx.new_page()
        move.build_actual_park(page,args.url)
        manager=page.locator('#p1BuildingManager')
        if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
        mobile_tab(page,'stats')
        if args.observe_old:
            assert not page.locator('#skillEvidenceProgress').count()
            capture(page,args.out,'before-mobile-progress.png')
            print('Old phone Progress has no Skill Graph entry',flush=True)
        else:
            card=page.locator('#skillEvidenceProgress');expect(card).to_be_visible()
            summary=card.locator('summary');expect(summary).to_be_visible()
            assert summary.bounding_box()['height']>=44
            summary.tap()
            expect(card).to_have_attribute('open','')
            check_skills(card)
            expect(card).to_contain_text('4 independent accepted problems')
            capture(page,args.out,'mobile-skills.png')
            snapshot=card.locator('.p26-summary').inner_text()
            page.reload(wait_until='domcontentloaded')
            expect(page.locator('#codeopolisIonicShell')).to_be_visible(timeout=30000)
            mobile_tab(page,'stats');card=page.locator('#skillEvidenceProgress')
            if card.get_attribute('open') is None:card.locator('summary').tap()
            check_skills(card);assert card.locator('.p26-summary').inner_text()==snapshot
            # Genuine replay on the currently solved Binary Search mission must not
            # duplicate evidence or change Solved to Mastered after acceptance.
            mobile_tab(page,'challenge')
            editor=page.locator('#challengeTab #editor')
            expect(editor).to_be_visible(timeout=15000)
            editor.fill(move.starter.SHELF_SOLUTION);editor.blur()
            submit=page.locator('#challengeTab').get_by_role('button',name='Re-submit',exact=True)
            expect(submit).to_be_enabled(timeout=60000);submit.tap()
            reward=page.locator('#rewardOverlay.show')
            expect(reward).to_contain_text('REVIEW COMPLETE',timeout=25000)
            expect(reward.locator('.reward-kicker')).to_have_text('PRACTICE REVIEW')
            reward.get_by_role('button',name='Close',exact=True).tap()
            mobile_tab(page,'stats');card=page.locator('#skillEvidenceProgress')
            if card.get_attribute('open') is None:card.locator('summary').tap()
            check_skills(card);assert card.locator('.p26-summary').inner_text()==snapshot
            expect(skill_row(card,'Binary search')).to_contain_text('1 accepted problem')
            expect(card).to_contain_text('4 independent accepted problems')
            page.set_viewport_size({'width':320,'height':390})
            expect(card.locator('summary')).to_be_visible()
            box=card.bounding_box();assert 0<=box['x'] and box['x']+box['width']<=320
            check_skills(card)
            capture(page,args.out,'mobile-320-skills.png')
            print('390×500 and 320×390 Progress: true judged dictionary, stack, scan and binary tags, same after cold reload and judged repeat: OK',flush=True)
        storage=ctx.storage_state()
    with browser.new_context(viewport={'width':1280,'height':800},service_workers='block',reduced_motion='reduce',storage_state=storage) as desktop:
        page=desktop.new_page();page.goto(args.url,wait_until='domcontentloaded')
        skills=page.get_by_role('button',name=re.compile('Skills$'))
        expect(skills).to_be_visible(timeout=30000);skills.click()
        root=page.locator('#curriculumTab');expect(root).to_be_visible()
        if args.observe_old:
            expect(root.locator('.p26-skill')).to_have_count(30)
            expect(root.locator('.p26-unseen')).to_have_count(30)
            capture(page,args.out,'before-desktop-graph.png')
            print('Old desktop: four genuine accepted missions, all 30 Unseen: reproduced',flush=True)
        else:
            check_skills(root);capture(page,args.out,'desktop-skills.png')
            page.reload(wait_until='domcontentloaded')
            expect(skills).to_be_visible(timeout=25000);skills.click();check_skills(root)
            print('1280×800 Skills: same genuinely earned save, dated evidence persists and no false Set credit: OK',flush=True)

def practice_only(browser,args):
    for mode in ('assembled','coached'):
        with browser.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block') as ctx:
            page=ctx.new_page();page.goto(args.url,wait_until='domcontentloaded')
            shell=page.locator('#codeopolisIonicShell');expect(shell).to_be_visible(timeout=30000)
            start=page.get_by_role('button',name='Start building',exact=True)
            if start.is_visible():start.tap()
            move.starter.R14.wait_city(page)
            mobile_tab(page,'learning')
            drill=page.locator('section.learning-card').filter(has_text='Recall Drill')
            drill.get_by_role('button',name='To trade extra memory for fast lookup',exact=True).tap()
            expect(drill).to_contain_text('Recall accuracy: 100% (1/1)')
            mobile_tab(page,'stats')
            card=page.locator('#skillEvidenceProgress');expect(card.locator('summary')).to_contain_text('0/31')
            mobile_tab(page,'challenge')
            if mode=='assembled':
                page.get_by_role('button',name='Assemble',exact=True).tap()
                panel=page.locator('[data-phone-practice]')
                for piece in ('seen','loop','need','found','remember','no'):
                    panel.locator(f'[data-pp-tile="{piece}"]').tap()
                    panel.get_by_role('button',name='Add to end',exact=True).tap()
                run=panel.get_by_role('button',name='Run examples',exact=True)
                check=panel.get_by_role('button',name='Check solution',exact=True)
                expect(run).to_be_enabled(timeout=60000);run.tap()
                expect(panel.get_by_role('status')).to_contain_text('Examples passed',timeout=20000)
                check.tap()
                expect(panel.get_by_role('status')).to_contain_text('Supply order filled',timeout=30000)
            else:
                page.get_by_role('button',name='Think first',exact=True).tap()
                panel=page.locator('[data-approach-practice]')
                panel.get_by_role('button',name='Show choices',exact=True).tap()
                panel.get_by_role('button',name='A set of earlier values',exact=True).tap()
                panel.get_by_role('button',name='Write Python',exact=True).tap()
                editor=page.locator('#challengeTab #editor');expect(editor).to_be_visible()
                editor.fill(move.starter.SOLUTION);editor.blur()
                submit=page.locator('#challengeTab').get_by_role('button',name='Submit mission',exact=True)
                expect(submit).to_be_enabled(timeout=60000);submit.tap()
                reward=page.locator('#rewardOverlay.show')
                expect(reward).to_contain_text('COACHED SOLVE',timeout=30000)
                reward.get_by_role('button',name='Close',exact=True).tap()
            mobile_tab(page,'stats');card=page.locator('#skillEvidenceProgress')
            expect(card.locator('summary')).to_contain_text('0/31')
            card.locator('summary').tap()
            expect(skill_row(card,'Dictionary lookup')).to_contain_text('Unseen')
            capture(page,args.out,mode+'-not-independent.png')
            page.reload(wait_until='domcontentloaded')
            expect(shell).to_be_visible(timeout=30000);mobile_tab(page,'stats')
            expect(card.locator('summary')).to_contain_text('0/31')
            print(f'390×500 fresh {mode} + real Recall: no independent credit, including after reload: OK',flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--url',required=True);p.add_argument('--chromium-path');p.add_argument('--canvas-runtime',action='store_true');p.add_argument('--out',type=Path);p.add_argument('--observe-old',action='store_true');args=p.parse_args()
    if args.out:args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium_path,args=['--no-sandbox']+(['--disable-gpu','--disable-webgl'] if args.canvas_runtime else ['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
        route(browser,args)
        if not args.observe_old:practice_only(browser,args)
        browser.close()
