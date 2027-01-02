#!/usr/bin/env python3
"""Exercise an actual delayed, unscored Python rep in the phone viewport."""
import argparse
import importlib.util
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

P = Path(__file__).with_name('approach-practice-acceptance.py')
SPEC = importlib.util.spec_from_file_location('approach', P)
APPROACH = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(APPROACH)

STARTER = 'def first_ready(deliveries, target):\n    '
EXAMPLES_ONLY = STARTER + 'return "Park" if len(deliveries) == 3 else None'
SOLUTION = """def first_ready(deliveries, target):
    totals = {}
    for depot, delta in deliveries:
        totals[depot] = totals.get(depot, 0) + delta
        if totals[depot] >= target:
            return depot
    return None
"""


PERMIT_STARTER = 'def filed_requests(batches, requests):\n    '
PERMIT_WRONG = PERMIT_STARTER + 'return []'
PERMIT_LAST_ONLY = PERMIT_STARTER + 'return [x for x in requests if batches and x in batches[-1]]'
PERMIT_COUNTS = PERMIT_STARTER + 'return [x for x in requests if sum(batch.count(x) for batch in batches) == 1]'
PERMIT_SOLUTION = PERMIT_STARTER + 'filed = {x for batch in batches for x in batch}\n    return [x for x in requests if x in filed]'


TUNNEL_STARTER = 'def best_route(tunnel):\n    '
TUNNEL_SOLUTION = TUNNEL_STARTER + """if not tunnel:
        return 0
    score, branches = tunnel
    if not branches:
        return score
    return score + max(best_route(branch) for branch in branches)
"""
TUNNEL_ITERATIVE = TUNNEL_STARTER + """if not tunnel:
        return 0
    routes = [(0, tunnel)]
    scores = []
    while routes:
        total, (score, branches) = routes.pop()
        total += score
        if branches:
            routes.extend((total, branch) for branch in branches)
        else:
            scores.append(total)
    return max(scores)
"""
TUNNEL_SHALLOW = TUNNEL_STARTER + """if not tunnel:
        return 0
    score, branches = tunnel
    return score + max((branch[0] for branch in branches), default=0)
"""
TUNNEL_FIRST = TUNNEL_STARTER + """if not tunnel:
        return 0
    score, branches = tunnel
    return score + (best_route(branches[0]) if branches else 0)
"""



STREET_STARTER = 'def first_revisit(moves):\n    '
STREET_PRELUDE = STREET_STARTER + """x = y = 0
    for step, move in enumerate(moves, 1):
        x += (move == 'E') - (move == 'W')
        y += (move == 'N') - (move == 'S')
"""
STREET_ORIGIN_ONLY = STREET_PRELUDE + """        if (x, y) == (0, 0):
            return step
    return -1
"""
STREET_LETTERS = STREET_STARTER + """for step, move in enumerate(moves, 1):
        if move in moves[:step - 1]:
            return step
    return -1
"""
STREET_LAST = STREET_STARTER + """seen = {(0, 0)}
    recent = -1
    x = y = 0
    for step, move in enumerate(moves, 1):
        x += (move == 'E') - (move == 'W')
        y += (move == 'N') - (move == 'S')
        point = (x, y)
        if point in seen:
            recent = step
        seen.add(point)
    return recent
"""
STREET_SOLUTION = STREET_STARTER + """seen = [(0, 0)]
    x = y = 0
    for step, move in enumerate(moves, 1):
        x += (move == 'E') - (move == 'W')
        y += (move == 'N') - (move == 'S')
        point = (x, y)
        if point in seen:
            return step
        seen.append(point)
    return -1
"""

PACKING_STARTER = 'def unpack_code(code):\n    '
PACKING_EXAMPLES_ONLY = PACKING_STARTER + """return {"2[ab]c": "ababc", "a3[z]": "azzz"}.get(code, "")
"""
PACKING_FLAT = PACKING_STARTER + r"""import re
    return re.sub(r'(\d+)\[([a-z]+)\]', lambda m: int(m[1]) * m[2], code)
"""
PACKING_ITERATIVE = PACKING_STARTER + """prefixes = []
    text = ''
    count = 0
    for c in code:
        if '0' <= c <= '9':
            count = count * 10 + int(c)
        elif c == '[':
            prefixes.append((text, count))
            text, count = '', 0
        elif c == ']':
            prefix, repeat = prefixes.pop()
            text = prefix + text * repeat
        else:
            text += c
    return text
"""
PACKING_LAST_DIGIT = PACKING_ITERATIVE.replace('count * 10 + int(c)', 'int(c)')
PACKING_RECURSIVE = PACKING_STARTER + """def read(i):
        pieces = []
        while i < len(code) and code[i] != ']':
            if 'a' <= code[i] <= 'z':
                pieces.append(code[i])
                i += 1
            else:
                start = i
                while '0' <= code[i] <= '9':
                    i += 1
                count = int(code[start:i])
                inside, i = read(i + 1)
                pieces.append(inside * count)
        return ''.join(pieces), i + 1
    return read(0)[0]
"""



SERVICE_STARTER = 'def peak_deliveries(arrivals, minutes):\n    '
SERVICE_LINEAR = SERVICE_STARTER + """longest = left = 0
    for right, arrival in enumerate(arrivals):
        while arrival - arrivals[left] > minutes:
            left += 1
        longest = max(longest, right - left + 1)
    return longest
"""
SERVICE_SEARCH = SERVICE_STARTER + """from bisect import bisect_right
    return max((bisect_right(arrivals, start + minutes) - i
                for i, start in enumerate(arrivals)), default=0)
"""
SERVICE_LIMITED = SERVICE_LINEAR.replace('return longest', 'return min(longest, 3)')
SERVICE_DEDUP = SERVICE_LINEAR.replace('longest = left = 0', 'arrivals = sorted(set(arrivals))\n    longest = left = 0')
SERVICE_STRICT = SERVICE_SEARCH.replace('bisect_right', 'bisect_left')



TOOL_STARTER = 'def first_conflict(log):\n    '
TOOL_DIRECT = TOOL_STARTER + """first = {}
    for row, (tool, crew) in enumerate(log, 1):
        if tool in first and first[tool] != crew:
            return row
        first[tool] = crew
    return -1
"""
TOOL_GROUPED = TOOL_STARTER + """ordered = sorted((tool, row, crew) for row, (tool, crew) in enumerate(log, 1))
    return min((row for (tool, _, old_crew), (next_tool, row, crew)
                in zip(ordered, ordered[1:]) if tool == next_tool and old_crew != crew),
               default=-1)
"""
TOOL_ANY_REPEAT = TOOL_STARTER + """seen = set()
    for row, (tool, _) in enumerate(log, 1):
        if tool in seen:
            return row
        seen.add(tool)
    return -1
"""
TOOL_MERGE_IDS = TOOL_DIRECT.replace(
    "        if tool in first", "        tool = tool.lower().lstrip('0')\n        if tool in first")
TOOL_LATEST = (TOOL_DIRECT.replace('first = {}', 'first = {}\n    latest = -1')
               .replace('return row', 'latest = row').replace('return -1', 'return latest'))


def city_progress(page):
    return page.evaluate("""() => ({
      construction: state.r4Construction,
      resources: state.learningResources,
      cash: state.money,
      buildings: Codeopolis.game.world.placedBuildings().map(({id,x,y}) => ({id,x,y}))
    })""")


def touch_pair(page, panel, field, name, pair, start, end, direction):
    tools = panel.get_by_role('group', name='Python editor shortcuts', exact=True)
    key = tools.get_by_role('button', name=name, exact=True)
    expect(key).to_be_visible(timeout=4500)
    field.focus()
    field.evaluate('(node, bounds) => node.setSelectionRange(...bounds)', [start, end, direction])
    draft = field.input_value()
    key.scroll_into_view_if_needed()
    hit = key.evaluate("""b => {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return {x, y, size: Math.min(r.height, r.width), owned: b.contains(document.elementFromPoint(x, y))};
    }""")
    assert hit['owned'] and hit['size'] >= 44, (name, hit)
    page.touchscreen.tap(hit['x'], hit['y'])
    expect(field).to_be_focused()
    expect(field).to_have_value(draft[:start] + pair[0] + draft[start:end] + pair[1] + draft[end:])
    selection = field.evaluate('node => [node.selectionStart, node.selectionEnd, node.selectionDirection]')
    assert selection[:2] == [start + 1, end + 1], (name, selection)
    if start != end:
        assert selection[2] == direction, (name, selection)


def packing_draft_with_brackets(page, panel, field, source, width):
    markers = """'open': '[', 'close': ']'"""
    opening = "brackets['open']"
    closing = "brackets['close']"
    solution = source.replace(PACKING_STARTER, PACKING_STARTER + "brackets = {" + markers + "}\n    ", 1)
    solution = solution.replace("c == '['", f'c == {opening}').replace("c == ']'", f'c == {closing}')
    solution = solution.replace("code[i] != ']'", f'code[i] != {closing}')
    if width == 320:
        square_point = 'prefixes = '
        authored = solution.replace(square_point + '[]', square_point)
        selected = ''
    else:
        square_point = 'return read(0)'
        authored = solution.replace(square_point + '[0]', square_point + '0')
        selected = '0'
    field.fill(authored.replace('{' + markers + '}', markers))
    start = field.input_value().index(markers)
    touch_pair(page, panel, field, 'Insert curly braces', '{}', start, start + len(markers),
               'backward' if width == 320 else 'forward')
    start = field.input_value().index(square_point) + len(square_point)
    touch_pair(page, panel, field, 'Insert square brackets', '[]', start, start + len(selected),
               'backward' if selected else 'none')
    expect(field).to_have_value(solution)
    # The exact same editing operation is available to unaided scratch Python.
    # Test its ordinary input/save path, then restore and judge the full draft.
    line=solution.index('\n    ')+1
    tools=panel.get_by_role('group',name='Python editor shortcuts',exact=True)
    field.focus()
    field.evaluate('(node,pos)=>node.setSelectionRange(pos,pos)',line+2)
    outdent=tools.get_by_role('button',name='Outdent',exact=True)
    outdent.scroll_into_view_if_needed()
    hit=outdent.evaluate('''b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,width:r.width,height:r.height,owned:b.contains(document.elementFromPoint(x,y))}}''')
    assert hit['owned'] and min(hit['width'],hit['height'])>=44,(width,hit)
    page.touchscreen.tap(hit['x'],hit['y'])
    reduced=solution[:line]+solution[line+4:]
    expect(field).to_be_focused()
    expect(field).to_have_value(reduced)
    assert field.evaluate('node=>[node.selectionStart,node.selectionEnd]')==[line,line]
    assert page.evaluate("()=>JSON.parse(localStorage.getItem('codeopolis.unaidedPython.v1.packing-codes')).draft")==reduced
    tools.get_by_role('button',name='Insert indent',exact=True).tap()
    expect(field).to_have_value(solution)
    assert page.evaluate("()=>JSON.parse(localStorage.getItem('codeopolis.unaidedPython.v1.packing-codes')).draft")==solution
    print(f'Scratch Outdent {width}: real 44px tap, immediately saved exact draft, restored before genuine Python judge: OK',flush=True)
    return solution


def packing_route(page, args, panel, field, submit, status, back):
    # Existing practice records must remain byte-identical through this entire rep.
    old_records = """() => [ '', '.permits', '.tunnels', '.street-patrol' ]
        .map(suffix => localStorage.getItem('codeopolis.unaidedPython.v1' + suffix))"""
    before = page.evaluate(old_records)
    city_before = city_progress(page)
    page.get_by_role('button', name='Try it from scratch', exact=True).tap()
    packing = expect_badge(panel, 'Packing codes', 'New')
    packing.tap()
    expect(panel.get_by_role('heading', name='Packing codes', exact=True)).to_be_visible()
    expect(packing).to_have_attribute('aria-pressed', 'true')
    expect(field).to_have_value(PACKING_STARTER)
    expect(submit).to_be_disabled()
    expect(panel).not_to_contain_text('First check:')
    expect(panel.locator('[data-approach-choice], [data-think-choice], [data-pp-tile]')).to_have_count(0)
    expect(panel.get_by_role('button', name='Hint', exact=True)).to_have_count(0)
    assert not any(cue in panel.inner_text().casefold() for cue in ('stack', 'recurs', 'regex'))
    assert page.locator('html').evaluate('el => el.scrollWidth <= innerWidth')
    if args.out:
        page.screenshot(path=str(args.out / 'packing-codes-390x500.png'))

    # The toolbar belongs to this Python field, not to the text of its starter.
    field.fill('')
    back.tap()
    APPROACH.boot(page, args.url)
    page.get_by_role('button', name='Try it from scratch', exact=True).tap()
    expect_badge(panel, 'Packing codes', 'New').tap()
    expect(field).to_have_value('')
    touch_pair(page, panel, field, 'Insert square brackets', '[]', 0, 0, 'none')

    # The two visible examples are not sufficient. Use the real worker and
    # ensure each deliberately incomplete strategy clears them but fails hidden.
    for source in (PACKING_EXAMPLES_ONLY, PACKING_FLAT, PACKING_LAST_DIGIT):
        field.fill(source)
        expect(submit).to_be_enabled(timeout=60000)
        field.blur()
        submit.tap()
        expect(status).to_contain_text('Examples passed, but another test failed', timeout=22000)
        expect_badge(panel, 'Packing codes', 'Draft')
    expect(panel).to_contain_text('First check: additional tests did not pass.')
    back.tap()
    APPROACH.boot(page, args.url)
    resume = page.get_by_role('button', name='Resume Packing codes', exact=True)
    expect(resume).to_be_visible()
    resume.tap()
    expect(field).to_have_value(PACKING_LAST_DIGIT)
    expect(panel).to_contain_text('First check: additional tests did not pass.')

    for width, height, source in ((320, 335, PACKING_ITERATIVE), (390, 500, PACKING_RECURSIVE)):
        page.set_viewport_size({'width': width, 'height': height})
        solved_draft = packing_draft_with_brackets(page, panel, field, source, width)
        expect(submit).to_be_enabled(timeout=60000)
        field.focus()
        field.evaluate("(node) => node.scrollIntoView({block: 'center', inline: 'nearest'})")
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        expect(field).to_be_focused()
        hit = submit.evaluate("""b => {
          const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          return {x, y, height:r.height, width:r.width, reachable: b.contains(document.elementFromPoint(x, y))};
        }""")
        assert hit['reachable'] and min(hit['height'], hit['width']) >= 44, (width, height, hit)
        assert page.locator('html').evaluate('el => el.scrollWidth <= innerWidth')
        page.touchscreen.tap(hit['x'], hit['y'])
        expect(status).to_contain_text('All Python tests passed', timeout=22000)
        expect_badge(panel, 'Packing codes', 'Passed')
        expect(panel).to_contain_text('First check: additional tests did not pass.')
    back.tap()
    APPROACH.boot(page, args.url)
    expect(resume).not_to_be_visible()
    page.get_by_role('button', name='Try it from scratch', exact=True).tap()
    expect_badge(panel, 'Packing codes', 'Passed').tap()
    expect(field).to_have_value(solved_draft)
    expect(panel).to_contain_text('First check: additional tests did not pass.')
    assert page.evaluate(old_records) == before
    assert city_progress(page) == city_before
    back.tap()
    print('Packing codes 320×335 and 390×500 touch: three shortcuts rejected, two general Python solutions passed, first check and other drafts preserved, no City changes: OK', flush=True)
    print('Scratch Python 320×335 and 390×500 touch: paired keys restore on blank reload, insert/wrap, real judged pass and reachable Check Python: OK', flush=True)


def isolated_scratch_route(page, args, panel, field, submit, status, back, *,
                           slug, title, starter, wrong_sources, solutions, prohibited, report):
    known = ['', '.permits', '.tunnels', '.street-patrol', '.packing-codes',
             '.service-windows', '.tool-assignments']
    known.remove('.' + slug)
    storage_prefix = 'codeopolis.unaidedPython.v1'
    other_keys = "(suffixes) => suffixes.map(s => localStorage.getItem('codeopolis.unaidedPython.v1' + s))"
    first_key = storage_prefix + '.' + slug
    before = page.evaluate(other_keys, known)
    progress = APPROACH.progress(page)
    city_before = city_progress(page)
    editor = page.locator('#challengeTab #editor')
    go = page.get_by_role('button', name='Try it from scratch', exact=True)
    resume = page.get_by_role('button', name='Resume ' + title, exact=True)

    def raw_tap(control):
        control.scroll_into_view_if_needed()
        point = control.evaluate("""b => {
          const r = b.getBoundingClientRect(), x = (r.left + r.right)/2, y = (r.top + r.bottom)/2;
          const box=e=>{if(!e)return null;const q=e.getBoundingClientRect(),s=getComputedStyle(e);
            return {tag:e.tagName,id:e.id,cls:String(e.className),text:e.textContent.trim().slice(0,80),
              x:q.x,y:q.y,width:q.width,height:q.height,z:s.zIndex,position:s.position,
              scrollTop:e.scrollTop,clientHeight:e.clientHeight};};
          return {x, y, size: Math.min(r.width, r.height), hit: b.contains(document.elementFromPoint(x,y)),
            target:box(b),hitStack:document.elementsFromPoint(x,y).slice(0,6).map(box),
            viewport:{w:innerWidth,h:innerHeight,vh:visualViewport?.height},
            challenge:box(document.getElementById('challengeTab')),
            toolbar:box(document.querySelector('[data-approach-practice] .phase43-editor-toolbar')),
            footer:box(document.querySelector('#codeopolisIonicShell ion-footer'))};
        }""")
        if not point['hit'] or point['size'] < 44:
            print(f'Scratch raw touch diagnostic {title}: {point}',flush=True)
            if args.out:
                page.screenshot(path=str(args.out / (slug+'-failed-touch.png')))
        assert point['hit'] and point['size'] >= 44, point
        page.touchscreen.tap(point['x'], point['y'])

    page.set_viewport_size({'width': 320, 'height': 335})
    go.tap()
    choice = expect_badge(panel, title, 'New')
    raw_tap(choice)
    expect(panel.get_by_role('heading', name=title, exact=True)).to_be_visible()
    expect(choice).to_have_attribute('aria-pressed', 'true')
    expect(field).to_have_value(starter)
    expect(submit).to_be_disabled()
    expect(panel.locator('[data-approach-choice], [data-think-choice], [data-pp-tile]')).to_have_count(0)
    expect(panel.get_by_role('button', name='Hint', exact=True)).to_have_count(0)
    expect(panel).not_to_contain_text('First check:')
    assert not any(cue in panel.inner_text().casefold()
                   for cue in prohibited)
    assert page.locator('html').evaluate('el => el.scrollWidth <= innerWidth')
    if args.out:
        # Capture the brief before revealing any authored solution.
        page.set_viewport_size({'width': 390, 'height': 500})
        panel.locator('.pp-prompt').evaluate("el => el.scrollIntoView({block:'start'})")
        page.screenshot(path=str(args.out / (slug + '-390x500.png')))
        page.set_viewport_size({'width': 320, 'height': 335})

    for source in wrong_sources:
        field.fill(source)
        field.blur()
        expect(submit).to_be_enabled(timeout=60000)
        raw_tap(submit)
        expect(status).to_contain_text('Examples passed, but another test failed', timeout=22000)
        expect_badge(panel, title, 'Draft')
    expect(panel).to_contain_text('First check: additional tests did not pass.')
    first = page.evaluate("(k) => JSON.parse(localStorage.getItem(k)).first", first_key)
    assert first['outcome'] == 'additional'
    back.tap()
    APPROACH.boot(page, args.url)
    expect(resume).to_be_visible()
    resume.tap()
    expect(field).to_have_value(wrong_sources[-1])
    expect(panel).to_contain_text('First check: additional tests did not pass.')

    for width, height, source in zip((320, 390), (335, 500), solutions):
        page.set_viewport_size({'width': width, 'height': height})
        field.fill(source)
        field.focus()
        field.evaluate("n => n.scrollIntoView({block:'center',inline:'nearest'})")
        expect(submit).to_be_enabled(timeout=60000)
        raw_tap(submit)
        expect(status).to_contain_text('All Python tests passed', timeout=22000)
        expect_badge(panel, title, 'Passed')
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        assert page.evaluate("(k) => JSON.parse(localStorage.getItem(k)).first", first_key) == first
        assert page.locator('html').evaluate('el => el.scrollWidth <= innerWidth')

    back.tap()
    APPROACH.boot(page, args.url)
    expect(resume).not_to_be_visible()
    go.tap()
    raw_tap(expect_badge(panel, title, 'Passed'))
    expect(field).to_have_value(solutions[-1])
    back.tap()
    expect(editor).to_have_value(APPROACH.DRAFT)
    tabs = page.locator('#codeopolisIonicTabs')
    shell = page.locator('#codeopolisIonicShell')
    tabs.locator('ion-tab-button[data-tab="city"]').tap()
    expect(shell).to_have_attribute('data-view', 'city')
    expect(page.locator('#phaserCityHost')).to_be_visible(timeout=18000)
    assert city_progress(page) == city_before
    tabs.locator('ion-tab-button[data-tab="challenge"]').tap()
    expect(editor).to_have_value(APPROACH.DRAFT)
    assert page.evaluate(other_keys, known) == before
    assert APPROACH.progress(page) == progress
    print(report, flush=True)



def service_windows_route(page, args, panel, field, submit, status, back):
    isolated_scratch_route(
        page, args, panel, field, submit, status, back,
        slug='service-windows', title='Service windows', starter=SERVICE_STARTER,
        wrong_sources=(SERVICE_LIMITED, SERVICE_STRICT, SERVICE_DEDUP), solutions=(SERVICE_LINEAR, SERVICE_SEARCH),
        prohibited=('sliding window', 'two pointers', 'binary search', 'bisect'),
        report='Service windows 320×335 and 390×500 touch: three example-passing shortcuts rejected, two general Python solutions passed, first result and other City/Code drafts unchanged: OK')


def tool_assignments_route(page, args, panel, field, submit, status, back):
    isolated_scratch_route(
        page, args, panel, field, submit, status, back,
        slug='tool-assignments', title='Tool assignments', starter=TOOL_STARTER,
        wrong_sources=(TOOL_ANY_REPEAT, TOOL_MERGE_IDS, TOOL_LATEST), solutions=(TOOL_DIRECT, TOOL_GROUPED),
        prohibited=('hash map', 'dictionary', 'use a set', 'sort', 'two pointers', 'o(n)'),
        report='Tool assignments 320×335 and 390×500 touch: three example-passing shortcuts rejected, two general Python solutions passed, first result and all other drafts and City progress unchanged: OK')


def expect_badge(panel, title, badge):
    button = panel.get_by_role('button', name=title, exact=True)
    text = button.locator('.pp-scratch-badge')
    expect(text).to_be_visible()
    expect(text).to_have_text(badge)
    expect(button).to_have_accessible_description(badge)
    return button


def unlock_time(browser, args):
    # DST begins between answer and unlock: 48 elapsed hours is not the same
    # local clock time two days later. Force an actual phone time zone.
    answer_at = datetime(2026, 3, 7, 18, 30, tzinfo=timezone.utc)
    opens_at = answer_at + timedelta(hours=48)
    scratch_key = 'codeopolis.unaidedPython.v1'
    with APPROACH.PHONE.mobile_context(browser, 320, 335, args.runtime_cache,
                                      locale='en-US', timezone_id='America/Los_Angeles') as ctx:
        page = ctx.new_page()
        page.clock.set_fixed_time(answer_at)
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality: {onboardingDone: true}}));
        }""")
        APPROACH.boot(page, args.url)
        # Wait for the real starter City initialisation before comparing the
        # world. Code can paint while Phaser is still setting up the empty map.
        page.wait_for_function("() => state.r4Construction?.initialized === true", timeout=18000)
        editor = page.locator('#challengeTab #editor')
        editor.fill(APPROACH.DRAFT)
        editor.blur()
        go = page.get_by_role('button', name='Try it from scratch', exact=True)
        note = page.get_by_text('Try it from scratch opens', exact=False).filter(visible=True)
        switcher = page.locator('#challengeTab .pp-switch')
        deadline = switcher.locator('time')
        panel = page.locator('[data-approach-practice]')
        back = panel.get_by_role('button', name='Back to Two Sum', exact=True)
        choose = panel.get_by_role('button', name='Show choices', exact=True)
        skip = panel.get_by_role('button', name='Skip', exact=True)
        before = APPROACH.progress(page)
        city_before = city_progress(page)
        get_clock = lambda: page.evaluate('(key) => localStorage.getItem(key)', scratch_key)

        expect(deadline).to_have_count(0)
        expect(go).to_have_count(0)
        page.get_by_role('button', name='Think first', exact=True).tap()
        back.tap()
        APPROACH.open_mixed(page)
        choose.tap()
        skip.tap()
        back.tap()
        assert get_clock() is None, 'revealing, skipping, or a different approach started the clock'
        expect(deadline).to_have_count(0)

        APPROACH.open_mixed(page)
        choose.tap()
        panel.get_by_role('button', name='A dictionary of counts for every ID', exact=True).tap()
        expect(panel.get_by_role('status')).to_contain_text('extra bookkeeping')
        expect(deadline).not_to_be_visible()
        back.tap()
        expect(go).to_have_count(0)
        expect(switcher.get_by_text('Try it from scratch opens', exact=False)).to_be_visible(timeout=3500)
        expect(deadline).to_have_count(1)
        expect(deadline).to_have_attribute('datetime', '2026-03-09T18:30:00.000Z')
        expect(deadline).to_contain_text('11:30')
        expect(deadline).to_contain_text('Mar')
        expect(deadline).to_contain_text('9')
        assert json.loads(get_clock())['began'] == int(answer_at.timestamp() * 1000)
        first_clock = get_clock()
        # First read / presentation must not cause a draft or progress write.
        assert APPROACH.progress(page) == before, 'unlock display changed coding progress'
        assert city_progress(page) == city_before, ('unlock display changed the City', city_before, city_progress(page))
        assert switcher.evaluate("""s => {
          const t = s.querySelector('time').parentElement.getBoundingClientRect();
          const bounds = s.getBoundingClientRect();
          return t.width > 0 && t.left >= bounds.left - 1 && t.right <= bounds.right + 1
            && document.documentElement.scrollWidth <= innerWidth;
        }""")
        switcher.scroll_into_view_if_needed()
        # A layout box can be visible while the sticky keyboard toolbar paints
        # over it. Check each actual text fragment in the normal Code view.
        covered = deadline.evaluate("""t => {
          const note = t.parentElement;
          const range = document.createRange();
          range.selectNodeContents(note);
          return [...range.getClientRects()].filter(r => r.width && r.height).flatMap(r => {
            const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
            const hit = document.elementFromPoint(x, y);
            return hit && note.contains(hit) ? [] : [{x, y, hit: hit?.className ?? null}];
          });
        }""")
        assert not covered, ('scratch time must not be covered by a sticky control', covered)
        for action in ['think-open', 'open']:
            action_hit = switcher.locator(f'[data-pp-action="{action}"]').evaluate("""b => {
              const r = b.getBoundingClientRect();
              const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
              return {height: r.height, y: r.y, owned: b.contains(hit), hit: hit?.className,
                switchZ: getComputedStyle(b.parentElement).zIndex,
                otherZ: hit ? getComputedStyle(hit.closest('.phase43-editor-toolbar') ?? hit).zIndex : null};
            }""")
            assert action_hit['owned'] and action_hit['height'] >= 44, (action, action_hit)
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'scratch-opens-320x335.png'))

        page.clock.set_fixed_time(opens_at - timedelta(seconds=1))
        APPROACH.boot(page, args.url)
        # Wait for the real starter City initialisation before comparing the
        # world. Code can paint while Phaser is still setting up the empty map.
        page.wait_for_function("() => state.r4Construction?.initialized === true", timeout=18000)
        expect(deadline).to_have_attribute('datetime', '2026-03-09T18:30:00.000Z')
        expect(go).to_have_count(0)
        APPROACH.open_mixed(page)
        choose.tap()
        panel.locator('[data-think-choice]').last.tap()
        back.tap()
        assert get_clock() == first_clock, 'a later answer reset the first clock'
        expect(editor).to_have_value(APPROACH.DRAFT)
        expect(go).to_have_count(0)
        page.clock.set_fixed_time(opens_at)
        expect(go).to_be_visible(timeout=3500)  # No reload or fake button was needed.
        expect(deadline).to_have_count(0)
        expect(note).to_have_count(0)
        APPROACH.boot(page, args.url)
        # Wait for the real starter City initialisation before comparing the
        # world. Code can paint while Phaser is still setting up the empty map.
        page.wait_for_function("() => state.r4Construction?.initialized === true", timeout=18000)
        expect(go).to_be_visible()
        go.tap()
        expect(panel.get_by_role('heading', name='Depot deliveries', exact=True)).to_be_visible()
        expect_badge(panel, 'Tool assignments', 'New')
        assert get_clock() == first_clock
        assert APPROACH.progress(page) == before
        assert city_progress(page) == city_before
        print('320×335 touch: first-answer local scratch unlock survives DST and reload, appears at the exact boundary, and leaves progress and drafts alone: OK', flush=True)


def run(browser, args):
    now = datetime.now(timezone.utc)
    with APPROACH.PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        # Freeze Date only; rendering, worker startup, and host timers remain real.
        page.clock.set_fixed_time(now)
        page.add_init_script("""if (!localStorage.getItem('codeopolis-save')) {
          localStorage.setItem('codeopolis-save', JSON.stringify({quality: {onboardingDone: true}}));
        }""")
        APPROACH.boot(page, args.url)
        editor = page.locator('#challengeTab #editor')
        editor.fill(APPROACH.DRAFT)
        editor.blur()
        before = APPROACH.progress(page)
        go = page.get_by_role('button', name='Try it from scratch', exact=True)
        resume = page.get_by_role('button', name='Resume Permit requests', exact=True)
        resume_depot = page.get_by_role('button', name='Resume Depot deliveries', exact=True)
        panel = page.locator('[data-approach-practice]')
        back = panel.get_by_role('button', name='Back to Two Sum', exact=True)
        expect(go).not_to_be_visible()
        expect(resume).not_to_be_visible()
        expect(resume_depot).not_to_be_visible()
        APPROACH.open_mixed(page)
        skip = panel.get_by_role('button', name='Skip', exact=True)
        complete = panel.get_by_role('heading', name='Round complete', exact=True)
        # The number of scenarios is a curriculum choice, not a timer rule.
        for skipped in range(17):
            if complete.is_visible():
                break
            assert skipped < 16, 'Mixed review did not finish after skipping 16 scenarios'
            expect(skip).to_be_visible()
            skip.tap()
        expect(complete).to_be_visible()
        assert skipped > 0, 'The test must skip at least one scenario'
        assert page.evaluate("() => localStorage.getItem('codeopolis.unaidedPython.v1')") is None
        back.tap()
        page.clock.set_fixed_time(now + timedelta(days=3))
        APPROACH.boot(page, args.url)
        expect(go).not_to_be_visible()
        print(f'390x500 touch: skipped all {skipped} Mixed review scenarios; no scratch timer or delayed unlock: OK', flush=True)

        answered = now + timedelta(days=3)
        APPROACH.open_mixed(page)
        panel.get_by_role('button', name='Show choices').tap()
        panel.locator('[data-think-choice]').first.tap()
        back.tap()
        page.clock.set_fixed_time(answered + timedelta(days=2, seconds=-1))
        APPROACH.boot(page, args.url)
        expect(go).not_to_be_visible()
        # A second answer must not move the first eligibility boundary.
        APPROACH.open_mixed(page)
        panel.get_by_role('button', name='Show choices').tap()
        panel.locator('[data-think-choice]').last.tap()
        back.tap()
        page.clock.set_fixed_time(answered + timedelta(days=2))
        APPROACH.boot(page, args.url)
        expect(go).to_be_visible()
        go.tap()
        expect(panel.get_by_role('heading', name='Depot deliveries', exact=True)).to_be_visible()
        tunnel = panel.get_by_role('button', name='Tunnel routes', exact=True)
        expect(tunnel).to_be_visible()
        street = panel.get_by_role('button', name='Street patrol', exact=True)
        expect(street).to_be_visible(timeout=5000)
        for title in ('Depot deliveries', 'Permit requests', 'Tunnel routes', 'Street patrol', 'Packing codes'):
            expect_badge(panel, title, 'New')
        picker = panel.get_by_role('group', name='Practice problem')
        assert picker.evaluate('''el => [...el.querySelectorAll('button')].every(b => {
          const x = b.getBoundingClientRect();
          return x.height >= 44 && x.left >= 0 && x.right <= innerWidth;
        })'''), 'all problem labels stay in thumb-sized targets on the short phone'
        resume_street = page.get_by_role('button', name='Resume Street patrol', exact=True)
        expect(editor).not_to_be_visible()
        expect(page.get_by_role('button', name='Assemble', exact=True)).not_to_be_visible()
        expect(page.get_by_role('button', name='Hint', exact=True)).not_to_be_visible()
        expect(panel).not_to_contain_text('Hash Map')
        expect(panel.locator('[data-approach-choice], [data-think-choice]')).to_have_count(0)
        field = panel.get_by_role('textbox', name='Your Python', exact=True)
        submit = panel.get_by_role('button', name='Check Python', exact=True)
        status = panel.get_by_role('status')
        expect(field).to_have_value(STARTER)
        expect(submit).to_be_disabled()
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'depot-unaided-390x500.png'))
        field.evaluate("(node) => node.setSelectionRange(node.value.length, node.value.length)")
        panel.get_by_role('button', name='Insert indent', exact=True).tap()
        expect(field).to_have_value(STARTER + '    ')
        expect_badge(panel, 'Depot deliveries', 'New')
        field.fill(EXAMPLES_ONLY)
        expect(field).to_be_focused()
        expect_badge(panel, 'Depot deliveries', 'Draft')
        expect_badge(panel, 'Permit requests', 'New')
        field.blur()
        expect(submit).to_be_enabled(timeout=60000)
        submit.tap()
        expect(status).to_contain_text('Examples passed, but another test failed', timeout=22000)
        expect_badge(panel, 'Depot deliveries', 'Draft')
        back.tap()
        expect(editor).to_have_value(APPROACH.DRAFT)
        APPROACH.boot(page, args.url)
        go.tap()
        expect(field).to_have_value(EXAMPLES_ONLY)
        expect_badge(panel, 'Depot deliveries', 'Draft')
        # Model a small visible area while editing. Locator.tap would auto-scroll
        # and hide the regression, so hit-test and use a real touchscreen tap.
        page.set_viewport_size({'width': 320, 'height': 335})
        field.fill(SOLUTION)
        expect(submit).to_be_enabled(timeout=60000)
        # The responsive shell may redraw on resize. Focus the mounted editor.
        field.focus()
        field.evaluate("(node) => node.scrollIntoView({block: 'center', inline: 'nearest'})")
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        expect(field).to_be_focused()
        hit = submit.evaluate("""b => {
            const r = b.getBoundingClientRect();
            const x = r.left + r.width / 2, y = r.top + r.height / 2;
            return {x, y, reachable: b.contains(document.elementFromPoint(x, y))};
        }""")
        assert hit['reachable'], f"Check Python isn't reachable while editing at 320×335: {hit}"
        page.touchscreen.tap(hit['x'], hit['y'])
        expect(status).to_contain_text('All Python tests passed', timeout=22000)
        expect_badge(panel, 'Depot deliveries', 'Passed')
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        page.set_viewport_size({'width': 390, 'height': 500})
        permit = panel.get_by_role('button', name='Permit requests', exact=True)
        depot = panel.get_by_role('button', name='Depot deliveries', exact=True)
        permit.tap()
        expect(panel.get_by_role('heading', name='Permit requests', exact=True)).to_be_visible()
        expect(permit).to_have_attribute('aria-pressed', 'true')
        expect(field).to_have_value(PERMIT_STARTER)
        expect(submit).to_be_disabled()
        expect(panel).not_to_contain_text('First check:')
        expect(panel).not_to_contain_text('set(')
        expect(panel.locator('[data-approach-choice], [data-think-choice], [data-pp-tile]')).to_have_count(0)
        for source, result in [
            (PERMIT_WRONG, 'Example 1'),
            (PERMIT_LAST_ONLY, 'Examples passed, but another test failed'),
            (PERMIT_COUNTS, 'Examples passed, but another test failed'),
            (PERMIT_SOLUTION, 'All Python tests passed'),
        ]:
            field.fill(source)
            field.blur()
            expect(submit).to_be_enabled(timeout=60000)
            submit.tap()
            expect(status).to_contain_text(result, timeout=22000)
            if source == PERMIT_WRONG:
                expect_badge(panel, 'Depot deliveries', 'Passed')
                expect_badge(panel, 'Permit requests', 'Draft')
                expect_badge(panel, 'Tunnel routes', 'New')
                if args.out:
                    picker.screenshot(path=str(args.out / 'scratch-progress-390px.png'))
        expect(panel).to_contain_text('First check: examples did not pass.')
        tunnel.tap()
        expect(panel.get_by_role('heading', name='Tunnel routes', exact=True)).to_be_visible()
        expect(tunnel).to_have_attribute('aria-pressed', 'true')
        expect(field).to_have_value(TUNNEL_STARTER)
        expect(submit).to_be_disabled()
        expect(panel).not_to_contain_text('First check:')
        expect(panel).not_to_contain_text('recurs')
        expect(panel.locator('[data-approach-choice], [data-think-choice], [data-pp-tile]')).to_have_count(0)
        for source, result in [
            (TUNNEL_SOLUTION, 'All Python tests passed'),
            (TUNNEL_SHALLOW, 'Examples passed, but another test failed'),
            (TUNNEL_FIRST, 'Examples passed, but another test failed'),
            (TUNNEL_ITERATIVE, 'All Python tests passed'),
        ]:
            field.fill(source)
            field.blur()
            expect(submit).to_be_enabled(timeout=60000)
            submit.tap()
            expect(status).to_contain_text(result, timeout=22000)
        expect(panel).to_contain_text('First check: all tests passed.')
        street.tap()
        expect(panel.get_by_role('heading', name='Street patrol', exact=True)).to_be_visible()
        expect(street).to_have_attribute('aria-pressed', 'true')
        expect(field).to_have_value(STREET_STARTER)
        expect(submit).to_be_disabled()
        expect(panel).not_to_contain_text('First check:')
        expect(panel.get_by_role('button', name='Hint', exact=True)).to_have_count(0)
        expect(panel.locator('[data-approach-choice], [data-think-choice], [data-pp-tile]')).to_have_count(0)
        assert not any(word in panel.inner_text().casefold() for word in ('hash map', 'hash set', ' set of ', 'o(n)'))
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.out / 'street-patrol-390x500.png'))
        for source, result in [
            (STREET_ORIGIN_ONLY, 'Examples passed, but another test failed'),
            (STREET_LETTERS, 'Example 1'),
            (STREET_LAST, 'Examples passed, but another test failed'),
        ]:
            field.fill(source)
            field.blur()
            expect(submit).to_be_enabled(timeout=60000)
            submit.tap()
            expect(status).to_contain_text(result, timeout=22000)
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        back.tap()
        APPROACH.boot(page, args.url)
        expect(resume_street).to_be_visible()
        resume_street.tap()
        expect(street).to_have_attribute('aria-pressed', 'true')
        expect(field).to_have_value(STREET_LAST)
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        page.set_viewport_size({'width': 320, 'height': 335})
        field.fill(STREET_SOLUTION)
        expect(submit).to_be_enabled(timeout=60000)
        field.focus()
        field.evaluate("(node) => node.scrollIntoView({block: 'center', inline: 'nearest'})")
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        hit = submit.evaluate("""b => {
          const r = b.getBoundingClientRect();
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          return {x,y,reachable:b.contains(document.elementFromPoint(x,y))};
        }""")
        assert hit['reachable'], f"Street patrol Check Python must be reachable: {hit}"
        page.touchscreen.tap(hit['x'], hit['y'])
        expect(status).to_contain_text('All Python tests passed', timeout=22000)
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        page.set_viewport_size({'width': 390, 'height': 500})
        back.tap()
        APPROACH.boot(page, args.url)
        expect(resume_street).not_to_be_visible()
        go.tap()
        expect(field).to_have_value(SOLUTION)
        expect(depot).to_have_attribute('aria-pressed', 'true')
        expect_badge(panel, 'Depot deliveries', 'Passed')
        expect_badge(panel, 'Permit requests', 'Passed')
        expect_badge(panel, 'Tunnel routes', 'Passed')
        expect_badge(panel, 'Street patrol', 'Passed')
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        permit.tap()
        expect(field).to_have_value(PERMIT_SOLUTION)
        expect(panel).to_contain_text('First check: examples did not pass.')
        tunnel.tap()
        expect(field).to_have_value(TUNNEL_ITERATIVE)
        expect(panel).to_contain_text('First check: all tests passed.')
        street.tap()
        expect(field).to_have_value(STREET_SOLUTION)
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        back.tap()
        expect(page.get_by_role('button', name='Resume Tunnel routes', exact=True)).not_to_be_visible()
        expect(resume).not_to_be_visible()
        expect(resume_depot).not_to_be_visible()
        packing_route(page, args, panel, field, submit, status, back)
        service_windows_route(page, args, panel, field, submit, status, back)
        tool_assignments_route(page, args, panel, field, submit, status, back)
        go.tap()
        field.fill(EXAMPLES_ONLY)
        expect_badge(panel, 'Depot deliveries', 'Draft')
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        field.fill(SOLUTION)
        expect_badge(panel, 'Depot deliveries', 'Passed')
        field.fill(EXAMPLES_ONLY)
        expect_badge(panel, 'Depot deliveries', 'Draft')
        permit.tap()
        field.fill(PERMIT_WRONG)
        back.tap()
        APPROACH.boot(page, args.url)
        expect(resume).to_be_visible()
        expect(resume_depot).not_to_be_visible()
        resume.tap()
        expect(panel.get_by_role('heading', name='Permit requests', exact=True)).to_be_visible()
        expect(field).to_have_value(PERMIT_WRONG)
        expect(panel).to_contain_text('First check: examples did not pass.')
        field.fill(PERMIT_SOLUTION)
        field.blur()
        expect(submit).to_be_enabled(timeout=60000)
        submit.tap()
        expect(status).to_contain_text('All Python tests passed', timeout=22000)
        expect(panel).to_contain_text('First check: examples did not pass.')
        back.tap()
        expect(resume).not_to_be_visible()
        expect(resume_depot).to_be_visible()
        resume_depot.tap()
        expect(field).to_have_value(EXAMPLES_ONLY)
        expect(panel).to_contain_text('First check: additional tests did not pass.')
        field.fill(STARTER)
        back.tap()
        expect(resume_depot).not_to_be_visible()
        expect(editor).to_have_value(APPROACH.DRAFT)
        assert APPROACH.progress(page) == before, 'Unaided practice changed the live mission or earned a reward'
        assert page.evaluate('() => Object.keys(state.approachPractice || {})') == []
        print('390x500 and 320x335 touch: delay, no cues, reachable Check Python, real fail/pass and four isolated drafts and first checks: OK', flush=True)


def legacy_draft(browser, args):
    with APPROACH.PHONE.mobile_context(browser, 390, 500, args.runtime_cache) as ctx:
        page = ctx.new_page()
        page.clock.set_fixed_time(datetime.now(timezone.utc))
        draft = STARTER + 'return None'
        page.add_init_script(f"""(() => {{
          const began = Date.now() - 3 * 86400000;
          localStorage.setItem('codeopolis-save', JSON.stringify({{quality: {{onboardingDone: true}}}}));
          localStorage.setItem('codeopolis.unaidedPython.v1', JSON.stringify({{
            began, draft: {json.dumps(draft)}, first: {{at: began + 172800000, outcome: 'passed'}}
          }}));
        }})();""")
        APPROACH.boot(page, args.url)
        page.get_by_role('button', name='Resume Depot deliveries', exact=True).tap()
        panel = page.locator('[data-approach-practice]')
        expect(panel.get_by_role('textbox', name='Your Python', exact=True)).to_have_value(draft)
        expect_badge(panel, 'Depot deliveries', 'Draft')
        expect(panel).to_contain_text('First check: all tests passed.')
        # Storage quota is a browser condition, not a successful save. The draft
        # is still available in-session when looking at another practice problem.
        page.evaluate("""() => {
          const setItem = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key, value) {
            if (key.startsWith('codeopolis.unaidedPython.')) throw new Error('scratch quota');
            return setItem.call(this, key, value);
          };
        }""")
        field = panel.get_by_role('textbox', name='Your Python', exact=True)
        unsaved = draft + '  # not on disk'
        field.fill(unsaved)
        expect(panel).to_contain_text('This device could not save the current draft.')
        panel.get_by_role('button', name='Permit requests', exact=True).tap()
        panel.get_by_role('button', name='Depot deliveries', exact=True).tap()
        expect(field).to_have_value(unsaved)
        expect_badge(panel, 'Depot deliveries', 'Draft')
        assert page.evaluate("() => JSON.parse(localStorage.getItem('codeopolis.unaidedPython.v1')).draft") == draft
        print('Legacy draft and blocked storage: first receipt remains, unsaved edits survive switching: OK', flush=True)



def held_out(browser,args):
    """Fresh paid Park and real independent Python acceptance; only clock is fixture."""
    spec=importlib.util.spec_from_file_location('move',Path(__file__).with_name('move-integrity-acceptance.py'))
    move=importlib.util.module_from_spec(spec);spec.loader.exec_module(move)
    key='codeopolis.heldOutPython.v1'
    hash_key='codeopolis.heldOutPython.twoSum.v1'
    boundary_key='codeopolis.heldOutPython.binarySearch.v1'
    boundary_shortcut="""def count_in_range(nums, low, high):
    from bisect import bisect_left
    if low > high:
        return 0
    return bisect_left(nums, high) - bisect_left(nums, low) + (high in nums)
"""
    boundary_solution="""def count_in_range(nums, low, high):
    from bisect import bisect_left, bisect_right
    if low > high:
        return 0
    return bisect_right(nums, high) - bisect_left(nums, low)
"""
    hash_shortcut="""def count_target_pairs(nums, target):
    values=set(nums)
    return sum(x < target-x and target-x in values for x in values)
"""
    hash_solution="""def count_target_pairs(nums, target):
    seen={}
    total=0
    for x in nums:
        total+=seen.get(target-x,0)
        seen[x]=seen.get(x,0)+1
    return total
"""
    shortcut='def collapse_pairs(s):\n    return s.replace("bb", "")'
    solution="""def collapse_pairs(s):
    out=[]
    for ch in s:
        if out and out[-1]==ch:
            out.pop()
        else:
            out.append(ch)
    return ''.join(out)
"""
    for width,height in ((320,390),(390,500)):
        with APPROACH.PHONE.mobile_context(browser,width,height,args.runtime_cache) as ctx:
            page=ctx.new_page()
            site=move.build_actual_park(page,args.url,through_shelf=True)
            shell=page.locator('#codeopolisIonicShell')
            source=page.evaluate("""()=>({marker:state.heldOutPythonSource,
              graph:state.skillGraphEvidence?.challenges?.['valid-parens'],
              rows:state.history.filter(r=>r.id==='valid-parens'&&r.passed),passes:state.mastery['valid-parens'].passes,
              gate:CodeopolisApproachPractice.heldOutTransfer.gate(state)})""")
            assert source['passes']==1 and len(source['rows'])==1 and source['rows'][0]['skillEvidence']=='independent',source
            assert source['marker']['at']==source['graph']['at']==source['rows'][0]['at'] and not source['gate']['ready'],source
            assert page.evaluate('k=>localStorage.getItem(k)',key) is None
            hash_source=page.evaluate("""()=>({marker:state.heldOutPythonTwoSumSource,
              graph:state.skillGraphEvidence?.challenges?.['two-sum'],
              rows:state.history.filter(r=>r.id==='two-sum'&&r.passed),passes:state.mastery['two-sum'].passes,
              gate:CodeopolisApproachPractice.heldOutTransfer.hash.gate(state)})""")
            assert hash_source['passes']==1 and len(hash_source['rows'])==1 and hash_source['rows'][0]['skillEvidence']=='independent',hash_source
            assert hash_source['marker']['at']==hash_source['graph']['at']==hash_source['rows'][0]['at'] and not hash_source['gate']['ready'],hash_source
            assert hash_source['gate']['deadline']<source['gate']['deadline'],(hash_source,source)
            assert page.evaluate('k=>localStorage.getItem(k)',hash_key) is None
            boundary_source=page.evaluate("""()=>({marker:state.heldOutPythonBinarySearchSource,
              graph:state.skillGraphEvidence?.challenges?.['binary-search'],
              rows:state.history.filter(r=>r.id==='binary-search'&&r.passed),passes:state.mastery['binary-search'].passes,
              gate:CodeopolisApproachPractice.heldOutTransfer.boundary.gate(state)})""")
            assert boundary_source['passes']==1 and len(boundary_source['rows'])==1 and boundary_source['rows'][0]['skillEvidence']=='independent',boundary_source
            assert boundary_source['marker']['at']==boundary_source['graph']['at']==boundary_source['rows'][0]['at'] and not boundary_source['gate']['ready'],boundary_source
            assert source['gate']['deadline']+3<boundary_source['gate']['deadline'],(source,boundary_source)
            assert page.evaluate('k=>localStorage.getItem(k)',boundary_key) is None
            def code_tab():
                expect(shell).to_be_visible(timeout=30000)
                expect(page.locator('#mobileStartup')).to_be_hidden(timeout=35000)
                manager=page.locator('#p1BuildingManager')
                if manager.is_visible():manager.get_by_role('button',name='Close',exact=True).tap()
                shell.locator('ion-tab-button[data-tab="challenge"]').tap(timeout=12000)
                expect(shell).to_have_attribute('data-view','challenge')
                expect(page.locator('#challengeTab #editor')).to_be_visible(timeout=20000)
            def progress_tab():
                tab=shell.locator('ion-tab-button[data-tab="stats"]')
                expect(tab).to_be_visible()
                hit=tab.evaluate("""b=>{const icon=b.querySelector('ion-icon'),r=(icon||b).getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  return {x,y,owned:b.contains(document.elementFromPoint(x,y))}}""")
                assert hit['owned'],hit
                page.touchscreen.tap(hit['x'],hit['y'])
                expect(shell).to_have_attribute('data-view','stats')
                progress=page.locator('#heldOutTransferProgress')
                expect(progress).to_be_visible(timeout=25000)
                return progress
            def touch(button,action,redraw=False):
                button.scroll_into_view_if_needed()
                hit=button.evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  const points=[.12,.5,.88].flatMap(a=>[.15,.5,.85].map(c=>{
                    const px=r.left+r.width*a,py=r.top+r.height*c,top=document.elementFromPoint(px,py);
                    return {x:px,y:py,owned:b.contains(top),top:top?.outerHTML?.slice(0,160),
                      layers:document.elementsFromPoint(px,py).slice(0,6).map(n=>({id:n.id,cls:String(n.className||''),z:getComputedStyle(n).zIndex}))};
                  }));
                  return {x,y,w:r.width,h:r.height,owned:b.contains(document.elementFromPoint(x,y)),points}}""")
                code_entry=action in ('held-out-open','held-out-hash-open','held-out-boundary-open')
                if not hit['owned'] or code_entry and not all(p['owned'] for p in hit['points']):
                    if args.out:page.screenshot(path=str(args.out/f'held-out-touch-blocked-{width}-{action}.png'))
                    print('Exact held-out touch ownership:',action,hit,flush=True)
                assert hit['owned'] and min(hit['w'],hit['h'])>=44 and (not code_entry or all(p['owned'] for p in hit['points'])),hit
                page.evaluate("""()=>{window.__heldTouch=null;document.addEventListener('click',e=>{
                  window.__heldTouch={trusted:e.isTrusted,action:e.target.closest('[data-pp-action]')?.dataset.ppAction};
                },{once:true,capture:true})}""")
                if redraw and args.engine=='chromium':
                    # Actual native press, original control preserved through a
                    # real stats render between down/up; no synthetic DOM click.
                    cdp=ctx.new_cdp_session(page)
                    selector={'held-out-hash-progress':'#heldOutTransferProgressHash button','held-out-boundary-progress':'#heldOutTransferProgressBoundary button'}.get(action,'#heldOutTransferProgress button')
                    page.evaluate('s=>window.__heldProgressNode=document.querySelector(s)',selector)
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':hit['x'],'y':hit['y']}]})
                    redraw_proof=page.evaluate("""p=>{renderStats();const b=document.querySelector(p.selector);
                      return {same:b===window.__heldProgressNode,connected:b.isConnected,owns:b.contains(document.elementFromPoint(p.x,p.y))}} """,{**hit,'selector':selector})
                    assert redraw_proof=={'same':True,'connected':True,'owns':True},redraw_proof
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
                    page.wait_for_function('()=>!!window.__heldTouch')
                else:page.touchscreen.tap(hit['x'],hit['y'])
                assert page.evaluate('()=>window.__heldTouch')=={'trusted':True,'action':action}
            code_tab()
            expect(page.locator('[data-held-out-wait]')).to_contain_text('Unseen interview challenge opens')
            expect(page.get_by_role('button',name='Start unseen Python challenge')).to_have_count(0)
            expect(page.get_by_text('Cancel neighboring pairs',exact=True)).to_have_count(0)
            waits=page.locator('.pp-held-out-waits')
            expect(waits).to_be_visible()
            assert waits.evaluate("g=>g.children.length===3&&g.scrollWidth<=g.clientWidth+1&&[...g.children].every(n=>!n.querySelector('button')&&n.scrollWidth<=n.clientWidth+1)")
            progress=progress_tab()
            expect(progress.locator('[data-transfer-phase]')).to_have_text('Waiting 48 hours')
            expect(progress.locator('[data-transfer-source]')).to_contain_text('independent first Valid Parentheses acceptance')
            expect(progress.locator('button')).not_to_be_visible()
            expect(progress).not_to_contain_text('Cancel neighboring pairs')
            hash_progress=page.locator('#heldOutTransferProgressHash')
            expect(hash_progress.locator('[data-transfer-phase]')).to_have_text('Waiting 48 hours')
            expect(hash_progress.locator('[data-transfer-source]')).to_contain_text('independent first Two Sum acceptance')
            expect(hash_progress.locator('button')).not_to_be_visible()
            expect(hash_progress).not_to_contain_text('Count matching index pairs')
            boundary_progress=page.locator('#heldOutTransferProgressBoundary')
            expect(boundary_progress.locator('[data-transfer-phase]')).to_have_text('Waiting 48 hours')
            expect(boundary_progress.locator('[data-transfer-source]')).to_contain_text('independent first Binary Search acceptance')
            expect(boundary_progress.locator('button')).not_to_be_visible()
            expect(boundary_progress).not_to_contain_text('Count values in a sorted range')
            code_tab()
            hash_due=datetime.fromtimestamp(hash_source['gate']['deadline']/1000,tz=timezone.utc)
            page.clock.set_fixed_time(hash_due-timedelta(milliseconds=1));page.reload(wait_until='domcontentloaded');code_tab()
            expect(page.locator('[data-held-out-hash-wait]')).to_be_visible()
            expect(page.get_by_role('button',name='Start Two Sum transfer',exact=True)).to_have_count(0)
            expect(page.get_by_text('Count matching index pairs',exact=True)).to_have_count(0)
            assert page.evaluate('k=>localStorage.getItem(k)',hash_key) is None
            page.clock.set_fixed_time(hash_due);page.reload(wait_until='domcontentloaded');code_tab()
            expect(page.get_by_role('button',name='Start Two Sum transfer',exact=True)).to_be_visible()
            expect(page.get_by_role('button',name='Start unseen Python challenge',exact=True)).to_have_count(0)
            progress_tab()
            expect(hash_progress.locator('[data-transfer-phase]')).to_have_text('Ready now')
            expect(progress.locator('[data-transfer-phase]')).to_have_text('Waiting 48 hours')
            assert page.evaluate('k=>localStorage.getItem(k)',hash_key) is None
            code_tab()
            # Exact two-day boundary after real source receipt, not a seeded
            # save or an injected eligibility/accepted-result marker.
            due=datetime.fromtimestamp(source['gate']['deadline']/1000,tz=timezone.utc)
            page.clock.set_fixed_time(due-timedelta(milliseconds=1));page.reload(wait_until='domcontentloaded');code_tab()
            expect(page.locator('[data-held-out-wait]')).to_be_visible()
            expect(page.get_by_role('button',name='Start unseen Python challenge')).to_have_count(0)
            expect(page.get_by_text('Cancel neighboring pairs',exact=True)).to_have_count(0)
            assert page.evaluate('k=>localStorage.getItem(k)',key) is None
            progress=progress_tab()
            expect(progress.locator('[data-transfer-phase]')).to_have_text('Waiting 48 hours')
            expect(progress.locator('button')).not_to_be_visible()
            assert page.evaluate('k=>localStorage.getItem(k)',key) is None
            page.clock.set_fixed_time(due);page.reload(wait_until='domcontentloaded');code_tab()
            expect(page.locator('[data-held-out-wait]')).to_have_count(0)
            entry=page.get_by_role('button',name='Start unseen Python challenge',exact=True)
            expect(entry).to_be_visible()
            editor=page.locator('#challengeTab #editor')
            typed=editor.input_value()+'\n# my existing mission draft'
            editor.fill(typed);editor.blur()
            # Preserve real active board and typed draft. No check on either.
            page.get_by_role('button',name='Assemble',exact=True).tap()
            board=page.locator('[data-phone-practice]')
            expect(board).to_be_visible()
            board.locator('[data-pp-tile]').first.tap()
            if board.get_by_role('button',name='Add to end',exact=True).is_visible():
                board.get_by_role('button',name='Add to end',exact=True).tap()
            expect(board.locator('[data-pp-piece]')).to_have_count(1)
            board.get_by_role('button',name='Keep typed draft',exact=True).tap()
            expect(editor).to_have_value(typed)
            def ledger():
                return page.evaluate("""()=>({current:state.current,era:state.eraLevel,solved:state.solved,
                  xp:state.xp,attempts:state.attempts,history:state.history,mastery:state.mastery,
                  skill:state.skillGraphEvidence,concepts:state.conceptMastery,transfer:state.transferGeneralization,source:state.heldOutPythonSource,hashSource:state.heldOutPythonTwoSumSource,boundarySource:state.heldOutPythonBinarySearchSource,
                  cityReceipt:state.r4Construction?.neighborhoodCompletion,
                  rewards:state.codingRewards,hints:state.hints,hintsByChallenge:state.hintsByChallenge,
                  owned:state.buildings,resources:Codeopolis.ConceptResources.balances(state),
                  placed:Codeopolis.game.world.placedBuildings().map(b=>[b.id,b.x,b.y,b.tile.placedAt]),
                  boards:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('codeopolis.phonePractice.')).map(k=>[k,localStorage.getItem(k)]))})""")
            before=ledger();assert before['boards'],before
            # Direct Progress resume also works when a distinct Assemble
            # board is still active (the saved typed draft must not be replaced).
            if width==320:
                page.get_by_role('button',name='Assemble',exact=True).tap()
                expect(board.locator('[data-pp-piece]')).to_have_count(1)
            progress=progress_tab()
            expect(progress.locator('[data-transfer-phase]')).to_have_text('Ready now')
            expect(progress.get_by_role('button',name='Start delayed Python')).to_be_visible()
            expect(progress.locator('[data-transfer-first]')).not_to_be_visible()
            assert page.evaluate('k=>localStorage.getItem(k)',key) is None
            touch(progress.get_by_role('button',name='Start delayed Python'),'held-out-progress',redraw=True)
            expect(shell).to_have_attribute('data-view','challenge')
            panel=page.locator('[data-approach-practice][data-pp-section="held-out"]')
            expect(panel.get_by_role('heading',name='Cancel neighboring pairs')).to_be_visible()
            expect(panel.get_by_role('heading',name='Cancel neighboring pairs')).to_be_focused()
            expect(panel.locator('[data-pp-action="scratch-select"]')).to_have_count(0)
            expect(panel.get_by_role('button',name='Assemble')).to_have_count(0)
            expect(panel.get_by_role('button',name='Hint')).to_have_count(0)
            field=panel.get_by_role('textbox',name='Your Python');submit=panel.get_by_role('button',name='Check Python')
            page.evaluate("()=>{window.__heldRewards=0;Codeopolis.events.on('coding:rewarded',()=>window.__heldRewards++)}")
            field.fill(shortcut);field.blur();expect(submit).to_be_enabled(timeout=60000);touch(submit,'scratch-check')
            expect(panel.get_by_role('status')).to_contain_text('Examples passed, but another test failed.',timeout=30000)
            expect(panel).to_contain_text('First completed check: additional tests did not pass.')
            first=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)['first']
            assert first=={'at':source['gate']['deadline'],'outcome':'additional'},first
            assert page.evaluate('()=>window.__heldRewards')==0
            assert ledger()==before,'Measured held-out failure modified ordinary mission/ledger'
            progress=progress_tab()
            expect(progress.locator('[data-transfer-first]')).to_contain_text('First completed check: Additional tests did not pass')
            expect(progress.locator('[data-transfer-latest]')).to_contain_text('Latest completed check: Additional tests did not pass')
            touch(progress.get_by_role('button',name='Review and retry delayed Python'),'held-out-progress')
            expect(field).to_have_value(shortcut)
            panel.locator('[data-pp-action="approach-close"]').tap()
            expect(editor).to_have_value(typed)
            page.reload(wait_until='domcontentloaded');code_tab()
            review=page.get_by_role('button',name='Review unseen challenge result',exact=True)
            expect(review).to_be_visible()
            progress=progress_tab()
            expect(progress.locator('[data-transfer-phase]')).to_have_text('Result recorded')
            expect(progress.locator('[data-transfer-first]')).to_contain_text('Additional tests did not pass')
            expect(progress.locator('[data-transfer-latest]')).to_contain_text('Additional tests did not pass')
            touch(progress.get_by_role('button',name='Review and retry delayed Python'),'held-out-progress',redraw=True)
            expect(field).to_have_value(shortcut)
            expect(panel).to_contain_text('First completed check: additional tests did not pass.')
            page.evaluate("()=>{window.__heldRewards=0;Codeopolis.events.on('coding:rewarded',()=>window.__heldRewards++)}")
            page.clock.set_fixed_time(due+timedelta(milliseconds=1))
            field.fill(solution);field.blur();expect(submit).to_be_enabled(timeout=60000);touch(submit,'scratch-check')
            expect(panel.get_by_role('status')).to_contain_text('All Python tests passed.',timeout=30000)
            expect(panel).to_contain_text('First completed check: additional tests did not pass.')
            result=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)
            assert result['passedDraft']==solution and result['first']==first,result
            assert result['latest']=={'at':source['gate']['deadline']+1,'outcome':'passed'},result
            assert page.evaluate('()=>window.__heldRewards')==0
            assert ledger()==before,'Measured held-out retry modified ordinary mission/ledger'
            if args.out:
                args.out.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(args.out/f'held-out-{width}.png'))
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            page.reload(wait_until='domcontentloaded');code_tab()
            progress=progress_tab()
            expect(progress.locator('[data-transfer-first]')).to_contain_text('First completed check: Additional tests did not pass')
            expect(progress.locator('[data-transfer-latest]')).to_contain_text('Latest completed check: All Python tests passed')
            expect(progress.locator('[data-transfer-draft]')).to_contain_text('Current saved draft passed all Python tests')
            if args.out:page.screenshot(path=str(args.out/f'held-out-progress-{width}.png'))
            review_progress=progress.get_by_role('button',name='Review and retry delayed Python')
            if width==390:
                review_progress.focus();expect(review_progress).to_be_focused()
                page.evaluate("""()=>{window.__transferKeyboard=null;document.addEventListener('click',e=>{
                   window.__transferKeyboard={trusted:e.isTrusted,action:e.target.closest('[data-pp-action]')?.dataset.ppAction};
                },{once:true,capture:true})}""")
                page.keyboard.press('Enter')
                assert page.evaluate('()=>window.__transferKeyboard')=={'trusted':True,'action':'held-out-progress'}
                expect(panel.get_by_role('heading',name='Cancel neighboring pairs')).to_be_focused()
            else:touch(review_progress,'held-out-progress')

            expect(field).to_have_value(solution)
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            touch(review,'held-out-open')
            expect(field).to_have_value(solution)
            expect(panel.get_by_role('status')).to_contain_text('Current saved draft passed all Python tests.')
            expect(panel).to_contain_text('First completed check: additional tests did not pass.')
            assert ledger()==before,'Cold measured result changed ordinary mission/ledger'
            print(f'{width}x{height}: actual paid Park and first independent Python Valid Parentheses; clock-only exact 48h gate; trusted Progress start/resume across real redraw, hidden fail, cold latest retry pass, immutable first check, separate drafts/ledger: OK',flush=True)
            # Same actual city, two independent source records. Retain the
            # exact completed stack record while checking the distinct hash task.
            stack_raw=page.evaluate('k=>localStorage.getItem(k)',key)
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            progress_tab()
            expect(hash_progress.locator('[data-transfer-phase]')).to_have_text('Ready now')
            touch(hash_progress.get_by_role('button',name='Start delayed Python',exact=True),'held-out-hash-progress',redraw=True)
            expect(panel.get_by_role('heading',name='Count matching index pairs')).to_be_visible()
            expect(panel.get_by_role('heading',name='Count matching index pairs')).to_be_focused()
            expect(panel.locator('[data-pp-action="scratch-select"]')).to_have_count(0)
            expect(panel.get_by_role('button',name='Assemble')).to_have_count(0)
            expect(panel.get_by_role('button',name='Hint')).to_have_count(0)
            expect(field).to_have_value('def count_target_pairs(nums, target):\n    ')
            page.clock.set_fixed_time(due+timedelta(milliseconds=2))
            page.evaluate("()=>{window.__heldRewards=0;Codeopolis.events.on('coding:rewarded',()=>window.__heldRewards++)}")
            field.fill(hash_shortcut);field.blur();expect(submit).to_be_enabled(timeout=60000);touch(submit,'scratch-check')
            expect(panel.get_by_role('status')).to_contain_text('Examples passed, but another test failed.',timeout=30000)
            hash_first=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',hash_key)['first']
            assert hash_first=={'at':source['gate']['deadline']+2,'outcome':'additional'},hash_first
            assert page.evaluate('k=>localStorage.getItem(k)',key)==stack_raw
            assert page.evaluate('()=>window.__heldRewards')==0 and ledger()==before
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            page.reload(wait_until='domcontentloaded');code_tab()
            progress_tab()
            expect(hash_progress.locator('[data-transfer-first]')).to_contain_text('Additional tests did not pass')
            expect(progress.locator('[data-transfer-latest]')).to_contain_text('All Python tests passed')
            touch(hash_progress.get_by_role('button',name='Review and retry delayed Python',exact=True),'held-out-hash-progress',redraw=True)
            expect(field).to_have_value(hash_shortcut)
            page.clock.set_fixed_time(due+timedelta(milliseconds=3))
            page.evaluate("()=>{window.__heldRewards=0;Codeopolis.events.on('coding:rewarded',()=>window.__heldRewards++)}")
            field.fill(hash_solution);field.blur();expect(submit).to_be_enabled(timeout=60000);touch(submit,'scratch-check')
            expect(panel.get_by_role('status')).to_contain_text('All Python tests passed.',timeout=30000)
            hash_result=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',hash_key)
            assert hash_result['first']==hash_first and hash_result['passedDraft']==hash_solution and hash_result['latest']=={'at':source['gate']['deadline']+3,'outcome':'passed'},hash_result
            assert page.evaluate('k=>localStorage.getItem(k)',key)==stack_raw
            assert page.evaluate('()=>window.__heldRewards')==0 and ledger()==before
            if args.out:page.screenshot(path=str(args.out/f'held-out-hash-{width}.png'))
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            page.reload(wait_until='domcontentloaded');code_tab()
            hash_review=page.get_by_role('button',name='Review Two Sum transfer result',exact=True)
            if width==320:
                # Reproduce the actual short-phone sticky-symbol obstruction,
                # not a guessed delay. The legacy style is a counterfactual
                # read-only hit probe, restored before any real player tap.
                # Try bounded actual scroll positions around the observed
                # cold Code target; never click while legacy CSS is active.
                hash_review.scroll_into_view_if_needed()
                expect(page.locator('#challengeTab #editor[data-phase43-editor]')).to_be_attached()
                layering=hash_review.evaluate("""b=>{
                  const tab=document.getElementById('challengeTab'),sw=b.closest('.pp-switch');
                  const originalStyle=sw.style.cssText,originalScroll=tab.scrollTop,rect=tab.getBoundingClientRect();
                  const sample=()=>{const r=b.getBoundingClientRect(),points=[.12,.5,.88].flatMap(a=>[.15,.5,.85].map(c=>{
                      const x=r.left+r.width*a,y=r.top+r.height*c,n=document.elementFromPoint(x,y);
                      return {owned:b.contains(n),toolbar:!!n?.closest('.phase43-editor-toolbar'),top:n?.outerHTML?.slice(0,160)};
                    }));return {rect:[r.x,r.y,r.width,r.height],center:points[4],points,z:getComputedStyle(sw).zIndex};};
                  const tried=[];
                  let found=null;
                  try{
                    for(const offset of [0,-16,16,-32,32,-48,48,-72,72,-96,96,-120,120,-144,144]){
                      tab.scrollTop=Math.max(0,originalScroll+offset);
                      const r=b.getBoundingClientRect();
                      if(r.top<rect.top+3||r.bottom>rect.bottom-3)continue;
                      // Relative with no offsets and z=auto preserves layout
                      // while removing only the added ownership priority.
                      sw.style.zIndex='auto';
                      const old=sample();
                      sw.style.cssText=originalStyle;
                      const current=sample();
                      tried.push({scroll:tab.scrollTop,old,current});
                      if(old.points.some(p=>p.toolbar)&&current.points.every(p=>p.owned)){
                        found={scroll:tab.scrollTop,old,current};break;
                      }
                    }
                  }finally{sw.style.cssText=originalStyle;tab.scrollTop=originalScroll}
                  return {found,tried,restored:getComputedStyle(sw).zIndex,scratchWait:sw.classList.contains('pp-switch--scratch-wait')};
                }""")
                print('Actual short-phone Code sticky-key counterfactual:',layering,flush=True)
                assert layering['found'] and layering['restored']=='11',layering
                assert layering['found']['old']['rect']==layering['found']['current']['rect'],layering
            touch(hash_review,'held-out-hash-open')
            expect(field).to_have_value(hash_solution)
            expect(panel.get_by_role('status')).to_contain_text('Current saved draft passed all Python tests.')
            assert page.evaluate('k=>localStorage.getItem(k)',key)==stack_raw and ledger()==before
            print(f'{width}x{height}: real first independent typed Two Sum; distinct exact 48h gate, duplicate-count hidden failure and cold retry, both tracks/drafts and ordinary ledger isolated: OK',flush=True)
            # Third delayed family stays locked until the exact independent
            # real shelf Binary Search timestamp. Both old record bytes stay.
            hash_raw=page.evaluate('k=>localStorage.getItem(k)',hash_key)
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            boundary_due=datetime.fromtimestamp(boundary_source['gate']['deadline']/1000,tz=timezone.utc)
            page.clock.set_fixed_time(boundary_due-timedelta(milliseconds=1));page.reload(wait_until='domcontentloaded');code_tab()
            expect(page.locator('[data-held-out-boundary-wait]')).to_be_visible()
            expect(page.get_by_role('button',name='Start Binary Search transfer',exact=True)).to_have_count(0)
            expect(page.get_by_text('Count values in a sorted range',exact=True)).to_have_count(0)
            progress_tab()
            expect(boundary_progress.locator('[data-transfer-phase]')).to_have_text('Waiting 48 hours')
            expect(boundary_progress.locator('button')).not_to_be_visible()
            assert page.evaluate('k=>localStorage.getItem(k)',boundary_key) is None
            page.clock.set_fixed_time(boundary_due);page.reload(wait_until='domcontentloaded');code_tab()
            expect(page.get_by_role('button',name='Start Binary Search transfer',exact=True)).to_be_visible()
            expect(page.locator('[data-held-out-boundary-wait]')).to_have_count(0)
            progress_tab()
            expect(boundary_progress.locator('[data-transfer-phase]')).to_have_text('Ready now')
            assert page.evaluate('k=>localStorage.getItem(k)',boundary_key) is None
            # Preserve the genuine ordinary mission draft/board while using
            # the measured independent route. No seeded unlock or result.
            boundary_before=ledger()
            # A real elapsed clock fixture may affect passive resource
            # balances. Check every other ordinary field across that jump,
            # then require the entire exact ledger (including balances)
            # unchanged during the third measured practice and cold retries.
            assert {k:v for k,v in boundary_before.items() if k!='resources'}=={k:v for k,v in before.items() if k!='resources'},(before,boundary_before)
            touch(boundary_progress.get_by_role('button',name='Start delayed Python',exact=True),'held-out-boundary-progress',redraw=True)
            expect(panel.get_by_role('heading',name='Count values in a sorted range')).to_be_visible()
            expect(panel.get_by_role('heading',name='Count values in a sorted range')).to_be_focused()
            expect(panel.locator('[data-pp-action="scratch-select"]')).to_have_count(0)
            expect(panel.get_by_role('button',name='Assemble')).to_have_count(0)
            expect(panel.get_by_role('button',name='Hint')).to_have_count(0)
            expect(field).to_have_value('def count_in_range(nums, low, high):\n    ')
            page.evaluate("()=>{window.__heldRewards=0;Codeopolis.events.on('coding:rewarded',()=>window.__heldRewards++)}")
            field.fill(boundary_shortcut);field.blur();expect(submit).to_be_enabled(timeout=60000);touch(submit,'scratch-check')
            expect(panel.get_by_role('status')).to_contain_text('Examples passed, but another test failed.',timeout=30000)
            boundary_first=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',boundary_key)['first']
            assert boundary_first=={'at':boundary_source['gate']['deadline'],'outcome':'additional'},boundary_first
            assert page.evaluate('k=>localStorage.getItem(k)',key)==stack_raw and page.evaluate('k=>localStorage.getItem(k)',hash_key)==hash_raw
            assert page.evaluate('()=>window.__heldRewards')==0 and ledger()==boundary_before
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            page.reload(wait_until='domcontentloaded');code_tab();progress_tab()
            expect(boundary_progress.locator('[data-transfer-first]')).to_contain_text('Additional tests did not pass')
            expect(progress.locator('[data-transfer-latest]')).to_contain_text('All Python tests passed')
            expect(hash_progress.locator('[data-transfer-latest]')).to_contain_text('All Python tests passed')
            touch(boundary_progress.get_by_role('button',name='Review and retry delayed Python',exact=True),'held-out-boundary-progress',redraw=True)
            expect(field).to_have_value(boundary_shortcut)
            page.clock.set_fixed_time(boundary_due+timedelta(milliseconds=1))
            page.evaluate("()=>{window.__heldRewards=0;Codeopolis.events.on('coding:rewarded',()=>window.__heldRewards++)}")
            field.fill(boundary_solution);field.blur();expect(submit).to_be_enabled(timeout=60000);touch(submit,'scratch-check')
            expect(panel.get_by_role('status')).to_contain_text('All Python tests passed.',timeout=30000)
            result=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',boundary_key)
            assert result['first']==boundary_first and result['passedDraft']==boundary_solution and result['latest']=={'at':boundary_source['gate']['deadline']+1,'outcome':'passed'},result
            assert page.evaluate('k=>localStorage.getItem(k)',key)==stack_raw and page.evaluate('k=>localStorage.getItem(k)',hash_key)==hash_raw
            assert page.evaluate('()=>window.__heldRewards')==0 and ledger()==boundary_before
            if args.out:page.screenshot(path=str(args.out/f'held-out-boundary-{width}.png'))
            panel.locator('[data-pp-action="approach-close"]').tap();expect(editor).to_have_value(typed)
            page.reload(wait_until='domcontentloaded');code_tab()
            touch(page.get_by_role('button',name='Review Binary Search transfer result',exact=True),'held-out-boundary-open')
            expect(field).to_have_value(boundary_solution)
            expect(panel.get_by_role('status')).to_contain_text('Current saved draft passed all Python tests.')
            assert page.evaluate('k=>localStorage.getItem(k)',key)==stack_raw and page.evaluate('k=>localStorage.getItem(k)',hash_key)==hash_raw and ledger()==boundary_before
            print(f'{width}x{height}: genuine paid neighborhood first independent Binary Search; third exact 48h boundary, real duplicate-upper hidden fail and cold retry, both older bytes and canonical ledger unchanged: OK',flush=True)



if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--url', required=True)
    cli.add_argument('--runtime-cache', type=Path)
    cli.add_argument('--out', type=Path)
    cli.add_argument('--executable')
    cli.add_argument('--unlock-only', action='store_true')
    cli.add_argument('--held-out-only', action='store_true')
    cli.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = getattr(p, args.engine).launch(executable_path=args.executable)
        if not args.held_out_only:unlock_time(browser, args)
        if not args.unlock_only:
            if not args.held_out_only:
                run(browser, args)
                legacy_draft(browser, args)
            held_out(browser,args)
