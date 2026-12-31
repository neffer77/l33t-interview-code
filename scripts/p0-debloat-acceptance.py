#!/usr/bin/env python3
import argparse
import re
from urllib.parse import urljoin, urlparse
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError, expect


def fail(message):
    raise AssertionError(message)


CORE_FILES = {'pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'}
PHASER = re.compile(r'/phaser(?:@[^/]+)?/dist/phaser\.min\.js(?:\?.*)?$')


def finish_real_welcome(page, blocked_run):
    # With the genuine City renderer entry held, neither desktop route can
    # silently depend on the faster R4 replacement winning the startup race.
    # Prove the intended first-run modal owns the blocked control, then
    # finish it by an actual player click before entering Python.
    welcome=page.locator('#qualityOnboarding')
    expect(welcome).to_be_visible(timeout=25000)
    assert page.evaluate("()=>state.quality?.onboardingDone===false")
    start=welcome.get_by_role('button',name='Start building',exact=True)
    expect(start).to_be_visible()
    blocked_run.scroll_into_view_if_needed()
    proof=blocked_run.evaluate("""+"""""+"""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      const hit=document.elementFromPoint(x,y),overlay=document.getElementById('qualityOnboarding');
      return {runOwns:b.contains(hit),welcomeOwns:!!overlay?.contains(hit)};
    }"""+ """""+""")
    assert proof=={'runOwns':False,'welcomeOwns':True},proof
    start.scroll_into_view_if_needed()
    hit=start.evaluate("""+"""""+"""b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""+ """""+""")
    assert hit,'Real Welcome action must own its pointer target'
    page.evaluate("""+"""""+"""()=>{window.__p0WelcomeClick=null;document.addEventListener('click',e=>{
      window.__p0WelcomeClick={trusted:e.isTrusted,welcome:!!e.target.closest('#qualityOnboarding button')};
    },{once:true,capture:true})}"""+ """""+""")
    start.click()
    assert page.evaluate('()=>window.__p0WelcomeClick')=={'trusted':True,'welcome':True}
    expect(welcome).not_to_be_visible()
    assert page.evaluate("()=>JSON.parse(localStorage.getItem('codeopolis-save')).quality.onboardingDone===true")
    print('Real first-run Welcome owned the blocked Code target; trusted Start building persisted completion: OK',flush=True)


def owned_editor(editor):
    editor.scroll_into_view_if_needed()
    assert editor.evaluate("""b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""),'Code editor must be directly reachable before typing'


def release_renderer(page, renderer):
    # Wait for the exact actual request, not a guessed timeout or injected
    # renderer fixture. The original bytes must continue normally.
    for _ in range(100):
        if renderer:break
        page.wait_for_timeout(100)
    assert len(renderer)==1,'expected genuine held Phaser entry'
    renderer.pop().continue_()


def track_core(context, url):
    requests, responses = [], []
    base = urlparse(urljoin(url, 'vendor/pyodide/314.0.3/'))
    context.on('request', lambda req: requests.append(req.url))
    context.on('response', lambda res: responses.append((res.url, res.status)))
    def verify():
        python_requests = [uri for uri in requests if '/pyodide/' in urlparse(uri).path or
                           urlparse(uri).path.rsplit('/', 1)[-1] in CORE_FILES]
        assert python_requests and all(
            (urlparse(uri).scheme, urlparse(uri).netloc) == (base.scheme, base.netloc)
            and urlparse(uri).path.startswith(base.path) for uri in python_requests
        ), python_requests
        successful = {urlparse(uri).path.rsplit('/', 1)[-1] for uri, status in responses
                      if urlparse(uri).path.startswith(base.path) and 200 <= status < 300}
        assert CORE_FILES <= successful, (CORE_FILES - successful, responses[-15:])
        print('Verified genuine first-party Python core responses: '+', '.join(sorted(successful)))
    return verify


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', required=True)
    args = ap.parse_args()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={'width': 1440, 'height': 1000},
            device_scale_factor=1,
            service_workers='block',
        )
        verify_core = track_core(context, args.url)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        # Hold the genuine local worker entry request for a cold-start probe.
        # Do not replace its code, simulate readiness, or inject a result.
        held=[];renderer=[]
        context.route('**/python-worker.js',lambda route:held.append(route),times=1)
        # Deterministic reproduction: hold the real optional City renderer
        # until the actual legacy Welcome has appeared. No fake resources.
        context.route(PHASER,lambda route:renderer.append(route),times=1)
        page.goto(args.url, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_selector('#challengeTab textarea', state='visible', timeout=20000)
        for _ in range(100):
            if held: break
            page.wait_for_timeout(100)
        assert len(held)==1,'expected one real worker entry request'
        feedback=page.locator('#challengeTab #feedback')
        expect(feedback).to_contain_text('Python runtime is loading')
        cold_run=page.get_by_role('button',name='Run tests').first
        expect(cold_run).to_be_disabled()
        editor=page.locator('#challengeTab textarea').first
        finish_real_welcome(page,cold_run)
        owned_editor(editor)
        draft=editor.input_value()+'\n    # cold worker draft'
        editor.fill(draft)
        # Wait for the exact real renderer request (not a guessed delay)
        # before release, and still prove the Worker is independently held.
        expect(cold_run).to_be_disabled()
        release_renderer(page,renderer)
        held.pop().continue_()

        try:
            page.wait_for_function(
                """() => {
                  const el=document.querySelector('#pythonStatus');
                  return !!el && /worker ready/i.test(el.textContent || '');
                }""",
                timeout=60000,
            )
        except PlaywrightTimeoutError:
            fail('Python worker did not become ready')

        expect(feedback).to_contain_text('Ready. ')
        expect(cold_run).to_be_enabled()
        expect(editor).to_have_value(draft)
        print('Genuine held Python worker transitioned passive Code status and actions without dropping the draft: OK')

        before = page.evaluate(r"""() => {
          const sameOrigin = src => { try { return new URL(src, location.href).origin === location.origin; } catch { return false; } };
          const scriptPaths = [...document.scripts].map(s=>s.src).filter(Boolean);
          const stylePaths = [...document.querySelectorAll('link[rel="stylesheet"]')].map(l=>l.href).filter(Boolean);
          const resources = performance.getEntriesByType('resource').map(r=>r.name);
          const retiredBootstrapStyle = src => {
            if (!sameOrigin(src)) return false;
            const name = new URL(src, location.href).pathname.split('/').pop();
            if (name === 'styles.css') return true;
            const match = /^phase(\d+)\.css$/.exec(name || '');
            return !!match && Number(match[1]) >= 5 && Number(match[1]) <= 27;
          };
          const retiredRuntimePath = src => {
            if (!sameOrigin(src)) return false;
            const path = new URL(src, location.href).pathname;
            return /\/(?:src\/repository-sim\/repository-sim|src\/projects\/real-projects|src\/projects\/phase23-integration|src\/ai\/phase24-ui)\.js(?:[?#]|$)/.test(path);
          };
          return {
            gate: !!window.CodeopolisPythonRuntimeGate,
            mainThreadBooted: window.CodeopolisPythonRuntimeGate?.hasBooted?.() ?? null,
            status: document.querySelector('#pythonStatus')?.textContent || '',
            directPyodideScripts: scriptPaths.filter(src=>/pyodide/i.test(src)),
            compiledRuntime: scriptPaths.some(src=>sameOrigin(src) && /\/codeopolis-runtime\.js(?:[?#]|$)/.test(src)),
            compiledStyles: stylePaths.some(src=>sameOrigin(src) && /\/codeopolis\.css(?:[?#]|$)/.test(src)),
            retiredScriptTags: scriptPaths.filter(src=>sameOrigin(src) && /\/(?:app|worker-bridge|python-runtime-gate)\.js(?:[?#]|$)/.test(src)),
            retiredBootstrapStyles: stylePaths.filter(retiredBootstrapStyle),
            retiredNetworkRequests: resources.filter(src=>sameOrigin(src) && /\/(?:app|worker-bridge|python-runtime-gate)\.js(?:[?#]|$)/.test(src)),
            retiredSurfaceNetworkRequests: resources.filter(retiredRuntimePath),
            retiredSurfaceGlobals: {
              RepositorySim: typeof window.RepositorySim !== 'undefined',
              RealProjects: typeof window.RealProjects !== 'undefined',
              Phase24UI: typeof window.Phase24UI !== 'undefined',
            },
            retiredSurfaceRoots: ['repositorySim','realProjects','aiStudio'].filter(id=>document.getElementById(id)),
            aiNpcDirectorRetained: !!window.AINPCDirector,
          };
        }""")
        if not before['gate']:
            fail(f'Python runtime gate did not execute from compiled runtime: {before}')
        if not before['compiledRuntime'] or not before['compiledStyles']:
            fail(f'Production bootstrap bundles were not active: {before}')
        if before['retiredScriptTags'] or before['retiredBootstrapStyles'] or before['retiredNetworkRequests']:
            fail(f'Historical bootstrap fan-out survived in the deployed page: {before}')
        if any(before['retiredSurfaceGlobals'].values()) or before['retiredSurfaceRoots'] or before['retiredSurfaceNetworkRequests']:
            fail(f'P2 retired hidden surfaces still execute or exist in production: {before}')
        if not before['aiNpcDirectorRetained']:
            fail(f'P2 accidentally removed the underlying AI NPC director while retiring only the standalone studio UI: {before}')
        if before['mainThreadBooted']:
            fail(f'Main-thread Pyodide booted during normal worker startup: {before}')
        if before['directPyodideScripts']:
            fail(f'Normal page still contains an eager Pyodide script: {before}')

        editor = page.locator('#challengeTab textarea').first
        editor.fill(
            'def two_sum(nums, target):\n'
            '    seen = {}\n'
            '    for i, value in enumerate(nums):\n'
            '        need = target - value\n'
            '        if need in seen:\n'
            '            return [seen[need], i]\n'
            '        seen[value] = i\n'
            '    return []\n'
        )
        run_button = page.get_by_role('button', name='Run tests').first
        if run_button.is_disabled():
            fail('Run tests stayed disabled after Python worker became ready')
        run_button.click()
        try:
            page.wait_for_function(
                """() => /Visible tests passed/i.test(document.querySelector('#feedback')?.textContent || '')""",
                timeout=15000,
            )
        except PlaywrightTimeoutError:
            fail(f'Worker-backed visible tests did not pass: {page.locator("#feedback").inner_text()}')

        after = page.evaluate("""() => ({
          mainThreadBooted: window.CodeopolisPythonRuntimeGate?.hasBooted?.() ?? null,
          status: document.querySelector('#pythonStatus')?.textContent || '',
        })""")
        if after['mainThreadBooted']:
            fail(f'Main-thread Pyodide booted after worker-backed judging: {after}')
        if errors:
            fail(f'Page errors during de-bloat acceptance: {errors}')

        verify_core()
        print('De-bloat runtime acceptance passed: compiled bootstrap active, retired hidden surfaces absent, AI NPC core retained, and worker judging works.')
        context.close()

        # Real fallback, not a fake judge: exercise a browser with no Worker
        # constructor and require real Python results from the same local core.
        fallback = browser.new_context(viewport={'width': 1440, 'height': 1000}, service_workers='block')
        fallback.add_init_script("Object.defineProperty(window, 'Worker', {value: undefined, configurable: true})")
        verify_fallback_core = track_core(fallback, args.url)
        fallback_renderer=[]
        fallback.route(PHASER,lambda route:fallback_renderer.append(route),times=1)
        fallback_page = fallback.new_page()
        fallback_page.goto(args.url, wait_until='domcontentloaded', timeout=90000)
        fallback_editor = fallback_page.locator('#challengeTab textarea').first
        expect(fallback_editor).to_be_visible(timeout=20000)
        fallback_run = fallback_page.get_by_role('button', name='Run tests').first
        finish_real_welcome(fallback_page,fallback_run)
        release_renderer(fallback_page,fallback_renderer)
        fallback_page.wait_for_function("window.Codeopolis?.phase43P0?.fallbackEnabled === true && window.CodeopolisPythonRuntimeGate?.hasBooted() && window.judgeWorkerStatus === 'ready'", timeout=60000)
        owned_editor(fallback_editor)
        fallback_editor.fill('def two_sum(nums, target):\n    return []\n')
        expect(fallback_run).to_be_enabled()
        fallback_run.click()
        expect(fallback_page.locator('#challengeTab #feedback')).to_contain_text('Tests need work', timeout=20000)
        fallback_editor.fill('def two_sum(nums, target):\n    for i, x in enumerate(nums):\n        for j in range(i+1, len(nums)):\n            if x + nums[j] == target: return [i, j]\n    return []\n')
        fallback_run.click()
        expect(fallback_page.locator('#challengeTab #feedback')).to_contain_text('Visible tests passed', timeout=20000)
        verify_fallback_core()
        fallback.close()
        browser.close()


if __name__ == '__main__':
    main()
