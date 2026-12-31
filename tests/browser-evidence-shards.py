#!/usr/bin/env python3
"""Evidence collection rejects incomplete/mixed-revision browser runs."""
import json
import re
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
SHA='1'*40
TREE='2'*40
SHARDS='abcdef'

class BrowserEvidence(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        self.input=self.root/'download'
        self.output=self.root/'output'
        for shard in SHARDS:
            folder=self.input/f'r14-shard-{shard}'
            (folder/'local').mkdir(parents=True)
            (folder/'local'/'screen.png').write_bytes(f'local-{shard}'.encode())
            (folder/'receipt.json').write_text(json.dumps({'shard':shard,'sha':SHA,'tree':TREE}))
            if shard=='f':
                (folder/'reframe').mkdir()
                (folder/'reframe'/'tab.png').write_bytes(b'reframe')
    def tearDown(self):
        self.tmp.cleanup()
    def collect(self):
        return subprocess.run([sys.executable,str(ROOT/'scripts/collect-browser-evidence.py'),'--download',str(self.input),'--output',str(self.output),'--sha',SHA,'--tree',TREE],capture_output=True,text=True)
    def reject(self,phrase):
        r=self.collect()
        self.assertNotEqual(r.returncode,0,r.stdout)
        self.assertIn(phrase,r.stderr)
    def test_exact(self):
        r=self.collect()
        self.assertEqual(r.returncode,0,r.stderr)
        for shard in SHARDS:
            self.assertEqual((self.output/'r14-clean-local'/shard/'screen.png').read_bytes(),f'local-{shard}'.encode())
            self.assertEqual(json.loads((self.output/'r14-clean-local'/shard/'receipt.json').read_text())['sha'],SHA)
        self.assertEqual((self.output/'r14-live-reframe'/'tab.png').read_bytes(),b'reframe')
    def test_missing_shard(self):
        (self.input/'r14-shard-c').rename(self.root/'absent')
        self.reject('shard directories')
    def test_extra_shard(self):
        (self.input/'r14-shard-z').mkdir()
        self.reject('shard directories')
    def test_wrong_revision(self):
        p=self.input/'r14-shard-a'/'receipt.json'
        p.write_text(json.dumps({'shard':'a','sha':'3'*40,'tree':TREE}))
        self.reject('receipt mismatch')
    def test_wrong_tree(self):
        p=self.input/'r14-shard-a'/'receipt.json'
        p.write_text(json.dumps({'shard':'a','sha':SHA,'tree':'4'*40}))
        self.reject('receipt mismatch')
    def test_wrong_shard(self):
        p=self.input/'r14-shard-a'/'receipt.json'
        p.write_text(json.dumps({'shard':'b','sha':SHA,'tree':TREE}))
        self.reject('receipt mismatch')
    def test_invalid_receipt(self):
        (self.input/'r14-shard-a'/'receipt.json').write_text('not JSON')
        self.reject('missing or invalid receipt')
    def test_existing_output_rejected(self):
        (self.output/'r14-clean-local').mkdir(parents=True)
        self.reject('existing aggregate')
    def test_empty_evidence(self):
        (self.input/'r14-shard-b'/'local'/'screen.png').unlink()
        self.reject('local evidence')
    def test_missing_reframe(self):
        (self.input/'r14-shard-f'/'reframe'/'tab.png').unlink()
        self.reject('reframe evidence')
    def test_unexpected_reframe(self):
        (self.input/'r14-shard-b'/'reframe').mkdir()
        (self.input/'r14-shard-b'/'reframe'/'x.png').write_bytes(b'wrong')
        self.reject('unexpected reframe')
class StartupFailureEvidence(unittest.TestCase):
    def test_request_failures_and_state_are_bounded_and_redacted(self):
        sys.path.insert(0, str(ROOT/'scripts'))
        from startup_diagnostics import watch_startup, startup_failure
        from types import SimpleNamespace
        class Page:
            def __init__(self): self.handlers={}
            def on(self, name, callback): self.handlers[name]=callback
            def evaluate(self, _): return {'phase':'slow','contentHydrated':False}
        page=Page()
        failures=watch_startup(page)
        for i in range(32):
            req=SimpleNamespace(url=f'https://cdn.example/dependency-{i}.js?secret=value#private',resource_type='script',failure='net::ERR_FAILED')
            page.handlers['response'](SimpleNamespace(url=req.url,status=503,request=req))
        page.handlers['requestfailed'](req)
        page.handlers['response'](SimpleNamespace(url=req.url,status=200,request=req))
        proof=startup_failure(page,failures)
        self.assertEqual(len(failures),30)
        self.assertIn('dependency-31.js',proof)
        self.assertIn('503',proof)
        self.assertIn('net::ERR_FAILED',proof)
        self.assertIn('contentHydrated',proof)
        self.assertNotIn('secret',proof)
        self.assertNotIn('private',proof)
        self.assertNotIn('dependency-0.js',proof)

class IonicDeliveryEvidence(unittest.TestCase):
    def test_server_one_shot_hold_preserves_actual_bytes_and_serves_other_requests(self):
        import sys
        from concurrent.futures import ThreadPoolExecutor
        from urllib.request import urlopen
        sys.path.insert(0,str(ROOT/'scripts'))
        from ionic_hold_server import IonicHoldServer
        with tempfile.TemporaryDirectory() as directory, ThreadPoolExecutor(max_workers=2) as pool:
            root=Path(directory);vendor=root/'vendor/@ionic/core/dist/ionic';vendor.mkdir(parents=True)
            entry=vendor/'ionic.esm.js';chunk=vendor/'p-real.js'
            entry.write_bytes(b'import "./p-real.js";');chunk.write_bytes(b'export const answer=42;')
            with IonicHoldServer(root,hold_timeout=3) as gate:
                def read(name):
                    with urlopen(gate.url+'vendor/@ionic/core/dist/ionic/'+name,timeout=5) as response:
                        return response.status,response.read(),response.headers.get('Cache-Control')
                self.assertEqual(read(entry.name),(200,entry.read_bytes(),'no-store'))
                gate.arm()
                pending=pool.submit(read,entry.name)
                self.assertTrue(gate.wait_held(2),gate.snapshot())
                self.assertFalse(pending.done(),'actual HTTP entry must remain blocked')
                self.assertEqual(read(chunk.name),(200,chunk.read_bytes(),'no-store'))
                self.assertFalse(pending.done(),'dependency delivery may not implicitly release entry')
                gate.release()
                self.assertEqual(pending.result(3),(200,entry.read_bytes(),'no-store'))
                self.assertTrue(gate.wait_finished(2),gate.snapshot())
                proof=gate.snapshot()
                self.assertEqual(proof['heldCount'],1)
                self.assertEqual(proof['stage'],'finished')
                self.assertTrue(any(r['path'].endswith('p-real.js') and r['status']==200 for r in proof['requests']))
                self.assertEqual(read(entry.name),(200,entry.read_bytes(),'no-store'),'one-shot hold ends after release')
                self.assertEqual(gate.snapshot()['heldCount'],1)
    def test_server_hold_timeout_is_visible_and_bounded(self):
        from urllib.request import urlopen
        from urllib.error import HTTPError
        sys.path.insert(0,str(ROOT/'scripts'))
        from ionic_hold_server import IonicHoldServer
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);entry=root/'vendor/@ionic/core/dist/ionic/ionic.esm.js'
            entry.parent.mkdir(parents=True);entry.write_bytes(b'export {};')
            with IonicHoldServer(root,hold_timeout=.1) as gate:
                gate.arm()
                with self.assertRaises(HTTPError) as error:
                    urlopen(gate.url+'vendor/@ionic/core/dist/ionic/ionic.esm.js',timeout=3)
                self.assertEqual(error.exception.code,503)
                self.assertEqual(gate.snapshot()['stage'],'expired')
                self.assertEqual(gate.snapshot()['heldCount'],1)
    def test_slow_shell_uses_server_gate_not_browser_interception(self):
        import ast
        script=ast.parse((ROOT/'scripts/learn-neighborhood-acceptance.py').read_text())
        self.assertFalse(any(isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute)
                             and n.func.attr in ('route','unroute') for n in ast.walk(script)),
                         'Neither entry nor import graph may be intercepted by browser routing')
        workflow=(ROOT/'.github/workflows/validate.yml').read_text()
        self.assertEqual(workflow.count('--slow-shell-reload --slow-shell-site-dir _site'),2)
        self.assertIn('--viewport 320 390 --slow-shell-reload',workflow)
        self.assertIn('--viewport 390 500 --slow-shell-reload',workflow)

    def test_pending_entry_distinguished_from_pending_import_graph(self):
        sys.path.insert(0,str(ROOT/'scripts'))
        from startup_diagnostics import watch_ionic_delivery
        from types import SimpleNamespace
        class Page:
            def __init__(self): self.handlers={}
            def on(self,name,callback):self.handlers[name]=callback
        page=Page()
        delivery=watch_ionic_delivery(page)
        request=lambda name: SimpleNamespace(url='https://cdn.example/vendor/@ionic/core/dist/ionic/'+name+'?secret=hidden',resource_type='script',failure='net::ERR_FAILED')
        entry=request('ionic.esm.js');dep=request('p-1.js')
        page.handlers['request'](entry)
        self.assertFalse(delivery.completed(entry))
        self.assertFalse(delivery.completed_entry())
        page.handlers['response'](SimpleNamespace(request=entry,status=200))
        self.assertFalse(delivery.completed(entry),'headers alone do not prove delivery')
        page.handlers['requestfinished'](entry)
        self.assertTrue(delivery.completed(entry))
        self.assertTrue(delivery.completed_entry())
        page.handlers['request'](dep)
        proof=delivery.snapshot()
        self.assertEqual(proof['entry'][0]['stage'],'finished')
        self.assertEqual(proof['dependencies'][0]['stage'],'requested')
        page.handlers['requestfailed'](dep)
        self.assertEqual(delivery.snapshot()['dependencies'][0]['stage'],'failed')
        for i in range(80):page.handlers['request'](request(f'p-{i+2}.js'))
        proof=delivery.snapshot()
        self.assertEqual(len(proof['dependencies']),40)
        self.assertEqual(proof['entry'][0]['stage'],'finished','entry delivery evidence must survive import graph churn')
        self.assertNotIn('secret',json.dumps(proof))
        self.assertNotIn('hidden',json.dumps(proof))


class DesktopBootHoldEvidence(unittest.TestCase):
    def test_independent_real_worker_and_renderer_http_holds(self):
        from concurrent.futures import ThreadPoolExecutor
        from urllib.request import urlopen
        sys.path.insert(0,str(ROOT/'scripts'))
        from desktop_boot_hold_server import DesktopBootHoldServer, WORKER, RENDERER
        with tempfile.TemporaryDirectory() as directory, ThreadPoolExecutor(max_workers=3) as pool:
            root=Path(directory)
            for path,body in ((WORKER,b'worker bytes'),(RENDERER,b'renderer bytes'),('/index.html',b'page bytes')):
                f=root/path.lstrip('/');f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(body)
            with DesktopBootHoldServer(root,(WORKER,RENDERER),hold_timeout=3) as gate:
                def read(path):
                    with urlopen(gate.url+path.lstrip('/'),timeout=5) as response:
                        return response.status,response.read()
                worker=pool.submit(read,WORKER);renderer=pool.submit(read,RENDERER)
                self.assertTrue(gate.wait_held(WORKER,2),gate.snapshot())
                self.assertTrue(gate.wait_held(RENDERER,2),gate.snapshot())
                self.assertEqual(read('/index.html'),(200,b'page bytes'))
                self.assertFalse(worker.done());self.assertFalse(renderer.done())
                gate.release(RENDERER)
                self.assertEqual(renderer.result(2),(200,b'renderer bytes'))
                self.assertTrue(gate.wait_finished(RENDERER,2),gate.snapshot())
                self.assertFalse(worker.done(),'renderer must not release Worker')
                gate.release(WORKER)
                self.assertEqual(worker.result(2),(200,b'worker bytes'))
                self.assertTrue(gate.wait_finished(WORKER,2),gate.snapshot())
                self.assertEqual(read(WORKER),(200,b'worker bytes'))
                self.assertEqual(gate.snapshot(),{WORKER:{'stage':'finished','heldCount':1},RENDERER:{'stage':'finished','heldCount':1}})
                with self.assertRaises(RuntimeError):gate.release(WORKER)
    def test_expiry_is_bounded_and_not_success(self):
        from urllib.error import HTTPError
        from urllib.request import urlopen
        sys.path.insert(0,str(ROOT/'scripts'))
        from desktop_boot_hold_server import DesktopBootHoldServer, WORKER
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'python-worker.js').write_bytes(b'worker bytes')
            with DesktopBootHoldServer(root,(WORKER,),hold_timeout=.1) as gate:
                with self.assertRaises(HTTPError) as error:
                    urlopen(gate.url+'python-worker.js',timeout=3)
                self.assertEqual(error.exception.code,503)
                self.assertFalse(gate.wait_finished(WORKER,.1))
                self.assertEqual(gate.snapshot()[WORKER],{'stage':'expired','heldCount':1})


class MockStartupContract(unittest.TestCase):
    def test_shared_mock_start_accepts_existing_two_argument_call_and_instruments_failure(self):
        import ast
        module=ast.parse((ROOT/'scripts/mock-count-acceptance.py').read_text())
        helper=next(node for node in module.body if isinstance(node,ast.FunctionDef) and node.name=='start')
        watched=[]
        class Page:
            def goto(self, *args, **kwargs):
                raise RuntimeError('test-only startup failure')
        def watch(page):
            trace=['bootstrap trace']
            watched.append((page,trace))
            return trace
        scope={'watch_startup':watch,'startup_failure':lambda page,trace: str(trace)}
        exec(compile(ast.Module(body=[helper],type_ignores=[]),'<mock start>','exec'),scope)
        page=Page()
        with self.assertRaisesRegex(AssertionError,'bootstrap trace'):
            scope['start'](page,'https://example.test/')
        self.assertEqual(len(watched),1)
        with self.assertRaisesRegex(AssertionError,'provided trace'):
            scope['start'](page,'https://example.test/',['provided trace'])
        self.assertEqual(len(watched),1,'explicit diagnostics must not register duplicate watchers')

class OrdinaryAssemblePartition(unittest.TestCase):
    def test_exact_ordinary_cases_across_two_parts(self):
        import ast
        script=ast.parse((ROOT/'scripts/advanced-assemble-acceptance.py').read_text())
        board=next(n for n in script.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='BOARDS' for t in n.targets))
        cases=next((n for n in script.body if isinstance(n,ast.FunctionDef) and n.name=='ordinary_cases'),None)
        self.assertIsNotNone(cases,'split real ordinary boards into independent exact subsets')
        boards=ast.literal_eval(board.value)
        scope={'BOARDS':boards}
        exec(compile(ast.Module(body=[cases],type_ignores=[]),'<ordinary_cases>','exec'),scope)
        select=scope['ordinary_cases']
        before=[(name,None) for name in boards]+[('min-subarray-len',(390,500))]
        self.assertEqual(select(),before,'default manual run keeps full original route')
        first,second=select(1),select(2)
        self.assertEqual(len(set(first)&set(second)),0)
        self.assertCountEqual(first+second,before)
        self.assertGreaterEqual(len(second),len(boards)//4)
        self.assertLess(len(second),len(first))
        self.assertIn(('min-subarray-len',(390,500)),first)
        self.assertNotIn(('min-subarray-len',(390,500)),second)
        with self.assertRaises(ValueError):select(3)

    def test_ordinary_part_and_learn_move_keep_receipt_contract(self):
        source=(ROOT/'.github/workflows/validate.yml').read_text()
        self.assertEqual(source.count('--ordinary-part 1'),1)
        self.assertEqual(source.count('--ordinary-part 2'),1)
        self.assertRegex(source,r"(?s)name: Solve ordinary Code missions with advanced Assemble boards\s+if: \$\{\{ matrix\.shard == 'a' \}\}\s+run: [^\n]*--ordinary-part 1")
        self.assertRegex(source,r"(?s)name: Solve remaining ordinary Code missions with advanced Assemble boards\s+if: \$\{\{ matrix\.shard == 'd' \}\}\s+run: [^\n]*--ordinary-part 2")
        self.assertRegex(source,r"(?s)name: Choose regular or named City practice from Learn on short phones\s+if: \$\{\{ matrix\.shard == 'b' \}\}")
        self.assertEqual(source.count('--library --url'),1)

class WorkflowContract(unittest.TestCase):
    def test_full_aggregate_and_route_ownership(self):
        source=(ROOT/'.github/workflows/validate.yml').read_text()
        self.assertIn('  r14-browser-shards:',source)
        matrix,aggregate=source.split('  r14-browser-shards:',1)[1].split('  r14-player-acceptance:',1)
        self.assertIn('fail-fast: false',matrix)
        self.assertIn('shard: [a, b, c, d, e, f]',matrix)
        self.assertIn("needs.root-log.outputs.mode != 'docs'",matrix)
        self.assertIn('ref: ${{ inputs.runtime_sha || github.sha }}',matrix)
        candidates=matrix.split('      - name: Start local production server',1)[1]
        routes=candidates.split('      - name: Prepare browser shard evidence',1)[0].split('      - name: ')[1:]
        self.assertGreaterEqual(len(routes),50)
        names=set();owners=set()
        for route in routes:
            name=route.splitlines()[0]
            self.assertNotIn(name,names)
            names.add(name)
            self.assertIn('        run: ',route)
            condition=re.findall(r"        if: (.*)",route)
            self.assertEqual(len(condition),1,name)
            owner=re.search(r"matrix.shard == '([a-f])'",condition[0])
            self.assertIsNotNone(owner,name)
            owners.add(owner.group(1))
            expected_condition = "matrix.shard == '" + owner.group(1) + "'"
            if name in ('Exercise same-session browser reframing','Exercise all primary tab surfaces'):
                self.assertEqual(owner.group(1),'f')
                expected_condition = 'always() && ' + expected_condition
            self.assertEqual(condition[0],'${{ '+expected_condition+' }}',name)
            self.assertNotIn('continue-on-error:',route)
        self.assertEqual(owners,set(SHARDS))
        self.assertIn('needs: [root-log, r14-browser-shards]',aggregate)
        self.assertIn("needs.root-log.outputs.mode != 'docs'",aggregate)
        self.assertIn("always()",aggregate)
        self.assertIn("'R14 browser player acceptance'",aggregate)
        self.assertIn("'Build Log only (browser not run)'",aggregate)
        self.assertIn('if [ "$SHARD_RESULT" != success ]',aggregate)
        self.assertIn("SHARD_RESULT: ${{ needs.r14-browser-shards.result }}",aggregate)
        self.assertIn('ref: ${{ inputs.runtime_sha || github.sha }}',aggregate)
        self.assertIn('scripts/collect-browser-evidence.py',aggregate)
        self.assertIn('name: r14-clean-local-player-evidence',aggregate)
        self.assertIn('name: r14-live-reframe-evidence',aggregate)
        self.assertIn('if-no-files-found: error',aggregate)
        guard=aggregate.split('      - name: Require every browser shard to succeed',1)[1].split('      - uses:',1)[0].split('        run: |\n',1)[1]
        script='\n'.join(line[10:] for line in guard.splitlines())
        for result in ['success','failure','cancelled','skipped','']:
            p=subprocess.run(['bash','-e','-c',script],env={**os.environ,'SHARD_RESULT':result},capture_output=True,text=True)
            self.assertEqual(p.returncode==0,result=='success',result)
        self.assertNotIn('actions: read',aggregate,'same-run artifact download must not elevate Pages caller permissions')
        self.assertIn('overwrite: true',matrix,'retry must replace that shard artifact rather than fail on same-run name collision')
        self.assertIn('merge-multiple: false',aggregate,'receipts must be separated by shard')


class CityInputGate(unittest.TestCase):
    # Exercise the real shared wait_city orchestration at the browser boundary:
    # Phaser, visible descendant HUD and camera can all be ready before the
    # intentionally modal startup surface stops intercepting user input.
    def setUp(self):
        import ast
        source = ROOT/'scripts/r14-browser-acceptance.py'
        module = ast.parse(source.read_text())
        wait_city = next(n for n in module.body if isinstance(n, ast.FunctionDef) and n.name == 'wait_city')
        def switch(page):
            assert not page.overlay, 'City input readiness must wait for the actual startup overlay to release'
            page.switched = True
        def fail(message):
            raise AssertionError(message)
        scope = {'switch_city':switch, 'diagnostics':lambda page: {'ionicStartup':{'phase':'pending' if page.overlay else None}},
                 'fail':fail, 'PlaywrightTimeoutError':TimeoutError}
        exec(compile(ast.Module(body=[wait_city],type_ignores=[]),str(source),'exec'),scope)
        self.wait_city = scope['wait_city']

    class ReadyRenderer:
        def __init__(self, *, stuck=False):
            self.overlay=True
            self.stuck=stuck
            self.switched=False
            self.waits=[]
        def wait_for_function(self, expression, timeout):
            # Renderer / descendant visibility and camera already report ready.
            self.waits.append('renderer/scene')
        def locator(self, selector):
            assert selector=='#mobileStartup'
            return self
        def wait_for(self, *, state, timeout):
            assert state=='hidden' and timeout>0
            self.waits.append('startup hidden')
            if self.stuck:
                raise TimeoutError('controlled startup failure')
            self.overlay=False
        def evaluate(self, expression):
            assert not self.overlay
        def wait_for_timeout(self, duration):
            assert not self.overlay

    def test_renderer_ready_does_not_mean_input_ready(self):
        page=self.ReadyRenderer()
        self.wait_city(page)
        self.assertTrue(page.switched)
        self.assertEqual(page.waits[:2],['renderer/scene','startup hidden'])
        self.assertFalse(page.overlay)

    def test_stuck_overlay_is_a_gate_failure_not_a_tap_retry(self):
        page=self.ReadyRenderer(stuck=True)
        with self.assertRaisesRegex(AssertionError,'City startup overlay'):
            self.wait_city(page)
        self.assertTrue(page.overlay)
        self.assertFalse(page.switched)


class SavedComfortProbe(unittest.TestCase):
    def test_saved_preference_setup_runs_for_both_real_routes(self):
        import ast
        tree=ast.parse((ROOT/'scripts/code-to-city-probe.py').read_text())
        run=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='run')
        parents={child:node for node in ast.walk(run) for child in ast.iter_child_nodes(node)}
        setter=next(n for n in ast.walk(run) if isinstance(n,ast.Constant) and isinstance(n.value,str)
                    and "ui.setPref('reducedMotion',true)" in n.value)
        conditions=[]
        node=setter
        while node is not run:
            node=parents[node]
            if isinstance(node,ast.If):
                conditions.append(compile(ast.Expression(node.test),'<saved comfort route>','eval'))
        def active(placement,road,saved):
            values={'first_placement':placement,'road_planner':road,'saved_reduced_motion':saved}
            return all(eval(c,{},values) for c in conditions)
        for placement,road in [(True,False),(False,True)]:
            with self.subTest(placement=placement,road=road):
                self.assertTrue(active(placement,road,True),'saved Comfort must be actually set for each route')
                self.assertFalse(active(placement,road,False),'normal motion must not be changed')


if __name__=='__main__': unittest.main()
