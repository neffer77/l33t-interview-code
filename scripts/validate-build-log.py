"""Report docs mode only for a proven root log modification; otherwise run gameplay."""
from datetime import datetime
import os
from pathlib import Path
import re
import subprocess
import sys

LOG = 'BUILD_LOG.md'
SHA = re.compile(r'[0-9a-f]{40}')
DATE = r'[A-Z][a-z]+ [0-9]{1,2}, [0-9]{4}'
DAY = re.compile(rf'## ({DATE}) · (\d+) shipped · (\d+) weighted')
ROW = re.compile(rf'\| ({DATE}) \| (\d+) \| (\d+) \| (\S.*) \|')
ENTRY = re.compile(r'### ([SML]) · (.+) · PRs? (#\d+(?:(?:, | and )#\d+)*)')
WEIGHTS = dict(S=1, M=2, L=3)


def git(*args: str) -> bytes:
    return subprocess.check_output(['git', *args], stderr=subprocess.DEVNULL, timeout=25)


def docs_blob(event: str, full: str, base: str, head: str, merge: str) -> str | None:
    if event != 'pull_request' or full != 'false':
        return None
    if not all(SHA.fullmatch(value) for value in (base, head, merge)):
        return None
    if len({base, head, merge}) != 3:
        return None
    try:
        if git('rev-parse', 'HEAD').strip().decode('ascii') != merge:
            return None
        if git('rev-list', '--parents', '-n', '1', merge).split() != [s.encode() for s in (merge, base, head)]:
            return None
        # A stale head, an altered candidate tree, or a truncated ancestry never gets the fast path.
        if git('show', '-s', '--format=%T', head) != git('show', '-s', '--format=%T', merge):
            return None
        git('merge-base', '--is-ancestor', base, head)
        raw = git('diff-tree', '-r', '--raw', '--no-commit-id', '-z', '--no-renames',
                  '--no-abbrev', '--no-ext-diff', '--no-textconv', '--ignore-submodules=none',
                  base, merge, '--')
        try:
            metadata, path, end = raw.split(b'\0')
            old_mode, new_mode, old_blob, new_blob, status = metadata.split(b' ')
        except ValueError:
            return None
        if (old_mode, new_mode, status, path, end) != (b':100644', b'100644', b'M', LOG.encode(), b''):
            return None
        old, new = old_blob.decode('ascii'), new_blob.decode('ascii')
        if not SHA.fullmatch(old) or not SHA.fullmatch(new) or old == new:
            return None
        return new
    except (OSError, UnicodeError, subprocess.SubprocessError):
        return None


def day_key(label: str):
    day = datetime.strptime(label, '%B %d, %Y').date()
    if label != f'{day:%B} {day.day}, {day.year:04d}':
        raise ValueError(f'invalid canonical date {label}')
    return day


def check_log(text: str) -> tuple[int, int]:
    lines = text.splitlines()
    if not lines or lines[0] != '# Codeopolis Build Log' or '\0' in text:
        raise ValueError('expected the Codeopolis Build Log title and plain Markdown')
    if lines.count('## Feature tally') != 1 or lines.count('## Shared directions and nudges') != 1:
        raise ValueError('expected one feature tally and one shared directions section')
    tally_at = lines.index('## Feature tally')
    shared_at = lines.index('## Shared directions and nudges')
    starts = [i for i, line in enumerate(lines) if line.startswith('## ') and tally_at < i < shared_at]
    if not starts:
        raise ValueError('no daily release sections found')
    table = {}
    header = '| Day (Pacific) | Verified shipped features | Weighted | Notes |'
    table_lines = [line for line in lines[tally_at + 1:starts[0]] if line.startswith('|')]
    if len(table_lines) < 3 or table_lines[:2] != [header, '| --- | ---: | ---: | --- |']:
        raise ValueError('feature tally table heading is missing or malformed')
    for line in table_lines[2:]:
        m = ROW.fullmatch(line)
        if not m:
            raise ValueError('malformed feature tally row')
        key = day_key(m[1])
        if key in table:
            raise ValueError('duplicate day in tally')
        table[key] = (int(m[2]), int(m[3]))
    sections, seen_prs = {}, set()
    for i, end in zip(starts, [*starts[1:], shared_at]):
        m = DAY.fullmatch(lines[i])
        if not m:
            raise ValueError(f'malformed daily heading: {lines[i]}')
        key = day_key(m[1])
        if key in sections:
            raise ValueError('daily heading occurs twice')
        entries = [pos for pos in range(i + 1, end) if lines[pos].startswith('### ')]
        features = points = 0
        for pos, next_pos in zip(entries, [*entries[1:], end]):
            heading = lines[pos]
            if heading.startswith('### Upkeep · ') or heading == '### Baseline reference, not included in today\'s tally':
                continue
            scored = ENTRY.fullmatch(heading)
            if not scored:
                raise ValueError(f'malformed scored entry: {heading}')
            prs = re.findall(r'#\d+', scored[3])
            for pr in prs:
                if pr in seen_prs:
                    raise ValueError(f'duplicate release PR {pr}')
                seen_prs.add(pr)
            body = '\n'.join(lines[pos + 1:next_pos])
            for field in ('Before', 'After'):
                if not re.search(rf'^\*\*{field}:\*\* \S', body, re.M):
                    raise ValueError(f'missing {field} for {heading}')
            if not re.search(r'https://github\.com/neffer77/l33t-interview-code/actions/runs/\d+', body):
                raise ValueError(f'missing exact hosted evidence link for {heading}')
            features += 1
            points += WEIGHTS[scored[1]]
        sections[key] = (features, points)
        if (features, points) != (int(m[2]), int(m[3])):
            raise ValueError(f'daily tally mismatch for {m[1]}: entries give {features} shipped / {points} weighted')
    if table != sections or list(table) != list(sections) or list(sections) != sorted(sections, reverse=True):
        raise ValueError('summary tally must match the dated sections, newest first')
    return len(sections), sum(points for _, points in sections.values())


def main() -> int:
    get = os.environ.get
    blob = docs_blob(get('GITHUB_EVENT_NAME', ''), get('FORCE_FULL', 'true'),
                     get('EXPECTED_BASE', ''), get('EXPECTED_HEAD', ''), get('GITHUB_SHA', ''))
    with Path(os.environ['GITHUB_OUTPUT']).open('a', encoding='utf-8') as outputs:
        outputs.write(f'mode={"docs" if blob else "full"}\n')
    if blob is None:
        print('Full validation: exact root-only Build Log eligibility was not proven.')
        return 0
    try:
        text = git('cat-file', 'blob', blob).decode('utf-8', errors='strict')
        days, points = check_log(text)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(f'Build Log check failed: {error}', file=sys.stderr)
        return 1
    print(f'Exact root-only Build Log: {days} days, {points} weighted points. Gameplay browser checks not run.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
