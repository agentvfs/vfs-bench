"""Offline business-app client. Print usage with --help."""
import argparse
import copy
import fcntl
import json
import os
from pathlib import Path


def same(left, right):
    return json.dumps(left, sort_keys=True, allow_nan=False) == json.dumps(right, sort_keys=True, allow_nan=False)


def apply(world, action):
    if not isinstance(action, dict) or action.keys() != {'op', 'app', 'id', 'fields'}:
        raise ValueError('expected op, app, id, fields')
    op, app, key, fields = (action[k] for k in ('op', 'app', 'id', 'fields'))
    if app not in world or not isinstance(key, str) or not key or not isinstance(fields, dict) or not fields:
        raise ValueError('unknown app, invalid id or empty fields')
    collection = world[app]
    if op == 'update' and key in collection:
        collection[key].update(copy.deepcopy(fields))
    elif op == 'create' and key not in collection:
        collection[key] = copy.deepcopy(fields)
    else:
        raise ValueError(f'invalid {op} for {app}/{key}')


def load_actions(path):
    if path.is_symlink() or (path.is_file() and path.stat().st_size > 2_000_000):
        raise ValueError('invalid action log')
    if not path.exists():
        return []
    return [json.loads(s) for s in path.read_text().splitlines() if s.strip()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('op', choices=('apps','list','get','update','create'))
    parser.add_argument('app', nargs='?')
    parser.add_argument('id', nargs='?')
    parser.add_argument('fields', nargs='?', type=json.loads)
    args = parser.parse_args()
    world = json.loads(Path(__file__).with_name('world.json').read_text())
    out = Path(os.environ.get('WORKFLOW_OUTPUT_DIR', '/workspace/outputs'))
    out.mkdir(parents=True, exist_ok=True)
    log = out/'actions.jsonl'
    with (out/'.actions.lock').open('a') as lock:
        fcntl.flock(lock.fileno(), fcntl.LOCK_EX)
        for event in load_actions(log):
            apply(world,event)
        if args.op=='apps':
            value=sorted(world)
        elif args.op=='list':
            value=world[args.app]
        elif args.op=='get':
            value=world[args.app][args.id]
        else:
            event={'op':args.op, 'app':args.app, 'id':args.id, 'fields':args.fields}
            apply(world,event)
            with log.open('a') as handle:
                handle.write(json.dumps(event,allow_nan=False)+'\n')
            value=world[args.app][args.id]
    print(json.dumps(value,sort_keys=True,allow_nan=False))


if __name__=='__main__':
    main()
