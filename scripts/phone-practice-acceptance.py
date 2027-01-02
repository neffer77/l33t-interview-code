#!/usr/bin/env python3
"""Exercise the real Challenge UI and Python judge on a served Codeopolis build."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright

TYPED_DRAFT = 'def contains_duplicate(nums):\n    return False  # my typed draft\n'
CHALLENGE = 'contains-duplicate'
GAP_SHORT_HEIGHT = {320:335,390:500}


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


def mobile_context(browser, width, height, pyodide_dir=None, **context_options):
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  is_mobile=True, has_touch=True, service_workers='block', **context_options)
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


def gap_comparison_keys(page, panel, gap, check, width, out):
    # Keep the real page and active field, but test the shortened viewport a
    # phone can have while typing. Desktop Chromium does not open an iOS keyboard.
    short_height = GAP_SHORT_HEIGHT[width]
    page.set_viewport_size({'width':width,'height':short_height})
    keypad=panel.get_by_role('group', name='Comparison keys', exact=True)
    keys=keypad.get_by_role('button')
    expect(keypad).to_be_visible()
    expect(keys).to_have_count(8)
    assert keys.all_text_contents()==['<','<=','>','>=','==','!=','(',')']
    assert keys.evaluate_all("""keys => keys.every(b => {
      const r=b.getBoundingClientRect();
      return !b.hasAttribute('aria-pressed') && Math.min(r.width,r.height)>=44
        && r.left>=0 && r.right<=innerWidth;
    })"""), "comparison keys must be neutral and thumb-sized"
    assert keypad.evaluate("""k => {
      const input=k.previousElementSibling?.querySelector('input');
      return !!input && k.getBoundingClientRect().top-input.getBoundingClientRect().bottom<16;
    }"""), "place the keypad beside the gap, not below the rest of the program"

    def select(start,end=None):
        gap.focus()
        gap.evaluate('(input,range) => input.setSelectionRange(...range)', [start,start if end is None else end])

    def hit(token, result, caret):
        b=keypad.get_by_role('button',name='Insert '+token,exact=True)
        b.scroll_into_view_if_needed()
        point=b.evaluate("""b => {
          const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          return {x,y,owned:b.contains(document.elementFromPoint(x,y)),size:Math.min(r.width,r.height)};
        }""")
        assert point['owned'] and point['size']>=44,(token,point)
        page.touchscreen.tap(point['x'],point['y'])
        expect(gap).to_be_focused()
        expect(gap).to_have_value(result)
        assert gap.evaluate('n => [n.selectionStart,n.selectionEnd]')==[caret,caret],token

    gap.fill('x'*119)
    select(119)
    hit('!=','x'*119,119)
    gap.fill('x'*120)
    select(55,57)
    hit('==','x'*55+'=='+'x'*63,57)
    gap.fill('n  0')
    select(2)
    hit('<','n < 0',3)
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Example 1',timeout=20000)
    select(2,3)
    hit('<=','n <= 0',4)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
    if out:
        keypad.evaluate("k => k.previousElementSibling.scrollIntoView({block:'center'})")
        page.screenshot(path=str(out / f'gap-comparison-{width}x{short_height}.png'),full_page=False)


def run(browser, url, width, height, out, pyodide_dir=None):
    context = mobile_context(browser, width, height, pyodide_dir, reduced_motion='reduce' if width==320 else 'no-preference')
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
    # Assemble now submits this actual mission. Keep testing the nonpaying
    # library and its gap, rather than granting rewards in this old probe.
    library = page.get_by_role('button', name='Practice library', exact=True)
    expect(library).to_be_visible(timeout=15000)
    editor = page.locator('#challengeTab #editor')
    expect(editor).to_have_value(TYPED_DRAFT)
    before = game_progress(page)
    library.tap()
    panel = page.locator('[data-phone-practice]')
    expect(panel.get_by_text('Assisted practice', exact=True)).to_be_visible()
    expect(editor).not_to_be_visible()
    if out:
        page.screenshot(path=str(out / f'phone-start-{width}.png'), full_page=False)

    def add(piece):
        panel.locator(f'[data-pp-tile="{piece}"]').tap()
        panel.get_by_role('button', name='Add to end', exact=True).tap()

    # Produce a syntactically valid but incorrect program, then repair it.
    library_pieces = ('no', 'seen', 'loop', 'repeat', 'yes', 'remember')
    if width == 320:
        quick = panel.get_by_role('button', name='Tap to append', exact=True)
        quick.tap()
        for count, piece in enumerate(library_pieces, 1):
            panel.locator(f'[data-pp-tile="{piece}"]').tap()
            expect(panel.locator('[data-pp-piece]')).to_have_count(count)
        quick.tap()
    else:
        for piece in library_pieces:
            add(piece)
    check = panel.get_by_role('button', name='Check solution', exact=True)
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Example 1', timeout=20000)
    expect(panel.get_by_role('status')).to_contain_text('Expected True', timeout=20000)
    expect(check).to_be_enabled()
    expect(panel.get_by_role('button', name='✓ Solution accepted', exact=True)).to_have_count(0)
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
    # Observe the actual animation insertion, even if Python is slow. The
    # counter cannot be incremented by a CSS redraw or animated screenshot.
    page.evaluate('''() => {
      window.__acceptBursts=0;
      new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)
        if(n.nodeType===1&&n.matches('.pp-accept-confetti'))window.__acceptBursts++;})
      .observe(document.querySelector('#challengeTab'),{subtree:true,childList:true});
    }''')
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Assisted practice complete', timeout=20000)
    accepted=panel.get_by_role('button',name='✓ Solution accepted',exact=True)
    expect(accepted).to_be_disabled()
    expect(accepted).to_have_css('opacity','1')
    expect(accepted).to_have_css('background-color','rgb(23, 62, 54)')
    expect(check).to_have_count(0)
    assert page.evaluate('window.__acceptBursts')==(0 if width==320 else 1)
    # Selection and card refresh do not change the verdict or replay motion.
    panel.locator('[data-pp-piece="no"]').tap()
    page.evaluate('window.renderChallenge()')
    expect(accepted).to_be_disabled()
    # A true edit or Undo must always require a new check.
    panel.get_by_role('button',name='Move up',exact=True).tap()
    expect(check).to_be_enabled()
    expect(accepted).to_have_count(0)
    panel.get_by_role('button',name='Undo',exact=True).tap()
    expect(check).to_be_enabled()
    check.tap()
    expect(accepted).to_be_disabled(timeout=20000)
    assert page.evaluate('window.__acceptBursts')==(0 if width==320 else 1), 'replay may not celebrate again'
    assert game_progress(page) == before, 'Assisted result changed authored draft or progression'
    panel.get_by_role('button', name='Fill the gap', exact=True).tap()
    gap = panel.get_by_role('textbox', name='Missing condition')
    if width in GAP_SHORT_HEIGHT:
        gap_comparison_keys(page,panel,gap,check,width,out)
    else:
        gap.fill('n <= 0')
    page.reload(wait_until='domcontentloaded')
    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
    show_challenge(page)
    expect(gap).to_have_value('n <= 0', timeout=20000)
    expect(check).to_be_enabled(timeout=60000)
    gap.focus()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
    for control in [gap, check, panel.get_by_role('button', name='Back to Code', exact=True)]:
        box = control.bounding_box()
        assert box and box['x'] >= -2 and box['x'] + box['width'] <= width + 2, (width, box)
    if out:
        page.screenshot(path=str(out / f'phone-gap-{width}.png'), full_page=False)
    check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Assisted practice complete', timeout=20000)
    if width in GAP_SHORT_HEIGHT:
        print(f"Gap comparisons {width}×{GAP_SHORT_HEIGHT[width]} touch: whole comparison replaces the selection, "
              "focus and 120-character cap held, wrong Python rejected, corrected draft reloaded and passed: OK",flush=True)
        page.set_viewport_size({'width':width,'height':height})
    panel.get_by_role('button', name='Back to Code', exact=True).tap()
    expect(editor).to_be_visible()
    expect(editor).to_have_value(TYPED_DRAFT)
    assert game_progress(page) == before, 'Assisted practice changed authored draft or progression'
    # Change exercise while an earlier judge response is in flight.
    library.tap()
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


def run_action_reach(browser, url, out, cache, width=390):
    context = mobile_context(browser, width, 844, cache)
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
    page.set_viewport_size({'width':width,'height':500})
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
    page.set_viewport_size({'width':width,'height':844})
    page.wait_for_timeout(650)
    assert_reachable([assisted_run,assisted_check])
    page.evaluate('''() => {window.__starterBursts=0; new MutationObserver(records=>{
      for(const r of records)for(const n of r.addedNodes)
        if(n.nodeType===1&&n.matches('.pp-accept-confetti'))window.__starterBursts++;
    }).observe(document.querySelector('#challengeTab'),{subtree:true,childList:true});}''')
    assisted_check.tap()
    expect(panel.get_by_role('status')).to_contain_text('Supply order filled',timeout=20000)
    accepted=panel.get_by_role('button',name='✓ Solution accepted',exact=True)
    expect(accepted).to_be_disabled()
    expect(assisted_check).to_have_count(0)
    assert page.evaluate('window.__starterBursts')==1
    quest = page.locator('#dailyQuest')
    expect(quest).to_contain_text('The assisted starter and assisted replays do not count.')
    expect(quest.locator('small')).to_contain_text('0/2')
    expect(panel.get_by_role('status')).to_contain_text('No Daily Quest credit for this assisted starter.')
    expect(panel.get_by_role('button', name='Choose your first building', exact=True)).to_be_visible()
    print(f'Daily Quest starter {width}×844: judged supply order opens first building with no Daily Quest credit (0/2): OK', flush=True)
    check_two_sum_drill(page,panel)
    if out:
        page.screenshot(path=str(out / 'phone-actions.png'), full_page=False)
    print(f'Phone action reach: both genuine Python routes and exposed unique actions at width {width}',flush=True)
    context.close()


PAIR_DRAFT = """def two_sum(nums, target):
    prev =\x20
    for i, n in enumerate(nums):
        need = target - n
        if need in prev:
            return prev[need], i
        prev.update(n: i)
    return """


def run_paired_keys(browser, url, out, cache):
    for width, height in ((320, 335), (390, 500)):
        # Enter the real job at an ordinary phone height, then make the
        # workspace short as it becomes when a keyboard takes screen space.
        with mobile_context(browser, width, 844, cache) as context:
            context.add_init_script("""() => {
              if (!localStorage.getItem('codeopolis-save'))
                localStorage.setItem('codeopolis-save', JSON.stringify({quality:{onboardingDone:true}}));
            }""")
            page = context.new_page()
            page.goto(url, wait_until='domcontentloaded')
            shell = page.locator('#codeopolisIonicShell')
            expect(shell).to_be_visible(timeout=20000)
            page.locator('#codeopolisIonicTabs [data-tab="city"]').tap()
            expect(shell).to_have_attribute('data-view', 'city')
            page.locator('button[data-r4-earn]').tap(timeout=25000)
            expect(shell).to_have_attribute('data-view', 'challenge')
            page.set_viewport_size({'width':width,'height':height})
            editor = page.locator('#challengeTab #editor')
            expect(editor).to_have_value(re.compile(r'^def two_sum\('), timeout=20000)
            tools = page.locator('#challengeTab .phase43-editor-toolbar')
            square = tools.get_by_role('button', name='Insert square brackets', exact=True)
            brace = tools.get_by_role('button', name='Insert curly braces', exact=True)
            expect(square).to_have_count(1, timeout=6000)
            expect(brace).to_have_count(1, timeout=6000)
            assert all(min(key.bounding_box()['height'],key.bounding_box()['width']) >= 44
                       for key in (square, brace)), 'Both pairs need full-size touch targets'
            assert tools.evaluate('bar => bar.scrollWidth <= bar.clientWidth'), 'The toolbar must wrap instead of scrolling sideways'
            start_progress = page.evaluate("""() => {
              const s=Codeopolis.game.state;
              return {solved:s.solved, xp:s.xp, money:s.money, research:s.research,
                grants:s.learningResources?.history?.length, history:s.history.length};
            }""")
            assert start_progress['solved'] == []
            editor.fill(PAIR_DRAFT)
            draft = PAIR_DRAFT

            def selection(first, last, direction='none'):
                editor.evaluate('(node,p) => node.setSelectionRange(p[0],p[1],p[2])',
                                [first, last, direction])

            def bounds():
                return editor.evaluate('node => [node.selectionStart,node.selectionEnd,node.selectionDirection]')

            def tap_key(key):
                key.scroll_into_view_if_needed()
                assert_reachable([key])
                key.tap()
                expect(editor).to_be_focused()

            def pair(key, glyphs, token, token_selected=False, direction='none'):
                nonlocal draft
                a = draft.index(token)
                first, last = (a, a + len(token)) if token_selected else (a + len(token), a + len(token))
                selection(first, last, direction)
                tap_key(key)
                draft = draft[:first] + glyphs[0] + draft[first:last] + glyphs[1] + draft[last:]
                expect(editor).to_have_value(draft)
                assert bounds()[:2] == [first+1, last+1], bounds()
                if token_selected and direction == 'backward':
                    assert bounds()[2] == 'backward', bounds()

            pair(brace, '{}', 'prev = ')
            pair(brace, '{}', 'n: i', token_selected=True, direction='backward')
            pair(square, '[]', 'prev[need], i', token_selected=True)
            pair(square, '[]', '\n    return ')
            assert 'prev = {}' in draft and 'prev.update({n: i})' in draft
            assert 'return [prev[need], i]' in draft and draft.endswith('return []'), draft
            offset = len(draft)
            selection(offset, offset)
            tap_key(tools.get_by_role('button', name='Move cursor left', exact=True))
            assert bounds()[:2] == [offset-1,offset-1], bounds()
            tap_key(tools.get_by_role('button', name='Move cursor right', exact=True))
            assert bounds()[:2] == [offset,offset], bounds()
            tap_key(tools.get_by_role('button', name='Insert indent', exact=True))
            draft += '    '
            expect(editor).to_have_value(draft)
            outdent=tools.get_by_role('button',name='Outdent',exact=True)
            size=outdent.evaluate('''el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {width:r.width,height:r.height,minWidth:s.minWidth,minHeight:s.minHeight}}''')
            assert min(size['width'],size['height'])>=44,(width,height,size)
            line=draft.rindex('\n    return ')+1
            selection(line+2,line+2)
            tap_key(outdent)
            reduced=draft[:line]+draft[line+4:]
            expect(editor).to_have_value(reduced)
            assert bounds()[:2]==[line,line]
            assert page.evaluate("() => state.attempts['two-sum']")==reduced
            tap_key(tools.get_by_role('button',name='Insert indent',exact=True))
            expect(editor).to_have_value(draft)
            # Outdent both nested lines, preserving the backwards selection.
            first=draft.index('        need =')
            end=draft.index('\n',draft.index('        if need in prev:'))
            selection(first,end,'backward')
            tap_key(outdent)
            segment=draft[first:end]
            reduced=draft[:first]+re.sub(r'^ {4}','',segment,flags=re.M)+draft[end:]
            expect(editor).to_have_value(reduced)
            assert bounds()==[first,end-8,'backward'],bounds()
            assert page.evaluate("() => state.attempts['two-sum']")==reduced
            editor.press('Tab')
            expect(editor).to_have_value(draft)
            # Hardware Shift+Tab must use the same durable edit path.
            selection(line+2,line+2)
            editor.press('Shift+Tab')
            reduced=draft[:line]+draft[line+4:]
            expect(editor).to_have_value(reduced)
            assert page.evaluate("() => state.attempts['two-sum']")==reduced
            tap_key(tools.get_by_role('button',name='Insert indent',exact=True))
            expect(editor).to_have_value(draft)
            assert tools.evaluate('bar => bar.scrollWidth <= bar.clientWidth')
            print(f'Python Outdent {width}×{height}: single/selected lines, backwards selection, Shift+Tab and durable source: OK',flush=True)
            # Keep the original pair shortcuts working with selected source.
            editor.fill(draft + '\n# sample')
            editor.blur()
            draft += '\n# sample'
            pair(tools.get_by_role('button', name='Insert parentheses', exact=True), '()', 'sample',
                 token_selected=True)
            pair(tools.get_by_role('button', name='Insert double quotes', exact=True), '""', 'sample',
                 token_selected=True)
            before_submit = page.evaluate("""() => {
              const s=Codeopolis.game.state;
              return {solved:s.solved, xp:s.xp, money:s.money, research:s.research,
                grants:s.learningResources?.history?.length, history:s.history.length};
            }""")
            assert before_submit == start_progress, 'Toolbar typing must not change rewards or score'
            page.evaluate('() => renderChallenge()')
            expect(editor).to_have_value(draft)
            expect(square).to_have_count(1)
            expect(brace).to_have_count(1)
            page.reload(wait_until='domcontentloaded')
            expect(shell).to_be_visible(timeout=20000)
            # Reopen the same mission from its live Code tab; the save is not seeded.
            page.locator('#codeopolisIonicTabs [data-tab="challenge"]').tap()
            expect(editor).to_have_value(draft)
            expect(shell).to_have_attribute('data-view', 'challenge')
            assert page.evaluate('() => state.r4Construction?.pendingMission === true'), 'The same City job must survive reload'
            run = page.locator('#challengeTab').get_by_role('button', name='Run tests')
            submit = page.locator('#challengeTab').get_by_role('button', name='Submit mission', exact=True)
            expect(run).to_be_enabled(timeout=60000)
            run.scroll_into_view_if_needed()
            assert_reachable([run, submit])
            assert all(button.bounding_box()['height'] >= 44 for button in (run, submit))
            assert page.evaluate('() => document.documentElement.scrollWidth <= innerWidth'), 'Page must not scroll sideways'
            if out:
                page.screenshot(path=str(out / f'paired-editor-actions-{width}x{height}.png'))
            run.tap()
            expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests passed', timeout=20000)
            submit.tap()
            page.wait_for_function("() => state.solved.includes('two-sum') && state.r4Construction?.starterSuppliesIssued",
                                   timeout=30000)
            assert page.evaluate("() => state.attempts['two-sum']") == draft
            print(f'{width}×{height} touch: paired Python keys insert/wrap, draft/reload and real Two Sum pass: OK', flush=True)



def run_assemble_transfer(browser, url, out=None, pyodide_dir=None):
    """Use the actual short-phone controls and Python, not a supplied answer."""
    id = 'valid-parens'
    starter = 'def is_valid(s):\n    pass'
    with mobile_context(browser, 320, 390, pyodide_dir) as context:
        context.add_init_script("""(() => {
          if (!localStorage.getItem('codeopolis-save')) {
            localStorage.setItem('codeopolis-save', JSON.stringify({
              current:'valid-parens', solved:['two-sum'], attempts:{}, quality:{onboardingDone:true}
            }));
            localStorage.setItem('codeopolis.unaidedPython.v1',
              JSON.stringify({began:Date.now()-3*86400000}));
          }
        })()""")
        page = context.new_page()
        page.goto(url, wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=25000)
        page.wait_for_function("() => !!Codeopolis.game?.world")
        page.evaluate("id => selectChallenge(id)", id)
        show_challenge(page)
        tab = page.locator('#challengeTab')
        board = tab.locator('[data-phone-practice]')
        editor = tab.locator('#editor')
        assemble = tab.get_by_role('button', name='Assemble', exact=True)
        write = board.get_by_role('button', name='Back to Python', exact=True)
        mock_write = board.get_by_role('button', name='Back to mock Python', exact=True)
        ordinary_write = board.get_by_role('button', name='Write Python', exact=True)
        use_board = board.get_by_role('button', name='Use assembled Python', exact=True)

        def copy_board():
            use_board.tap()
            expect(board.get_by_text('won’t count toward timed mocks', exact=False).last).to_be_visible()
            board.get_by_role('button', name='Copy as assisted Python', exact=True).tap()

        preview = board.locator('.pp-preview pre')
        stats = """() => ({
          xp:state.xp, solved:state.solved, history:state.history,
          resources:Codeopolis.ConceptResources.balances(state),
          mastery:state.mastery, rewards:state.codingRewards?.history||[],
          mock:state.mock.active, independent:state.interviewReadiness?.cleanMockSolves??0,
          transfer:state.transferGeneralization?.transferSolves??0
        })"""
        page.evaluate("""() => {
          state.mock.active = {id:'transfer-test', problemIds:['valid-parens'],
            attempts:{}, passed:{}, runtime:{}, startedAt:Date.now(), endsAt:Date.now()+600000};
          persist(false);
        }""")
        before = page.evaluate(stats)
        expect(editor).to_have_value(starter)
        assemble.tap()
        mock_write.tap()
        expect(editor).to_have_value(starter)
        assert page.evaluate('id => state.attempts[id] === undefined', id)

        def add(piece):
            board.locator(f'[data-pp-tile="{piece}"]').tap()
            board.get_by_role('button', name='Add to end', exact=True).tap()

        assemble.tap()
        board.get_by_role('button',name='Tap to append',exact=True).tap()
        board.locator('[data-pp-tile="pairs"]').tap()
        expect(board.locator('[data-pp-piece]')).to_have_count(1)
        partial = preview.text_content()
        assert 'pairs = ' in partial and 'stack' not in partial, partial
        copy_board()
        expect(editor).to_have_value(partial)
        expect(editor).to_be_focused()
        assert page.evaluate(stats) == before, 'Switching editors is not a scored attempt'
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=25000)
        show_challenge(page)
        expect(editor).to_have_value(partial)
        assemble.tap()
        expect(board.locator('[data-pp-piece]')).to_have_count(1)
        for piece in ('stack','scan','opener','empty','match','finish'):
            add(piece)
        full = preview.text_content()
        assert '\n        if not stack:\n            return False\n        if stack.pop()' in full, full
        copy_board()
        expect(editor).to_have_value(full)
        alternate = full + '# I want to keep this edit\n'
        editor.fill(alternate)
        assemble.tap()
        write.tap()
        expect(editor).to_have_value(alternate)
        assemble.tap()
        use_board = board.get_by_role('button',name='Use assembled Python',exact=True)
        use_board.tap()
        # A Python readiness update may redraw the entire same-mission card.
        page.evaluate('window.renderChallenge()')
        keep = board.get_by_role('button',name='Keep typed draft',exact=True)
        expect(keep).to_be_focused(timeout=2000)
        keep.tap()
        expect(use_board).to_be_focused()
        write.tap()
        expect(editor).to_have_value(alternate)
        assemble.tap()
        use_board.tap()
        board.get_by_role('button',name='Copy as assisted Python',exact=True).tap()
        expect(editor).to_have_value(full)
        expect(editor).to_be_focused()
        assert page.evaluate("id=>CodeopolisPhonePractice.editorBackups(state,id)",id)==[alternate], 'Explicit mock copy must preserve the previous edited Python too'
        assert page.evaluate(stats) == before
        if out:
            page.screenshot(path=str(out / 'assemble-to-python-320x390.png'))
        editor.fill(full + '# Still assisted after my edit and a reload\n')
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=25000)
        show_challenge(page)
        expect(editor).to_have_value(full + '# Still assisted after my edit and a reload\n')
        tab.get_by_role('button',name=re.compile('Run tests')).tap(timeout=60000)
        expect(tab.locator('#feedback')).to_contain_text('Visible tests passed',timeout=25000)
        assert page.evaluate(stats) == before
        tab.get_by_role('button',name='Submit mission',exact=True).tap(timeout=60000)
        overlay=page.locator('#rewardOverlay')
        expect(overlay.locator('.reward-kicker')).to_have_text('ASSISTED SOLVE',timeout=25000)
        expect(overlay.locator('[data-stack-guard-explanation]')).to_have_count(0)
        expect(overlay.locator('.reward-mentor blockquote')).to_contain_text(
            'Your Python passed with help from code pieces.')
        expect(overlay).not_to_contain_text('part of your toolkit')
        print('Transferred Assemble code: assisted receipt credits the judged Python without claiming independent mastery: OK', flush=True)
        won=page.evaluate(stats)
        assert won['solved'].count(id) == 1 and won['xp'] == before['xp']+100, won
        assert won['history'][0]['id'] == id and won['history'][0]['assemblyAssisted'] is True, won
        assert won['rewards'][-1]['assisted'] is True and won['rewards'][-1]['firstSolve'] is True, won
        assert won['rewards'][-1]['resourceId'] == 'trade', won
        assert all(won[k] == before[k] for k in ('mock','independent','transfer')), won
        overlay.get_by_role('button',name=re.compile('See it in your city|Return to Codeopolis|Back to your block')).tap()
        show_challenge(page)
        tab.get_by_role('button',name='Re-submit',exact=True).tap(timeout=60000)
        expect(tab.locator('#feedback')).to_contain_text('Replay complete',timeout=25000)
        assert page.evaluate(stats) == won, 'An imported replay must not pay a second time'

        # Fresh recall has its own uncued starter, and closing it leaves the
        # imported mission draft unchanged.
        draft = editor.input_value()
        scratch_key = 'codeopolis.unaidedPython.v1'
        scratch_record = page.evaluate('key => localStorage.getItem(key)', scratch_key)
        tab.get_by_role('button',name='Try it from scratch',exact=True).tap()
        scratch = tab.locator('[data-approach-practice]')
        scratch_start = page.evaluate('() => CodeopolisApproachPractice.scratch.problems[0].starter')
        expect(scratch.get_by_role('textbox',name='Your Python')).to_have_value(scratch_start)
        scratch.get_by_role('button',name='Back to Valid Parentheses',exact=True).tap()
        expect(editor).to_have_value(draft)
        assert page.evaluate('key => localStorage.getItem(key)', scratch_key) == scratch_record
        assert page.evaluate(stats) == won

        # Leaving for a different job must not transport an Undo stack.
        undo = board.get_by_role('button', name='Undo', exact=True)
        mode = board.get_by_role('button', name='Tap to append', exact=True)
        assemble.tap()
        expect(mode).to_have_attribute('aria-pressed', 'false')
        mode.tap()
        expect(mode).to_be_focused()
        board.locator('[data-pp-piece="finish"]').tap()
        board.get_by_role('button', name='Remove', exact=True).tap()
        expect(undo).to_be_enabled()
        write.tap()
        expect(editor).to_have_value(draft)
        page.evaluate("() => selectChallenge('two-sum')")
        expect(editor).to_have_value(re.compile(r'^def two_sum'))
        assemble.tap()
        expect(undo).to_be_disabled()
        expect(mode).to_have_attribute('aria-pressed', 'false')
        add('remember')  # deliberately incomplete, including over-indentation
        starter_preview = preview.text_content()
        assert starter_preview == 'def two_sum(nums, target):\n        seen[n] = i\n'
        ordinary_write.tap()
        expect(editor).to_have_value(starter_preview)
        assert page.evaluate('id => state.attempts[id]', id) == draft
        assert page.evaluate(stats) == won
        page.evaluate("id => selectChallenge(id)", id)
        expect(editor).to_have_value(draft)
        assemble.tap()
        expect(board.locator('[data-pp-piece]')).to_have_count(6)
        expect(mode).to_have_attribute('aria-pressed', 'true')
        expect(undo).to_be_disabled()
        write.tap()

        print('Assemble → Write Python 320×390: exact partial/indented source, protected typed edit, explicit replace, reload, real assisted Trade once, no mock or transfer credit, starter and fresh recall isolated: OK', flush=True)


    # Start a separate higher-era fixture, as this problem is not unlocked
    # in the starter city. Real touch controls and storage remain in use.
    with mobile_context(browser, 320, 390, pyodide_dir) as context:
        context.add_init_script("""(() => {
          if (!localStorage.getItem('codeopolis-save'))
            localStorage.setItem('codeopolis-save', JSON.stringify({
              current:'contains-duplicate', eraLevel:3, ageProgression:{level:3},
              solved:['coin-change'], attempts:{}, quality:{onboardingDone:true}
            }));
        })()""")
        page = context.new_page()
        page.goto(url, wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=25000)
        tab = page.locator('#challengeTab')
        editor = tab.locator('#editor')
        board = tab.locator('[data-phone-practice]')
        assemble = tab.get_by_role('button', name='Assemble', exact=True)
        undo = board.get_by_role('button', name='Undo', exact=True)
        write = board.get_by_role('button', name='Write Python', exact=True)
        expect(editor).to_have_value(re.compile(r'^def contains_duplicate'))

        def add(piece):
            board.locator(f'[data-pp-tile="{piece}"]').tap()
            board.get_by_role('button', name='Add to end', exact=True).tap()

        won = page.evaluate(stats)
        # Identical problem IDs with different scoring scopes still have
        # separate boards. A Library visit must not share mode or consume mission undo.
        mode = board.get_by_role('button', name='Tap to append', exact=True)
        assemble.tap()
        expect(board.get_by_role('heading', name='Contains Duplicate', exact=True)).to_be_visible()
        expect(mode).to_have_attribute('aria-pressed', 'false')
        mode.press('Space')
        expect(mode).to_have_attribute('aria-pressed', 'true')
        expect(mode).to_be_focused()
        board.locator('[data-pp-tile="seen"]').tap()
        expect(board.locator('[data-pp-piece="seen"]')).to_be_visible()
        expect(undo).to_be_enabled()
        write.tap()
        set_draft = editor.input_value() + '# keep the separate set draft'
        editor.fill(set_draft)
        tab.get_by_role('button', name='Practice library', exact=True).tap()
        expect(board.get_by_role('group', name='Practice challenges')).to_be_visible()
        expect(undo).to_be_disabled()
        expect(mode).to_have_attribute('aria-pressed', 'false')
        mode.tap()
        board.locator('[data-pp-tile="loop"]').tap()
        expect(board.locator('[data-pp-piece="loop"]')).to_be_visible()
        expect(undo).to_be_enabled()
        board.get_by_role('button', name='Back to Code', exact=True).tap()
        expect(editor).to_have_value(set_draft)
        assemble.tap()
        expect(board.locator('[data-pp-piece="seen"]')).to_have_count(1)
        expect(board.locator('[data-pp-piece="loop"]')).to_have_count(0)
        expect(mode).to_have_attribute('aria-pressed', 'true')
        mode.press('Space')
        expect(mode).to_have_attribute('aria-pressed', 'false')
        undo.tap()
        expect(board.locator('[data-pp-piece]')).to_have_count(0)
        expect(undo).to_be_disabled()
        write.tap()
        expect(editor).to_have_value(set_draft)
        tab.get_by_role('button', name='Practice library', exact=True).tap()
        expect(board.locator('[data-pp-piece="loop"]')).to_have_count(1)
        expect(mode).to_have_attribute('aria-pressed', 'true')
        expect(undo).to_be_disabled()
        board.get_by_role('button', name='Back to Code', exact=True).tap()
        assemble.tap()
        expect(mode).to_have_attribute('aria-pressed', 'false')
        assert page.evaluate(stats) == won
        print('320x390 Assemble tap preference: separate mission, other board and same-ID Library; keyboard off stays off: OK', flush=True)
        print('320x390 touch: Assemble Undo never crosses another mission or the same-ID non-paying Library; '
              'both drafts and rewards stay separate: OK', flush=True)


def run_binary_handoff(browser,url,out=None,pyodide_dir=None):
    """Owner screenshot: exact partial and wrong Binary Search board becomes
    Python, typed work is recoverable, and only a genuine assisted solve pays."""
    id='binary-search'
    typed="""def search(nums, target):
    for i, value in enumerate(nums):
        if value == target:
            return i
    return -1
"""
    stock="""def max_profit(prices):
    low = float('inf')
    best = 0
    for price in prices:
        best = max(best, price - low)
        low = min(low, price)
    return best
"""
    for width,height in ((320,390),(390,500)):
        with mobile_context(browser,width,height,pyodide_dir) as context:
            # Established prerequisite fixture, not a claim of earned earlier
            # Two Sum/Parentheses. Max Profit below is genuinely judged and
            # must unlock the actual Binary Search mission before this route.
            context.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
              localStorage.setItem('codeopolis-save',JSON.stringify({current:'max-profit',
                solved:['two-sum','valid-parens'],attempts:{'two-sum':'prior two sum draft'},
                quality:{onboardingDone:true}}));
            }""")
            page=context.new_page();page.goto(url,wait_until='domcontentloaded')
            expect(page.locator('#codeopolisIonicShell')).to_be_visible(timeout=30000)
            expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
            show_challenge(page);tab=page.locator('#challengeTab');editor=tab.locator('#editor')
            board=tab.locator('[data-phone-practice]');assemble=tab.get_by_role('button',name='Assemble',exact=True)
            write=board.get_by_role('button',name='Write Python',exact=True)
            restore=tab.get_by_role('button',name='Restore previous typed draft',exact=True)
            overlay=page.locator('#rewardOverlay')
            def touch(control):
                expect(control).to_be_visible(timeout=10000);expect(control).to_be_enabled()
                control.scroll_into_view_if_needed()
                hit=control.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
                  own:[.15,.5,.85].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))}}""")
                assert min(hit['w'],hit['h'])>=44 and hit['own'],(width,control.inner_text(),hit)
                control.evaluate("""b=>{window.__handoffPress=null;b.addEventListener('pointerdown',e=>window.__handoffPress={trusted:e.isTrusted,type:e.pointerType},{once:true,capture:true})}""")
                page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__handoffPress')=={'trusted':True,'type':'touch'}
            def ledger():
                return page.evaluate("""()=>{const s=state;return {current:s.current,solved:s.solved,xp:s.xp,rewards:s.codingRewards?.history||[],
                  daily:s.daily,other:s.attempts['two-sum'],mastery:s.mastery,history:s.history,resources:Codeopolis.ConceptResources.balances(s),
                  independent:s.interviewReadiness?.cleanMockSolves??0,transfer:s.transferGeneralization?.transferSolves??0,
                  held:s.heldOutPythonBinarySearchSource||null};}""")
            def draft_state():
                return page.evaluate("""()=>({current:state.current,typed:state.attempts['binary-search'],
                  imported:state.assemblyEditorSources?.['binary-search'],backups:CodeopolisPhonePractice.editorBackups(state,'binary-search'),
                  board:CodeopolisPhonePractice.load(localStorage,CodeopolisPhonePractice.get('binary-search'),'mission')})""")
            def add(piece):
                touch(board.locator(f'[data-pp-tile="{piece}"]'))
                touch(board.get_by_role('button',name='Add to end',exact=True))
            def exact():
                return board.locator('.pp-preview pre').text_content()
            def cold():
                page.reload(wait_until='domcontentloaded')
                expect(page.locator('#codeopolisIonicShell')).to_be_visible(timeout=30000)
                expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
                show_challenge(page)
            assert page.evaluate("""()=>state.current==='max-profit'&&unlocked(current())&&!unlocked(CHALLENGES.find(c=>c.id==='binary-search'))"""),page.evaluate('()=>({current:state.current,solved:state.solved})')
            expect(editor).to_be_visible();editor.fill(stock);editor.blur()
            submit=tab.get_by_role('button',name='Submit mission',exact=True)
            expect(submit).to_be_enabled(timeout=60000);touch(submit)
            expect(overlay.locator('.reward-kicker')).to_have_text('NEW KNOWLEDGE',timeout=30000)
            assert page.evaluate("""()=>state.solved.includes('max-profit')&&unlocked(CHALLENGES.find(c=>c.id==='binary-search'))""")
            overlay.get_by_role('button',name=re.compile('See it in your city|Return to Codeopolis|Back to your block')).tap()
            show_challenge(page)
            touch(tab.get_by_role('button',name='Next Mission',exact=True))
            expect(tab.get_by_role('heading',name='Binary Search',exact=True)).to_be_visible()
            editor.fill(typed);editor.blur()
            baseline=ledger();assert id not in baseline['solved']
            touch(assemble);add('bounds');add('mid')
            partial=exact();assert partial=='def search(nums, target):\n    lo, hi = 0, len(nums) - 1\n        mid = (lo + hi) // 2\n',partial
            touch(write);expect(editor).to_have_value(partial)
            assert draft_state()['backups']==[typed] and draft_state()['imported']==partial
            assert ledger()==baseline,'Editor handoff itself must not score or change unrelated drafts'
            tests=tab.get_by_role('button',name=re.compile('Run tests'))
            expect(tests).to_be_enabled(timeout=60000);touch(tests)
            feedback=tab.locator('#feedback')
            expect(feedback).to_contain_text('IndentationError',timeout=30000)
            expect(feedback).to_contain_text('Move mid inside the search loop')
            assert ledger()==baseline
            if out:page.screenshot(path=str(out/f'binary-handoff-indentation-{width}x{height}.png'))
            cold();expect(editor).to_have_value(partial)
            touch(restore);expect(editor).to_have_value(typed)
            assert draft_state()['imported']==partial and draft_state()['backups']==[typed]
            touch(assemble);assert board.locator('[data-pp-piece]').evaluate_all('es=>es.map(e=>e.dataset.ppPiece)')==['bounds','mid']
            touch(board.locator('[data-pp-piece="mid"]'));touch(board.get_by_role('button',name='Remove',exact=True))
            for piece in ('loop','empty','mid','singleton','found','narrow','miss'):add(piece)
            wrong=exact()
            check=board.get_by_role('button',name='Check solution',exact=True)
            expect(check).to_be_enabled(timeout=60000);touch(check)
            expect(board.get_by_role('status')).to_contain_text('another test failed',timeout=30000)
            expect(board.get_by_role('status')).to_contain_text('one index remains')
            rejected=ledger()
            for key in ('solved','xp','rewards','daily','resources','independent','transfer','held','other'):
                assert rejected[key]==baseline[key],(key,rejected[key],baseline[key])
            touch(board.locator('[data-pp-piece="found"]'));touch(board.get_by_role('button',name='Move up',exact=True))
            correct=exact();assert correct!=wrong and correct.index('if nums[mid] == target:')<correct.index('if lo == hi:')
            touch(write);expect(editor).to_have_value(correct)
            assert draft_state()['backups']==[typed] and draft_state()['imported']==correct
            cold();expect(editor).to_have_value(correct)
            touch(restore);expect(editor).to_have_value(typed)
            assert draft_state()['imported']==correct,'Restore may not erase assisted origin'
            touch(assemble)
            assert exact()==correct,'Typed restore must not parse/overwrite saved pieces'
            touch(write);expect(editor).to_have_value(correct)
            expect(tests).to_be_enabled(timeout=60000);touch(tests)
            expect(feedback).to_contain_text('Visible tests passed',timeout=25000)
            assert ledger()==rejected
            # Restoring the original independent-looking linear draft cannot
            # launder this mission's durable prior Assemble exposure.
            touch(restore);expect(editor).to_have_value(typed)
            assert draft_state()['imported']==correct
            expect(submit).to_be_enabled(timeout=60000);touch(submit)
            expect(overlay.locator('.reward-kicker')).to_have_text('ASSISTED SOLVE',timeout=30000)
            won=ledger();assert won['solved'].count(id)==1 and won['xp']==rejected['xp']+100
            assert won['history'][0]['id']==id and won['history'][0]['assemblyAssisted'] is True
            assert len(won['rewards'])==len(rejected['rewards'])+1 and won['rewards'][-1]['assisted'] is True
            assert all(won[k]==rejected[k] for k in ('other','independent','transfer','held'))
            overlay.get_by_role('button',name=re.compile('See it in your city|Return to Codeopolis|Back to your block')).tap()
            show_challenge(page);expect(editor).to_have_value(typed)
            touch(assemble);assert exact()==correct
            touch(write);expect(editor).to_have_value(correct)
            touch(tab.get_by_role('button',name='Re-submit',exact=True))
            expect(feedback).to_contain_text('All Python tests passed. Replay complete',timeout=30000);assert ledger()==won
            print(f'{width}×{height}: prior prerequisite fixture, actual Stock judge unlocks Binary Search; partial indentation / hidden singleton rejection, exact board→Python and previous typed recovery across cold reload, restored typed real assisted pass once, copied correct full code replay no reward/independent transfer: OK',flush=True)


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


def run_quick_append(browser, url, out=None, pyodide_dir=None):
    """A fresh player can opt into one press per Two Sum piece."""
    with mobile_context(browser, 390, 500, pyodide_dir) as context:
        page = context.new_page()
        page.goto(url+('&' if '?' in url else '?')+'start=code', wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        start = page.get_by_role('button', name='Start building', exact=True)
        if start.is_visible():
            start.tap()
        # The explicit Code link opens the coding-first path. Wait for the actual editor control
        # instead of trying to activate an already-selected Ionic tab.
        tab = page.locator('#challengeTab')
        assemble = tab.get_by_role('button', name='Assemble', exact=True)
        expect(assemble).to_be_visible(timeout=15000)
        assemble.tap()
        panel = tab.locator('[data-phone-practice]')
        expect(panel.get_by_role('heading', name='Two Sum', exact=True)).to_be_visible()
        board = panel.locator('[data-pp-piece]')
        undo = panel.get_by_role('button', name='Undo', exact=True)
        quick = panel.get_by_role('button', name='Tap to append', exact=True)
        add = panel.get_by_role('button', name='Add to end', exact=True)
        check = panel.get_by_role('button', name='Check solution', exact=True)
        status = panel.get_by_role('status')
        def supplies():
            return page.evaluate('''() => {
              const save = Codeopolis.game.state;
              return {cash: save.money, grants: (save.learningResources?.history || [])
                .filter(r => r.concept === 'Starter construction').length,
                funded: !!save.r4Construction?.starterSuppliesIssued};
            }''')

        def order():
            return board.evaluate_all("pieces => pieces.map(p => p.dataset.ppPiece)")

        def tile(piece):
            return panel.locator(f'[data-pp-tile="{piece}"]')

        before = supplies()
        assert before == {'cash':100,'grants':0,'funded':False}, before
        expect(board).to_have_count(0)
        tile('loop').tap()
        expect(board).to_have_count(0)
        add.tap()
        expect(board).to_have_count(1)
        undo.tap()
        expect(board).to_have_count(0)
        print('390x500 fresh Two Sum baseline: selecting a piece alone does not place it; Add to end is a second action', flush=True)

        expect(quick).to_have_attribute('aria-pressed', 'false', timeout=4000)
        assert quick.evaluate('b => Math.min(b.offsetHeight, b.offsetWidth) >= 44')
        quick.tap()
        expect(quick).to_have_attribute('aria-pressed', 'true')
        expect(quick).to_be_focused()
        tile('loop').tap()
        assert order() == ['loop']
        expect(add).not_to_be_visible()
        quick.press('Space')
        expect(quick).to_have_attribute('aria-pressed', 'false')
        tile('seen').tap()
        expect(board).to_have_count(1)
        panel.get_by_role('button', name='Place before line group 1', exact=True).tap()
        assert order() == ['seen', 'loop']
        undo.tap()
        assert order() == ['loop']
        undo.tap()
        expect(board).to_have_count(0)

        quick.tap()
        sequence = ('seen', 'loop', 'need', 'found', 'remember', 'no')
        for i, piece in enumerate(sequence, 1):
            if piece == 'no':
                # Python can still be loading while the player assembles. A
                # disabled Run control cannot receive focus. Require actual
                # runtime readiness for this specific keyboard focus check.
                page.wait_for_function("typeof pyStatus !== 'undefined' && pyStatus === 'ready'", timeout=60000)
                tile(piece).press('Enter')
                run_examples=panel.locator('[data-pp-action="run"]')
                expect(run_examples).to_be_enabled()
                expect(run_examples).to_be_focused(timeout=2000)
                # Reproduce a real readiness/card refresh after the key press.
                # The board and actual Run focus must both survive remount.
                page.evaluate('window.renderChallenge()')
                expect(run_examples).to_be_focused(timeout=2000)
            else:
                tile(piece).tap()
            assert order() == list(sequence[:i])
        undo.tap()
        assert order() == list(sequence[:-1])
        tile('no').tap()
        assert order() == list(sequence)
        assert supplies() == before
        expect(check).to_be_enabled(timeout=60000)
        if out:
            quick.scroll_into_view_if_needed()
            page.screenshot(path=str(out / 'assemble-quick-390x500.png'))
        panel.get_by_role('button', name='Run examples', exact=True).tap()
        expect(status).to_contain_text('Examples passed', timeout=25000)
        assert supplies() == before
        check.tap()
        expect(status).to_contain_text('Supply order filled', timeout=25000)
        after = supplies()
        assert after['cash'] == 143 and after['grants'] > 0 and after['funded'], after
        get_receipt = panel.get_by_text('Starter supplies already earned.', exact=False)

        def assert_receipt():
            expect(get_receipt).to_be_visible(timeout=5000)
            expect(get_receipt).to_have_text('Starter supplies already earned. Check solution to test this draft.')
            expect(status).to_be_empty()
            expect(choose).to_be_visible()
            assert supplies() == after

        choose = panel.get_by_role('button', name='Choose your first building', exact=True)
        panel.get_by_role('button', name='Try one missing step', exact=True).tap()
        expect(get_receipt).not_to_be_visible()
        panel.get_by_role('button', name='Before checking', exact=True).tap()
        expect(check).to_be_enabled(timeout=60000)
        check.tap()
        expect(status).to_contain_text('Got [0, 0]', timeout=25000)
        panel.get_by_role('button', name='After checking', exact=True).tap()
        check.tap()
        expect(status).to_contain_text('only earlier crates can match', timeout=25000)
        expect(get_receipt).not_to_be_visible()
        panel.get_by_role('button', name='Back to Two Sum', exact=True).tap()
        expect(quick).to_have_attribute('aria-pressed', 'true')
        assert order() == list(sequence)
        expect(choose).to_be_visible()
        expect(status).to_be_empty()
        print('390x500 starter receipt: returning from real wrong/right drill keeps City unlock and clears the judge verdict', flush=True)
        assert_receipt()
        panel.locator('[data-pp-piece="no"]').tap()
        panel.get_by_role('button', name='Remove', exact=True).tap()
        expect(board).to_have_count(5)
        expect(check).to_be_disabled()
        assert_receipt()
        undo.tap()
        assert order() == list(sequence)
        assert_receipt()

        editor = tab.locator('#editor')
        assembled = panel.locator('.pp-preview pre').text_content()
        write = panel.get_by_role('button', name='Write Python', exact=True)
        write.tap()
        expect(editor).to_have_value(assembled)
        expect(get_receipt).not_to_be_visible()
        typed = assembled + '# Keep this typed edit'
        editor.fill(typed)
        assemble.tap()
        assert order() == list(sequence)
        expect(quick).to_have_attribute('aria-pressed', 'true')
        quick.press('Space')
        expect(quick).to_have_attribute('aria-pressed', 'false')
        expect(quick).to_be_focused()
        panel.get_by_role('button',name='Keep typed draft',exact=True).tap()
        expect(editor).to_have_value(typed)
        assemble.tap()
        expect(quick).to_have_attribute('aria-pressed', 'false')
        assert_receipt()
        # A genuine Remove immediately before editing Python must still be undoable
        # on the same board. Keep the typed edit and judge feedback separate.
        panel.locator('[data-pp-piece="no"]').tap()
        panel.get_by_role('button', name='Remove', exact=True).tap()
        assert order() == list(sequence[:-1])
        expect(undo).to_be_enabled()
        panel.get_by_role('button',name='Keep typed draft',exact=True).tap()
        expect(editor).to_have_value(typed)
        assemble.tap()
        assert order() == list(sequence[:-1])
        expect(undo).to_be_enabled(timeout=2500)
        undo.tap()
        assert order() == list(sequence)
        assert_receipt()
        expect(undo).to_be_disabled()
        panel.get_by_role('button',name='Keep typed draft',exact=True).tap()
        expect(editor).to_have_value(typed)
        assemble.tap()
        quick.tap()
        expect(quick).to_have_attribute('aria-pressed', 'true')
        page.reload(wait_until='domcontentloaded')
        page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
        expect(panel).to_be_visible(timeout=20000)
        expect(board).to_have_count(6)
        assert order() == list(sequence)
        expect(quick).to_have_attribute('aria-pressed', 'false')
        expect(undo).to_be_disabled()
        assert_receipt()
        if out:
            get_receipt.scroll_into_view_if_needed()
            page.screenshot(path=str(out / 'starter-assemble-receipt-390x500.png'))
        expect(check).to_be_enabled(timeout=60000)
        check.tap()
        expect(status).to_contain_text('Supply order filled', timeout=25000)
        assert supplies() == after, 'replay must not fund starter supplies again'
        print('390x500 Assemble tap preference: starter drill and Write Python remember on and off; reload defaults off, real reward unchanged: OK', flush=True)
        panel.get_by_role('button',name='Keep typed draft',exact=True).tap()
        expect(editor).to_have_value(typed)
        print('390x500 touch: same-board Undo survives Write Python, restores the exact removal, protects typed edits, '
              'and resets on reload without a duplicate starter reward: OK', flush=True)
        print('390x500 touch: starter City receipt survives optional drill, edited board, Undo, Python mode and reload; '
              'real replay pays nothing: OK', flush=True)
        print('390x500 touch: one-action Two Sum pieces, keyboard toggle and append, deliberate insertion and Undo, '
              'board reload and one real City payout: OK', flush=True)



def run_recall_score(browser, url, pyodide_dir=None):
    """Use the real Learn controls, feedback and saved quiz state."""
    cases = [(w, h, True, outcome) for w, h in [(320, 390), (390, 500)]
             for outcome in ('wrong-right', 'wrong-wrong', 'right-first', 'skip')]
    for width, height, touch, outcome in [*cases, (1280, 800, False, 'right-first')]:
        context = (mobile_context(browser, width, height, pyodide_dir) if touch
                   else browser.new_context(viewport={'width': width, 'height': height}, service_workers='block'))
        with context:
            page = context.new_page()
            if width == 320:
                page.emulate_media(reduced_motion='reduce')

            def activate(control):
                (control.tap if touch else control.click)(timeout=12000)

            drill = page.locator('section.learning-card').filter(
                has=page.get_by_role('heading', name=re.compile(r'Recall Drill')))
            score = drill.get_by_text(re.compile(r'^Recall accuracy:'))
            next_question = drill.get_by_role('button', name='Next recall', exact=True)
            pair_example = drill.locator('#recallPairExample')
            prediction = drill.locator('#recallPointerPrediction')
            hash_example = re.compile(r'Unsorted Two Sum.*before storing.*sorted', re.I|re.S)
            pointer_example = re.compile(r'Sorted pair search.*right -= 1.*left \+= 1.*dictionary', re.I|re.S)
            city_effects = """() => ({money:state.money, research:state.research, happiness:state.happiness,
                xp:state.xp, solved:state.solved.slice(), wins:state.history.length})"""
            unchanged_learning = """() => JSON.stringify([state.learning, state.mastery])"""

            def open_learn():
                if touch:
                    page.locator('#codeopolisIonicShell').wait_for(state='visible', timeout=20000)
                start = page.get_by_role('button', name='Start building', exact=True)
                if start.is_visible():
                    activate(start)
                if not drill.is_visible():
                    if touch:
                        # Tap the actual Ionic tab, including its slotted icon.
                        # The shadow anchor alone is not the whole touch target.
                        learn = page.locator('#codeopolisIonicShell ion-tab-button[data-tab="learning"].hydrated')
                    else:
                        learn = page.get_by_role('button', name=re.compile(r'^🧠 Learn$'))
                    activate(learn)
                expect(drill).to_be_visible()
                expect(score).to_be_visible()

            page.goto(url, wait_until='domcontentloaded')
            open_learn()
            expect(score).to_have_text('Recall accuracy: 0% (0/0)')
            # The fresh City initializes asynchronously on desktop and sets
            # happiness to 70. Wait for that one-time write before comparing
            # the actual Recall reward and penalty against a clean baseline.
            page.wait_for_function("() => state.r4Construction?.initialized === true", timeout=18000)
            before = page.evaluate(city_effects)
            expect(pair_example).to_have_count(0)
            wrong = drill.get_by_role('button', name='To guarantee recursion', exact=True)
            stale = wrong.element_handle()
            activate(wrong)
            expect(drill.get_by_text('Not quite', exact=False)).to_be_visible()
            expect(score).to_have_text('Recall accuracy: 0% (0/1)', timeout=2200)
            expect(pair_example).to_be_visible()
            expect(pair_example).to_have_text(hash_example)
            expect(prediction).to_have_count(0)
            expect(pair_example.locator('code')).to_have_text(['[8, 3, 1, 5]', 'seen = {}', 'target - 5'])
            expect(next_question).to_have_accessible_description(hash_example)
            expect(next_question).to_be_focused()
            related = drill.locator('[data-recall-practice]')
            expect(related).to_have_text('Practice: Two Sum')
            assert related.bounding_box()['height'] >= 44
            # A real playlist selection rerenders Learn; feedback and its
            # exact Next button must remain connected, not silently advance.
            pending_next=next_question.element_handle()
            page.locator('#learningTab select.learning-select').select_option(label='Foundations Mix')
            expect(next_question).to_be_visible()
            expect(pair_example).to_have_text(hash_example)
            assert pending_next.evaluate('el=>el.isConnected&&el===document.querySelector("#recallDrill button")')
            # Dispatch from the detached first option, modeling a late duplicate
            # event. It cannot grade the next question or change the ledger.
            stale.evaluate('button => button.click()')
            expect(score).to_have_text('Recall accuracy: 0% (0/1)')
            after_wrong = page.evaluate(city_effects)
            expected_wrong = {**before, 'happiness': max(25, before['happiness'] - 1)}
            assert after_wrong == expected_wrong, (width, 'wrong or stale answer', expected_wrong, after_wrong)
            activate(next_question)
            expect(score).to_have_text('Recall accuracy: 0% (0/1)')
            expect(pair_example).to_have_count(0)
            correct = drill.get_by_role('button', name='When relationships depend on two positions in ordered or symmetric data', exact=True)
            expect(prediction).to_have_count(0)
            activate(correct)
            expect(drill.locator('.feedback').get_by_text('Correct', exact=False)).to_be_visible()
            expect(score).to_have_text('Recall accuracy: 50% (1/2)', timeout=2200)
            expect(pair_example).to_be_visible()
            expect(pair_example).to_have_text(pointer_example)
            expect(pair_example.locator('code')).to_have_text(['[1, 3, 5, 8]', 'right -= 1', 'left += 1'])
            expect(next_question).to_have_accessible_description(pointer_example)
            expect(next_question).to_be_focused()
            assert pair_example.evaluate('el => el.scrollWidth <= el.clientWidth')
            after_correct = page.evaluate(city_effects)
            expected_correct = {**expected_wrong, 'research': before['research'] + 4}
            assert after_correct == expected_correct, (width, 'correct answer', expected_correct, after_correct)

            reveal = prediction.locator('summary')
            expect(reveal).to_have_text('Try another pair (optional)')
            expect(prediction).not_to_have_attribute('open', '')
            expect(reveal).to_be_visible()
            expect(prediction.get_by_text('1 + 9 = 10', exact=True)).not_to_be_visible()
            if touch:
                assert reveal.bounding_box()['height'] >= 44
            if outcome == 'skip':
                # Skip without opening or answering. The next main card is ready.
                activate(next_question)
                expect(prediction).to_have_count(0)
                expect(score).to_have_text('Recall accuracy: 50% (1/2)')
                assert page.evaluate(city_effects) == after_correct
                print(f'{width}x{height} Recall pointer prediction: collapsed and skippable, normal score unchanged: OK', flush=True)
            else:
                keyboard = width == 390 and outcome == 'wrong-right'
                if keyboard:
                    next_question.press('Tab')
                    expect(reveal).to_be_focused()
                    reveal.press('Enter')
                else:
                    activate(reveal)
                expect(prediction.get_by_text('1 + 9 = 10', exact=True)).to_be_visible()
                expect(prediction.get_by_text('[1, 2, 6, 9]', exact=True)).to_be_visible()
                expect(prediction.get_by_text('target 8', exact=False)).to_be_visible()
                response = prediction.get_by_role('status')
                expect(response).to_be_empty()
                expect(response.locator('code')).to_have_count(0)
                left = prediction.get_by_role('button', name='Move left pointer', exact=True)
                right = prediction.get_by_role('button', name='Move right pointer', exact=True)
                retry = prediction.get_by_role('button', name='Try once more', exact=True)
                expect(retry).not_to_be_visible()
                if touch:
                    assert min(left.bounding_box()['height'], right.bounding_box()['height']) >= 44
                saved_learning = page.evaluate(unchanged_learning)
                expect(next_question).to_be_enabled()
                assert drill.evaluate("""el => Boolean(el.querySelector('#recallDrill button')
                    .compareDocumentPosition(el.querySelector('#recallPointerPrediction')) & Node.DOCUMENT_POSITION_FOLLOWING)""")

                if outcome == 'right-first':
                    activate(right)
                    expect(response).to_contain_text('Correct')
                    expect(right).to_have_attribute('aria-pressed', 'true')
                else:
                    activate(left)
                    expect(response).to_contain_text('cannot lower the sum', timeout=2200)
                    expect(response).not_to_contain_text('move right', ignore_case=True)
                    expect(response.locator('code')).to_have_count(0)
                    expect(left).to_have_attribute('aria-pressed', 'true')
                    expect(left).to_be_disabled()
                    expect(right).to_be_disabled()
                    # Ignore a duplicate click before the deliberate retry.
                    left.evaluate('button => button.click()')
                    expect(response.locator('code')).to_have_count(0)
                    expect(retry).to_be_visible()
                    retry_handle=retry.element_handle()
                    page.locator('#learningTab select.learning-select').select_option(label='Adaptive Coach')
                    expect(retry).to_be_visible()
                    assert retry_handle.evaluate('el=>el.isConnected')
                    expect(response).to_contain_text('cannot lower the sum')
                    saved_learning=page.evaluate(unchanged_learning)
                    if touch:
                        assert min(retry.bounding_box()['width'], retry.bounding_box()['height']) >= 44
                    expect(next_question).to_be_enabled()
                    if keyboard:
                        left.press('Tab')
                        expect(retry).to_be_focused()
                        retry.press('Enter')
                        expect(left).to_be_focused()
                    else:
                        activate(retry)
                    expect(retry).not_to_be_visible()
                    expect(left).to_be_enabled()
                    expect(right).to_be_enabled()
                    expect(left).to_have_attribute('aria-pressed', 'false')
                    expect(response.locator('code')).to_have_count(0)
                    if outcome == 'wrong-right':
                        if keyboard:
                            left.press('Tab')
                            expect(right).to_be_focused()
                            right.press('Space')
                        else:
                            activate(right)
                        expect(response).to_contain_text('Correct')
                        expect(right).to_have_attribute('aria-pressed', 'true')
                    else:
                        activate(left)
                        expect(response).to_contain_text('Not quite')
                        expect(left).to_have_attribute('aria-pressed', 'true')

                expect(response.locator('code')).to_have_text('right -= 1')
                expect(retry).not_to_be_visible()
                expect(left).to_be_disabled()
                expect(right).to_be_disabled()
                expect(score).to_have_text('Recall accuracy: 50% (1/2)')
                expect(next_question).to_be_enabled()
                if touch:
                    assert next_question.bounding_box()['height'] >= 44
                assert page.evaluate(city_effects) == after_correct
                assert page.evaluate(unchanged_learning) == saved_learning
                assert prediction.evaluate('el => el.scrollWidth <= el.clientWidth')
                print(f'{width}x{height} Recall clue-first pointer prediction ({outcome}): no early answer, '
                      'optional retry, Next and learning/city totals unchanged: OK', flush=True)

            # Reload from feedback without pressing Next. Preserve the tally
            # once, then answer the different question actually presented.
            page.reload(wait_until='domcontentloaded')
            open_learn()
            expect(score).to_have_text('Recall accuracy: 50% (1/2)')
            if outcome != 'skip':
                expect(pair_example).to_have_text(pointer_example)
                expect(next_question).to_be_visible()
                expect(prediction).not_to_have_attribute('open','')
                old_next=next_question.element_handle()
                activate(next_question)
                old_next.evaluate('el=>el.click()')
                expect(score).to_have_text('Recall accuracy: 50% (1/2)')
            expect(pair_example).to_have_count(0)
            activate(drill.get_by_role('button', name='The answer depends on a contiguous region whose validity can be updated incrementally', exact=True))
            expect(score).to_have_text('Recall accuracy: 67% (2/3)')
            expect(pair_example).to_have_count(0)
            activate(next_question)
            expect(score).to_have_text('Recall accuracy: 67% (2/3)')
            # Independent City boot can settle passive rewards after reload;
            # Recall must never record a Python solve or award mission XP.
            final_city = page.evaluate(city_effects)
            assert all(final_city[k] == before[k] for k in ('xp', 'solved', 'wins')), final_city
            print(f'{width}x{height} Recall Drill: wrong/right score appears with feedback, stale tap/Next/reload do not count again, '
                  'and the next real answer counts once: OK', flush=True)
            print(f'{width}x{height} Recall pair contrast: both Python examples visible only after their answers, '
                  'Next exposes the example and stays focused, unrelated question unchanged: OK', flush=True)


def run_recall_order(browser,url,pyodide_dir=None):
    """Ten real first-position guesses, with stable order through reload."""
    with mobile_context(browser,390,500,pyodide_dir,reduced_motion='reduce') as ctx:
        page=ctx.new_page()
        drill=page.locator('section.learning-card').filter(has=page.get_by_role('heading',name=re.compile(r'Recall Drill')))
        score=drill.get_by_text(re.compile(r'^Recall accuracy:'))
        options=drill.locator('.recall-option')
        def open_learn():
            page.goto(url,wait_until='domcontentloaded')
            shell=page.locator('#codeopolisIonicShell');expect(shell).to_be_visible(timeout=35000)
            start=page.get_by_role('button',name='Start building',exact=True)
            if start.is_visible():
                try:start.tap(timeout=5000)
                except Exception:expect(start).not_to_be_visible(timeout=5000)
            if not drill.is_visible():shell.locator('ion-tab-button[data-tab="learning"]').tap(timeout=15000)
            expect(drill).to_be_visible()
        open_learn();expect(score).to_have_text('Recall accuracy: 0% (0/0)')
        positions=[];correct=0
        before=page.evaluate("()=>({history:state.history.length,solved:[...state.solved],xp:state.xp})")
        for i in range(10):
            expect(options).to_have_count(4)
            order=options.all_text_contents()
            q=drill.locator('#recallDrill p').inner_text()
            canonical=page.evaluate("name=>RECALL_QUESTIONS.find(q=>q.q===name).options[RECALL_QUESTIONS.find(q=>q.q===name).answer]",q)
            positions.append(order.index(canonical))
            if i==0:
                open_learn();expect(options).to_have_text(order)
                expect(drill.locator('#recallDrill p')).to_have_text(q)
            options.first.tap()
            is_correct=positions[-1]==0
            correct+=int(is_correct)
            expect(drill.locator('.feedback')).to_contain_text('Correct' if is_correct else 'Not quite')
            if i==0:
                open_learn();expect(drill.locator('.feedback')).to_contain_text('Correct' if is_correct else 'Not quite')
                expect(options).to_have_count(0)
            expect(score).to_have_text(re.compile(rf"Recall accuracy: \d+% \({correct}/{i+1}\)"))
            drill.get_by_role('button',name='Next recall',exact=True).tap()
        assert all(sorted(positions[i:i+4])==[0,1,2,3] for i in (0,4)),positions
        assert 2<=correct<=3,(positions,correct)
        assert page.evaluate("()=>({history:state.history.length,solved:[...state.solved],xp:state.xp})")==before
        print(f'390×500 actual ten first-position guesses: {correct}/10, balanced positions {positions}; cold question and order stable, no Python solve: OK',flush=True)


def run_desktop_starter(browser, url):
    """Desktop, real judge, and an independently loading City renderer."""
    pieces = ('seen = {}', 'for i, n in enumerate(nums):', 'need = target - n',
              'if need in seen: return [seen[need], i]', 'seen[n] = i', 'return []')
    for city_load in ('delayed', 'unavailable', 'background', 'ready'):
        delayed = city_load != 'ready'
        with browser.new_context(viewport={'width':1280,'height':800},service_workers='block') as context:
            held = []
            # Hold only the renderer asset. Python, navigation, save and
            # judgement all use their real runtime. Also matches our CDN mirror.
            if delayed:
                context.route(re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$'),
                              lambda route: held.append(route), times=1)
            page = context.new_page()
            page.goto(url, wait_until='domcontentloaded')
            start = page.get_by_role('button', name='Start building', exact=True)
            if start.is_visible():
                start.click()
            tab = page.locator('#challengeTab')
            assemble = tab.get_by_role('button', name='Assemble', exact=True)
            panel = tab.get_by_role('region', name='Phone Python practice')
            board = panel.locator('[data-pp-piece]')
            status = panel.get_by_role('status')
            check = panel.get_by_role('button', name='Check solution', exact=True)
            choose = panel.get_by_role('button', name='Choose your first building', exact=True)
            ledger = """() => ({money:state.money, grant:!!state.r4Construction?.starterSuppliesIssued,
              counts:(state.learningResources?.history||[]).filter(r=>r.concept==='Starter construction').length,
              solved:state.solved, xp:state.xp, quest:state.daily.progress})"""
            if not delayed:
                page.wait_for_function('() => !!Codeopolis.phaserCity?.catalog',timeout=25000)
            before = page.evaluate(ledger)
            assert before == {'money':100,'grant':False,'counts':0,'solved':[],'xp':0,'quest':0},before
            assemble.click()

            def put(order):
                for piece in order:
                    panel.get_by_role('button', name=piece, exact=True).click()
                    panel.get_by_role('button', name='Add to end', exact=True).click()

            if not delayed:
                put((pieces[-1], *pieces[:-1]))
                expect(check).to_be_enabled(timeout=45000)
                check.click()
                expect(status).to_contain_text('Example 1',timeout=20000)
                assert page.evaluate(ledger) == before
                panel.get_by_role('button', name='Reset this exercise', exact=True).click()
                panel.get_by_role('button', name='Clear draft', exact=True).click()
                expect(board).to_have_count(0)

            put(pieces)
            expect(board).to_have_count(6)
            expect(check).to_be_enabled(timeout=45000)
            panel.get_by_role('button', name='Run examples', exact=True).click()
            expect(status).to_contain_text('Examples passed',timeout=20000)
            assert page.evaluate(ledger) == before
            check.click()

            if delayed:
                assert len(held)==1, 'Expected one delayed renderer request'
                expect(choose).not_to_be_visible()
                try:
                    expect(status).to_contain_text('Python passed. Waiting for City to finish loading.',timeout=8000)
                    assert page.evaluate(ledger) == before
                    if city_load == 'background':
                        page.get_by_role('button', name=re.compile(r'^🏙️ City$')).click()
                        expect(panel).not_to_be_visible()
                finally:
                    route = held.pop()
                    if city_load == 'unavailable':
                        retry_errors=[]
                        def fail_retry(next_route):
                            retry_errors.append(next_route.request.url)
                            next_route.abort()
                        context.route(re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$'),fail_retry,times=1)
                        route.abort()
                    else:
                        route.continue_()
                if city_load == 'unavailable':
                    expect(status).to_contain_text('City couldn’t open. Reload, then check your assembled solution again.',timeout=12000)
                    assert len(retry_errors)==1, 'Both renderer attempts must fail before unavailable status'
                    expect(board).to_have_count(6)
                    expect(choose).not_to_be_visible()
                    assert page.evaluate(ledger) == before
                    print('1280x800 desktop starter with unavailable City: passing board stays intact and player gets a truthful retry, no grant: OK',flush=True)
                    continue
                if city_load == 'background':
                    page.wait_for_function('() => !!Codeopolis.phaserCity?.catalog',timeout=25000)
                    # The full-screen desktop City uses its visible onboarding
                    # action rather than the legacy Challenge tab.
                    page.get_by_role('button', name=re.compile(r'Earn supplies for your first building|Resume starter coding job|Earn starter resources|Return to coding')).filter(visible=True).first.click(timeout=15000)
                    expect(status).to_contain_text('City is ready. Go back to Two Sum and check your solution to claim supplies.')
                    assert page.evaluate(ledger) == before
                    check.click()

            expect(status).to_contain_text('Supply order filled',timeout=20000)
            expect(choose).to_be_visible()
            won = page.evaluate(ledger)
            assert won['money']==143 and won['grant'] and won['counts']>0,won
            assert {k:won[k] for k in ('solved','xp','quest')} == {k:before[k] for k in ('solved','xp','quest')}
            accepted=panel.get_by_role('button',name='✓ Solution accepted',exact=True)
            expect(accepted).to_be_disabled()
            # To genuinely replay, change the board and undo the edit. A
            # finished board is no longer a second clickable reward button.
            panel.locator('[data-pp-piece="no"]').click()
            panel.get_by_role('button',name='Remove',exact=True).click()
            panel.get_by_role('button',name='Undo',exact=True).click()
            expect(check).to_be_enabled()
            check.click()
            expect(status).to_contain_text('Supply order filled',timeout=20000)
            expect(accepted).to_be_disabled()
            assert page.evaluate(ledger) == won
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function('() => !!Codeopolis.phaserCity?.catalog',timeout=25000)
            expect(board).to_have_count(6)
            expect(choose).to_be_visible()
            assert page.evaluate(ledger) == won
            scenario = {'delayed':'with delayed City','ready':'with City ready','background':'after leaving Code while City loads'}
            print('1280x800 desktop starter '+scenario[city_load]+
                  ': real Assemble unlocks one building choice; examples, replay and reload never pay again: OK',flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--chromium-path')
    parser.add_argument('--pyodide-dir', type=Path, help='Optional exact Pyodide 314.0.3 asset cache')
    parser.add_argument('--action-reach', action='store_true')
    parser.add_argument('--paired-keys', action='store_true')
    parser.add_argument('--quick-append', action='store_true')
    parser.add_argument('--recall-score', action='store_true')
    parser.add_argument('--only-recall-order', action='store_true')
    parser.add_argument('--desktop-starter', action='store_true')
    parser.add_argument('--assemble-transfer', action='store_true')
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
        if args.desktop_starter:
            run_desktop_starter(browser, args.url)
        elif args.only_recall_order:
            run_recall_order(browser,args.url,args.pyodide_dir)
        elif args.recall_score:
            run_recall_score(browser, args.url, args.pyodide_dir)
            run_recall_order(browser,args.url,args.pyodide_dir)
        elif args.quick_append:
            run_quick_append(browser, args.url, args.out, args.pyodide_dir)
        elif args.assemble_transfer:
            run_assemble_transfer(browser, args.url, args.out, args.pyodide_dir)
            run_binary_handoff(browser,args.url,args.out,args.pyodide_dir)
        elif args.paired_keys:
            run_paired_keys(browser, args.url, args.out, args.pyodide_dir)
        elif args.action_reach:
            run_action_reach(browser, args.url, args.out, args.pyodide_dir)
        else:
            if args.width is None:
                run_desktop_starter(browser, args.url)
                run_recall_score(browser, args.url, args.pyodide_dir)
                run_recall_order(browser,args.url,args.pyodide_dir)
                run_quick_append(browser, args.url, args.out, args.pyodide_dir)
                run_assemble_transfer(browser, args.url, args.out, args.pyodide_dir)
                run_binary_handoff(browser,args.url,args.out,args.pyodide_dir)
            for width, height in ((320, 568), (390, 844), (430, 932)):
                if args.width is None or args.width == width:
                    run(browser, args.url, width, height, args.out, args.pyodide_dir)
        browser.close()


if __name__ == '__main__':
    main()
