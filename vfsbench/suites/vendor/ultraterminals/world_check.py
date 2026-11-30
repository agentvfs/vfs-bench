"""Replay submitted mutations from the private verifier's initial state."""
from types import ModuleType
import json


def check(spec, outputs, tests):
    replay = ModuleType('workflow_replay')
    exec(compile((tests/'replay.py').read_bytes(), 'replay.py', 'exec'), replay.__dict__)
    world = json.loads((tests/'world.json').read_text())
    target = json.loads((tests/'target.json').read_text())
    # Only fields whose starting and expected values differ may be changed. Attempts
    # to temporarily alter a protected field fail even when a later write restores it.
    allowed = {
        (app,key): {field for field,value in doc.items()
                    if field not in world[app].get(key,{}) or not replay.same(world[app][key][field],value)}
        for app,records in target.items() for key,doc in records.items()
    }
    actions = replay.load_actions(outputs/'actions.jsonl')
    for event in actions:
        replay.apply(world,event)
        touched = set(event['fields'])
        if not touched <= allowed.get((event['app'],event['id']),set()):
            return False,'protected field or record write'
    if not replay.same(world,target):
        return False,'required business outcomes incomplete'
    return True,''
