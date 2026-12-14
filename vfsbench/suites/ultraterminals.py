import argparse
import asyncio
import json
import posixpath
import shutil
from contextlib import asynccontextmanager
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory

from mirage.commands.cli.types import CLI, CLIHandler
from mirage.commands.spec.types import CommandSpec
from mirage.runtime.files import RuntimeFiles
from mirage.runtime.handles.mode import parse_mode
from mirage.runtime.python.monty.runtime import MontyRuntime
from mirage.runtime.table import register_runtime
from mirage.runtime.types import RunResult, ScriptSource

from ..environment import TrialEnvironment
from ..utils import run_file_io
from ..verifier import SuiteVerifier
from .vendor.ultraterminals import apps, world_check

INPUTS = "/workspace/inputs"
CLIENT = INPUTS + "/apps.py"
OUTPUTS = "/workspace/outputs"
LOG = "actions.jsonl"
MAX_LOG = 2_000_000
SOURCE = Path(apps.__file__)
APPS_RUNTIME = "ultraterminals-apps"
WORKSPACE_GUIDE = (
    "Read /SKILL.md for available commands and /VFS.md for the virtual "
    "filesystem. To write a text file, use a shell heredoc:\n\n"
    "```sh\ncat > file <<'EOF'\ncontents\nEOF\n```\n\n"
    "Use `patch` to apply a unified diff. The default shell has no "
    "`apply_patch` command.")
APP_USAGE = (
    "Local business app client. Run `apps` to list apps, "
    "`apps list APP` for records, and `apps get APP ID` for one record. "
    "Write with `apps update APP ID FIELDS` or `apps create APP ID FIELDS`, "
    "where FIELDS is a quoted JSON object. The same client is available "
    "through `python3 /workspace/inputs/apps.py`.")


class ClientParser(argparse.ArgumentParser):

    def __init__(self, prog):
        super().__init__(prog=prog, description=apps.__doc__)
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
        self.lock = asyncio.Lock()

    async def interpret(self, engine, program, ctx, output, errors):
        # Mirage resolves the path through the caller’s mount policy.
        # Only the original client uses this adapter.
        registered = program.script_cli and program.prog == "apps"
        path = program.script_path
        client_file = path is not None and path.virtual == CLIENT
        if program.code != self.client_source or not (registered
                                                      or client_file):
            return await super().interpret(engine, program, ctx, output,
                                           errors)
        parser = ClientParser("apps" if registered else "apps.py")
        try:
            argv = program.args
            if registered and not argv:
                argv = ["apps"]
            args = parser.parse_args(argv)
        except SystemExit as exc:
            sink = errors if exc.code else output
            await sink("".join(parser.messages).encode())
            return RunResult(exc.code)
        files = RuntimeFiles.of(ctx, self._binding)
        directory = (ctx.env or {}).get("WORKFLOW_OUTPUT_DIR", OUTPUTS)
        directory = posixpath.join(ctx.cwd.virtual if ctx.cwd else "/",
                                   directory)
        try:
            reply = await self.invoke(files, directory, args)
        except (OSError, KeyError, TypeError, ValueError) as exc:
            await errors(f"{type(exc).__name__}: {exc}\n".encode())
            return RunResult(1)
        await output(reply)
        return RunResult(0)

    async def invoke(self, files, directory, args):
        world = json.loads(await files.read(INPUTS + "/world.json", raw=True))
        log = posixpath.join(directory, LOG)
        # Serialize replay and append across all clients in this trial.
        async with self.lock:
            if await files.stat_or_none(directory) is None:
                await files.mkdir(directory, parents=True)
            lock = await files.open(posixpath.join(directory, ".actions.lock"),
                                    parse_mode("a"))
            await files.close(lock)
            info = await files.stat_or_none(log, nofollow=True)
            if info is not None:
                if info.is_link or info.size > MAX_LOG:
                    raise ValueError("invalid action log")
                data = await files.read(log, raw=True)
                for line in data.splitlines():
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
                await files.append(log, (json.dumps(event, allow_nan=False) +
                                         "\n").encode())
                value = world[args.app][args.id]
            return (json.dumps(value, sort_keys=True, allow_nan=False) +
                    "\n").encode()


register_runtime(APPS_RUNTIME, AppsRuntime)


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
    return await run_file_io(check_log, run, tests, data)


@asynccontextmanager
async def prepare(task, config, run):
    manifest = task.manifest
    if manifest.get("pool") == "knowledge_work":
        from ._ultraterminals_knowledge import environment
        yield await environment(task, run, manifest, config, WORKSPACE_GUIDE)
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
                    "runtime": APPS_RUNTIME,
                    "captures": ["@python"]
                }
            },
        },
        clis={
            "apps":
            CLI(spec=CommandSpec(name="apps", description=APP_USAGE),
                handlers={"": CLIHandler(write=True)},
                runtime=APPS_RUNTIME,
                script=ScriptSource(SOURCE.read_text())),
        },
        instructions=WORKSPACE_GUIDE,
        verifier=SuiteVerifier(partial(grade, tests=private, run=run)),
    )
