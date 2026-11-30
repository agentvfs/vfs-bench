import argparse
import asyncio
import json
import posixpath
import shutil
from contextlib import asynccontextmanager
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock

from mirage.runtime.files import RuntimeFiles
from mirage.runtime.handles.mode import parse_mode
from mirage.runtime.python.monty.runtime import MontyRuntime
from mirage.runtime.table import register_runtime
from mirage.runtime.types import RunResult

from ..runtime import TrialEnvironment
from ..verifier import SuiteVerifier, _verifier_io
from .vendor.ultraterminals import apps, world_check

INPUTS = "/workspace/inputs"
CLIENT = INPUTS + "/apps.py"
OUTPUTS = "/workspace/outputs"
LOG = "actions.jsonl"
MAX_LOG = 2_000_000
SOURCE = Path(apps.__file__)


class ClientParser(argparse.ArgumentParser):

    def __init__(self):
        super().__init__(prog="apps.py", description=apps.__doc__)
        self.messages = []
        self.add_argument("op",
                          choices=("apps", "list", "get", "update", "create"))
        self.add_argument("app", nargs="?")
        self.add_argument("id", nargs="?")
        self.add_argument("fields", nargs="?", type=json.loads)

    def _print_message(self, message, file=None):
        # Capture help and errors independently for simultaneous calls.
        if message:
            self.messages.append(message)


class AppsRuntime(MontyRuntime):

    def __init__(self, captures=None, config=None):
        super().__init__(captures, config)
        self.client_source = SOURCE.read_text()
        self.lock = Lock()

    async def interpret(self, engine, program, ctx, output, errors):
        # Mirage resolves the path through the caller’s mount policy.
        # Only the original client uses this adapter.
        if (program.script_path is None
                or program.script_path.virtual != CLIENT
                or program.code != self.client_source):
            return await super().interpret(engine, program, ctx, output,
                                           errors)
        parser = ClientParser()
        try:
            args = parser.parse_args(program.args)
        except SystemExit as exc:
            sink = errors if exc.code else output
            await sink("".join(parser.messages).encode())
            return RunResult(exc.code)
        files = RuntimeFiles.of(ctx, self._binding)
        directory = (ctx.env or {}).get("WORKFLOW_OUTPUT_DIR", OUTPUTS)
        directory = posixpath.join(ctx.cwd.virtual if ctx.cwd else "/",
                                   directory)
        try:
            reply = await asyncio.to_thread(self.invoke, files, directory,
                                            args)
        except (OSError, KeyError, TypeError, ValueError) as exc:
            await errors(f"{type(exc).__name__}: {exc}\n".encode())
            return RunResult(1)
        await output(reply)
        return RunResult(0)

    def invoke(self, files, directory, args):
        world = json.loads(files.read(INPUTS + "/world.json", raw=True))
        log = posixpath.join(directory, LOG)
        # Serialize replay and append across all clients in this trial.
        with self.lock:
            if files.stat_or_none(directory) is None:
                files.mkdir(directory, parents=True)
            lock = files.open(posixpath.join(directory, ".actions.lock"),
                              parse_mode("a"))
            files.close(lock)
            info = files.stat_or_none(log, nofollow=True)
            if info is not None:
                if info.is_link or info.size > MAX_LOG:
                    raise ValueError("invalid action log")
                for line in files.read(log, raw=True).decode().splitlines():
                    if line.strip():
                        apps.apply(world, json.loads(line))
            if args.op == "apps":
                value = sorted(world)
            elif args.op == "list":
                value = world[args.app]
            elif args.op == "get":
                value = world[args.app][args.id]
            else:
                event = dict(op=args.op,
                             app=args.app,
                             id=args.id,
                             fields=args.fields)
                apps.apply(world, event)
                files.append(log, (json.dumps(event, allow_nan=False) +
                                   "\n").encode())
                value = world[args.app][args.id]
            return (json.dumps(value, sort_keys=True, allow_nan=False) +
                    "\n").encode()


register_runtime("ultraterminals-apps", AppsRuntime)


def check_log(run, tests, data):
    with TemporaryDirectory(dir=run) as name:
        outputs = Path(name)
        if data is not None:
            (outputs / LOG).write_bytes(data)
        try:
            ok, detail = world_check.check({}, outputs, tests)
        except (OSError, KeyError, TypeError, ValueError,
                RecursionError) as exc:
            ok, detail = False, f"{type(exc).__name__}: {exc}"
        return dict(reward=int(ok), detail=detail)


async def grade(view, *, tests, run):
    path = OUTPUTS + "/" + LOG
    data = None
    try:
        info = await view.stat(path, nofollow=True)
    except (FileNotFoundError, NotADirectoryError):
        pass
    else:
        if info.type != "file" or info.size is None or info.size > MAX_LOG:
            return dict(reward=0, detail="invalid action log")
        data = await view.read_file(path)
    return await _verifier_io(check_log, run, tests, data)


@asynccontextmanager
async def prepare(task, config, run):
    manifest = task.manifest
    if manifest.get("pool") == "knowledge_work":
        from ._ultraterminals_knowledge import environment
        yield await environment(task, run, manifest, config)
        return
    inputs, private = run / "workspace/inputs", run / "verifier"

    def stage():
        inputs.mkdir(parents=True)
        private.mkdir()
        shutil.copyfile(SOURCE, inputs / "apps.py")
        shutil.copyfile(task.file("inputs/world.json"), inputs / "world.json")
        shutil.copyfile(inputs / "world.json", private / "world.json")
        shutil.copyfile(task.file("verifier/target.json"),
                        private / "target.json")
        shutil.copyfile(SOURCE, private / "replay.py")

    await asyncio.to_thread(stage)
    yield TrialEnvironment(
        python=False,
        workspace={
            "machines": {
                "python": {
                    "provider": "in_process",
                    "runtime": "ultraterminals-apps",
                    "captures": ["@python"]
                }
            },
        },
        verifier=SuiteVerifier(partial(grade, tests=private, run=run)),
    )
