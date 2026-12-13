#!/usr/bin/env python3
"""Phone touch and real judge for two late ordinary Code boards.

The scoped save skips unrelated Age challenges and includes one unfinished typed
draft to protect. It grants neither target credit nor resources. The board, Learn
route, Python judge, persistence, and rewards run as shipped.
"""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BOARDS = {
    'three-sum': {
        'title': '3Sum', 'playlist': 'arrays', 'signature': 'def three_sum(nums):',
        'order': ('setup','anchor','unique','ends','sweep','steer','take','skip-repeat','finish'),
        'clue': 'repeated triplets', 'width': 320, 'height': 390, 'age': 2,
        'prerequisite': 'longest-substring',
    },
    'daily-temperatures': {
        'title': 'Daily Temperatures', 'playlist': 'amazon', 'signature': 'def daily_temperatures(temperatures):',
        'order': ('waits','stack','scan','unresolved','equal','resolve','remember','finish'),
        'clue': 'equal temperatures', 'width': 390, 'height': 500, 'age': 3,
        'prerequisite': 'unique-paths',
    },
}


def run(browser, url, id, out, configure=None):
    b = BOARDS[id]
    context = browser.new_context(
        viewport={'width': b['width'], 'height': b['height']},
        is_mobile=True, has_touch=True, service_workers='block',
        reduced_motion='reduce' if id == 'daily-temperatures' else 'no-preference',
    )
    if configure:
        configure(context)
    draft = b['signature'] + '\n    pass  # my unfinished approach\n'
    save = {'attempts': {id: draft}, 'eraLevel': b['age'], 'ageProgression': {'level': b['age']},
            'solved': [b['prerequisite']], 'buildings': [], 'quality': {'onboardingDone': True}}
    context.add_init_script(f"""(() => {{
      if (!localStorage.getItem('codeopolis-save'))
        localStorage.setItem('codeopolis-save', {json.dumps(json.dumps(save))});
    }})()""")
    page = context.new_page()
    sep = '&' if '?' in url else '?'
    page.goto(url + sep + 'r14qa=1', wait_until='domcontentloaded')
    shell = page.locator('#codeopolisIonicShell')
    tab = page.locator('#challengeTab')
    panel = tab.locator('[data-phone-practice]')
    editor = tab.locator('#editor')
    overlay = page.locator('#rewardOverlay')
    code = shell.locator('ion-tab-button[data-tab="challenge"]')
    learn = shell.locator('ion-tab-button[data-tab="learning"]')
    select = shell.locator('#learningTab select.learning-select')
    assemble = tab.locator('.pp-switch').get_by_role('button', name='Assemble', exact=True)
    status = panel.get_by_role('status')
    check = panel.get_by_role('button', name='Check solution', exact=True)

    def snapshot():
        return page.evaluate("""id => {
          const C=Codeopolis,s=C.game.state;
          const pass=s.history.filter(x=>x.id===id&&x.passed);
          const first=(s.codingRewards?.history||[]).filter(x=>x.firstSolve);
          return {current:s.current,typed:s.attempts[id]??null,pass,solved:[...s.solved],
            wallet:s.money,xp:s.xp,resources:C.ConceptResources.balances(s),
            firstCount:first.length,latest:first.at(-1)??null,
            origin:s.r4Construction?.neighborhoodJob??null,
            cleanMock:s.interviewReadiness?.cleanMockSolves??0,
            transfer:s.transferGeneralization?.transferSolves??0,
            unaided:localStorage.getItem('codeopolis.unaidedPython.v1')};
        }""", id)

    def board_state():
        return panel.locator('[data-pp-piece]').evaluate_all("""els => els.map(e => [
          e.dataset.ppPiece, Number(e.style.getPropertyValue('--pp-indent'))
        ])""")

    expect(learn).to_be_visible(timeout=30000)
    expect(code).to_be_visible()
    page.wait_for_function("() => !!Codeopolis.game?.world?.placedBuildings")
    assert page.evaluate('id => unlocked(CHALLENGES.find(c => c.id === id))', id), 'Saved prerequisite did not unlock '+id
    learn.tap()
    expect(shell).to_have_attribute('data-view', 'learning')
    select.select_option(b['playlist'])
    shell.locator('#learningTab .learning-card').filter(has=page.locator('select.learning-select')).get_by_role(
        'button', name=b['title'], exact=True
    ).tap()
    expect(shell).to_have_attribute('data-view', 'challenge')
    expect(editor).to_have_value(draft)
    expect(assemble).to_be_visible()
    assemble.tap()
    expect(panel.get_by_role('heading', name=b['title'], exact=True)).to_be_visible()
    expect(panel.locator('[data-pp-city-job]')).to_have_count(0)
    expect(panel.get_by_role('group', name='Practice challenges')).to_have_count(0)
    before=snapshot()
    assert before['current']==id and before['typed']==draft, before
    assert not before['pass'] and before['firstCount']==0 and not before['origin'] and id not in before['solved'], before

    order=list(b['order'])
    if id == 'daily-temperatures':
        order[4:6]=reversed(order[4:6])
    for piece in order:
        tile=panel.locator(f'[data-pp-tile="{piece}"]')
        expect(tile).to_be_visible()
        assert min(tile.bounding_box()[dimension] for dimension in ('width','height'))>=44, piece
        tile.tap()
        panel.get_by_role('button',name='Add to end',exact=True).tap()
    if id == 'three-sum':
        piece='skip-repeat'
        panel.locator(f'[data-pp-piece="{piece}"]').tap()
        panel.get_by_role('button',name='Unindent',exact=True).tap()
        assert dict(board_state())[piece]==1
    assert [p[0] for p in board_state()]==order
    expect(check).to_be_enabled(timeout=60000)
    panel.get_by_role('button', name='Run examples', exact=True).tap()
    expect(status).to_contain_text('Examples passed',timeout=20000)
    assert snapshot()==before
    check.tap()
    expect(status).to_contain_text('another test failed',timeout=20000)
    expect(status).to_contain_text(b['clue'])
    assert snapshot()==before
    if out:
        status.scroll_into_view_if_needed()
        page.screenshot(path=str(out/f'advanced-assemble-{id}-hidden.png'))
    if id == 'three-sum':
        panel.get_by_role('button',name='Indent',exact=True).tap()
        assert dict(board_state())['skip-repeat']==2
    else:
        panel.locator('[data-pp-piece="equal"]').tap()
        panel.get_by_role('button',name='Move up',exact=True).tap()
    corrected=board_state()
    assert [p[0] for p in corrected]==list(b['order'])
    check.tap()
    expect(overlay.locator('.reward-kicker')).to_have_text('ASSISTED SOLVE',timeout=20000)
    expect(overlay.locator('.reward-problem')).to_have_text(b['title'])
    expect(overlay.locator('.reward-problem')).to_have_css('color','rgb(244, 243, 229)')
    accepted=snapshot()
    assert accepted['solved'].count(id)==1 and accepted['xp']==before['xp']+150, accepted
    reward=accepted['latest']
    assert accepted['firstCount']==1 and reward['assisted'] is True and reward['granted']>0, accepted
    assert accepted['resources'][reward['resourceId']]==before['resources'][reward['resourceId']]+reward['granted'], accepted
    assert len(accepted['pass'])==1 and accepted['pass'][0]['assemblyAssisted'] is True, accepted
    assert all(accepted[k]==before[k] for k in ('typed','origin','cleanMock','transfer','unaided')), accepted
    if out:
        page.screenshot(path=str(out/f'advanced-assemble-{id}-assisted.png'),animations='disabled')
    # Use the surfaced full-size action on a short screen rather than the
    # decorative × in the corner of the card.
    claim=overlay.get_by_role('button', name='See it in your city →', exact=True)
    if claim.count():
        claim.tap()
        expect(shell).to_have_attribute('data-view','city')
        code.tap()
    else:
        overlay.get_by_role('button', name='Return to Codeopolis', exact=True).tap()
    expect(shell).to_have_attribute('data-view','challenge')
    if not panel.is_visible():
        assemble.tap()
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(status).to_contain_text('first reward was already earned',timeout=20000)
    assert snapshot()==accepted
    page.reload(wait_until='domcontentloaded')
    expect(code).to_be_visible(timeout=25000)
    code.tap()
    if not panel.is_visible():
        expect(editor).to_have_value(draft)
        assemble.tap()
    expect(check).to_be_enabled(timeout=60000)
    assert board_state()==corrected and snapshot()==accepted
    # Code retains its independent editor while the restored board is open.
    # Check its saved value without summoning the OS keyboard again; the
    # dedicated phone-editor tests still cover the Write Python touch path.
    expect(editor).to_have_value(draft)
    print(f'Advanced ordinary Assemble {id} {b["width"]}×{b["height"]}: saved prerequisites only, Learn tap, public pass and hidden rejection, one real assisted reward, both drafts after reload: OK',flush=True)
    context.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',required=True)
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch()
        for id in BOARDS:
            run(browser,args.url,id,args.out)
        browser.close()


if __name__ == '__main__':
    main()
