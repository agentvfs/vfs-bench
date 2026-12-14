"""Pin the ComplexMCP rows and original graders; --check detects drift.

Run after datasets/complexmcp/download.py. Reference files are deliberately
untouched.
"""
import argparse
import hashlib
import json
import runpy
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
DATASET = DIRECTORY.parent
ROOT = DATASET.parents[1]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def row_digest(row):
    return digest(json.dumps(row, sort_keys=True, ensure_ascii=True).encode())


def expected():
    rows = json.loads((ROOT / 'state/complexmcp/tasks.json').read_text())
    slugs = runpy.run_path(str(DATASET / 'convert.py'))['TASKS']
    tasks = {}
    for slug, index in slugs.items():
        tasks[slug] = {
            'runtime': 'complexmcp-monty',
            'row': index,
            'row_sha256': row_digest(rows[index]),
            'apps': ['LightSystem', *rows[index]['apps']],
        }
    sources = {
        'benchmark/judge.py': 'judge.py',
        'software/utils/dist.py': 'dist.py',
        'LICENSE': 'LICENSE'
    }
    for upstream, vendor in sources.items():
        assert (ROOT / 'state/complexmcp/src' /
                upstream).read_bytes() == (DIRECTORY / 'reference' /
                                           vendor).read_bytes(), upstream
    return {
        'upstream_commit': '7c01f92e38be6e0c193d5c6c9a55baa92fb628cb',
        'review_sha256': digest((DIRECTORY / 'review.py').read_bytes()),
        'reference': {
            name: digest((DIRECTORY / 'reference' / name).read_bytes())
            for name in sources.values()
        },
        'tasks': tasks
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--check-port', action='store_true')
    args = parser.parse_args()
    target = DIRECTORY / 'manifest.json'
    if args.check_port:
        pinned = json.loads(target.read_bytes())
        for name, checksum in pinned['reference'].items():
            path = DIRECTORY / 'reference' / name
            assert digest(path.read_bytes()) == checksum, name
        assert digest(
            (DIRECTORY / 'review.py').read_bytes()) == pinned['review_sha256']
        print('Pinned ComplexMCP judge and review verified')
        raise SystemExit(0)
    data = json.dumps(expected(), indent=2) + '\n'
    if args.check:
        assert target.read_text() == data, 'ComplexMCP reference/row drift'
    else:
        target.write_text(data)
    print('47 ComplexMCP reference definitions verified')
