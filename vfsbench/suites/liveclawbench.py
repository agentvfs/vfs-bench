import asyncio
import base64
import hashlib
import importlib.util
import json
import os
import shutil
import sqlite3
import sys
from contextlib import (AsyncExitStack, asynccontextmanager, closing,
                        contextmanager)
from datetime import UTC, datetime, timedelta
from functools import cache, partial
from pathlib import Path, PurePosixPath
from threading import Lock
from time import monotonic
from urllib.parse import quote, urlsplit

import yaml
from mirage.cache.index.scope import command_started
from mirage.workspace.workspace import Workspace

from ..environment import TrialEnvironment
from ..verifier import SuiteVerifier, grader_slots
from ._liveclaw_runtime import NODE, provision

FIXTURE_LOCK = Lock()
PINS = json.loads(
    Path(__file__).with_name("liveclawbench_tasks.json").read_bytes())


@cache
def fake_pool(root):
    # Use the same launcher as v2 Harbor, including fixture registration,
    # private run ports, fault injection and per-run SQLite snapshots.
    path = root / "formats/harbor/src/vfsbench_harbor/fakes.py"
    name = "_vfsbench_liveclaw_fakes_" + hashlib.sha256(
        os.fsencode(root)).hexdigest()
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module.SharedFakes()


def environment():
    return {
        "PATH": str(NODE.parent) + os.pathsep + os.environ.get("PATH", ""),
        "TZ": "UTC"
    }


async def node(root, script, *args, data=None, timeout=300):
    process = await asyncio.create_subprocess_exec(
        str(NODE),
        "--no-warnings",
        str(root / "workspace" / script),
        *args,
        cwd=root,
        env=environment(),
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE)
    try:
        async with asyncio.timeout(timeout):
            stdout, stderr = await process.communicate(data)
        if process.returncode:
            raise RuntimeError(
                f"{script}: {stderr.decode(errors='replace')[-4000:]}")
        return stdout
    finally:
        if process.returncode is None:
            process.kill()
            await process.wait()


def verifier_command(root, suite):
    if (root / "datasets" / suite / "graders/review.ts").is_file():
        return ("verify.ts", )
    here = Path(__file__).resolve().parent
    rules = here / "vendor" / suite / "review.ts"
    if not rules.exists():
        rules = (here.parents[1] / "vfs-bench-2/datasets" / suite /
                 "graders/review.ts")
    return here / "_claw_review.mjs", str(rules)


def materialize(task, dest, pins=PINS):
    manifest = task.manifest
    data = (json.dumps(manifest, indent=2) + "\n").encode()
    if pins.get(task.id) != hashlib.sha256(data).hexdigest():
        raise ValueError(
            f"Unsupported {manifest['dataset']} task definition: {task.id}")
    for asset in manifest["assets"]:
        if asset["role"] != "workspace":
            continue
        name = asset["target"]
        path = dest / Path(name).relative_to("workspace")
        path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(task.file(name), path)


def get_fake(pool, name, task_id, source):
    # Concurrent starts of the same task register the same content-addressed
    # fixture in the shared launcher.
    with FIXTURE_LOCK:
        fixture = pool.register(name, task_id, source)
    fake = pool.fake(name, fixture, str(NODE), environment(),
                     pool.root / "logs")
    return fixture, fake


async def open_services(task, config, run, root, source, stack, run_id):
    pool = fake_pool(root)
    opened = {}
    public = {}
    for name, block in config["fakes"].items():
        fixture, fake = await asyncio.to_thread(get_fake, pool, name, task.id,
                                                source / block["fixture"])
        service = await pool.open(fake, run_id, fixture, block.get("epoch"),
                                  block.get("faults"))
        stack.push_async_callback(pool.drop, service)
        opened[name] = service
        public[name] = {"url": service.address, "db": str(service.db)}
        if block.get("files"):
            public[name]["files"] = {
                path: f"{service.db}.files/" + quote(key, safe="-_.!~*'()")
                for path, key in block["files"].items()
            }
    await node(root, "mirage.ts", "--workspace", str(source), "--run",
               str(run), "--fakes", json.dumps(public))
    plan = json.loads((run / "plan.json").read_bytes())
    return pool, opened, plan


def stamp(path):
    try:
        info = path.stat()
        return info.st_mtime_ns, info.st_size
    except FileNotFoundError:
        return None


class StateFiles:

    def __init__(self, plan, run, fakes):
        self.paths = set()
        for fake in fakes.values():
            paths = set(fake.get("files", {}))
            if fake.get("state"):
                paths.add(fake["state"])
            self.paths.update(paths)
            self.paths.update(str(PurePosixPath(p).parent) for p in paths)
        self.entries = [(Path(view), Path(live))
                        for view, live in plan["state"]]
        self.run = run
        self.stamps = {}
        self.lock = asyncio.Lock()

    @contextmanager
    def _parent(self, target):
        # Stay anchored to the host trial even if a participant concurrently
        # replaces an intermediate directory or the destination with a link.
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        fd = os.open(self.run, flags)
        try:
            for part in target.parent.relative_to(self.run).parts:
                child = os.open(part, flags, dir_fd=fd)
                os.close(fd)
                fd = child
            yield fd
        finally:
            os.close(fd)

    def copy(self, force):
        for dest, live in self.entries:
            with self._parent(dest) as parent:
                if not live.is_file():
                    try:
                        os.unlink(dest.name, dir_fd=parent)
                    except FileNotFoundError:
                        pass
                    continue
                original = (stamp(live), stamp(Path(str(live) + "-wal")))
                try:
                    view = os.stat(dest.name,
                                   dir_fd=parent,
                                   follow_symlinks=False)
                    previous = (view.st_ino, view.st_mtime_ns, view.st_size)
                except FileNotFoundError:
                    previous = None
                if not force and self.stamps.get(dest) == (original, previous):
                    continue
                tmp = self.run / "pending-state"
                tmp.unlink(missing_ok=True)
                if live.suffix == ".db":
                    with closing(
                            sqlite3.connect(live.as_uri() + "?mode=ro",
                                            uri=True)) as db:
                        db.execute("VACUUM INTO ?", (str(tmp), ))
                else:
                    shutil.copyfile(live, tmp)
                info = tmp.stat()
                os.replace(tmp, dest.name, dst_dir_fd=parent)
                self.stamps[dest] = original, (info.st_ino, info.st_mtime_ns,
                                               info.st_size)

    async def refresh(self, *, force=False):
        async with self.lock:
            await asyncio.to_thread(self.copy, force)


class LiveFiles:

    def __init__(self, files, state):
        self.files = files
        self.state = state

    def _for_session(self, session_id):
        return LiveFiles(self.files._for_session(session_id), self.state)

    def __getattr__(self, name):
        method = getattr(self.files, name)
        if name not in {
                "read", "stat", "readdir", "exists", "is_file", "is_dir"
        }:
            return method

        async def read(path, *args, **kwargs):
            if str(path) in self.state.paths and command_started() is None:
                await self.state.refresh()
            return await method(path, *args, **kwargs)

        return read


class LiveWorkspace(Workspace):

    def __init__(self, state, record, **kwargs):
        self._record = record
        self._state_files = state
        super().__init__(**kwargs)

    @property
    def vfs(self):
        return LiveFiles(super().vfs, self._state_files)

    async def shell(self, command, *args, **kwargs):
        await self._state_files.refresh()
        if self._record is not None:
            self._record(command)
        return await super().shell(command, *args, **kwargs)


def answer_files(view):
    trajectory = view.trace.agent or {}
    steps = trajectory.get("steps", [])
    messages = [
        step["message"] for step in steps if step.get("source") == "agent"
        and step.get("message") and not step.get("is_copied_context")
    ]
    if view.result and view.result.final_answer is not None:
        answer = view.result.final_answer
        if not messages or messages[-1] != answer:
            messages.append(answer)
            trajectory = {
                **trajectory, "steps":
                [*steps, {
                    "source": "agent",
                    "message": answer
                }]
            }
    if not messages:
        return {}
    session = []
    for message in messages:
        content = [{
            "type": "text",
            "text": message
        }] if isinstance(message, str) else message
        session.append(
            json.dumps({
                "type": "message",
                "message": {
                    "role": "assistant",
                    "content": content
                }
            }))
    return {
        "/logs/agent/trajectory.json":
        json.dumps(trajectory).encode(),
        "/logs/agent/openclaw-state/agents/main/sessions/harbor.jsonl":
        "\n".join(session).encode()
    }


async def frozen_files(view, definition, env, history=()):
    files = {}
    answers = answer_files(view)
    existing = set()
    pending = list(definition.get("inputs", []))
    if "/.bash_history" in pending and env.get("HOME"):
        pending.append(env["HOME"].rstrip("/") + "/.bash_history")
    if view.task.id == "finance-dashboard-repair" and "POLICY_PATH" in env:
        pending.append(env["POLICY_PATH"])
    trees = set(definition.get("trees", []))
    pending.extend(trees)
    visited = set()
    size = 0
    while pending:
        path = pending.pop()
        if path in visited:
            continue
        visited.add(path)
        if len(visited) > 10000:
            raise ValueError(
                "LiveClawBench verifier file count exceeds its limit")
        if path in answers:
            data = answers[path]
        elif path == "/logs/verifier/bash_history":
            continue
        elif path.startswith("/tests/"):
            name = "workspace/verifier/" + path.removeprefix("/tests/")
            if name not in view.task._bindings:
                continue
            data = await asyncio.to_thread(
                lambda: view.task.file(name).read_bytes())
        else:
            try:
                info = await view.stat(path, nofollow=True)
            except (FileNotFoundError, NotADirectoryError):
                continue
            if info.type == "directory":
                existing.add(path)
                if path in trees or any(
                        path.startswith(t + "/") for t in trees):
                    pending.extend(await view.list_dir(path))
                continue
            if info.type != "file":
                continue
            if info.size and info.size + size > 64 << 20:
                raise ValueError(
                    "LiveClawBench verifier input exceeds its byte limit")
            data = await view.read_file(path)
        size += len(data)
        if size > 64 << 20:
            raise ValueError(
                "LiveClawBench verifier input exceeds its byte limit")
        existing.add(path)
        files[path] = base64.b64encode(data).decode()
    if "/.bash_history" in definition.get("inputs", []):
        history = "\n".join(history).encode()
        if history:
            files["/logs/verifier/bash_history"] = base64.b64encode(
                history).decode()
        elif "/.bash_history" in files:
            files["/logs/verifier/bash_history"] = files["/.bash_history"]
        if "/logs/verifier/bash_history" in files:
            existing.add("/logs/verifier/bash_history")
    return files, sorted(existing)


async def grade(view, *, root, definition, env, epoch, start, states,
                state_files, history):
    await state_files.refresh(force=True)
    files, existing = await frozen_files(view, definition, env, history)
    now = datetime.now(UTC)
    frozen = {
        alias: await view.service_state(spec["service"])
        for alias, spec in states.items()
    }
    timeout = view.task.manifest["verifier_timeout_sec"]
    inputs = dict(dataset="liveclawbench",
                  task=view.task.id,
                  states=frozen,
                  files=files,
                  existingPaths=existing,
                  env=env,
                  epoch=(epoch +
                         timedelta(seconds=monotonic() - start)).isoformat(),
                  host=now.isoformat(),
                  timeoutSeconds=timeout)
    async with grader_slots():
        command = verifier_command(root, "liveclawbench")
        response = await node(root,
                              *command,
                              data=json.dumps(inputs).encode(),
                              timeout=timeout)
        result = json.loads(response)
    metrics = {"reward": result["score"], "checks": result["checks"]}
    for field in ("rewards", "artifacts"):
        if field in result:
            metrics[field] = result[field]
    return metrics


@asynccontextmanager
async def prepare(task, config, run, *, run_id):
    root = await asyncio.to_thread(provision, config, task._dataset)
    source = run / "inputs"
    await asyncio.to_thread(materialize, task, source)
    settings = yaml.safe_load((source / "workspace.yaml").read_text())
    async with AsyncExitStack() as stack:
        pool, opened, plan = await open_services(task, settings, run, root,
                                                 source, stack, run_id)
        workspace = plan["config"]
        workspace.pop("machines", None)
        for entry in (*workspace["mounts"].values(),
                      *workspace.get("clis", {}).values()):
            if entry.get("vfs") in ("gmail",
                                    "gcal") or entry.get("cli") == "gws":
                google = entry["config"]
                google["api_base"] = google.pop("apiBase")
                google["access_token"] = google.pop("accessToken")
        for name in ("/logs", "/tests", "/solution"):
            workspace["mounts"].pop(name, None)
        workspace["profiles"]["default"]["cwd"] = plan["workdir"]
        routes = {
            f"{host}:{port}": urlsplit(url).netloc
            for port, url in plan["routes"].items()
            for host in ("localhost", "127.0.0.1")
        }
        workspace["network"] = dict(
            routes=routes,
            allowed_domains=[urlsplit(url).netloc for url in plan["allow"]])
        epoch = datetime.fromisoformat(plan["epoch"])
        workspace["system_time"] = plan["epoch"]
        definition = json.loads(
            (root / "datasets/liveclawbench/graders/manifest.json"
             ).read_bytes())[task.id]
        states = definition.get("native_state", {})
        readers = {
            s["service"]:
            partial(pool.snapshot, opened[s["service"]], s.get("tables", []),
                    s.get("queries", []))
            for s in states.values()
        }
        state = StateFiles(plan, run, settings["fakes"])
        history = []
        record = history.append if "/.bash_history" in definition.get(
            "inputs", []) else None

        async def install(ws):
            for step in plan["run"]:
                result = await ws.shell(step["line"], cwd=step["cwd"])
                if result.exit_code:
                    error = await result.stderr_str()
                    raise RuntimeError(f"LiveClawBench setup failed: {error}")

            history.clear()

        yield TrialEnvironment(
            workspace=workspace,
            state_readers=readers,
            workspace_factory=partial(LiveWorkspace, state, record),
            install=install,
            instructions=("Use the local services listed in the task. "
                          "Read /SKILL.md for commands and /VFS.md for the "
                          "virtual filesystem."),
            verifier=SuiteVerifier(
                partial(grade,
                        root=root,
                        definition=definition,
                        env=workspace["env"],
                        epoch=epoch,
                        start=monotonic(),
                        states=states,
                        state_files=state,
                        history=history)))
