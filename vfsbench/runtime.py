from __future__ import annotations

import asyncio
import logging
import re
import tempfile
import tomllib
from collections.abc import Awaitable, Callable
from contextlib import AbstractAsyncContextManager, AsyncExitStack
from copy import deepcopy
from dataclasses import dataclass, field, replace
from datetime import UTC, datetime
from functools import partial
from pathlib import Path, PurePosixPath
from typing import TYPE_CHECKING, Self
from uuid import uuid4

from .dataset import Task
from .snapshot import SNAPSHOT, build, snapshot_name
from .verifier import (AgentResult, CommandEvent, SuiteVerifier, TrialReport,
                       TrialTrace, TrialView, VerificationResult, Verifier,
                       VerifierConfig, grader_slots)

if TYPE_CHECKING:
    from mirage.commands.cli.types import CLI
    from mirage.config import WorkspaceConfig
    from mirage.vfs.base import BaseVFS
    from mirage.workspace.workspace import Workspace

    from .server import MockServer


@dataclass(frozen=True, kw_only=True)
class TrialConfig:
    """Operator configuration. A fresh VM is restored from the supplied msb
    snapshot."""

    snapshot: str = SNAPSHOT
    python_packages: tuple[str, ...] = ()
    system_packages: tuple[str, ...] = ()
    auto_build_snapshot: bool = True
    cpus: int = 1
    memory: str = "2G"
    timeout_sec: int | None = None
    work_dir: Path | None = None
    workspace_yaml: Path | None = None
    environment: str = "suite"
    server_url: str | None = None
    suite_options: dict = field(default_factory=dict)
    verifier: VerifierConfig = field(default_factory=VerifierConfig)

    def __post_init__(self):
        if not isinstance(self.snapshot, str) or not self.snapshot.strip(
        ) or self.snapshot.startswith("-"):
            raise ValueError("snapshot must name a microsandbox snapshot")
        if not isinstance(self.python_packages, (list, tuple)) or any(
                not isinstance(pin, str) for pin in self.python_packages):
            raise ValueError("python_packages must be a list of package pins")
        object.__setattr__(self, "python_packages",
                           tuple(self.python_packages))
        if not isinstance(self.system_packages, (list, tuple)):
            raise ValueError(
                "system_packages must be a list of Debian packages")
        object.__setattr__(self, "system_packages",
                           tuple(self.system_packages))
        if (self.python_packages
                or self.system_packages) and self.snapshot != SNAPSHOT:
            raise ValueError(
                "Select package dependencies or a prebuilt snapshot")
        if self.python_packages or self.system_packages:
            snapshot_name(self.python_packages, self.system_packages)
        if type(self.auto_build_snapshot) is not bool:
            raise ValueError("auto_build_snapshot must be a boolean")
        if type(self.cpus) is not int or self.cpus <= 0:
            raise ValueError("cpus must be a positive integer")
        if self.timeout_sec is not None and (type(self.timeout_sec) is not int
                                             or self.timeout_sec <= 0):
            raise ValueError("timeout_sec must be a positive integer")
        if not re.fullmatch(r"[1-9][0-9]*[KMG]?", self.memory):
            raise ValueError("memory must be an msb size, for example '2G'")
        if not isinstance(self.suite_options, dict):
            raise ValueError("suite_options must be a table")
        if not isinstance(self.environment,
                          str) or not self.environment.strip():
            raise ValueError(
                "environment must name a suite or installed environment "
                "factory")

    @property
    def requests_guest(self) -> bool:
        return bool(self.python_packages
                    or self.system_packages) or self.snapshot != SNAPSHOT

    @property
    def guest_snapshot(self) -> str:
        return snapshot_name(
            self.python_packages, self.system_packages
        ) if self.python_packages or self.system_packages else self.snapshot

    @classmethod
    def from_toml(cls, path: str | Path) -> Self:
        """Read trial, suite_options and verifier settings. Resolve work_dir
        and workspace_yaml relative to this file."""
        path = Path(path).expanduser().resolve()
        with path.open("rb") as source:
            values = tomllib.load(source)
        if extra := values.keys() - {"trial", "suite_options", "verifier"}:
            raise ValueError(
                f"Unknown trial configuration sections: {sorted(extra)}")
        trial = dict(values.get("trial", {}))
        for key in ("work_dir", "workspace_yaml"):
            if key in trial:
                trial[key] = (path.parent /
                              Path(trial[key]).expanduser()).resolve()
        return cls(**trial,
                   suite_options=values.get("suite_options", {}),
                   verifier=VerifierConfig(**values.get("verifier", {})))


def is_workspace_file(path: Path) -> bool:
    return path.suffix.lower() in {".yaml", ".yml", ".json"}


def resolve_config(
    config: TrialConfig | WorkspaceConfig | str | Path | None,
    workspace: WorkspaceConfig | str | Path | None = None
) -> tuple[TrialConfig, WorkspaceConfig | Path | None]:
    """Resolve controller settings and the native Mirage workspace source."""
    if isinstance(config, (str, Path)):
        config = Path(config).expanduser()
        if not is_workspace_file(config):
            config = TrialConfig.from_toml(config)
    if config is None or isinstance(config, TrialConfig):
        runtime = config or TrialConfig()
    else:
        if workspace is not None:
            raise ValueError(
                "Two Mirage workspace configurations were supplied")
        workspace = config
        runtime = TrialConfig()
    if isinstance(workspace, (str, Path)):
        workspace = Path(workspace).expanduser()
        runtime = replace(runtime, workspace_yaml=workspace)
    elif workspace is not None:
        from mirage.config import WorkspaceConfig

        if not isinstance(workspace, WorkspaceConfig):
            raise TypeError(
                "Expected a Mirage WorkspaceConfig or workspace file")
    else:
        workspace = runtime.workspace_yaml
    return runtime, workspace


@dataclass
class TrialEnvironment:
    """Mirage settings, private state readers and the default verifier for
    one attempt."""

    workspace: dict
    verifier: Verifier | None = None
    instructions: str = ""
    python: bool = True
    install: Callable[[Workspace], Awaitable[None]] | None = None
    state_readers: dict[str, Callable[[],
                                      Awaitable]] = field(default_factory=dict)
    clis: dict[str, CLI] = field(default_factory=dict)
    mounts: dict[str, BaseVFS] = field(default_factory=dict)
    server: MockServer | None = None
    workspace_factory: Callable[..., Workspace] | None = None
    python_packages: tuple[str, ...] = ()
    system_packages: tuple[str, ...] = ()


EnvironmentFactory = Callable[[Task, TrialConfig, Path],
                              AbstractAsyncContextManager[TrialEnvironment]]


def _installed_environment(name: str) -> EnvironmentFactory:
    from importlib.metadata import entry_points

    found = tuple(entry_points(group="vfsbench.environments", name=name))
    if len(found) != 1:
        raise ValueError(
            f"Expected one installed vfsbench.environments entry point named "
            f"{name!r}")
    return found[0].load()


@dataclass(frozen=True)
class CommandResult:
    stdout: str
    stderr: str
    return_code: int


async def _msb_result(*args: str) -> CommandResult:
    proc = await asyncio.create_subprocess_exec(
        "msb",
        *args,
        stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        output, error = await proc.communicate()
    except BaseException:
        if proc.returncode is None:
            proc.kill()
        await proc.wait()
        raise
    return CommandResult(output.decode(errors="replace"),
                         error.decode(errors="replace"), proc.returncode)


async def _msb(*args: str) -> None:
    result = await _msb_result(*args)
    if result.return_code:
        raise RuntimeError(f"msb {args[0]} failed ({result.return_code}): "
                           f"{result.stderr or result.stdout}")


async def _restore_guest(config: TrialConfig, name: str) -> None:
    if config.snapshot == SNAPSHOT and config.auto_build_snapshot:
        await asyncio.to_thread(build, config.python_packages,
                                config.system_packages)
    await _msb("restore", "--no-net", "--name", name, "--cpus",
               str(config.cpus), "--memory", config.memory,
               config.guest_snapshot)


async def _remove_guest(name: str) -> None:
    try:
        await _msb("remove", "--force", name)
    except RuntimeError as exc:
        if "not found" not in str(exc).lower():
            raise


class VerifierGuest:
    """An offline VM with verifier inputs and a fresh disk from the
    operator's snapshot."""

    def __init__(self, config: TrialConfig):
        self.config = config
        self.name = f"vfsbench-grade-{uuid4().hex}"
        self._slots = None

    async def __aenter__(self) -> Self:
        self._slots = grader_slots()
        await self._slots.acquire()
        try:
            await _restore_guest(self.config, self.name)
        except BaseException:
            await self.__aexit__(None, None, None)
            raise
        return self

    async def __aexit__(self, *exc) -> None:
        try:
            await _remove_guest(self.name)
        finally:
            self._slots.release()

    async def run(self, files: dict[str, bytes],
                  argv: list[str]) -> CommandResult:
        with tempfile.TemporaryDirectory() as directory:
            for name, contents in files.items():
                relative = PurePosixPath(name)
                if not relative.parts or relative.is_absolute(
                ) or ".." in relative.parts or "\\" in name:
                    raise ValueError(f"Invalid verifier input name: {name!r}")
                dest = Path(directory, *relative.parts)
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(contents)
            async with asyncio.timeout(self.config.timeout_sec or 120):
                await _msb("copy", "--quiet", directory,
                           f"{self.name}:/grading")
                return await _msb_result("exec", "--workdir", "/grading",
                                         "--no-stdin", self.name, "--", *argv)


def _prepare(suite: str, run_id: str):
    if suite == "mcpatlas":
        from .suites.mcpatlas import prepare
    elif suite == "automationbench":
        from .suites.automationbench import prepare
        return partial(prepare, run_id=run_id)
    elif suite == "claweval":
        from .suites.claweval import prepare
        return partial(prepare, run_id=run_id)
    elif suite == "liveclawbench":
        from .suites.liveclawbench import prepare
        return partial(prepare, run_id=run_id)
    elif suite == "ultraterminals":
        from .suites.ultraterminals import prepare
    elif suite == "dataspace":
        from .suites.dataspace import prepare
    elif suite == "enterpriseops":
        from .suites.enterpriseops import prepare
        return partial(prepare, run_id=run_id)
    elif suite == "erpbench":
        from .suites.erpbench import prepare
        return partial(prepare, run_id=run_id)
    elif suite == "complexmcp":
        from .suites.complexmcp import prepare
        return partial(prepare, run_id=run_id)
    elif suite == "toolathlon":
        from .suites.toolathlon import prepare
    else:
        raise ValueError(f"No VFS-Bench trial adapter for dataset {suite!r}")
    return prepare


def _workspace_config(
        prepared: TrialEnvironment,
        run_dir: Path,
        name: str,
        workspace: WorkspaceConfig | str | Path | None = None) -> dict:
    values = dict(prepared.workspace)
    mounts = dict(values.get("mounts", {}))
    for directory in ("workspace", "tmp"):
        if f"/{directory}" not in mounts:
            root = run_dir / directory
            root.mkdir(exist_ok=True)
            mounts[f"/{directory}"] = {
                "vfs": "disk",
                "mode": "exec",
                "read": "fresh",
                "config": {
                    "root": str(root)
                },
            }
    values.setdefault("mode", "exec")
    values.setdefault("profiles", {"default": {"cwd": "/workspace"}})
    machines = {
        "python": {
            "provider": "microsandbox",
            "sandbox": name,
            "mount_type": "ssh",
            "captures": ["@python"],
            "env": {
                "PYTHONDONTWRITEBYTECODE": "1"
            }
        },
    } if prepared.python else {}
    values.update(mounts=mounts,
                  machines={
                      **(values.get("machines") or {}),
                      **machines
                  })
    if workspace is not None:
        from mirage.config import WorkspaceConfig, load_config
        from mirage.types import Limit

        spec = workspace if isinstance(workspace,
                                       WorkspaceConfig) else load_config(
                                           Path(workspace).expanduser())
        overlay = spec.model_dump(exclude_unset=True, by_alias=True)
        reserved = {
            "machines": set(values["machines"]),
            "clis": set(values.get("clis") or {}) | prepared.clis.keys(),
            "env": set(values.get("env") or {}),
        }
        protected = [
            PurePosixPath(p) for p in mounts.keys() | prepared.mounts.keys()
        ]
        for prefix in overlay.get("mounts") or {}:
            path = PurePosixPath(prefix)
            if (not path.is_absolute() or ".." in path.parts or any(
                    path.is_relative_to(p) or p.is_relative_to(path)
                    for p in protected)):
                raise ValueError(
                    f"Workspace config conflicts with trial mounts: {prefix}")
        for key in ("system_time", "network"):
            if key in prepared.workspace and key in overlay and overlay[
                    key] != values[key]:
                raise ValueError(f"Workspace config replaces trial {key}")
        for key, names in reserved.items():
            if conflicts := names.intersection(overlay.get(key) or {}):
                raise ValueError(f"Workspace config replaces trial {key}: "
                                 f"{sorted(conflicts)}")
        # A partial override inherits the task's other limits for this command.
        for command, limit in (spec.command_limits or {}).items():
            if command in (values.get("command_limits") or {}):
                base = Limit.model_validate(values["command_limits"][command])
                overlay["command_limits"][command] = Limit.layered(
                    (limit, base)).model_dump(exclude_unset=True)
        for key in (*reserved, "mounts", "profiles", "secrets",
                    "command_limits"):
            if additions := overlay.pop(key, None):
                values[key] = {**(values.get(key) or {}), **additions}
        values.update(overlay)
    network = values.get("network", False)
    if network is not False:
        if not isinstance(network, dict) or "allowed_domains" not in network:
            raise ValueError(
                "Trial networking requires an allowed_domains list")
        endpoints = [
            *network["allowed_domains"], *network.get("routes", {}).values()
        ]
        if any(not re.fullmatch(r"(127\.0\.0\.1|localhost|\[::1\]):[0-9]+",
                                endpoint) for endpoint in endpoints):
            raise ValueError(
                "Trial networking must name individual local mock server ports"
            )
    values["network"] = network
    return values


class Trial:
    """One isolated attempt. Use start/close explicitly or use an async
    context manager."""

    def __init__(self,
                 task: Task,
                 *,
                 config: TrialConfig | WorkspaceConfig | str | Path
                 | None = None,
                 workspace: WorkspaceConfig | str | Path | None = None,
                 instructions_file: bool = False,
                 verifier: Verifier | None = None,
                 environment: EnvironmentFactory | None = None):
        self.task = task
        self._instructions_file = instructions_file
        self.config, self._workspace_source = resolve_config(config, workspace)
        if task._dataset.local_files_only:
            self.config = replace(self.config, auto_build_snapshot=False)
        if verifier is not None and self.config.verifier.name != "suite":
            raise ValueError("Select the verifier in Python or TOML")
        self._verifier = verifier
        if environment is not None and self.config.environment != "suite":
            raise ValueError("Select the environment in Python or TOML")
        self._environment = environment
        self.id = uuid4().hex
        self._stack: AsyncExitStack | None = None
        self._workspace: Workspace | None = None
        self._prepared: TrialEnvironment | None = None
        self._closed = False
        self._lock = asyncio.Lock()
        self.run_dir: Path | None = None
        self._suite: str | None = None
        self._guest_snapshot: str | None = None
        self._started_at: str | None = None
        self._closed_at: str | None = None
        self._commands: list[CommandEvent] = []
        self._agent_trace: dict | None = None
        self._events: tuple[dict, ...] = ()
        self._result: AgentResult | None = None
        self._verification: VerificationResult | None = None
        self._verification_error: str | None = None
        self._startup_error: str | None = None
        self._sealed = False

    @property
    def workspace(self) -> Workspace:
        if self._workspace is None:
            raise RuntimeError("The trial is not running")
        return self._workspace

    @property
    def server(self) -> MockServer:
        """The running trial's mock controller. Its run ID is trial.id."""
        if self._prepared is None or self._prepared.server is None:
            raise RuntimeError("This trial has no running mock server")
        return self._prepared.server

    @property
    def instructions(self) -> str:
        if self._prepared is None:
            raise RuntimeError("The trial is not running")
        return self._prepared.instructions

    @property
    def result(self) -> AgentResult | None:
        return deepcopy(self._result)

    @property
    def trace(self) -> TrialTrace:
        return TrialTrace(tuple(self._commands), deepcopy(self._agent_trace),
                          deepcopy(self._events))

    @property
    def report(self) -> TrialReport:
        ds = self.task._dataset
        return TrialReport(self.id, self.task.id, self._suite, ds.repo_id,
                           ds.revision, self._guest_snapshot, self._started_at,
                           self._closed_at, self.trace, self.result,
                           deepcopy(self._verification),
                           self._verification_error, self._startup_error)

    def _require_recording(self):
        if self._closed or self._workspace is None or self._sealed:
            raise RuntimeError(
                "Recording requires a running trial that has not entered "
                "verification")

    def record_result(self, result: AgentResult) -> None:
        self._require_recording()
        if not isinstance(result, AgentResult):
            raise TypeError("record_result expects an AgentResult")
        self._result = deepcopy(result)

    def record_agent_trace(self, trajectory: dict) -> None:
        self._require_recording()
        if not isinstance(trajectory, dict):
            raise TypeError(
                "record_agent_trace expects a trajectory dictionary")
        self._agent_trace = deepcopy(trajectory)

    async def service_state(self, name: str):
        """Read the current run's controller-side state while the trial is
        open."""
        async with self._lock:
            if self._prepared is None:
                raise RuntimeError("The trial is not running")
            if name not in self._prepared.state_readers:
                raise KeyError(
                    f"This trial has no service state named {name!r}")
            return deepcopy(await self._prepared.state_readers[name]())

    async def start(self) -> Self:
        async with self._lock:
            if self._closed:
                raise RuntimeError(
                    "This trial is closed. Create a new trial for another "
                    "attempt.")
            if self._stack is not None:
                return self
            try:
                await self._start_workspace()
            except Exception as exc:
                self._startup_error = f"{type(exc).__name__}: {exc}"
                raise
            self._startup_error = None
        return self

    async def _start_workspace(self) -> None:
        from mirage.concurrency.limiter import run_blocking
        from mirage.config import (WorkspaceConfig, build_mcp_clis,
                                   resolve_secrets)
        from mirage.workspace.workspace import Workspace

        async with AsyncExitStack() as stack:
            parent = self.config.work_dir
            if parent is not None:
                Path(parent).mkdir(parents=True, exist_ok=True)
            run = Path(
                stack.enter_context(
                    tempfile.TemporaryDirectory(prefix=f"vfsbench-{self.id}-",
                                                dir=parent))).resolve()
            manifest, system_prompt = await asyncio.to_thread(
                lambda: (self.task.manifest, self.task.system_prompt))
            timeout = manifest.get("agent_timeout_sec")
            if self.config.timeout_sec is None and timeout is not None:
                self.config = replace(self.config, timeout_sec=timeout)
            self._suite = manifest["dataset"]
            prepare = self._environment
            if prepare is None:
                name = self.config.environment
                prepare = _prepare(
                    self._suite, self.id
                ) if name == "suite" else _installed_environment(name)
            verifier = self._verifier
            if verifier is None:
                verifier = self.config.verifier.load()
            prepared = await stack.enter_async_context(
                prepare(self.task, self.config, run))
            if verifier is None:
                verifier = prepared.verifier
            if not callable(getattr(verifier, "verify", None)):
                raise TypeError("The trial needs a verifier, supplied by its "
                                "environment or operator")
            name = f"vfsbench-{self.id}"
            spec = WorkspaceConfig.model_validate(
                _workspace_config(prepared, run, name, self._workspace_source))
            # Register cleanup before restore, which can allocate the VM
            # and then fail.
            if prepared.python:
                pins = prepared.python_packages
                apt = prepared.system_packages
                if (pins or apt) and self.config.snapshot == SNAPSHOT:
                    self.config = replace(
                        self.config,
                        python_packages=(*pins, *self.config.python_packages),
                        system_packages=(*apt, *self.config.system_packages))
                self._guest_snapshot = self.config.guest_snapshot
                stack.push_async_callback(_remove_guest, name)
                await _restore_guest(self.config, name)
            spec = await resolve_secrets(spec)
            factory = prepared.workspace_factory or Workspace
            workspace = factory(**spec.to_workspace_kwargs(
                mcp_clis=await build_mcp_clis(spec)))
            stack.push_async_callback(workspace.close)
            for prefix, (backend, mountpoint) in spec.kernel_mounts().items():
                await run_blocking(workspace.add_fuse_mount,
                                   prefix,
                                   mountpoint,
                                   backend=backend)
            for prefix, backend in prepared.mounts.items():
                workspace.add_mount(prefix, backend)
            for command, cli in prepared.clis.items():
                workspace.register_cli(command, cli)
            if prepared.install is not None:
                await prepared.install(workspace)
            if self._instructions_file:
                from mirage.vfs.document.document import DocumentVFS

                if await workspace.vfs.exists("/INSTRUCTIONS.md"):
                    raise FileExistsError("/INSTRUCTIONS.md")
                guide = prepared.instructions
                workspace.add_mount(
                    "/INSTRUCTIONS.md",
                    DocumentVFS("INSTRUCTIONS.md", lambda: guide,
                                "instructions"))
            await workspace.vfs_md("/VFS.md")
            await workspace.skill_md("/SKILL.md")
            if system_prompt:
                prepared = replace(
                    prepared,
                    instructions="\n\n".join(
                        filter(None, (system_prompt, prepared.instructions))))
            self._stack = stack.pop_all()
            self._workspace = workspace
            self._prepared = prepared
            self.run_dir = run
            self._verifier = verifier
            self._started_at = datetime.now(UTC).isoformat()

    async def close(self) -> None:
        # A command or a verifier can be waiting for this worker under _lock.
        if (self._lock.locked() and not self._closed and self._prepared
                and self._prepared.server):
            await self._prepared.server.stop(self.id)
        async with self._lock:
            self._closed = True
            if self._stack is None:
                return
            try:
                try:
                    if not self._sealed:
                        await self._capture_events()
                finally:
                    await self._stack.aclose()
            finally:
                self._stack = self._workspace = None
                self._prepared = self.run_dir = None
                self._environment = None
                self._verifier = None
                self._closed_at = datetime.now(UTC).isoformat()

    async def _capture_events(self):
        try:
            self._events = tuple(await self.workspace.observer.events())
        except Exception:
            if not isinstance(self._verifier, SuiteVerifier):
                raise
            logging.getLogger(__name__).warning(
                "Workspace events unavailable for trial %s",
                self.id,
                exc_info=True)

    def __await__(self):
        return self.start().__await__()

    async def __aenter__(self) -> Self:
        return await self.start()

    async def __aexit__(self, *exc) -> None:
        await self.close()

    async def exec(self,
                   command: str,
                   *,
                   cwd: str | None = None,
                   timeout_sec: float | None = None,
                   env: dict[str, str] | None = None) -> CommandResult:
        async with self._lock:
            self._require_recording()
            started = datetime.now(UTC).isoformat()
            try:
                async with asyncio.timeout(timeout_sec):
                    result = await self.workspace.shell(command,
                                                        cwd=cwd,
                                                        env=env)
                    output = CommandResult(await result.stdout_str(), await
                                           result.stderr_str(),
                                           result.exit_code)
            except BaseException as exc:
                self._commands.append(
                    CommandEvent(command, cwd, started,
                                 datetime.now(UTC).isoformat(), None, "",
                                 type(exc).__name__))
                raise
            self._commands.append(
                CommandEvent(command, cwd, started,
                             datetime.now(UTC).isoformat(), output.return_code,
                             output.stdout, output.stderr))
            return output

    async def verify(self) -> VerificationResult:
        """Seal the agent trace and run the selected verifier while its
        services remain live."""
        async with self._lock:
            workspace = self.workspace
            if not self._sealed:
                self._sealed = True
                try:
                    await self._capture_events()
                except BaseException:
                    self._sealed = False
                    raise
            active = True
            view = TrialView(self.task, self.id, self.trace, self.result,
                             workspace.vfs, self._prepared.state_readers,
                             lambda: active)
            try:
                verdict = await self._verifier.verify(view)
                if not isinstance(verdict, VerificationResult):
                    raise TypeError(
                        "verify(trial) must return a VerificationResult")
                self._verification = deepcopy(verdict)
                self._verification_error = None
                return verdict
            except Exception as exc:
                self._verification = None
                self._verification_error = f"{type(exc).__name__}: {exc}"
                raise
            finally:
                active = False
