"""Independent, one-shot HTTP holds for actual staged desktop boot assets.

No Playwright interception, synthetic response, or application state changes.
Each asset has its own release event; unrelated static requests continue.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler
from pathlib import Path
from threading import Event, Lock, Thread
from urllib.parse import urlsplit

from ionic_hold_server import StaticGateHTTPServer

WORKER = '/python-worker.js'
RENDERER = '/vendor/phaser/dist/phaser.min.js'


class DesktopBootHoldServer:
    def __init__(self, directory, paths, hold_timeout=60):
        root=Path(directory).resolve()
        if not paths or len(paths)!=len(set(paths)) or hold_timeout<=0:
            raise ValueError('expected distinct assets and positive timeout')
        for path in paths:
            if path not in (WORKER, RENDERER) or not (root/path.lstrip('/')).is_file():
                raise FileNotFoundError(f'Missing staged boot asset: {path}')
        self._lock=Lock()
        self._gates={p:{'stage':'armed','heldCount':0,'held':Event(),'release':Event(),'finished':Event()} for p in paths}
        server=self

        class Handler(SimpleHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def end_headers(self):
                self.send_header('Cache-Control','no-store')
                super().end_headers()

            def send_response(self, code, message=None):
                self.status=code
                super().send_response(code,message)

            def do_GET(self):
                path=urlsplit(self.path).path
                with server._lock:
                    gate=server._gates.get(path)
                    hold=gate is not None and gate['stage']=='armed'
                    if hold:
                        gate['stage']='held';gate['heldCount']+=1;gate['held'].set()
                self.status=None
                try:
                    if hold and not gate['release'].wait(hold_timeout):
                        with server._lock:gate['stage']='expired'
                        self.send_error(503,'Test desktop boot asset hold expired')
                        return
                    super().do_GET()
                    self.wfile.flush()
                    if hold:
                        with server._lock:
                            gate['stage']='finished' if self.status==200 else 'failed'
                            if self.status==200:gate['finished'].set()
                except (BrokenPipeError,ConnectionResetError):
                    if hold:
                        with server._lock:gate['stage']='disconnected'
                    raise

        self._server=StaticGateHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
        self.url=f'http://127.0.0.1:{self._server.server_address[1]}/'
        self._thread=Thread(target=self._server.serve_forever,name='desktop-boot-hold-loopback',daemon=True)

    def __enter__(self):
        self._thread.start()
        return self

    def __exit__(self,*_):
        for gate in self._gates.values():gate['release'].set()
        self._server.shutdown()
        self._server.server_close()
        self._thread.join(timeout=3)

    def wait_held(self,path,timeout):
        return self._gates[path]['held'].wait(timeout)

    def wait_finished(self,path,timeout):
        return self._gates[path]['finished'].wait(timeout)

    def release(self,path):
        with self._lock:
            gate=self._gates[path]
            if gate['stage']!='held':
                raise RuntimeError(f'Cannot release {path}: {gate["stage"]}')
            gate['stage']='released'
            gate['release'].set()

    def snapshot(self):
        with self._lock:
            return {p:{k:g[k] for k in ('stage','heldCount')} for p,g in self._gates.items()}
