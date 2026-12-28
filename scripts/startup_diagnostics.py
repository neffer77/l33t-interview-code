"""Bounded, non-invasive browser startup evidence; never relax readiness gates."""
from collections import deque
import json
from urllib.parse import urlsplit

def _public_location(url):
    u = urlsplit(url)
    return f'{u.scheme}://{u.hostname or ""}{u.path}' if u.scheme in ('http','https') else u.scheme

def watch_startup(page):
    failures = deque(maxlen=30)
    def response(res):
        if res.status >= 400:
            failures.append({'url': _public_location(res.url),
                             'type': res.request.resource_type, 'status': res.status})
    def failed(req):
        failures.append({'url': _public_location(req.url),
                         'type': req.resource_type, 'failure': req.failure})
    page.on('response', response)
    page.on('requestfailed', failed)
    return failures

def startup_failure(page, failures):
    try:
        state = page.evaluate("""() => {
          const C=window.Codeopolis, s=document.querySelector('#codeopolisIonicShell');
          return {phase:document.documentElement.dataset.mobileStartup||null,
            status:document.querySelector('#mobileStartupStatus')?.textContent||null,
            shellPresent:!!s, view:s?.dataset.view||null,
            position:s?getComputedStyle(s).position:null,
            contentHydrated:!!s?.querySelector('ion-content.hydrated'),
            tabsHydrated:!!s?.querySelector('ion-tab-bar.hydrated'),
            resources:C?.ionicShell?.resourceStatus?.()||null,
            bootstrap:C?.GameBootstrapStatus||null,
            phaser:!!window.Phaser,
            pythonWorker:window.judgeWorkerStatus||null,
            pythonStatus:document.querySelector('#pythonStatus')?.textContent||null,
            pythonActions:[...document.querySelectorAll('#challengeTab .code-action-row button')].map(b=>({disabled:b.disabled})),
            passivePythonFeedback:(()=>{const t=document.querySelector('#challengeTab #feedback')?.textContent||'';
              return /^(Ready[.] |Python runtime (loading|is loading|unavailable))/i.test(t)?t.slice(0,160):null})()};
        }""")
    except Exception as error:
        state = {'unavailable': type(error).__name__}
    return json.dumps({'startup':state,'failedRequests':list(failures)},default=str)
