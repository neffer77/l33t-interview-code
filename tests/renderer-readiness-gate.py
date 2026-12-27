#!/usr/bin/env python3
"""Exercise the readiness assertion against delayed publication at its DOM boundary.

The hosted startup route additionally uses a real browser and actual Phaser scene.
"""
import importlib.util
import json
from pathlib import Path
import subprocess
import unittest

from playwright.sync_api import TimeoutError

path = Path(__file__).resolve().parents[1] / 'scripts/mobile-startup-acceptance.py'
spec = importlib.util.spec_from_file_location('mobile_startup', path)
startup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(startup)


class PageBoundary:
    def __init__(self, *, delayed=False, fallback=None, modules=1, hosts=1, never=False):
        self.game = not (delayed or never)
        self.never = never
        self.fallback, self.modules, self.hosts = fallback, modules, hosts
        self.waited = False

    def evaluate(self, expression):
        state = json.dumps({'game': self.game, 'fallback': self.fallback,
                            'modules': self.modules, 'hosts': self.hosts})
        js = f"""const s={state};
          const Codeopolis={{phaserCity:s.game?{{game:{{}}}}:null,
            R1ProductionAudit:{{runtime:{{fallbackReason:s.fallback}}}}}};
          const window={{Codeopolis}};
          const document={{querySelectorAll(q){{return {{length:q.includes('ionic')?s.modules:s.hosts}}}}}};
          console.log(JSON.stringify(({expression})()));"""
        return json.loads(subprocess.check_output(['node', '-e', js], text=True))

    def locator(self, selector):
        assert selector == '#phaserCityHost'
        return self

    def count(self):
        return self.hosts

    def wait_for_function(self, expression, timeout):
        self.waited = True
        if self.evaluate(expression):
            return
        if not self.never:
            self.game = True
        if not self.evaluate(expression):
            raise TimeoutError('controlled timeout')


class Gate(unittest.TestCase):
    def test_delayed_game(self):
        page = PageBoundary(delayed=True)
        startup.assert_transient_renderer_ready(page, timeout=1000)
        self.assertTrue(page.waited)
        self.assertTrue(page.game)

    def test_strict_invariants(self):
        for kwargs in ({'fallback': 'broken renderer'}, {'modules': 2},
                       {'hosts': 2}, {'never': True}):
            with self.subTest(kwargs=kwargs), self.assertRaises(AssertionError):
                startup.assert_transient_renderer_ready(PageBoundary(**kwargs), timeout=100)
        # Full ready game, exactly one host and module, no fallback.
        startup.assert_transient_renderer_ready(PageBoundary(), timeout=100)


if __name__ == '__main__':
    unittest.main()
