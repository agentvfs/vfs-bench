import asyncio
import hashlib
import json
from uuid import uuid4

from vfsbench import ComplexMCP
from vfsbench._mock_server import Registry
from vfsbench.suites.complexmcp import _inputs, grade_state

TASKS = ("gcd-to-hayden-parker", "inches-to-cm-to-self", "sha256-uid-moment")


async def light_talk(mock, tool, **args):
    reply = await mock.request("call",
                               service="light-talk",
                               tool=tool,
                               args=args)
    result = json.loads(reply)
    if result["status"] != "ok":
        raise RuntimeError(f"LightTalk {tool} failed: {result['output']}")
    return result["output"]


async def examples(mock, task_id):
    me = await light_talk(mock, "get_myuid")
    if task_id == "sha256-uid-moment":
        digest = hashlib.sha256(me.encode()).hexdigest()
        wrong = ("1" if digest[0] == "0" else "0") + digest[1:]
        return [
            ("UID hash", 1, dict(content=digest, img_urls=[])),
            ("One altered hex digit", 0, dict(content=wrong, img_urls=[])),
        ]
    hayden = await light_talk(mock, "get_uid_from_name", name="Hayden Parker")
    if task_id == "gcd-to-hayden-parker":
        return [
            ("Exact GCD", 1, dict(uid=hayden, content="2")),
            ("Wrong number containing 2", 0,
             dict(uid=hayden, content="answer: 42")),
            ("Correct GCD to self", 0, dict(uid=me, content="2")),
        ]
    if task_id == "inches-to-cm-to-self":
        return [
            ("Exact conversion", 1, dict(uid=me, content="42.672")),
            ("One altered digit", 0, dict(uid=me, content="41.672")),
            ("Correct conversion to Hayden", 0,
             dict(uid=hayden, content="42.672")),
        ]
    raise ValueError(f"No audit cases for {task_id}")


async def run_controls(mock, task_id, gold):
    initial = await mock.request("state")
    snapshot = await mock.request("snapshot")
    controls = []
    for description, expected, args in await examples(mock, task_id):
        # Restore the same seed before every independent action.
        await mock.request("load", snapshot=snapshot)
        if task_id == "sha256-uid-moment":
            await light_talk(mock, "ask_for_privilege")
            await light_talk(mock, "post_moment", **args)
        else:
            await light_talk(mock, "send_message", **args)
        final = await mock.request("state")
        result = grade_state(task_id, initial, final, gold)
        if result["reward"] != expected:
            raise ValueError(f"{task_id} {description}: {result}")
        controls.append(
            dict(description=description,
                 content=args["content"],
                 expected=expected,
                 upstream=result.pop("upstream_score"),
                 **result))
    return dict(id=task_id, controls=controls)


async def audit(task):
    manifest, _, _, corpus = _inputs(task, local_corpus=True)
    gold = json.loads(task.file("verifier/expected.json").read_bytes())
    registry = Registry()
    run_id = uuid4().hex
    await registry.create(run_id, {**manifest, "task": task.id}, corpus)
    try:
        async with registry.live(run_id) as run:
            return await run_controls(run.mock, task.id, gold)
    finally:
        await registry.stop(run_id)


async def main():
    suite = ComplexMCP(local_files_only=True)
    for task_id in TASKS:
        print(json.dumps(await audit(suite[task_id])))


if __name__ == "__main__":
    asyncio.run(main())
