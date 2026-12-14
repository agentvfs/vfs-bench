"""Prepared environments and Mirage workspace configuration for a trial."""

from __future__ import annotations

import re
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath
from typing import TYPE_CHECKING

from .config import workspace_settings
from .server import MockServer
from .verifier import Verifier

if TYPE_CHECKING:
    from mirage.commands.cli.types import CLI
    from mirage.config import WorkspaceConfig
    from mirage.vfs.base import BaseVFS
    from mirage.workspace.workspace import Workspace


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
    skill_guide: str = ""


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
        overlay = workspace_settings(spec)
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
        # A profile override such as an extra environment variable must
        # retain the task's working directory, command rules and policy.
        for name, profile in (overlay.get("profiles") or {}).items():
            base = (values.get("profiles") or {}).get(name, {})
            for key in ("commands", "env", "policy"):
                if isinstance(base.get(key), dict) and isinstance(
                        profile.get(key), dict):
                    profile[key] = {**base[key], **profile[key]}
            overlay["profiles"][name] = {**base, **profile}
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
