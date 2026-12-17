#!/usr/bin/env python3
"""Use real City/Campaign buttons, real Python judging and the original paid plot."""
import argparse
import importlib.util
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

spec = importlib.util.spec_from_file_location('city_probe', Path(__file__).with_name('code-to-city-probe.py'))
CITY = importlib.util.module_from_spec(spec)
spec.loader.exec_module(CITY)
ORIGINAL = CITY.SOLUTION + '# Hold the Two Sum draft\n'
WRONG = 'def is_valid(s):\n    return False  # Hold the stack draft\n'
VALID = CITY.SECOND_SOLUTION + '# Hold my corrected stack draft\n'
CAMPAIGN = re.compile(r'Campaign \d+%')
CHALLENGE = re.compile(r'^(Submit mission|Re-submit)$')


def check(page, _placed, editor, out):
    shell = page.locator('#codeopolisIonicShell')
    def tab(view):
        shell.locator('ion-tab-button[data-tab="'+view+'"]').tap(timeout=12000)

    def open_campaign():
        panel = page.locator('.r13-campaign-panel.show')
        if not panel.is_visible():
            page.get_by_role('button', name=CAMPAIGN).filter(visible=True).tap(timeout=12000)
        expect(panel).to_be_visible(timeout=9000)
        return panel

    def score():
        return page.evaluate("""()=>({solved:[...state.solved], grants:state.codingRewards?.solves||0,
            history:state.interviewCityCampaign?.history?.length||0,
            draft:state.attempts['two-sum'], picked:Codeopolis.game.world.world.selected,
            active:state.interviewCityCampaign?.active?.challengeId??null,
            world:state.worldOriginMissions?.active?.challengeId??null,
            returned:state.interviewCityCampaign?.lastCompleted?.origin??null})""")

    house = CITY.snapshot(page)['structures'][0]
    assert house['id'] == 'house', house
    tab('challenge')
    editor.fill(ORIGINAL)
    tab('learning')
    playlist = page.locator('#learningTab .learning-card').filter(has_text='Practice Playlist')
    playlist.get_by_role('combobox').select_option(label='Foundations Mix')
    playlist.get_by_role('button', name='Practice: Valid Parentheses', exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def is_valid\('))
    editor.fill(WRONG)
    # Keep an unrelated currently visible draft; Campaign should switch to the available
    # stack challenge without taking the unrelated draft or creating a neighborhood job.
    tab('learning')
    playlist.get_by_role('button', name='Two Sum', exact=True).tap()
    expect(editor).to_have_value(ORIGINAL)
    tab('city')
    print('Campaign fixture: paid Housing Block and both independent drafts',flush=True)
    baseline = score()
    assert baseline['solved'] == ['two-sum'] and not baseline['active'] and not baseline['world'], baseline

    navigations = []
    page.on('framenavigated', lambda frame: navigations.append(frame.url) if frame == page.main_frame else None)
    panel = open_campaign()
    mission = panel.locator('.r13-mission').filter(has_text='Power Housing Block')
    mission.get_by_role('button', name='Start mission', exact=True).tap(timeout=12000)
    expect(shell).to_have_attribute('data-view', 'challenge', timeout=18000)
    expect(editor).to_have_value(WRONG, timeout=12000)
    print('Campaign picked the unlocked job and kept its draft',flush=True)
    assert not navigations, navigations
    banner = page.locator('#worldMissionContext')
    expect(banner).to_contain_text('Power Housing Block')
    expect(banner).to_contain_text('Valid Parentheses')
    started = score()
    assert started['active'] == started['world'] == 'valid-parens' and started['draft'] == ORIGINAL, started
    assert started['solved'] == baseline['solved'] and started['grants'] == baseline['grants'] and started['history'] == baseline['history'], started
    assert started['picked']['x'] == house['x'] and started['picked']['y'] == house['y'], started

    submit = page.locator('#challengeTab').get_by_role('button', name=CHALLENGE)
    expect(submit).to_be_enabled(timeout=25000)
    submit.tap()
    expect(page.locator('#challengeTab #feedback')).to_contain_text('Visible tests failed', timeout=20000)
    rejected = score()
    assert rejected['active'] == 'valid-parens' and rejected['grants'] == baseline['grants'], rejected
    print('Campaign judge rejected the wrong answer without a grant',flush=True)
    editor.fill(VALID)
    submit.tap()
    page.wait_for_function("()=>state.solved.includes('valid-parens') && !!state.interviewCityCampaign?.lastCompleted", timeout=25000)
    expect(shell).to_have_attribute('data-view', 'city', timeout=18000)
    print('Campaign correct Python returned to City',flush=True)
    final = score()
    assert final['grants'] == baseline['grants'] + 1 and final['history'] == baseline['history'] + 1, final
    assert not final['active'] and not final['world'] and final['draft'] == ORIGINAL, final
    for k in ('id','x','y'):
        assert final['returned'][k] == house[k], (final,house)
    assert final['picked']['x'] == house['x'] and final['picked']['y'] == house['y'], final
    page.reload(wait_until='domcontentloaded')
    expect(shell).to_be_visible(timeout=25000)
    tab('city')
    expect(open_campaign().get_by_text(re.compile('Completed.*Power Housing Block'))).to_be_visible(timeout=12000)
    tab('challenge')
    expect(editor).to_have_value(VALID)
    assert score()['grants'] == final['grants'] and score()['history'] == final['history']
    if out:
        out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(out/'campaign-390-500.png'))
    print('Campaign selects actual unlocked Code 390x500: exact draft, no reload or award at launch, real wrong/correct Python, original plot receipt, one grant after reload: OK',flush=True)
    # Stock is now actually unlocked by the judged stack prerequisite.
    tab('learning')
    playlist.get_by_role('combobox').select_option(label='Foundations Mix')
    stock = 'def max_profit(prices):\n    pass  # Independent stock draft\n'
    playlist.get_by_role('button',name='Best Time to Buy and Sell Stock',exact=True).tap()
    expect(editor).to_have_value(re.compile(r'^def max_profit\('))
    editor.fill(stock)
    tab('city')
    campaign_before=score()
    open_campaign().locator('.r13-mission').filter(has_text='Power Housing Block').get_by_role('button',name='Start mission',exact=True).tap()
    expect(shell).to_have_attribute('data-view','challenge')
    expect(editor).to_have_value(stock)
    expect(banner).to_contain_text('Best Time to Buy and Sell Stock')
    stock_job=score()
    assert stock_job['active']==stock_job['world']=='max-profit' and stock_job['grants']==campaign_before['grants'],stock_job
    print('Campaign then opens unlocked Stock with its own draft and no launch reward: OK',flush=True)


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--url',required=True)
    ap.add_argument('--browser')
    ap.add_argument('--out',type=Path)
    args=ap.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.browser,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        CITY.run(browser,args.url,None,None,'house',entry='code',reduced_motion='reduce',viewport=(390,500),after_first_placement=lambda page,card,editor:check(page,card,editor,args.out))
        browser.close()


if __name__=='__main__':
    main()
