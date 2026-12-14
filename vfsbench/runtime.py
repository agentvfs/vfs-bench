"""Run isolated trials against a prepared suite environment."""

from __future__ import annotations

import asyncio
import logging
import tempfile
from collections.abc import Callable
from contextlib import AbstractAsyncContextManager, AsyncExitStack
from copy import deepcopy
from dataclasses import dataclass, replace
from datetime import UTC, datetime
from pathlib import Path
from typing import TYPE_CHECKING, Self
from uuid import uuid4

from . import guest
from .catalog import TaskRecord
from .config import (TrialConfig, is_workspace_file, resolve_config,
                     workspace_settings)
from .environment import TrialEnvironment, _workspace_config
from .guest import VerifierGuest
from .server import MockServer
from .snapshot import SNAPSHOT, build, snapshot_name
from .suites import installed_environment
from .suites import suite_environment as _prepare
from .types import (AgentResult, CommandEvent, CommandResult, TrialReport,
                    TrialTrace, VerificationResult)
from .verifier import (SuiteVerifier, TrialView, Verifier, VerifierConfig,
                       grader_slots)

# Older adapters import configuration helpers directly from runtime.
__all__ = [
    "AgentResult",
    "CommandEvent",
    "CommandResult",
    "EnvironmentFactory",
    "SNAPSHOT",
    "SuiteVerifier",
    "Task",
    "Trial",
    "TrialConfig",
    "TrialEnvironment",
    "TrialReport",
    "TrialTrace",
    "TrialView",
    "VerificationResult",
    "Verifier",
    "VerifierConfig",
    "VerifierGuest",
    "build",
    "grader_slots",
    "is_workspace_file",
    "resolve_config",
    "snapshot_name",
    "workspace_settings",
]

if TYPE_CHECKING:
    from mirage.config import WorkspaceConfig
    from mirage.workspace.workspace import Workspace


@dataclass(frozen=True)
class Task(TaskRecord):
    """A catalog entry that can start a fresh trial for each attempt."""

    def start(self,
              *,
              config: TrialConfig | WorkspaceConfig | str | Path | None = None,
              workspace: WorkspaceConfig | str | Path | None = None,
              instructions_file: bool = False,
              verifier: Verifier | None = None,
              environment: EnvironmentFactory | None = None) -> Trial:
        """Start a fresh trial when awaited or entered with `async with`."""
        return Trial(self,
                     config=config,
                     workspace=workspace,
                     instructions_file=instructions_file,
                     verifier=verifier,
                     environment=environment)

    open = start  # Compatibility with earlier vfsbench releases.


EnvironmentFactory = Callable[[Task, TrialConfig, Path],
                              AbstractAsyncContextManager[TrialEnvironment]]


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
        from mirage.config import (WorkspaceConfig, build_source_clis,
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
                if name == "suite":
                    prepare = _prepare(self._suite, self.id)
                else:
                    prepare = installed_environment(name)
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
                stack.push_async_callback(guest.remove_guest, name)
                await guest.restore_guest(self.config, name)
            spec = await resolve_secrets(spec)
            factory = prepared.workspace_factory or Workspace
            workspace = factory(**spec.to_workspace_kwargs(
                source_clis=await build_source_clis(spec)))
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
            if prepared.skill_guide:
                # Compact Mirage command entries omit the top-level CLI
                # description and epilog. Keep the live session-aware list
                # and include the benchmark's examples alongside it.
                accessor = workspace.mount("/SKILL.md").vfs.accessor
                render = accessor.render
                notes = prepared.skill_guide

                def render_skill():
                    skill = render()
                    if notes in skill:
                        return skill
                    return skill + "\n## Workspace guide\n\n" + notes + "\n"

                accessor.render = render_skill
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
            except (Exception, asyncio.CancelledError) as exc:
                self._verification = None
                self._verification_error = f"{type(exc).__name__}: {exc}"
                raise
            finally:
                active = False
