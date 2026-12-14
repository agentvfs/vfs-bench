"""Load trial settings and apply Mirage overrides to suite defaults."""

from __future__ import annotations

import re
import tomllib
from dataclasses import dataclass, field, replace
from pathlib import Path, PurePosixPath
from typing import TYPE_CHECKING, Self

from .snapshot import SNAPSHOT, snapshot_name
from .verifier import VerifierConfig

if TYPE_CHECKING:
    from mirage.config import WorkspaceConfig

    from .runtime import TrialEnvironment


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


def workspace_settings(spec: WorkspaceConfig, *, mode="python") -> dict:
    """Serialize a Mirage overlay in a form WorkspaceConfig can read back."""
    from mirage.policy.profile import profile_to_dict

    # model_dump writes command trees as internal nodes, not the input
    # grammar Mirage accepts for commands, paths and mount rules.
    values = spec.model_dump(mode=mode,
                             exclude_unset=True,
                             by_alias=True,
                             exclude={"profiles"})
    if spec.profiles is not None:
        values["profiles"] = {
            name: profile_to_dict(profile)
            for name, profile in spec.profiles.items()
        }
    return values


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
