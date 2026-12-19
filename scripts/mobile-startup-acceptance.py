#!/usr/bin/env python3
"""Cold start must not paint legacy Chrome on the actual mobile site."""
import argparse
import base64
from pathlib import Path
import re
from playwright.sync_api import expect, sync_playwright

STARTUP = '#mobileStartup'
LEGACY = 'main.app > .top'
SHELL = '#codeopolisIonicShell'
PHASER = re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$')

def tap_tab(shell, name, view):
    expect(shell.get_by_role('tab', name=name, exact=True)).to_be_visible()
    # The visible slotted icon and label both belong to the outer native tab.
    shell.locator(f'ion-tab-button[data-tab="{view}"]').tap(timeout=8000)


def slow_launch(browser, url, output):
    with browser.new_context(viewport={'width': 390, 'height': 650}, is_mobile=True,
                             has_touch=True, service_workers='block') as context:
        p = context.new_page()
        # Hold the two startup phases independently; no code or save is injected.
        held = {}
        def pause(route):
            key = 'game' if '/codeopolis-runtime.js' in route.request.url else 'ionic'
            held[key] = route
        startup_requests = re.compile(r'/(?:codeopolis-runtime\.js|ionic\.esm\.js)(?:\?|$)')
        p.route(startup_requests, pause)
        # Fast City boot retires the old welcome. Hold its renderer so the
        # slow first-visit route has the same timing on public and local.
        renderer = []
        p.route(PHASER, lambda route: renderer.append(route), times=1)
        p.goto(url, wait_until='commit')
        p.wait_for_function("document.querySelector('#cityCanvas') !== null")
        for _ in range(40):
            if 'game' in held:
                break
            p.wait_for_timeout(100)
        assert 'game' in held, 'expected the packaged browser runtime request'
        legacy = p.locator(LEGACY)
        expect(legacy, 'Legacy branding must not paint while the game bundle is held').not_to_be_visible()
        expect(p.locator(STARTUP)).to_contain_text('Opening Codeopolis')
        if output:
            cdp = context.new_cdp_session(p)
            shot = cdp.send('Page.captureScreenshot', {'format': 'png'})
            (output / 'mobile-startup-pending.png').write_bytes(base64.b64decode(shot['data']))
            cdp.detach()
        held.pop('game').continue_()
        for _ in range(120):
            if 'ionic' in held:
                break
            p.wait_for_timeout(100)
        assert 'ionic' in held, 'expected the Ionic module request'
        expect(p.locator(STARTUP)).to_be_visible()
        expect(legacy).not_to_be_visible()
        held.pop('ionic').continue_()
        shell = p.locator(SHELL)
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=25000)
        expect(p.locator(STARTUP)).not_to_be_visible(timeout=25000)
        expect(legacy).not_to_be_visible()
        expect(shell.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
        # Fresh players must finish the real welcome before touching the tabs.
        welcome = p.locator('#qualityOnboarding')
        start = welcome.get_by_role('button', name='Start building', exact=True)
        expect(start).to_be_visible(timeout=25000)
        start.tap()
        expect(welcome).not_to_be_visible()
        assert len(renderer) == 1, 'expected a held City renderer on first visit'
        renderer.pop().continue_()
        print('Mobile startup 390x650: first-run welcome accepted real touch: OK', flush=True)
        editor = shell.locator('#editor')
        draft = 'def two_sum(nums, target):\n    # My mobile draft\n    pass'
        editor.fill(draft)
        editor.blur()
        tap_tab(shell, 'Learn', 'learning')
        expect(shell).to_have_attribute('data-view', 'learning')
        tap_tab(shell, 'City', 'city')
        expect(shell).to_have_attribute('data-view', 'city')
        expect(shell.locator('#phaserCityHost canvas')).to_be_visible(timeout=25000)
        tap_tab(shell, 'Code', 'challenge')
        expect(editor).to_have_value(draft)
        p.unroute(startup_requests, pause)
        p.reload(wait_until='commit')
        expect(shell).to_have_attribute('data-view', 'challenge', timeout=25000)
        expect(p.locator(STARTUP)).not_to_be_visible(timeout=25000)
        expect(editor).to_have_value(draft)
        expect(welcome).not_to_be_visible()
        if output:
            p.screenshot(path=str(output / 'mobile-startup-ready.png'), timeout=12000)
        print('Mobile startup 390x650: no legacy flash during held game/Ionic loads; live Code, Learn, City map and saved editor draft: OK', flush=True)

def failed_load(browser, url):
    with browser.new_context(viewport={'width': 390, 'height': 500}, is_mobile=True,
                             has_touch=True, service_workers='block') as context:
        p = context.new_page()
        ionic = re.compile(r'/ionic\.esm\.js(?:\?|$)')
        def abort(route):
            route.abort()
        p.route(ionic, abort)
        p.goto(url, wait_until='domcontentloaded')
        retry = p.get_by_role('button', name='Reload Codeopolis', exact=True)
        expect(retry).to_be_visible(timeout=22000)
        expect(p.locator(LEGACY)).not_to_be_visible()
        p.unroute(ionic, abort)
        retry.tap()
        expect(p.locator(SHELL).get_by_role('heading', name='Two Sum', exact=True)).to_be_visible(timeout=30000)
        expect(p.locator(STARTUP)).not_to_be_visible()
        print('Mobile startup 390x500: failed Ionic gives a reload action, never legacy; reload reaches the game: OK', flush=True)

def desktop(browser, url):
    with browser.new_context(viewport={'width': 1100, 'height': 720}, service_workers='block') as context:
        p = context.new_page()
        held = {}
        p.route(re.compile(r'/codeopolis-runtime\.js(?:\?|$)'), lambda route: held.update(game=route))
        p.goto(url, wait_until='commit')
        expect(p.locator(LEGACY)).to_be_visible()
        expect(p.locator(STARTUP)).not_to_be_visible()
        if 'game' in held:
            held['game'].abort()
        print('Desktop startup 1100x720: regular desktop remains visible, no mobile loader: OK', flush=True)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--executable')
    args = parser.parse_args()
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        slow_launch(browser, args.url, args.out)
        failed_load(browser, args.url)
        desktop(browser, args.url)
