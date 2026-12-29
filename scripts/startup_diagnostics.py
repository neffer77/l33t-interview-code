"""Bounded, non-invasive browser startup evidence; never relax readiness gates."""
from collections import deque, OrderedDict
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

class IonicDelivery:
    """Bounded actual network lifecycle, separate from DOM hydration."""
    def __init__(self):
        self.entry = OrderedDict()
        self.dependencies = OrderedDict()

    def record(self, request, stage, status=None):
        path=urlsplit(request.url).path
        if request.resource_type != 'script' or '/dist/ionic/' not in path:
            return
        entry=path.endswith('/ionic.esm.js')
        target,limit=(self.entry,4) if entry else (self.dependencies,40)
        previous=target.get(request.url,{})
        target[request.url]={'url':_public_location(request.url),'stage':stage,
                             'status':status if status is not None else previous.get('status')}
        target.move_to_end(request.url)
        while len(target)>limit:
            target.popitem(last=False)

    def completed(self, request):
        row=self.entry.get(request.url,{})
        status=row.get('status')
        return row.get('stage')=='finished' and isinstance(status,int) and 200<=status<400

    def completed_entry(self):
        return len(self.entry)==1 and all(row.get('stage')=='finished' and row.get('status')==200 for row in self.entry.values())

    def snapshot(self):
        return {'entry':list(self.entry.values()),'dependencies':list(self.dependencies.values())}


def watch_ionic_delivery(page):
    delivery=IonicDelivery()
    page.on('request',lambda request:delivery.record(request,'requested'))
    page.on('response',lambda response:delivery.record(response.request,'headers',response.status))
    page.on('requestfinished',lambda request:delivery.record(request,'finished'))
    page.on('requestfailed',lambda request:delivery.record(request,'failed'))
    return delivery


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
