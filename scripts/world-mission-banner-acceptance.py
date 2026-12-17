#!/usr/bin/env python3
"""Exercise the unchanged-or-candidate world mission module in a real browser DOM."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--url', help='Packaged game URL; the production module is requested from this origin.')
    group.add_argument('--module', type=Path, help='Local module file for fast red/green checks.')
    parser.add_argument('--chromium', help='Optional system browser executable.')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page(viewport={'width': 320, 'height': 390}, is_mobile=True, has_touch=True)
        try:
            if args.url:
                fixture = args.url.rstrip('/') + '/dot-world-mission-test'
                page.route(fixture, lambda route: route.fulfill(content_type='text/html', body='<html></html>'))
                page.goto(fixture)
            page.set_content('<main id="shell"><div id="work"><section id="challengeTab"><textarea id="editor">my draft</textarea></section></div></main><aside id="city"><div id="clock"></div></aside>')
            page.evaluate("""() => {
              // Only disconnect a runaway production observer so a broken build fails, rather than wedging Chromium.
              const Native = window.MutationObserver;
              window.moduleDeliveries = 0;
              window.MutationObserver = class extends Native {
                constructor(fn) { super((records, observer) => {
                  if (++window.moduleDeliveries > 15) { observer.disconnect(); return; }
                  fn(records, observer);
                }); }
              };
              window.state = {xp: 17, learningResources: {earned: {Trade: 3}}};
              const handlers = new Map();
              window.Codeopolis = {game: {state}, events: {
                on(name, fn) { handlers.set(name, fn); },
                emit(name, payload) { handlers.get(name)?.(payload); }
              }};
            }""")
            if args.module:
                page.add_script_tag(path=str(args.module))
            else:
                page.add_script_tag(url=args.url.rstrip('/') + '/src/civilization/world-origin-missions.js')
            proof = page.evaluate("""async () => {
              const api = Codeopolis.WorldOriginMissions;
              const idle = () => new Promise(resolve => setTimeout(resolve, 20));
              const job = (id, name) => ({id, name, challengeId: id, requirement: 'A <safe> detail'});
              const banner = () => document.querySelector('#challengeTab > #worldMissionContext');
              const check = (ok, message) => { if (!ok) throw Error(message); };
              api.install(state);
              await idle();
              api.begin(state, job('market', 'Hash Market'), 'market');
              const first = banner()?.firstElementChild;
              check(first && banner().textContent.includes('Hash Market'), 'Market banner missing');
              await idle();
              check(banner()?.firstElementChild === first,
                'idle banner replaced its own children; observer deliveries=' + moduleDeliveries);
              const initial = moduleDeliveries;
              const marker = document.querySelector('#clock');
              for (let i = 0; i < 10; i++) {
                marker.className = 'tick-' + i;
                marker.append(document.createElement('i'));
                await idle();
              }
              check(moduleDeliveries === initial, 'unrelated City activity reached Code observer');
              api.render(state);
              check(banner().firstElementChild === first && banner().textContent.includes('A <safe> detail') &&
                !banner().querySelector('safe'), 'same render changed nodes or did not escape label text');
              Codeopolis.events.emit('learning-city:training-started', {challenge:{id:'market',title:'Two Sum'}});
              await idle();
              check(banner().textContent.includes('Two Sum'), 'training title did not update');
              const tab = document.querySelector('#challengeTab');
              const input = tab.querySelector('#editor');
              tab.replaceChildren(input);
              await idle();
              check(banner()?.textContent.includes('Two Sum') && input.value === 'my draft', 'Code redraw lost banner or draft');
              const work = document.querySelector('#work');
              const moved = document.createElement('div');
              work.replaceWith(moved);
              moved.append(work);
              await idle();
              const fresh = tab.cloneNode(false);
              fresh.append(input);
              tab.replaceWith(fresh);
              await idle();
              check(banner()?.textContent.includes('Two Sum') && fresh.querySelector('#editor').value === 'my draft',
                'Code panel replacement after reparenting lost banner or draft');
              api.begin(state, job('park', 'Recovery Park'), 'park');
              check(banner()?.textContent.includes('Recovery Park') && !banner().textContent.includes('Hash Market'),
                'changed origin left stale banner');
              check(api.completion(state, {challengeId:'market'}) === null && banner(), 'stale completion removed current banner');
              Codeopolis.events.emit('learning-city:visible-consequence', {challengeId:'park',progress:1});
              await idle();
              check(!banner() && state.worldOriginMissions.history.length === 1 &&
                state.worldOriginMissions.active === null && state.xp === 17 &&
                state.learningResources.earned.Trade === 3 && input.value === 'my draft',
                'completion left banner or touched draft, reward, or mission history');
              const saved = state.worldOriginMissions.lastCompleted;
              fresh.remove();
              state.worldOriginMissions.active = saved;
              await idle();
              const rebuilt = document.createElement('section');
              rebuilt.id = 'challengeTab';
              work.append(rebuilt);
              await idle();
              check(banner()?.textContent.includes('Recovery Park'), 'active banner lost after Code panel absence');
              return {origin: 'Hash Market → Recovery Park', idleMutations: 0, cityObserverDeliveries: 0};
            }""")
            print('World job banner 320x390: idle stability, unrelated City isolation, Code redraw/reparent, completion and draft/reward invariants: OK', proof)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
