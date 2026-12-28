#!/usr/bin/env python3
"""Exercise the timed mock's real Assemble/Python scoring boundary."""
import argparse
import re
from importlib import import_module
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

mock = import_module('mock-count-acceptance')
ORDER = ('seen', 'loop', 'need', 'found', 'remember', 'no')
DRAFT = mock.TWO_SUM.replace('    seen = {}', '    # My own draft\n    seen = {}')
WARNING = 'Assemble checks don’t count toward this timed mock.'
COPIED = 'This Python draft is marked assisted and won’t count toward timed mocks.'


def press(page, control, keyboard=False):
    expect(control).to_be_visible()
    if keyboard:
        control.focus()
        page.keyboard.press('Enter')
    else:
        control.tap()


def attempt(page, url, out, copy=False, ordinary=False, baseline=False):
    failures = mock.start(page, url)
    board = page.locator('[data-phone-practice]')
    code = page.locator('#challengeTab')
    editor = code.locator('#editor')
    assemble = code.locator('.pp-switch').get_by_role('button', name='Assemble', exact=True)
    entry = code.locator('#pp-mock-entry')
    if ordinary:
        expect(entry).not_to_be_visible()
        assemble.tap()
        expect(board.get_by_text(WARNING, exact=False)).not_to_be_visible()
        for part in ORDER[:2]:
            board.locator(f'[data-pp-tile="{part}"]').tap()
            board.get_by_role('button', name='Add to end', exact=True).tap()
        board.get_by_role('button', name='Write Python', exact=True).tap()
        expect(editor).to_have_value(re.compile(r'seen = \{\}'))
        print('Ordinary Assemble still transfers pieces to Python: OK', flush=True)
        return
    mock.launch(page, 30, 1)
    mock.tab(page, 'Code')
    expect(code.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
    if not copy:
        editor.fill(DRAFT)
        editor.blur()
    deadline = page.evaluate('() => state.mock.active.endsAt')
    if not baseline:
        expect(entry, 'scoring boundary is missing before Assemble').to_contain_text(WARNING, timeout=5000)
        expect(assemble).to_have_attribute('aria-describedby', re.compile(r'\bpp-mock-entry\b'))
    press(page, assemble, keyboard=copy)
    if not baseline:
        expect(board.get_by_text(WARNING, exact=False)).to_be_visible()
        expect(board.get_by_role('heading', name='Two Sum', exact=True)).to_be_focused()
        if out and not copy: page.screenshot(path=out / 'mock-assemble-boundary.png')
    for part in ORDER:
        board.locator(f'[data-pp-tile="{part}"]').tap()
        board.get_by_role('button', name='Add to end', exact=True).tap()
    check = board.get_by_role('button', name='Check solution', exact=True)
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(board.get_by_role('button', name='Choose your first building', exact=True)).to_be_visible(timeout=65000)
    expect(board.get_by_text('Supply order filled.', exact=False)).to_be_visible()
    if not baseline:
        expect(board.get_by_role('status')).to_contain_text('This check did not score the mock')
    mock.tab(page, 'Interview')
    header = page.locator('#mockTab .mock-header')
    expect(header).to_contain_text('0/1 solved · 30 minute block')
    mock.tab(page, 'Code')
    if copy:
        if baseline:
            board.get_by_role('button', name='Write Python', exact=True).tap()
        else:
            press(page, board.get_by_role('button', name='Use assembled Python', exact=True), keyboard=True)
            expect(board.get_by_text('won’t count toward timed mocks', exact=False).last).to_be_visible()
            assert page.evaluate('() => !state.assemblyEditorSources?.[state.current]')
            press(page, board.get_by_role('button', name='Keep typed draft', exact=True), keyboard=True)
            expect(board.get_by_role('button', name='Use assembled Python', exact=True)).to_be_focused()
            press(page, board.get_by_role('button', name='Use assembled Python', exact=True), keyboard=True)
            press(page, board.get_by_role('button', name='Copy as assisted Python', exact=True), keyboard=True)
            expect(entry).to_contain_text(COPIED)
        expect(editor).to_have_value(re.compile(r'need = target - n'))
        editor.fill(editor.input_value() + '\n# Edited after copying\n')
        editor.blur()
    else:
        back = board.get_by_role('button', name='Back to mock Python', exact=True)
        assert back.bounding_box()['height'] >= 44
        press(page, back)
        expect(editor).to_be_focused()
        expect(editor).to_have_value(DRAFT)
        press(page, assemble, keyboard=True)
        assert board.locator('[data-pp-piece]').evaluate_all('pieces=>pieces.map(el=>el.dataset.ppPiece)') == list(ORDER)
        press(page, back, keyboard=True)
        expect(editor).to_be_focused()
        expect(editor).to_have_value(DRAFT)
    assert page.evaluate('() => state.mock.active.endsAt') == deadline
    expect(code.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
    try:
        expect(page.get_by_text(re.compile(r'^Ready\. \d+ visible tests'))).to_be_visible(timeout=65000)
    except Exception as error:
        raise AssertionError(f'Mock Assemble Python readiness failed: {mock.startup_failure(page, failures)}') from error
    submit = code.get_by_role('button', name=re.compile(r'^(Submit mission|Re-submit)$'))
    submit.tap()
    overlay = page.locator('#rewardOverlay.show')
    expect(overlay).to_contain_text('ASSISTED SOLVE' if copy else 'MISSION SOLVED', timeout=35000)
    overlay.get_by_role('button', name='Close', exact=True).tap()
    mock.tab(page, 'Interview')
    result = 0 if copy else 1
    expect(header).to_contain_text(f'{result}/1 solved · 30 minute block')
    assert page.evaluate('() => state.mock.active.endsAt') == deadline
    mock.finish(page)
    expect(page.locator('#mockTab .history')).to_contain_text(f'{result}/1 solved · {result*100}% accuracy')
    mock.tab(page, 'Code')
    expect(entry).not_to_be_visible()
    if out:
        page.screenshot(path=out / ('mock-assemble-copied.png' if copy else 'mock-assemble-scored.png'))
    print('Timed mock Assemble real judge: ' + ('copied code gets no mock credit' if copy else 'direct Python return keeps both drafts and earns 1/1 on real submission') + ': OK', flush=True)


if __name__ == '__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--url', required=True)
    ap.add_argument('--out', type=Path)
    ap.add_argument('--browser')
    ap.add_argument('--proxy-server')
    ap.add_argument('--baseline-copy', action='store_true')
    args=ap.parse_args()
    if args.out: args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        launch=['--disable-gpu','--disable-webgl']
        if args.proxy_server: launch += [f'--proxy-server={args.proxy_server}','--proxy-bypass-list=localhost,127.0.0.1']
        browser=p.chromium.launch(executable_path=args.browser,args=launch)
        modes=[(True,False)] if args.baseline_copy else [(False,False),(True,False),(False,True)]
        for copy, ordinary in modes:
            with browser.new_context(viewport={'width':390,'height':500},is_mobile=True,has_touch=True,
                                     service_workers='block',reduced_motion='reduce') as context:
                attempt(context.new_page(),args.url,args.out,copy,ordinary,args.baseline_copy)
