"""Workflow routing tests with real temporary Git objects; no network."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'scripts' / 'validate-build-log.py'
ORIGINAL = (ROOT / 'BUILD_LOG.md').read_text(encoding='utf-8')
MARK = '\nExtra collaboration context.\n'


class TestValidation(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.repo = Path(self.tmp.name)
        self.git('init', '-q')
        self.git('config', 'user.email', 'ci@example.invalid')
        self.git('config', 'user.name', 'CI fixture')
        self.write('BUILD_LOG.md', ORIGINAL)
        self.write('src/game.js', 'const a = 1;\n')
        self.git('add', '.')
        self.git('commit', '-qm', 'base')
        self.base = self.git('rev-parse', 'HEAD')

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.repo, text=True).strip()

    def write(self, path, text):
        target = self.repo / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding='utf-8')

    def synthetic(self, *, reverse=False, tree_override=None):
        self.git('add', '-A')
        tree = self.git('write-tree')
        head = self.git('commit-tree', tree, '-p', self.base, '-m', 'PR head')
        self.git('update-ref', 'refs/heads/fixture-head', head)
        parents = [head, self.base] if reverse else [self.base, head]
        merge = self.git('commit-tree', tree_override or tree, '-p', parents[0], '-p', parents[1], '-m', 'synthetic merge')
        self.git('checkout', '-q', '--detach', merge)
        return head, merge

    def run_route(self, head, merge, *, base=None, full=False, event='pull_request'):
        out = self.repo / '.git' / 'gate-output'
        out.unlink(missing_ok=True)
        proc = subprocess.run(
            ['python3', str(SCRIPT)], cwd=self.repo,
            env={**os.environ, 'EXPECTED_BASE': self.base if base is None else base,
                 'EXPECTED_HEAD': head, 'GITHUB_SHA': merge,
                 'GITHUB_EVENT_NAME': event, 'FORCE_FULL': str(full).lower(),
                 'GITHUB_OUTPUT': str(out)},
            text=True, capture_output=True, check=False)
        self.assertTrue(out.exists(), proc.stderr + proc.stdout)
        return proc, out.read_text().strip()

    def expect_full(self, head, merge, **kwargs):
        proc, route = self.run_route(head, merge, **kwargs)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertEqual(route, 'mode=full', proc.stdout + proc.stderr)

    def test_exact_regular_root_change_is_fast(self):
        self.write('BUILD_LOG.md', ORIGINAL + MARK)
        proc, route = self.run_route(*self.synthetic())
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertEqual(route, 'mode=docs')
        self.assertIn('weighted', proc.stdout)

    def test_release_tally_mismatch_fails_docs_gate(self):
        line = next(x for x in ORIGINAL.splitlines() if x.startswith('| December'))
        import re
        altered = re.sub(r'\| (\d+) \| (\d+) \|', r'| \1 | 999 |', line, count=1)
        self.write('BUILD_LOG.md', ORIGINAL.replace(line, altered, 1))
        proc, route = self.run_route(*self.synthetic())
        self.assertNotEqual(proc.returncode, 0)
        self.assertEqual(route, 'mode=docs')
        self.assertIn('tally', proc.stderr)

    def test_duplicate_release_fails_docs_gate(self):
        import re
        prs = re.findall(r'^### [SML] .+ · PR #(\d+)$', ORIGINAL, flags=re.M)
        first, second = prs[:2]
        text = re.sub(r'(^### [SML] .+ · PR #)' + second + '$', r'\g<1>' + first, ORIGINAL, count=1, flags=re.M)
        self.write('BUILD_LOG.md', text)
        proc, route = self.run_route(*self.synthetic())
        self.assertNotEqual(proc.returncode, 0)
        self.assertEqual(route, 'mode=docs')
        self.assertIn('duplicate release PR', proc.stderr)

    def test_runtime_only_always_full(self):
        self.write('src/game.js', 'const a = 2;\n')
        self.expect_full(*self.synthetic())

    def test_mixed_docs_with_runtime_workflow_asset_test_and_lookalike(self):
        for name in ('src/game.js', '.github/workflows/validate.yml', 'assets/city.json', 'tests/game.mjs', 'docs/BUILD_LOG.md', 'build_log.md', 'BUILD_LOG.md\nlooks-innocent'):
            with self.subTest(name=name):
                self.git('checkout', '-q', '--detach', self.base)
                self.git('clean', '-fdq')
                self.write('BUILD_LOG.md', ORIGINAL + MARK)
                self.write(name, 'other change\n')
                self.expect_full(*self.synthetic())

    def test_permission_change_always_full(self):
        self.write('BUILD_LOG.md', ORIGINAL + MARK)
        (self.repo / 'BUILD_LOG.md').chmod(0o755)
        self.expect_full(*self.synthetic())

    def test_symlink_and_rename_are_not_regular_updates(self):
        file = self.repo / 'BUILD_LOG.md'
        file.unlink()
        file.symlink_to('src/game.js')
        self.expect_full(*self.synthetic())
        self.git('checkout', '-q', '--detach', self.base)
        (self.repo / 'BUILD_LOG.md').rename(self.repo / 'renamed.md')
        self.expect_full(*self.synthetic())

    def test_absent_empty_wrong_and_reversed_compare_are_full(self):
        self.write('BUILD_LOG.md', ORIGINAL + MARK)
        head, merge = self.synthetic(reverse=True)
        self.expect_full(head, merge)
        self.expect_full(head, merge, base='')
        self.expect_full(head, merge, base='f' * 40)
        self.expect_full(head, merge, base=head)
        self.expect_full(head, merge, base='--all')
        self.expect_full(head, 'f' * 40)
        self.git('checkout', '-q', '--detach', self.base)
        self.expect_full(*self.synthetic())

    def test_mixed_head_cannot_be_hidden_by_merge_tree(self):
        self.write('BUILD_LOG.md', ORIGINAL + MARK)
        self.git('add', 'BUILD_LOG.md')
        docs_tree = self.git('write-tree')
        self.write('src/game.js', 'const a = 2;\n')
        self.expect_full(*self.synthetic(tree_override=docs_tree))

    def test_pages_manual_and_reusable_calls_always_full(self):
        self.write('BUILD_LOG.md', ORIGINAL + MARK)
        head, merge = self.synthetic()
        for event in ('push', 'workflow_dispatch', 'workflow_call', 'pull_request_target'):
            self.expect_full(head, merge, event=event)
        self.expect_full(head, merge, full=True)


if __name__ == '__main__':
    unittest.main()

# Probe only: this real test-file change must require the browser gate.
