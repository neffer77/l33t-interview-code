#!/usr/bin/env python3
"""Take short approach reps on a touch viewport and submit a real city job."""
import argparse
import importlib.util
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


def verify(browser, args, use_approach):
    with PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality: {onboardingDone: true}}));
        }""")
        boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        entry = page.get_by_role('button', name='Pick an approach', exact=True)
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
            expect(panel.locator('[data-approach-choice]')).to_have_count(3)
            expect(panel.get_by_role('status')).to_be_empty()
            panel.get_by_role('button', name='A set of earlier values', exact=True).tap()
            expect(panel.get_by_role('status')).to_contain_text('cannot give you its index')
            expect(panel.locator('[data-approach-choice="map"]')).to_be_disabled()
            panel.get_by_role('button', name='Contains Duplicate', exact=True).tap()
            expect(panel.get_by_role('heading', name='Contains Duplicate', exact=True)).to_be_visible()
            panel.get_by_role('button', name='A set of values already seen', exact=True).tap()
            expect(panel.get_by_role('status')).to_contain_text('Membership is all you need')
            panel.get_by_role('button', name='Number of Islands', exact=True).tap()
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
            panel.get_by_role('button', name='Back to Two Sum', exact=True).tap()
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


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--url', required=True)
    cli.add_argument('--runtime-cache', type=Path)
    cli.add_argument('--out', type=Path)
    cli.add_argument('--executable')
    cli.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = getattr(p, args.engine).launch(executable_path=args.executable)
        verify(browser, args, True)
        verify(browser, args, False)
