import base64
import hashlib
import json
import random
import sys
import uuid
from contextlib import contextmanager, redirect_stdout
from datetime import datetime
from functools import cache
from pathlib import Path

import time_machine

HERE = Path(__file__).resolve().parent
REVISION = "fb615e8bbc888babc155908e20d8d0279b8521c8"
sys.path[:0] = [str(HERE / "reference"), str(HERE)]

from automationbench import WorldState, rubric  # noqa: E402
from automationbench.schema.clock import as_utc, scenario_clock  # noqa: E402
from automationbench.tools.api import API_TOOLS, search  # noqa: E402
from automationbench.tools.api.impl import google_sheets  # noqa: E402
from review import record_reads, review  # noqa: E402

TOOLS = {tool.__name__: tool for tool in API_TOOLS}
SERVICES = sorted(WorldState.model_fields.keys() - {"meta"},
                  key=len,
                  reverse=True)

DEFAULT_EPOCH = "2026-04-01T09:00:00Z"


def seeded_uuid():
    return uuid.UUID(int=random.getrandbits(128), version=4)


# Cover both 'import uuid' and 'from uuid import uuid4' in vendor models.
UUID_MODULES = [uuid] + [
    module for name, module in tuple(sys.modules.items()) if name.startswith(
        "automationbench.") and getattr(module, "uuid4", None) is uuid.uuid4
]


@contextmanager
def scenario(task, epoch, calls):
    # The converter and worker are isolated, single-threaded processes. Some
    # schema factories still consult datetime.now and uuid4 directly.
    now = as_utc(datetime.fromisoformat(epoch))
    generator = random.getstate()
    uuid4 = uuid.uuid4
    try:
        random.seed(f"{task}:{calls}")
        for module in UUID_MODULES:
            module.uuid4 = seeded_uuid
        with time_machine.travel(now, tick=False), scenario_clock(now):
            yield
    finally:
        random.setstate(generator)
        for module in UUID_MODULES:
            module.uuid4 = uuid4


def normalize(value):
    if isinstance(value, dict):
        return {k: normalize(v) for k, v in value.items() if v is not None}
    if isinstance(value, list):
        return [normalize(v) for v in value if v is not None]
    return value


def allowed_services(info):
    # Match runner.compute_allowed_services, including unseeded destinations.
    allowed = set(info["initial_state"]).intersection(SERVICES)
    names = [a["type"] for a in info["assertions"]] + info["zapier_tools"]
    for name in names:
        for service in SERVICES:
            if name == service or name.startswith(service + "_"):
                allowed.add(service)
                break
    return sorted(allowed)


def snapshot(world, meta):
    services = {"meta", *world.meta.allowed_services}
    # Pydantic excludes read history, the original mailbox address and write
    # attempts from model_dump. Carry them privately between worker requests.
    evidence = {}
    for name in sorted(services):
        app = getattr(world, name)
        fields = dict(app.__pydantic_private__ or {})
        for key in ("_updated_row_keys", "_offline_jobs"):
            if hasattr(app, key):
                fields[key] = getattr(app, key)
        if fields:
            evidence[name] = fields
    data = world.model_dump_json(include=services,
                                 by_alias=True,
                                 round_trip=True)
    metadata = json.dumps({
        **meta, "evidence": evidence
    },
                          default=sorted,
                          separators=(",", ":"),
                          ensure_ascii=False)
    return {
        "doc": [{
            "name": "world",
            "doc": data
        }, {
            "name": "meta",
            "doc": metadata
        }]
    }


def restore(state):
    docs = {row["name"]: row["doc"] for row in state["doc"]}
    if len(state["doc"]) != 2 or docs.keys() != {"world", "meta"}:
        raise ValueError("Expected one world and one metadata document")
    meta = json.loads(docs["meta"])
    data = json.loads(docs["world"])
    if data.keys() != {"meta", *data["meta"]["allowed_services"]}:
        raise ValueError("Incomplete AutomationBench world")
    world = WorldState.model_validate(data)
    if as_utc(world.meta.current_time) != as_utc(
            datetime.fromisoformat(meta["epoch"])):
        raise ValueError("Inconsistent AutomationBench clock")
    evidence = meta.pop("evidence")
    for name in data:
        app = getattr(world, name)
        fields = evidence.get(name, {})
        private = app.__private_attributes__
        if not private.keys() <= fields.keys():
            raise ValueError(f"Incomplete {name} runtime evidence")
        for key, value in fields.items():
            if key in ("_read", "_opened"):
                value = [tuple(row) for row in value]
            elif key in ("_protected_row_keys",
                         "_protected_row_write_attempts"):
                value = {tuple(row) for row in value}
            elif key == "_updated_row_keys":
                value = set(value)
            elif key != "_offline_jobs" and key not in private:
                raise ValueError("Unknown runtime evidence")
            setattr(app, key, value)
    return world, meta


def make_fixture(info):
    info = normalize(info)
    initial = info["initial_state"]
    epoch = initial.setdefault("meta", {}).setdefault("current_time",
                                                      DEFAULT_EPOCH)
    with scenario(info["task_name"], epoch, 0):
        world = WorldState(**initial)
    google_sheets.initialize_protected_rows(world, info["assertions"])
    world.meta.allowed_services = allowed_services(info)
    now = as_utc(world.meta.current_time).isoformat().replace("+00:00", "Z")
    return snapshot(world, dict(task=info["task_name"], epoch=now, calls=0))


@cache
def manifest():
    return json.loads((HERE / "manifest.json").read_bytes())


def grade(world, meta, task, source):
    data = base64.b64decode(source, validate=True)
    pin = manifest()["tasks"][task]["files"]["task.json"]
    if hashlib.sha256(data).hexdigest() != pin:
        raise ValueError("AutomationBench task differs from grader pin")
    info = normalize(json.loads(data))
    if meta["task"] != info[
            "task_name"] or world.meta.allowed_services != allowed_services(
                info):
        raise ValueError("AutomationBench world does not match task")
    initial = info["initial_state"]
    epoch = initial.setdefault("meta", {}).setdefault("current_time",
                                                      DEFAULT_EPOCH)
    if as_utc(datetime.fromisoformat(epoch)) != as_utc(
            world.meta.current_time):
        raise ValueError("AutomationBench clock does not match task")
    state = dict(info=info, initial_state=initial, world=world)
    credit = rubric.partial_credit(state)
    results = state["_assertion_results"]
    audited, flags = review(world, info, meta, results) if credit else (0.0,
                                                                        [])
    return dict(
        partial_credit=audited,
        task_completed_correctly=float(audited == 1),
        assertions=results,
        rubric="audited",
        upstream=dict(
            partial_credit=credit,
            task_completed_correctly=rubric.task_completed_correctly(state)),
        review_flags=flags)


def request(op, snapshot, **kwargs):
    world, meta = restore(snapshot)
    with scenario(meta["task"], meta["epoch"],
                  0 if op == "grade" else meta["calls"] + 1):
        if op == "grade":
            return grade(world, meta, **kwargs)
        if op != "call":
            raise ValueError("Unknown AutomationBench operation")
        return call(world, meta, **kwargs)


def call(world, meta, tool, args):
    if tool not in TOOLS:
        raise ValueError(f"Unknown tool {tool}")
    handler = TOOLS[tool]
    args = {k: v for k, v in args.items() if v != {}}
    if tool == "api_search":
        return dict(text=handler(**args), snapshot=None)
    start = len(world.google_sheets.opened)
    text = handler(world, **args)
    if tool == "get_current_time":
        return dict(text=text, snapshot=None)
    if tool == "api_fetch":
        record_reads(world, meta, start, args, text)
        meta["calls"] += 1
    return dict(text=text, snapshot=snapshot(world, meta))


def serve():
    # The isolated worker handles one request at a time. Reuse only static
    # catalog data and keep the upstream search index off the filesystem.
    search._load_schemas = cache(search._load_schemas)
    lines = [
        search._build_index_line(api, ep)
        for api, schema in sorted(search._load_schemas().items())
        for ep in schema["endpoints"]
    ]
    search._ensure_index = lambda schemas: lines
    for line in sys.stdin.buffer:
        try:
            with redirect_stdout(sys.stderr):
                result = request(**json.loads(line))
                response = json.dumps({"result": result}, allow_nan=False)
        except Exception as exc:
            response = json.dumps({"error": f"{type(exc).__name__}: {exc}"})
        print(response, flush=True)


if __name__ == "__main__":
    serve()
