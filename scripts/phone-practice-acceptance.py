#!/usr/bin/env python3
"""Exercise the real Challenge UI and Python judge on a served Codeopolis build."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright

TYPED_DRAFT = 'def contains_duplicate(nums):\n    return False  # my typed draft\n'
CHALLENGE = 'contains-duplicate'


def show_challenge(page):
    page.evaluate("""() => {
        if (window.Codeopolis?.ionicShell?.go && document.querySelector('#codeopolisIonicShell')) {
          window.Codeopolis.ionicShell.go('challenge');
        } else {
          switchTab('challenge');
        }
    }""")


def game_progress(page):
    return page.evaluate("""() => ({
      attempts: state.attempts['contains-duplicate'],
      mastery: state.mastery['contains-duplicate'] || null,
      solved: state.solved.includes('contains-duplicate'),
      xp: state.xp,
      streak: state.streak
    })""")


def mobile_context(browser, width, height, pyodide_dir=None):
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  is_mobile=True, has_touch=True, service_workers='block')
    if pyodide_dir is not None:
        # Use the matching upstream release bytes when the test network cannot reach its CDN.
        def mirror(route):
            file = pyodide_dir / Path(urlparse(route.request.url).path).name
            if not file.is_file():
                route.continue_()
                return
            mime = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json',
                    '.zip': 'application/zip'}.get(file.suffix, 'application/octet-stream')
            route.fulfill(path=file, headers={'Content-Type': mime, 'Access-Control-Allow-Origin': '*'})
        context.route('https://cdn.jsdelivr.net/pyodide/v314.0.3/full/**', mirror)
        context.route('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js', mirror)
    return context


def run(browser, url, width, height, out, pyodide_dir=None):
    context = mobile_context(browser, width, height, pyodide_dir)
    page = context.new_page()
    page.on('pageerror', lambda error: print(f'PAGEERROR {width}: {error}', flush=True))
    page.on('console', lambda msg: print(f'CONSOLE {width}: {msg.text[:350]}', flush=True) if msg.type == 'error' else None)
    page.add_init_script("""(params => {
        if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({
            current: params.challenge, attempts: {[params.challenge]: params.typed},
            quality: {onboardingDone: true}
          }));
        }
      })(""" + json.dumps({'challenge': CHALLENGE, 'typed': TYPED_DRAFT}) + ')')
    page.goto(url, wait_until='domcontentloaded')
    # This journey starts after onboarding; the existing R14 suite tests first-run city entry.
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    show_challenge(page)
    assemble = page.get_by_role('button', name='Assemble', exact=True)
    expect(assemble).to_be_visible(timeout=15000)
    editor = page.locator('#challengeTab #editor')
    expect(editor).to_have_value(TYPED_DRAFT)
    before = game_progress(page)
    assemble.tap()
    panel = page.locator('[data-phone-practice]')
    expect(panel.get_by_text('Assisted practice', exact=True)).to_be_visible()
    expect(editor).not_to_be_visible()
    if out:
        page.screenshot(path=str(out / f'phone-start-{width}.png'), full_page=False)

    def add(piece):
        panel.locator(f'[data-pp-tile="{piece}"]').tap()
        panel.get_by_role('button', name='Add to end', exact=True).tap()

    # Produce a syntactically valid but incorrect program, then repair it.
    for piece in ('no', 'seen', 'loop', 'repeat', 'yes', 'remember'):
        add(piece)
    check = panel.get_by_role('button', name='Check solution', exact=True)
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Example 1', timeout=20000)
    expect(panel.get_by_role('status')).to_contain_text('Expected True', timeout=20000)
    panel.locator('[data-pp-piece="no"]').tap()
    panel.get_by_role('button', name='Move down', exact=True).tap()
    panel.get_by_role('button', name='Undo', exact=True).tap()
    expect(panel.locator('[data-pp-piece]').first).to_have_attribute('data-pp-piece', 'no')
    panel.locator('[data-pp-piece="no"]').tap()
    panel.get_by_role('button', name='Place at end', exact=True).tap()
    expect(panel.locator('[data-pp-piece]').last).to_have_attribute('data-pp-piece', 'no')
    if out:
        image = out / f'phone-assemble-{width}.png'
        page.screenshot(path=str(image), full_page=False)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Assisted practice complete', timeout=20000)
    assert game_progress(page) == before, 'Assisted result changed authored draft or progression'
    panel.get_by_role('button', name='Fill the gap', exact=True).tap()
    gap = panel.get_by_role('textbox', name='Missing condition')
    gap.fill('n <= 0')
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    show_challenge(page)
    expect(gap).to_have_value('n <= 0', timeout=20000)
    expect(check).to_be_enabled(timeout=60000)
    gap.focus()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
    for control in [gap, check, panel.get_by_role('button', name='Write Python', exact=True)]:
        box = control.bounding_box()
        assert box and box['x'] >= -2 and box['x'] + box['width'] <= width + 2, (width, box)
    if out:
        page.screenshot(path=str(out / f'phone-gap-{width}.png'), full_page=False)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Assisted practice complete', timeout=20000)
    panel.get_by_role('button', name='Write Python', exact=True).tap()
    expect(editor).to_be_visible()
    expect(editor).to_have_value(TYPED_DRAFT)
    assert game_progress(page) == before, 'Assisted practice changed authored draft or progression'
    # Change exercise while an earlier judge response is in flight.
    assemble.tap()
    page.evaluate('''() => {
      const original = judge;
      judge = (challenge, code, cases) => new Promise(resolve => {
        window.completeSupersededRun = () => {
          judge = original;
          resolve({results: cases.map((_, index) => ({
            index, ok: false, expected: 'old exercise value', actual: 'old exercise result'
          }))});
        };
      });
    }''')
    panel.get_by_role('button', name='Run examples', exact=True).tap()
    expect(panel.get_by_role('status')).to_contain_text('Running Python')
    panel.get_by_role('button', name='Search Insert Position', exact=True).tap()
    page.evaluate('() => window.completeSupersededRun()')
    expect(panel.get_by_role('heading', name='Search Insert Position')).to_be_visible()
    expect(panel.locator('[role=status]')).to_have_text('')
    assert game_progress(page) == before
    context.close()
    print(f'Phone practice passed at {width}x{height}: real judge, undo, gap reload, stale-result isolation, typed draft and progress preserved', flush=True)


def assert_reachable(buttons):
    for b in buttons:
        expect(b).to_have_count(1)
        evidence = b.evaluate("""node => {
          const r = node.getBoundingClientRect(), v = window.visualViewport;
          const x = r.left+r.width/2, y = r.top+r.height/2;
          const vv = {left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||innerWidth,height:v?.height||innerHeight};
          return {label:node.textContent, top:r.top, bottom:r.bottom, height:vv.height,
            reachable: r.left >= vv.left-1 && r.right <= vv.left+vv.width+1
              && r.top >= vv.top && r.bottom <= vv.top+vv.height
              && node.contains(document.elementFromPoint(x,y))};
        }""")
        assert evidence['reachable'], evidence


def run_action_reach(browser, url, out, cache):
    context = mobile_context(browser, 390, 844, cache)
    context.add_init_script("""() => {
      if (!localStorage.getItem('codeopolis-save'))
        localStorage.setItem('codeopolis-save', JSON.stringify({quality:{onboardingDone:true}}));
    }""")
    page = context.new_page()
    page.goto(url, wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    show_challenge(page)
    editor = page.locator('#challengeTab #editor')
    expect(editor).to_be_visible(timeout=20000)
    typed_run = page.get_by_role('button', name='Run tests')
    typed_submit = page.get_by_role('button', name='Submit mission', exact=True)
    expect(typed_run).to_be_enabled(timeout=60000)
    assert_reachable([typed_run, typed_submit])
    page.set_viewport_size({'width':390,'height':500})
    editor.focus()
    page.wait_for_timeout(650)
    expect(editor).to_be_focused()
    assert_reachable([typed_run, typed_submit])
    page.locator('#challengeTab').evaluate('(tab) => { tab.scrollTop = 250; }')
    page.wait_for_timeout(200)
    assert_reachable([typed_run, typed_submit])
    editor.fill('def two_sum(nums, target):\n    return [0, 0]')
    typed_run.tap()
    expect(page.locator('#challengeTab #feedback')).to_contain_text('Tests need work',timeout=20000)
    page.locator('#challengeTab').evaluate('(tab) => { tab.scrollTop = 0; }')
    page.get_by_role('button', name='Assemble', exact=True).tap()
    panel = page.locator('[data-phone-practice]')
    expect(panel.get_by_role('heading',name='Two Sum',exact=True)).to_be_visible()
    assisted_run=panel.get_by_role('button',name='Run examples',exact=True)
    assisted_check=panel.get_by_role('button',name='Check solution',exact=True)
    assert_reachable([assisted_run, assisted_check])
    expect(assisted_run).to_be_disabled()
    expect(assisted_check).to_be_disabled()
    drill=panel.get_by_role('button',name='Try one missing step',exact=True)
    expect(drill).not_to_be_visible()
    for piece in ('seen','loop','need','found','remember','no'):
        panel.locator(f'[data-pp-tile="{piece}"]').tap()
        panel.get_by_role('button',name='Add to end',exact=True).tap()
    expect(assisted_check).to_be_enabled(timeout=60000)
    assert_reachable([assisted_run,assisted_check])
    assisted_run.tap()
    expect(panel.get_by_role('status')).to_contain_text('Examples passed',timeout=20000)
    page.set_viewport_size({'width':390,'height':844})
    page.wait_for_timeout(650)
    assert_reachable([assisted_run,assisted_check])
    assisted_check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Supply order filled',timeout=20000)
    check_two_sum_drill(page,panel)
    if out:
        page.screenshot(path=str(out / 'phone-actions.png'), full_page=False)
    print('Phone action reach: both genuine Python routes and exposed unique actions at 390×500 and normal height',flush=True)
    context.close()


def check_two_sum_drill(page, panel):
    def ledger():
        return page.evaluate("""() => {
          const C=window.Codeopolis, s=C.game.state;
          return { cash:Math.floor(s.money), xp:s.xp, solved:s.solved, passes:s.mastery['two-sum']?.passes||0,
            history:s.history.length, resources:C.ConceptResources.balances(s),
            issued:!!s.r4Construction?.starterSuppliesIssued, placed:C.game.world.placedBuildings().length,
            typed:s.attempts['two-sum'] };
        }""")
    before = ledger()
    choose = panel.get_by_role('button',name='Choose your first building',exact=True)
    expect(choose).to_be_visible()
    panel.get_by_role('button',name='Try one missing step',exact=True).tap()
    expect(panel.get_by_text('Practice only',exact=True)).to_be_visible()
    expect(panel.get_by_role('heading',name='Can a crate match itself?',exact=True)).to_be_visible()
    expect(choose).to_be_visible()
    before_option=panel.get_by_role('button',name='Before checking',exact=True)
    after_option=panel.get_by_role('button',name='After checking',exact=True)
    check=panel.get_by_role('button',name='Check solution',exact=True)
    expect(check).to_be_disabled()
    before_option.tap()
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Got [0, 0]',timeout=20000)
    assert ledger() == before, 'a wrong practice answer touched the city or scored progress'
    after_option.tap()
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('only earlier crates can match',timeout=20000)
    assert ledger() == before, 'a practice pass touched the city or scored progress'
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible',timeout=20000)
    show_challenge(page)
    expect(after_option).to_have_attribute('aria-pressed','true',timeout=20000)
    expect(choose).to_be_visible(timeout=20000)
    panel.get_by_role('button',name='Back to Two Sum',exact=True).tap()
    expect(panel.get_by_role('heading',name='Two Sum',exact=True)).to_be_visible()
    expect(panel.locator('[data-pp-piece]')).to_have_count(6)
    expect(choose).to_be_visible()
    assert ledger() == before, 'reload or return altered gameplay or the typed draft'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--chromium-path')
    parser.add_argument('--pyodide-dir', type=Path, help='Optional exact Pyodide 314.0.3 asset cache')
    parser.add_argument('--action-reach', action='store_true')
    parser.add_argument('--width', type=int, choices=(320, 390, 430))
    parser.add_argument('--ignore-https-errors', action='store_true', help='Only for a TLS-inspecting local test environment')
    args = parser.parse_args()
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
    launch_args = ['--no-sandbox']
    if args.ignore_https_errors:
        launch_args.append('--ignore-certificate-errors')
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium_path, args=launch_args)
        if args.action_reach:
            run_action_reach(browser, args.url, args.out, args.pyodide_dir)
        else:
            for width, height in ((320, 568), (390, 844), (430, 932)):
                if args.width is None or args.width == width:
                    run(browser, args.url, width, height, args.out, args.pyodide_dir)
        browser.close()


if __name__ == '__main__':
    main()
