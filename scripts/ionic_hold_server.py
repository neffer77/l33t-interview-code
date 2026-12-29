"""Test-only direct HTTP one-shot hold of the real staged Ionic entry.

No Playwright routing or substituted asset response. A separate loopback
server owns the delay at the HTTP request boundary; all other requests use
the ordinary static file handler and can complete concurrently.
"""
from collections import deque
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Lock, Thread
from urllib.parse import urlsplit

ENTRY = '/vendor/@ionic/core/dist/ionic/ionic.esm.js'


class StaticGateHTTPServer(ThreadingHTTPServer):
    request_queue_size = 64
    daemon_threads = True


class IonicHoldServer:
    def __init__(self, directory, hold_timeout=25):
        self.directory = Path(directory).resolve()
        if not (self.directory / ENTRY.lstrip('/')).is_file():
            raise FileNotFoundError(f'Missing staged locked Ionic entry: {ENTRY}')
        if hold_timeout <= 0:
            raise ValueError('hold timeout must be positive')
        self.hold_timeout = hold_timeout
        self._lock = Lock()
        self._held = Event()
        self._release = Event()
        self._finished = Event()
        self._stage = 'idle'
        self._count = 0
        self._requests = deque(maxlen=80)
        gate = self

        class Handler(SimpleHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def end_headers(self):
                # The cold fixture must load real bytes, as when a browser
                # cache is disabled; no route hooks alter the import graph.
                self.send_header('Cache-Control', 'no-store')
                super().end_headers()

            def send_response(self, code, message=None):
                self.status = code
                super().send_response(code, message)

            def do_GET(self):
                path = urlsplit(self.path).path
                ionic = '/dist/ionic/' in path
                held = gate._claim(path)
                self.status = None
                if ionic:
                    gate._record(path, 'received')
                try:
                    if held and not gate._release.wait(gate.hold_timeout):
                        gate._transition('expired')
                        self.send_error(503, 'Test Ionic entry hold expired')
                        return
                    if held:
                        gate._transition('released')
                    super().do_GET()
                    self.wfile.flush()
                    if held:
                        if self.status == 200:
                            gate._transition('finished')
                            gate._finished.set()
                        else:
                            gate._transition('failed')
                except (BrokenPipeError, ConnectionResetError):
                    if held:
                        gate._transition('disconnected')
                    raise
                finally:
                    if ionic:
                        gate._record(path, 'sent', self.status)

        self._server = StaticGateHTTPServer(('127.0.0.1', 0),
                                            partial(Handler, directory=str(self.directory)))
        self.url = f'http://127.0.0.1:{self._server.server_address[1]}/'
        self._thread = Thread(target=self._server.serve_forever,
                              name='ionic-hold-loopback', daemon=True)

    def __enter__(self):
        self._thread.start()
        return self

    def __exit__(self, *_):
        self._release.set()
        self._server.shutdown()
        self._server.server_close()
        self._thread.join(timeout=3)

    def arm(self):
        with self._lock:
            if self._stage != 'idle':
                raise RuntimeError('Ionic test gate can only be armed once')
            self._requests.clear()
            self._stage = 'armed'

    def _claim(self, path):
        with self._lock:
            if path != ENTRY or self._stage != 'armed':
                return False
            self._stage = 'held'
            self._count += 1
            self._held.set()
            return True

    def _transition(self, stage):
        with self._lock:
            self._stage = stage

    def _record(self, path, stage, status=None):
        with self._lock:
            self._requests.append({'path': path, 'stage': stage, 'status': status})

    def wait_held(self, timeout):
        return self._held.wait(timeout)

    def release(self):
        with self._lock:
            if self._stage != 'held':
                raise RuntimeError(f'Cannot release Ionic gate in stage {self._stage}')
            self._release.set()

    def wait_finished(self, timeout):
        return self._finished.wait(timeout)

    def snapshot(self):
        with self._lock:
            return {'stage': self._stage, 'heldCount': self._count,
                    'requests': list(self._requests)}
