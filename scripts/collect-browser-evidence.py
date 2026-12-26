#!/usr/bin/env python3
"""Verify exact revision receipts and assemble the six browser shard artifacts."""
import argparse
import json
from pathlib import Path
import re
import shutil
import sys

SHARDS = tuple('abcdef')
REFRAME_SHARD = 'f'

def collect(download: Path, output: Path, sha: str, tree: str) -> None:
    if not all(re.fullmatch(r'[0-9a-f]{40}', value) for value in (sha,tree)):
        raise ValueError('Expected a full Git commit and tree ID')
    names = {f'r14-shard-{s}' for s in SHARDS}
    actual = {p.name for p in download.iterdir() if p.is_dir()}
    if actual != names:
        raise ValueError(f'Incorrect shard directories: missing {sorted(names-actual)}, extra {sorted(actual-names)}')
    # Validate everything before publishing any combined evidence.
    for shard in SHARDS:
        root = download / f'r14-shard-{shard}'
        try:
            data = json.loads((root/'receipt.json').read_text())
        except (ValueError, OSError) as error:
            raise ValueError(f'{shard}: missing or invalid receipt') from error
        if data != {'shard':shard,'sha':sha,'tree':tree}:
            raise ValueError(f'{shard}: receipt mismatch')
        if not any(p.is_file() and p.stat().st_size for p in (root/'local').rglob('*')):
            raise ValueError(f'{shard}: empty local evidence')
        reframe=root/'reframe'
        if shard==REFRAME_SHARD:
            if not any(p.is_file() and p.stat().st_size for p in reframe.rglob('*')):
                raise ValueError(f'{shard}: empty reframe evidence')
        elif reframe.exists():
            raise ValueError(f'{shard}: unexpected reframe evidence')
    if (output/'r14-clean-local').exists() or (output/'r14-live-reframe').exists():
        raise ValueError('Refusing to mix new evidence with an existing aggregate')
    for shard in SHARDS:
        root=download/f'r14-shard-{shard}'
        dest=output/'r14-clean-local'/shard
        shutil.copytree(root/'local',dest)
        shutil.copy2(root/'receipt.json',dest/'receipt.json')
    shutil.copytree(download/f'r14-shard-{REFRAME_SHARD}'/'reframe',output/'r14-live-reframe')
    print(f'All six browser shards verified for commit {sha} tree {tree}; local and reframe evidence complete.')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download',required=True,type=Path)
    parser.add_argument('--output',required=True,type=Path)
    parser.add_argument('--sha',required=True)
    parser.add_argument('--tree',required=True)
    args=parser.parse_args()
    try:
        collect(args.download,args.output,args.sha,args.tree)
    except (ValueError,OSError) as error:
        print(error,file=sys.stderr)
        return 1
    return 0

if __name__=='__main__':
    sys.exit(main())
